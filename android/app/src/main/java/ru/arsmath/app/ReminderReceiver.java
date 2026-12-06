package ru.arsmath.app;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import java.util.Calendar;

/** Срабатывает раз в сутки: напоминает о задаче дня, если она ещё не решена, и ставит следующий будильник. */
public class ReminderReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent intent) {
        if (Reminders.hour(c) <= 0) return;
        Reminders.schedule(c); // следующий день
        SharedPreferences p = Reminders.prefs(c);
        Calendar now = Calendar.getInstance();
        String today = Reminders.day(now);
        if (today.equals(p.getString("lastDone", ""))) return; // уже решил
        Calendar y = (Calendar) now.clone();
        y.add(Calendar.DAY_OF_YEAR, -1);
        int streak = Reminders.day(y).equals(p.getString("lastDone", "")) ? p.getInt("streak", 0) : 0;
        int n = Reminders.dailyNum(today);

        String title, text;
        if (streak > 0) {
            title = "🔥 Серия " + streak + " " + Reminders.plural(streak, "день", "дня", "дней") + " — не прерывай!";
            text = "Задача дня: задание " + n + " · " + Reminders.TOPIC[n] + ". Пара минут — и серия станет " + (streak + 1) + ".";
        } else {
            title = "🎯 Задача дня готова";
            text = "Сегодня — задание " + n + " · " + Reminders.TOPIC[n] + ". Решишь за 5 минут?";
        }

        Intent open = new Intent(c, MainActivity.class)
                .putExtra("path", "/?utm_source=android-reminder#trainer")
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, 2, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Reminders.ensureChannel(c);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, Reminders.CHANNEL) : legacyBuilder(c);
        b.setSmallIcon(R.drawable.ic_stat_sigma)
                .setColor(0xFF7C5CFF)
                .setContentTitle(title)
                .setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setContentIntent(pi)
                .setAutoCancel(true);
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        try {
            if (nm != null) nm.notify(1, b.build());
        } catch (SecurityException ignored) {
            // разрешение на уведомления отозвано в настройках
        }
    }

    @SuppressWarnings("deprecation")
    private static Notification.Builder legacyBuilder(Context c) {
        return new Notification.Builder(c); // Android 7: каналов уведомлений ещё нет
    }
}
