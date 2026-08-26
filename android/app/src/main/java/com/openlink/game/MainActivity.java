package com.openlink.game;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.view.DisplayCutout;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.webkit.WebViewAssetLoader;
import org.json.JSONException;
import org.json.JSONObject;

public final class MainActivity extends Activity {
    private static final String TAG = "OpenLinkRuntime";
    private WebView webView;
    private int safeTop, safeRight, safeBottom, safeLeft, gestureTop, gestureRight, gestureBottom, gestureLeft;
    private boolean systemBarsVisible = true;

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.TRANSPARENT); getWindow().setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 29) getWindow().setNavigationBarContrastEnforced(false);
        if (Build.VERSION.SDK_INT >= 28) getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        webView = new WebView(this); webView.setBackgroundColor(Color.rgb(27, 16, 38));
        WebSettings settings = webView.getSettings(); settings.setJavaScriptEnabled(true); settings.setDomStorageEnabled(true); settings.setTextZoom(100);
        settings.setMediaPlaybackRequiresUserGesture(true); settings.setAllowFileAccess(false); settings.setAllowContentAccess(false); settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        WebViewAssetLoader loader = new WebViewAssetLoader.Builder().addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        webView.setWebViewClient(new WebViewClient() {
            @Override public android.webkit.WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) { return loader.shouldInterceptRequest(request.getUrl()); }
            @Override public void onPageFinished(WebView view, String url) { if (BuildConfig.DEBUG) Log.i(TAG, "page-ready " + url); sendEvent("openlink:android-insets"); }
        });
        webView.setWebChromeClient(new WebChromeClient() { @Override public boolean onConsoleMessage(ConsoleMessage message) { if (BuildConfig.DEBUG) Log.i("OpenLinkJS", message.messageLevel() + " " + message.message() + " @" + message.lineNumber()); return true; } });
        webView.addJavascriptInterface(new RuntimeBridge(), "OpenLinkAndroid");
        webView.setOnApplyWindowInsetsListener((view, insets) -> { captureInsets(insets); sendEvent("openlink:android-insets"); return insets; });
        setContentView(webView);
        webView.loadUrl("https://appassets.androidplatform.net/web/index.html?build=phase-22");
        hideSystemBars();
    }

    private void captureInsets(WindowInsets insets) {
        if (Build.VERSION.SDK_INT >= 30) {
            android.graphics.Insets cutout = insets.getInsets(WindowInsets.Type.displayCutout()); android.graphics.Insets gestures = insets.getInsets(WindowInsets.Type.systemGestures());
            safeTop = cutout.top; safeRight = cutout.right; safeBottom = cutout.bottom; safeLeft = cutout.left;
            gestureTop = gestures.top; gestureRight = gestures.right; gestureBottom = gestures.bottom; gestureLeft = gestures.left;
            systemBarsVisible = insets.isVisible(WindowInsets.Type.systemBars());
        } else if (Build.VERSION.SDK_INT >= 28) {
            DisplayCutout cutout = insets.getDisplayCutout(); if (cutout != null) { safeTop = cutout.getSafeInsetTop(); safeRight = cutout.getSafeInsetRight(); safeBottom = cutout.getSafeInsetBottom(); safeLeft = cutout.getSafeInsetLeft(); }
        }
    }
    private void hideSystemBars() {
        if (Build.VERSION.SDK_INT >= 30) { getWindow().setDecorFitsSystemWindows(false); WindowInsetsController c = getWindow().getInsetsController(); if (c != null) { c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); c.hide(WindowInsets.Type.systemBars()); } }
        else webView.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }
    private void sendEvent(String name) { if (webView != null) webView.post(() -> webView.evaluateJavascript("window.dispatchEvent(new Event('" + name + "'))", null)); }
    @Override public void onBackPressed() { if (BuildConfig.DEBUG) Log.i(TAG, "android-back"); sendEvent("openlink:android-back"); }
    @Override protected void onResume() { super.onResume(); hideSystemBars(); webView.post(this::hideSystemBars); sendEvent("openlink:android-resume"); }
    @Override public void onWindowFocusChanged(boolean focused) { super.onWindowFocusChanged(focused); if (focused) { hideSystemBars(); sendEvent("openlink:android-insets"); } }
    @Override protected void onPause() { sendEvent("openlink:android-pause"); super.onPause(); }
    @Override protected void onDestroy() { if (webView != null) webView.destroy(); super.onDestroy(); }

    public final class RuntimeBridge {
        @JavascriptInterface public String getRuntimeMetrics() {
            JSONObject json = new JSONObject(); try {
                android.util.DisplayMetrics display = getResources().getDisplayMetrics();
                json.put("runtime", "android-app"); json.put("buildId", BuildConfig.OPEN_LINK_BUILD_ID); json.put("androidRelease", Build.VERSION.RELEASE); json.put("sdkInt", Build.VERSION.SDK_INT);
                json.put("webView", WebView.getCurrentWebViewPackage() == null ? "unknown" : WebView.getCurrentWebViewPackage().versionName);
                json.put("physicalWidthPx", display.widthPixels); json.put("physicalHeightPx", display.heightPixels); json.put("windowWidthPx", webView.getRootView().getWidth()); json.put("windowHeightPx", webView.getRootView().getHeight());
                json.put("webViewWidthPx", webView.getWidth()); json.put("webViewHeightPx", webView.getHeight()); json.put("density", display.density);
                json.put("safeTopPx", safeTop); json.put("safeRightPx", Math.max(safeRight, gestureRight)); json.put("safeBottomPx", Math.max(safeBottom, gestureBottom)); json.put("safeLeftPx", Math.max(safeLeft, gestureLeft));
                json.put("gestureTopPx", gestureTop); json.put("gestureRightPx", gestureRight); json.put("gestureBottomPx", gestureBottom); json.put("gestureLeftPx", gestureLeft); json.put("systemBarsVisible", systemBarsVisible); json.put("immersive", !systemBarsVisible);
            } catch (JSONException ignored) {} return json.toString();
        }
        @JavascriptInterface public void requestImmersive() { runOnUiThread(MainActivity.this::hideSystemBars); }
        @JavascriptInterface public void finishApp() { runOnUiThread(MainActivity.this::finish); }
    }
}
