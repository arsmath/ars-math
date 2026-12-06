package ru.arsmath.app;

import android.webkit.JavascriptInterface;

/** Методы, доступные сайту как window.ArsinusApp (только внутри приложения). */
public class AppBridge {
    private final MainActivity act;

    AppBridge(MainActivity act) {
        this.act = act;
    }

    @JavascriptInterface
    public String version() {
        return BuildConfig.VERSION_NAME;
    }

    /** Ежедневное напоминание о задаче дня в hour:00 по времени телефона. */
    @JavascriptInterface
    public void setReminder(int hour) {
        final int h = Math.max(6, Math.min(23, hour));
        act.runOnUiThread(() -> act.withNotificationPermission(() -> {
            Reminders.enable(act, h);
            act.notifyPage(h);
        }));
    }

    @JavascriptInterface
    public void cancelReminder() {
        act.runOnUiThread(() -> Reminders.cancel(act));
    }

    /** Час напоминания или 0, если выключено. */
    @JavascriptInterface
    public int reminderHour() {
        return Reminders.hour(act);
    }

    /** Сайт сообщает, когда последний раз решена задача дня и какая серия. */
    @JavascriptInterface
    public void dailyState(String lastDone, int streak) {
        Reminders.saveState(act, lastDone, streak);
    }
}
