# Мост JS ↔ Android: методы вызываются из JavaScript по имени
-keepclassmembers class ru.arsmath.app.AppBridge {
    @android.webkit.JavascriptInterface <methods>;
}
