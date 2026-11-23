package com.youtubenoadds.tv;

import android.annotation.SuppressLint;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** The fullscreen WebView that shows <server>/tv. */
final class TvWeb {
    // Keeps the screen on while any <video> plays, whatever page of the TV interface it is in.
    // Media events do not bubble, so they are caught on the way down (capture phase).
    private static final String WAKE_JS = "(function(){if(window.__clearplayWake)return;"
            + "window.__clearplayWake=1;['playing','pause','ended','emptied'].forEach(function(t){"
            + "document.addEventListener(t,function(e){if(e.target&&e.target.tagName==='VIDEO')"
            + "Clearplay.setPlaying(t==='playing');},true);});})();";

    private TvWeb() {}

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    static WebView create(MainActivity activity, FullscreenChrome chrome) {
        WebView web = new WebView(activity);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setUserAgentString(settings.getUserAgentString() + " ClearplayTV");
        web.setBackgroundColor(0xFF0F0F0F);
        web.addJavascriptInterface(new Bridge(activity), "Clearplay");
        web.setWebChromeClient(chrome);
        web.setWebViewClient(new Client(activity));
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);
        return web;
    }

    private static final class Client extends WebViewClient {
        private final MainActivity activity;

        Client(MainActivity activity) {
            this.activity = activity;
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            view.evaluateJavascript(WAKE_JS, null);
        }

        // The pre-23 signature: Android calls it for the main frame only, which is the one that
        // decides whether the server answered at all.
        @Override
        @SuppressWarnings("deprecation")
        public void onReceivedError(WebView view, int code, String description, String failingUrl) {
            activity.unreachable(failingUrl, description);
        }
    }
}
