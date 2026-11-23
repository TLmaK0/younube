package com.younube.tv;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;

import androidx.annotation.OptIn;
import androidx.media3.common.MediaItem;
import androidx.media3.common.Player;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.datasource.okhttp.OkHttpDataSource;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.hls.HlsMediaSource;
import androidx.media3.ui.PlayerView;

/**
 * The official focus preview (issue #57): resting on a video card plays it, muted, inside the card.
 * One preview at a time, low quality, and it always lets go of the TV's only hardware decoder
 * before the real player starts or the screen goes away.
 */
@OptIn(markerClass = UnstableApi.class)
public final class Preview {
    private static final long DELAY = 1500;
    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    private static ExoPlayer player;
    private static PlayerView surface;
    private static View card;
    private static Runnable pending;
    private static int generation;

    private Preview() {}

    /** The card got the focus: after a moment, its video plays in it. */
    static void focus(View cardView, Video v) {
        stop();
        if (v == null || v.url == null || !Store.previews()) return;
        int gen = ++generation;
        card = cardView;
        pending = () -> Bg.run(() -> Yt.stream(v.url), info -> {
            if (gen != generation || card != cardView || !cardView.hasFocus() && !cardView.isFocused()) return;
            if (info.getHlsUrl().isEmpty()) return;
            play(cardView, info.getHlsUrl(), v.live ? 0 : Math.min(info.getDuration() / 5, 60) * 1000L);
        }, e -> { });
        MAIN.postDelayed(pending, DELAY);
    }

    /** The card lost the focus. */
    static void blur(View cardView) {
        if (card == cardView) stop();
    }

    private static void play(View cardView, String hls, long at) {
        Context c = cardView.getContext();
        ViewGroup frame = cardView.findViewById(R.id.frame);
        if (frame == null) return;
        player = new ExoPlayer.Builder(c).build();
        player.setVolume(0f);
        player.setTrackSelectionParameters(player.getTrackSelectionParameters().buildUpon().setMaxVideoSize(854, 480)
                .setTrackTypeDisabled(androidx.media3.common.C.TRACK_TYPE_TEXT, true).build());
        player.setRepeatMode(Player.REPEAT_MODE_ONE);
        surface = (PlayerView) android.view.LayoutInflater.from(c).inflate(R.layout.preview_surface, frame, false);
        if (surface.getSubtitleView() != null) surface.getSubtitleView().setVisibility(View.GONE);
        surface.setPlayer(player);
        float d = c.getResources().getDisplayMetrics().density;
        surface.setClipToOutline(true);
        surface.setOutlineProvider(new android.view.ViewOutlineProvider() {
            @Override
            public void getOutline(View view, android.graphics.Outline outline) {
                outline.setRoundRect(0, 0, view.getWidth(), view.getHeight(), 12 * d);
            }
        });
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
        int m = Math.round(2 * d);
        lp.setMargins(m, m, m, m);
        frame.addView(surface, 1, lp);
        OkHttpDataSource.Factory http = new OkHttpDataSource.Factory(Http.CLIENT).setUserAgent(Http.USER_AGENT);
        player.setMediaSource(new HlsMediaSource.Factory(http).createMediaSource(MediaItem.fromUri(hls)), at);
        player.prepare();
        player.play();
    }

    /** Stops any preview now (before the player opens, when the screen leaves). */
    static void stop() {
        generation++;
        if (pending != null) MAIN.removeCallbacks(pending);
        pending = null;
        if (surface != null && surface.getParent() instanceof ViewGroup) ((ViewGroup) surface.getParent()).removeView(surface);
        surface = null;
        if (player != null) player.release();
        player = null;
        card = null;
    }
}
