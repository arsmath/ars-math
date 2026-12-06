package ru.arsmath.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Message;
import android.provider.MediaStore;
import android.view.WindowInsets;
import android.webkit.CookieManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import androidx.core.content.FileProvider;

import java.io.File;
import java.net.URISyntaxException;

/** Единственный экран: сайт arsmath.ru на весь экран + нативные возможности (камера, банки, напоминания). */
public class MainActivity extends Activity {
    static final String SITE = BuildConfig.SITE_URL;
    private static final int REQ_FILE = 10;
    private static final int REQ_NOTIF = 11;

    private WebView web;
    private ValueCallback<Uri[]> fileCallback;
    private Uri cameraUri;
    private Runnable afterNotifPermission;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(0xFF0B1020);
        // Android 15 растягивает приложение под системные панели: отодвигаем сайт от статус-бара, «чёлки» и клавиатуры
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xFF0B1020);
        root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets i = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
            }
            return insets;
        });
        setContentView(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportMultipleWindows(true);
        s.setUserAgentString(s.getUserAgentString() + " ArsinusApp/" + BuildConfig.VERSION_NAME);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);

        web.addJavascriptInterface(new AppBridge(this), "ArsinusApp");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());

        if (state != null) web.restoreState(state);
        else web.loadUrl(startUrl(getIntent()));
    }

    /** Адрес для запуска: ссылка arsmath.ru из интента, иначе главная с меткой источника. */
    private String startUrl(Intent intent) {
        Uri data = intent != null ? intent.getData() : null;
        if (data != null && isOwn(data)) return data.toString();
        String extra = intent != null ? intent.getStringExtra("path") : null;
        return SITE + (extra != null ? extra : "/?utm_source=android");
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (intent.getData() != null || intent.getStringExtra("path") != null) web.loadUrl(startUrl(intent));
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onPause() {
        super.onPause();
        CookieManager.getInstance().flush(); // сохраняем вход
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    static boolean isOwn(Uri u) {
        String h = u.getHost();
        return h != null && (h.equals("arsmath.ru") || h.endsWith(".arsmath.ru"));
    }

    /** Открыть ссылку во внешнем приложении: банк, Telegram, почта, браузер. */
    boolean openExternal(String url) {
        try {
            Intent i;
            if (url.startsWith("intent:")) {
                i = Intent.parseUri(url, Intent.URI_INTENT_SCHEME);
                i.addCategory(Intent.CATEGORY_BROWSABLE);
                i.setComponent(null);
                i.setSelector(null);
                try {
                    startActivity(i);
                } catch (ActivityNotFoundException e) {
                    String fallback = i.getStringExtra("browser_fallback_url");
                    if (fallback != null) web.loadUrl(fallback);
                    else if (i.getPackage() != null)
                        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + i.getPackage())));
                }
                return true;
            }
            i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addCategory(Intent.CATEGORY_BROWSABLE);
            startActivity(i);
            return true;
        } catch (ActivityNotFoundException | URISyntaxException e) {
            Toast.makeText(this, "Не нашлось приложения, чтобы открыть ссылку", Toast.LENGTH_SHORT).show();
            return true;
        }
    }

    private boolean online() {
        ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
        NetworkCapabilities nc = cm != null ? cm.getNetworkCapabilities(cm.getActiveNetwork()) : null;
        return nc != null && nc.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
    }

    private class Client extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            String url = req.getUrl().toString();
            String scheme = req.getUrl().getScheme();
            // всё по http(s) — внутри приложения (сайт, вход VK, оплата ЮKassa, 3-D Secure банка)
            if ("https".equals(scheme) || "http".equals(scheme)) return false;
            // остальные схемы (intent://, приложения банков для СБП, tel:, mailto:, tg:) — наружу
            return openExternal(url);
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
            if (req.isForMainFrame() && !online()) {
                view.loadDataWithBaseURL(null, OFFLINE_HTML, "text/html", "utf-8", null);
            }
        }
    }

    private class Chrome extends WebChromeClient {
        // target="_blank" и window.open: ссылки на сторонние сайты (Telegram и т. п.) — во внешнем браузере
        @Override
        public boolean onCreateWindow(WebView view, boolean dialog, boolean userGesture, Message resultMsg) {
            WebView tmp = new WebView(MainActivity.this);
            tmp.setWebViewClient(new WebViewClient() {
                @Override
                public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                    Uri u = r.getUrl();
                    if (isOwn(u)) web.loadUrl(u.toString());
                    else openExternal(u.toString());
                    v.destroy();
                    return true;
                }
            });
            WebView.WebViewTransport t = (WebView.WebViewTransport) resultMsg.obj;
            t.setWebView(tmp);
            resultMsg.sendToTarget();
            return true;
        }

        // выбор фото для ИИ-проверки: камера или галерея
        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (fileCallback != null) fileCallback.onReceiveValue(null);
            fileCallback = callback;
            Intent pick = params.createIntent();
            pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
            Intent chooser = Intent.createChooser(pick, "Фото решения");
            cameraUri = null;
            try {
                File dir = new File(getCacheDir(), "photos");
                //noinspection ResultOfMethodCallIgnored
                dir.mkdirs();
                File f = File.createTempFile("solution_", ".jpg", dir);
                cameraUri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".files", f);
                Intent cam = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                cam.putExtra(MediaStore.EXTRA_OUTPUT, cameraUri);
                cam.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{cam});
            } catch (Exception ignored) {
                cameraUri = null;
            }
            try {
                startActivityForResult(chooser, REQ_FILE);
            } catch (ActivityNotFoundException e) {
                fileCallback = null;
                return false;
            }
            return true;
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != REQ_FILE || fileCallback == null) return;
        Uri[] result = null;
        if (res == RESULT_OK) {
            if (data != null && (data.getData() != null || data.getClipData() != null)) {
                result = WebChromeClient.FileChooserParams.parseResult(res, data);
                if (result == null && data.getClipData() != null) {
                    int n = data.getClipData().getItemCount();
                    result = new Uri[n];
                    for (int i = 0; i < n; i++) result[i] = data.getClipData().getItemAt(i).getUri();
                }
            } else if (cameraUri != null) {
                result = new Uri[]{cameraUri}; // снимок с камеры
            }
        }
        fileCallback.onReceiveValue(result);
        fileCallback = null;
    }

    /** Разрешение на уведомления (Android 13+), затем действие. */
    void withNotificationPermission(Runnable then) {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            afterNotifPermission = then;
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIF);
        } else {
            then.run();
        }
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] results) {
        super.onRequestPermissionsResult(req, perms, results);
        if (req != REQ_NOTIF) return;
        boolean ok = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
        if (ok && afterNotifPermission != null) afterNotifPermission.run();
        else if (!ok) {
            Reminders.cancel(this);
            Toast.makeText(this, "Без разрешения на уведомления напоминания не придут. Включи их в настройках Android.", Toast.LENGTH_LONG).show();
            web.evaluateJavascript("window.onArsinusReminder&&window.onArsinusReminder(0)", null);
        }
        afterNotifPermission = null;
    }

    void notifyPage(int hour) {
        web.evaluateJavascript("window.onArsinusReminder&&window.onArsinusReminder(" + hour + ")", null);
    }

    private static final String OFFLINE_HTML = "<!doctype html><html lang=ru><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'>"
            + "<body style='margin:0;min-height:100vh;display:grid;place-items:center;background:#0b1020;color:#e8ebf7;font-family:sans-serif;text-align:center;padding:24px'>"
            + "<div><div style='font-size:56px'>📡</div><h2>Нет интернета</h2><p style='color:#a2aac6'>Подключись к сети, чтобы открыть Arsinus в первый раз.<br>После этого тренажёр работает и офлайн.</p>"
            + "<button onclick='location.href=\"" + "https://arsmath.ru/?utm_source=android" + "\"' style='margin-top:12px;border:0;border-radius:12px;padding:12px 22px;font-weight:700;color:#fff;background:linear-gradient(135deg,#7c5cff,#00c2ff)'>Повторить</button></div></body></html>";

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.removeJavascriptInterface("ArsinusApp");
            web.destroy();
        }
        super.onDestroy();
    }
}
