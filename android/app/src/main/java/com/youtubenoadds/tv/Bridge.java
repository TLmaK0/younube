package com.youtubenoadds.tv;

import android.webkit.JavascriptInterface;

/**
 * Exposed to the TV interface as window.Clearplay. The settings page calls changeServer(); the
 * page script injected by TvWeb calls setPlaying() so the screen stays on while a video plays.
 */
final class Bridge {
    private final MainActivity activity;

    Bridge(MainActivity activity) {
        this.activity = activity;
    }

    @JavascriptInterface
    public void changeServer() {
        activity.runOnUiThread(activity::changeServer);
    }

    @JavascriptInterface
    public String server() {
        return activity.server();
    }

    @JavascriptInterface
    public void setPlaying(boolean playing) {
        activity.runOnUiThread(() -> activity.setPlaying(playing));
    }
}
