package com.youtubenoadds.tv;

import android.graphics.Bitmap;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebChromeClient;
import android.widget.FrameLayout;

/** Lets a <video> (or the page) go fullscreen: its view is laid over the WebView until it exits. */
final class FullscreenChrome extends WebChromeClient {
    private final FrameLayout root;
    private View custom;
    private CustomViewCallback callback;

    FullscreenChrome(FrameLayout root) {
        this.root = root;
    }

    @Override
    public void onShowCustomView(View view, CustomViewCallback callback) {
        if (custom != null) {
            callback.onCustomViewHidden();
            return;
        }
        custom = view;
        this.callback = callback;
        root.addView(view, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
        view.requestFocus();
    }

    @Override
    public void onHideCustomView() {
        hide();
    }

    /** Leaves fullscreen. False when nothing was fullscreen (Back then goes to the page). */
    boolean hide() {
        if (custom == null) return false;
        View view = custom;
        CustomViewCallback done = callback;
        custom = null;
        callback = null;
        root.removeView(view);
        done.onCustomViewHidden();
        return true;
    }

    // Without this WebView paints a grey play icon on every video before its first frame.
    @Override
    public Bitmap getDefaultVideoPoster() {
        return Bitmap.createBitmap(1, 1, Bitmap.Config.ARGB_8888);
    }
}
