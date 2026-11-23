package com.younube.tv;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.KeyEvent;
import android.view.View;
import android.widget.Button;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.annotation.OptIn;
import androidx.fragment.app.FragmentActivity;
import androidx.media3.common.C;
import androidx.media3.common.MediaItem;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.common.TrackSelectionParameters;
import androidx.media3.common.Tracks;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.datasource.okhttp.OkHttpDataSource;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.hls.HlsMediaSource;
import androidx.media3.exoplayer.source.MediaSource;
import androidx.media3.exoplayer.source.MergingMediaSource;
import androidx.media3.exoplayer.source.ProgressiveMediaSource;
import androidx.media3.ui.DefaultTimeBar;
import androidx.media3.ui.PlayerView;

import org.schabi.newpipe.extractor.MediaFormat;
import org.schabi.newpipe.extractor.stream.AudioStream;
import org.schabi.newpipe.extractor.stream.StreamInfo;
import org.schabi.newpipe.extractor.stream.StreamType;
import org.schabi.newpipe.extractor.stream.VideoStream;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;

/**
 * Plays one video straight from YouTube: the HLS master (every quality, adaptive) and, if that
 * fails, the best video-only stream merged with the best audio. Resumes where it was left, and at
 * the end goes on with the first related video not yet played.
 */
@OptIn(markerClass = UnstableApi.class)
public class PlayerActivity extends FragmentActivity {
    public static void start(Context c, Video v) {
        c.startActivity(new Intent(c, PlayerActivity.class).putExtra("video", v));
    }

    private final Handler main = new Handler(Looper.getMainLooper());
    private final Set<String> played = new HashSet<>();
    private ExoPlayer player;
    private PlayerView view;
    private View top;
    private TextView title, meta, message;
    private Button subscribe, later;
    private OkHttpDataSource.Factory http;

    private Video video;
    private StreamInfo info;
    private List<Video> related = new ArrayList<>();
    private boolean progressive;
    private int generation;

    private final Runnable savePosition = new Runnable() {
        @Override public void run() {
            save();
            main.postDelayed(this, 10_000);
        }
    };

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        setContentView(R.layout.activity_player);
        view = findViewById(R.id.player);
        top = findViewById(R.id.top);
        title = findViewById(R.id.title);
        meta = findViewById(R.id.meta);
        message = findViewById(R.id.message);
        subscribe = findViewById(R.id.subscribe);
        later = findViewById(R.id.later);

        http = new OkHttpDataSource.Factory(Http.CLIENT).setUserAgent(Http.USER_AGENT);
        player = new ExoPlayer.Builder(this).build();
        player.addListener(listener);
        view.setPlayer(player);
        view.setKeepScreenOn(true);
        view.setShowNextButton(false);
        view.setShowPreviousButton(false);
        view.setShowSubtitleButton(true);
        view.setControllerShowTimeoutMs(5000);
        // The first OK shows the controls, as on YouTube; it never pauses by surprise.
        view.setControllerAutoShow(false);
        view.setControllerVisibilityListener((PlayerView.ControllerVisibilityListener) visibility -> top.setVisibility(visibility));
        DefaultTimeBar bar = view.findViewById(androidx.media3.ui.R.id.exo_progress);
        if (bar != null) bar.setKeyTimeIncrement(10_000);

        findViewById(R.id.quality).setOnClickListener(v -> chooseQuality());
        findViewById(R.id.channel).setOnClickListener(v -> {
            if (video != null && video.channelUrl != null) ChannelActivity.start(this, video.channelUrl);
        });
        findViewById(R.id.next).setOnClickListener(v -> playNext());
        subscribe.setOnClickListener(v -> toggleSubscription());
        later.setOnClickListener(v -> {
            if (video == null) return;
            Store.toggleWatchLater(video);
            refreshButtons();
        });

        open((Video) getIntent().getSerializableExtra("video"));
    }

    // ---- loading

    private void open(Video v) {
        save();
        video = v;
        info = null;
        related = new ArrayList<>();
        progressive = false;
        played.add(v.url);
        player.stop();
        title.setText(v.title);
        meta.setText(Text.line(v));
        refreshButtons();
        say("Cargando «" + v.title + "»…");
        int gen = ++generation;
        Bg.run(() -> Yt.stream(v.url), i -> {
            if (gen != generation || isFinishing()) return;
            start(i);
        }, e -> {
            if (gen != generation) return;
            say("No se pudo abrir el vídeo.\n" + Text.error(e) + "\n\nPulsa ATRÁS para volver.");
        });
    }

    private void start(StreamInfo i) {
        info = i;
        String thumb = video.thumb;
        int accountPercent = video.watchedPercent;
        video = Video.of(i);
        if (video.thumb == null) video.thumb = thumb;
        related = Yt.related(i);
        Store.watched(video);
        title.setText(video.title);
        meta.setText(Text.line(video));
        refreshButtons();
        applyQuality();

        MediaSource source = !i.getHlsUrl().isEmpty() ? hls(i) : merged(i);
        if (source == null) {
            say("Este vídeo no tiene ninguna versión que se pueda reproducir.");
            return;
        }
        boolean live = i.getStreamType() == StreamType.LIVE_STREAM;
        long at = live ? C.TIME_UNSET : Store.position(video.url);
        // Never watched here, but the account says where it was left (YouTube's own resume bar).
        if (!live && at <= 0 && accountPercent > 0 && accountPercent < 95 && i.getDuration() > 0) {
            at = i.getDuration() * 1000L * accountPercent / 100;
        }
        player.setMediaSource(source, at > 0 ? at : 0);
        player.prepare();
        player.setPlayWhenReady(true);
        say(null);
        main.removeCallbacks(savePosition);
        main.postDelayed(savePosition, 10_000);
    }

    private MediaSource hls(StreamInfo i) {
        progressive = false;
        return new HlsMediaSource.Factory(http).createMediaSource(MediaItem.fromUri(i.getHlsUrl()));
    }

    /** The fallback: the best video-only stream within the chosen quality, plus the best audio. */
    private MediaSource merged(StreamInfo i) {
        progressive = true;
        int max = Store.maxQuality() == 0 ? 1080 : Store.maxQuality();
        VideoStream best = null;
        for (VideoStream v : i.getVideoOnlyStreams()) {
            if (v.getContent() == null || !v.isUrl() || v.getHeight() > max) continue;
            boolean mp4 = v.getFormat() == MediaFormat.MPEG_4;
            if (best == null || v.getHeight() > best.getHeight()
                    || (v.getHeight() == best.getHeight() && mp4 && best.getFormat() != MediaFormat.MPEG_4)) best = v;
        }
        AudioStream audio = null;
        for (AudioStream a : i.getAudioStreams()) {
            if (!a.isUrl()) continue;
            boolean m4a = a.getFormat() == MediaFormat.M4A;
            boolean audioM4a = audio != null && audio.getFormat() == MediaFormat.M4A;
            if (audio == null || (m4a && !audioM4a) || (m4a == audioM4a && a.getAverageBitrate() > audio.getAverageBitrate())) audio = a;
        }
        ProgressiveMediaSource.Factory f = new ProgressiveMediaSource.Factory(http);
        if (best == null && !i.getVideoStreams().isEmpty()) {
            return f.createMediaSource(MediaItem.fromUri(i.getVideoStreams().get(0).getContent()));
        }
        if (best == null || audio == null) return null;
        return new MergingMediaSource(true, true,
                f.createMediaSource(MediaItem.fromUri(best.getContent())),
                f.createMediaSource(MediaItem.fromUri(audio.getContent())));
    }

    private final Player.Listener listener = new Player.Listener() {
        @Override
        public void onPlaybackStateChanged(int state) {
            if (state == Player.STATE_ENDED) {
                save();
                if (Store.autoplay()) playNext();
                else view.showController();
            }
        }

        @Override
        public void onPlayerError(@NonNull PlaybackException error) {
            if (info != null && !progressive) {
                // The HLS master failed: try the separate streams from the same point.
                long at = player.getCurrentPosition();
                MediaSource m = merged(info);
                if (m != null) {
                    player.setMediaSource(m, at);
                    player.prepare();
                    player.setPlayWhenReady(true);
                    return;
                }
            }
            say("No se pudo reproducir (" + error.getErrorCodeName() + ").\nPulsa OK para reintentar o ATRÁS para volver.");
        }
    };

    // ---- next video

    private Video nextVideo() {
        for (Video v : related) if (!played.contains(v.url)) return v;
        return null;
    }

    private void playNext() {
        Video next = nextVideo();
        if (next == null) {
            Toast.makeText(this, "No hay más vídeos relacionados", Toast.LENGTH_SHORT).show();
            return;
        }
        Toast.makeText(this, "Siguiente: " + next.title, Toast.LENGTH_SHORT).show();
        open(next);
    }

    // ---- quality

    private void chooseQuality() {
        TreeSet<Integer> heights = new TreeSet<>();
        for (Tracks.Group g : player.getCurrentTracks().getGroups()) {
            if (g.getType() != C.TRACK_TYPE_VIDEO) continue;
            for (int t = 0; t < g.length; t++) {
                int h = Math.min(g.getTrackFormat(t).height, g.getTrackFormat(t).width);
                if (g.isTrackSupported(t) && h > 0) heights.add(h);
            }
        }
        int[] offer = heights.isEmpty() ? Quality.COMMON
                : heights.descendingSet().stream().mapToInt(Integer::intValue).toArray();
        Quality.choose(this, offer, () -> {
            applyQuality();
            if (progressive && info != null) {
                long at = player.getCurrentPosition();
                MediaSource m = merged(info);
                if (m != null) { player.setMediaSource(m, at); player.prepare(); }
            }
        });
    }

    private void applyQuality() {
        int q = Store.maxQuality();
        TrackSelectionParameters.Builder b = player.getTrackSelectionParameters().buildUpon();
        if (q == 0) {
            b.clearVideoSizeConstraints().setViewportSizeToPhysicalDisplaySize(this, true);
        } else {
            // "Up to q": adaptive below it, above the screen's own size if asked.
            b.clearViewportSizeConstraints().setMinVideoSize(0, 0).setMaxVideoSize(Integer.MAX_VALUE, q);
        }
        player.setTrackSelectionParameters(b.build());
    }

    // ---- buttons and messages

    private void refreshButtons() {
        if (video == null) return;
        subscribe.setText(video.channelUrl != null && Store.subscribed(video.channelUrl) ? "✓ Suscrito" : "Suscribirse");
        later.setText(Store.inWatchLater(video.url) ? "✓ Ver más tarde" : "Ver más tarde");
    }

    private void toggleSubscription() {
        if (video == null || video.channelUrl == null) return;
        String avatar = info != null ? Text.thumb(info.getUploaderAvatars()) : null;
        boolean now = Store.toggleSubscription(Channel.of(video.channelUrl, video.channel, avatar));
        Toast.makeText(this, now ? "Suscrito a " + video.channel : "Suscripción cancelada", Toast.LENGTH_SHORT).show();
        refreshButtons();
    }

    private void say(String text) {
        message.setVisibility(text == null ? View.GONE : View.VISIBLE);
        message.setText(text);
    }

    private void save() {
        if (video == null || player == null || video.live || info == null) return;
        long d = player.getDuration();
        Store.position(video.url, player.getCurrentPosition(), d == C.TIME_UNSET ? video.duration * 1000 : d);
    }

    // ---- keys

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        if (e.getAction() == KeyEvent.ACTION_DOWN) {
            int k = e.getKeyCode();
            if (message.getVisibility() == View.VISIBLE && info != null
                    && (k == KeyEvent.KEYCODE_DPAD_CENTER || k == KeyEvent.KEYCODE_ENTER)) {
                long at = player.getCurrentPosition();
                say(null);
                player.setMediaSource(progressive ? merged(info) : hls(info), at);
                player.prepare();
                player.setPlayWhenReady(true);
                return true;
            }
            if (k == KeyEvent.KEYCODE_BACK && view.isControllerFullyVisible()) {
                view.hideController();
                return true;
            }
            if (k == KeyEvent.KEYCODE_MEDIA_NEXT) { playNext(); return true; }
            // The buttons above and the controls below are one screen: UP and DOWN cross between them.
            if (k == KeyEvent.KEYCODE_DPAD_UP && view.isControllerFullyVisible() && !top.hasFocus()
                    && view.findFocus() != null && isOnBottomRow(view.findFocus())) {
                view.showController();
                findViewById(R.id.channel).requestFocus();
                return true;
            }
            if (k == KeyEvent.KEYCODE_DPAD_DOWN && top.hasFocus()) {
                view.showController();
                View play = view.findViewById(androidx.media3.ui.R.id.exo_play_pause);
                if (play != null) play.requestFocus();
                return true;
            }
            // Moving around the buttons keeps the controls on screen.
            if (view.isControllerFullyVisible() && top.hasFocus()) view.showController();
        }
        return super.dispatchKeyEvent(e);
    }

    /** The play/pause row is the top of the controls: one more UP leaves them for the buttons. */
    private boolean isOnBottomRow(View focused) {
        int id = focused.getId();
        return id == androidx.media3.ui.R.id.exo_play_pause || id == androidx.media3.ui.R.id.exo_rew_with_amount
                || id == androidx.media3.ui.R.id.exo_ffwd_with_amount || id == androidx.media3.ui.R.id.exo_prev
                || id == androidx.media3.ui.R.id.exo_next;
    }

    // ---- lifecycle

    @Override
    protected void onPause() {
        super.onPause();
        save();
        player.pause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        refreshButtons();
    }

    @Override
    protected void onDestroy() {
        main.removeCallbacksAndMessages(null);
        generation++;
        player.release();
        super.onDestroy();
    }
}
