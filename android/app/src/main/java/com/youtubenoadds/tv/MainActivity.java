package com.youtubenoadds.tv;

import android.app.Activity;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebView;
import android.widget.FrameLayout;

/**
 * Clearplay for Android TV: a thin shell around the TV interface of a Clearplay server running on
 * a computer of the same network. First launch asks for that server; later launches open it.
 */
public class MainActivity extends Activity {
    private static final String PREFS = "clearplay";
    private static final String KEY_SERVER = "server";

    private FrameLayout root;
    private FullscreenChrome chrome;
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        root = new FrameLayout(this);
        root.setBackgroundColor(0xFF0F0F0F);
        setContentView(root);
        String server = server();
        if (server == null) showForm("http://", null);
        else showWeb(server);
    }

    String server() {
        return prefs().getString(KEY_SERVER, null);
    }

    /** Called by the TV settings page (window.Clearplay.changeServer()). */
    void changeServer() {
        String old = server();
        prefs().edit().remove(KEY_SERVER).apply();
        showForm(old == null ? "http://" : old, null);
    }

    /** The server did not answer: back to the form, saying why, with the address kept to retry. */
    void unreachable(String url, String description) {
        String server = server();
        String error = getString(R.string.error_unreachable, url, description);
        // Posted: the WebView reporting the error must not be destroyed inside its own callback.
        root.post(() -> showForm(server == null ? "http://" : server, error));
    }

    void setPlaying(boolean playing) {
        if (playing) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    private void showForm(String prefill, String error) {
        destroyWeb();
        root.removeAllViews();
        root.addView(ServerForm.build(this, prefill, error, this::onServer));
    }

    private void onServer(String url) {
        prefs().edit().putString(KEY_SERVER, url).apply();
        showWeb(url);
    }

    private void showWeb(String server) {
        destroyWeb();
        root.removeAllViews();
        chrome = new FullscreenChrome(root);
        web = TvWeb.create(this, chrome);
        root.addView(web);
        web.loadUrl(ServerAddress.tvUrl(server));
        web.requestFocus();
    }

    private void destroyWeb() {
        setPlaying(false);
        if (chrome != null) chrome.hide();
        chrome = null;
        if (web == null) return;
        root.removeView(web);
        web.destroy();
        web = null;
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (chrome != null && chrome.hide()) return;
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) immersive();
    }

    @SuppressWarnings("deprecation")
    private void immersive() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }

    @Override
    protected void onPause() {
        if (web != null) web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override
    protected void onDestroy() {
        destroyWeb();
        super.onDestroy();
    }

    private SharedPreferences prefs() {
        return getSharedPreferences(PREFS, MODE_PRIVATE);
    }
}
