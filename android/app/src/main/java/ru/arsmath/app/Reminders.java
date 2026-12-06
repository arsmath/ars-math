package ru.arsmath.app;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;

/** Напоминание о задаче дня: будильник раз в сутки, без интернета и сторонних push-сервисов. */
final class Reminders {
    static final String CHANNEL = "daily";
    private static final String PREFS = "reminders";

    private Reminders() {}

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static int hour(Context c) {
        return prefs(c).getInt("hour", 0);
    }

    static void enable(Context c, int hour) {
        prefs(c).edit().putInt("hour", hour).apply();
        ensureChannel(c);
        schedule(c);
    }

    static void cancel(Context c) {
        prefs(c).edit().putInt("hour", 0).apply();
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(pending(c));
    }

    static void saveState(Context c, String lastDone, int streak) {
        prefs(c).edit().putString("lastDone", lastDone == null ? "" : lastDone).putInt("streak", Math.max(0, streak)).apply();
    }

    /** Следующий будильник: сегодня в hour:00, а если время прошло — завтра. */
    static void schedule(Context c) {
        int hour = hour(c);
        if (hour <= 0) return;
        Calendar t = Calendar.getInstance();
        t.set(Calendar.HOUR_OF_DAY, hour);
        t.set(Calendar.MINUTE, 0);
        t.set(Calendar.SECOND, 0);
        t.set(Calendar.MILLISECOND, 0);
        if (t.getTimeInMillis() <= System.currentTimeMillis() + 60_000) t.add(Calendar.DAY_OF_YEAR, 1);
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        // неточный будильник: точность до нескольких минут, зато не нужно разрешение SCHEDULE_EXACT_ALARM
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t.getTimeInMillis(), pending(c));
    }

    private static PendingIntent pending(Context c) {
        Intent i = new Intent(c, ReminderReceiver.class);
        return PendingIntent.getBroadcast(c, 1, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void ensureChannel(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null || nm.getNotificationChannel(CHANNEL) != null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL, c.getString(R.string.channel_daily), NotificationManager.IMPORTANCE_DEFAULT);
        ch.setDescription(c.getString(R.string.channel_daily_desc));
        nm.createNotificationChannel(ch);
    }

    static String day(Calendar cal) {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(cal.getTime());
    }

    /** Номер задачи дня — та же формула, что на сайте (FNV-1a по строке даты). */
    static int dailyNum(String day) {
        int h = 0x811C9DC5;
        for (int i = 0; i < day.length(); i++) h = (h ^ day.charAt(i)) * 16777619;
        return (int) (Integer.toUnsignedLong(h) % 13) + 1;
    }

    static final String[] TOPIC = {"", "Планиметрия", "Векторы", "Стереометрия", "Вероятность", "Сложная вероятность", "Случайные величины",
            "Уравнения", "Вычисления", "Функции и производная", "Моделирование", "Текстовые задачи", "Графики функций", "Финансы и кредиты"};

    static String plural(int n, String one, String few, String many) {
        if (n % 10 == 1 && n % 100 != 11) return one;
        if (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) return few;
        return many;
    }
}
