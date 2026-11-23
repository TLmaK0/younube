package com.younube.tv;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.Html;
import android.view.KeyEvent;
import android.view.View;
import android.widget.Button;
import android.widget.ImageButton;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.annotation.OptIn;
import androidx.fragment.app.FragmentActivity;
import androidx.media3.common.C;
import androidx.media3.common.MediaItem;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.PlaybackParameters;
import androidx.media3.common.Player;
import androidx.media3.common.TrackSelectionOverride;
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
import androidx.media3.ui.TimeBar;

import com.bumptech.glide.Glide;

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
 * Plays one video straight from YouTube with YouTube's TV controls: title on top, progress and a
 * row of buttons below (channel, description, subscribe | previous, play, next | like, dislike,
 * save, subtitles, settings), related videos under them. One instance only, and it gives the TV's
 * single hardware decoder back whenever it leaves the screen (issue #65).
 */
@OptIn(markerClass = UnstableApi.class)
public class PlayerActivity extends FragmentActivity {
    public static void start(Context c, Video v) {
        Preview.stop();
        c.startActivity(new Intent(c, PlayerActivity.class).putExtra("video", v)
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP));
    }

    private static final long HIDE_AFTER = 5000;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Set<String> played = new HashSet<>();
    private final List<Video> back = new ArrayList<>();
    private ExoPlayer player;
    private PlayerView view;
    private View overlay, bottom, related;
    private TextView title, meta, message, position, durationText;
    private DefaultTimeBar bar;
    private ImageButton play, avatar, like, dislike, save;
    private Button subscribe;
    private OkHttpDataSource.Factory http;
    private SurfaceRows relatedRows;
    private Storyboard storyboard;
    private View scrub;

    private Video video;
    private StreamInfo info;
    private Watch watch;
    private Tracking tracking;
    private List<Video> relatedVideos = new ArrayList<>();
    private boolean progressive, savedLater;
    private long resumeAt = -1;
    private int generation;

    private final Runnable hide = this::hideOverlay;
    private final Runnable hideScrub = () -> scrub.setVisibility(View.GONE);
    private final Runnable tick = new Runnable() {
        @Override public void run() {
            updateProgress();
            main.postDelayed(this, 500);
        }
    };
    private final Runnable report = new Runnable() {
        @Override public void run() {
            save();
            if (tracking != null && player != null && player.isPlaying()) {
                tracking.watched(player.getCurrentPosition() / 1000.0, Math.max(0, player.getDuration()) / 1000.0, true);
            }
            main.postDelayed(this, 20_000);
        }
    };

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        setContentView(R.layout.activity_player);
        view = findViewById(R.id.player);
        overlay = findViewById(R.id.overlay);
        bottom = findViewById(R.id.bottom);
        related = findViewById(R.id.related);
        title = findViewById(R.id.title);
        meta = findViewById(R.id.meta);
        message = findViewById(R.id.message);
        position = findViewById(R.id.position);
        durationText = findViewById(R.id.duration);
        bar = findViewById(R.id.bar);
        play = findViewById(R.id.play);
        avatar = findViewById(R.id.avatar);
        like = findViewById(R.id.like);
        dislike = findViewById(R.id.dislike);
        save = findViewById(R.id.save);
        subscribe = findViewById(R.id.subscribe);
        http = new OkHttpDataSource.Factory(Http.CLIENT).setUserAgent(Http.USER_AGENT);
        view.setKeepScreenOn(true);

        scrub = findViewById(R.id.scrub);
        bar.setKeyTimeIncrement(10_000);
        bar.addListener(new TimeBar.OnScrubListener() {
            @Override public void onScrubStart(@NonNull TimeBar b, long p) { keepOverlay(); showScrub(p); }
            @Override public void onScrubMove(@NonNull TimeBar b, long p) { position.setText(Text.duration(p / 1000)); keepOverlay(); showScrub(p); }
            @Override public void onScrubStop(@NonNull TimeBar b, long p, boolean canceled) {
                if (!canceled && player != null) {
                    player.seekTo(p);
                    bar.setPosition(p); // the next press starts here, not where the last tick left the bar
                }
                main.removeCallbacks(hideScrub);
                main.postDelayed(hideScrub, 1200);
            }
        });
        play.setOnClickListener(v -> togglePlay());
        findViewById(R.id.next).setOnClickListener(v -> playNext());
        findViewById(R.id.prev).setOnClickListener(v -> playPrevious());
        avatar.setOnClickListener(v -> openChannel());
        findViewById(R.id.description).setOnClickListener(v -> description());
        subscribe.setOnClickListener(v -> toggleSubscription());
        like.setOnClickListener(v -> rate("LIKE"));
        dislike.setOnClickListener(v -> rate("DISLIKE"));
        save.setOnClickListener(v -> toggleSave());
        findViewById(R.id.cc).setOnClickListener(v -> subtitles());
        findViewById(R.id.settings).setOnClickListener(v -> settings());

        relatedRows = SurfaceRows.of(null, null, null);
        getSupportFragmentManager().beginTransaction().replace(R.id.related, relatedRows).commitNow();

        open((Video) getIntent().getSerializableExtra("video"));
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        Video v = (Video) intent.getSerializableExtra("video");
        if (v != null) {
            if (video != null) back.add(video);
            open(v);
        }
    }

    // ---- the player: created on screen, released off screen (the TV has one hardware decoder)

    private void createPlayer() {
        if (player != null) return;
        Preview.stop();
        player = new ExoPlayer.Builder(this).build();
        player.addListener(listener);
        view.setPlayer(player);
        applyQuality();
    }

    private void releasePlayer() {
        if (player == null) return;
        resumeAt = player.getCurrentPosition();
        player.release();
        player = null;
        view.setPlayer(null);
    }

    @Override
    protected void onStart() {
        super.onStart();
        createPlayer();
        if (info != null && player.getPlaybackState() == Player.STATE_IDLE) prepare(resumeAt);
        main.post(tick);
    }

    @Override
    protected void onStop() {
        save();
        if (tracking != null && player != null) tracking.watched(player.getCurrentPosition() / 1000.0, Math.max(0, player.getDuration()) / 1000.0, false);
        releasePlayer();
        main.removeCallbacks(tick);
        main.removeCallbacks(report);
        super.onStop();
    }

    // ---- loading a video

    private void open(Video v) {
        save();
        video = v;
        info = null;
        storyboard = null;
        watch = null;
        tracking = null;
        relatedVideos = new ArrayList<>();
        progressive = false;
        savedLater = false;
        resumeAt = -1;
        played.add(v.url);
        createPlayer();
        player.stop();
        title.setText(v.title);
        meta.setText(metaLine());
        refreshButtons();
        related.setVisibility(View.GONE);
        say("Cargando…");
        int gen = ++generation;
        Bg.run(() -> Yt.stream(v.url), i -> {
            if (gen != generation || isFinishing()) return;
            start(i);
        }, e -> {
            if (gen != generation) return;
            say("No se pudo abrir el vídeo.\n" + Text.error(e) + "\n\nPulsa ATRÁS para volver.");
        });
        if (Auth.signedIn() && v.id() != null) {
            Bg.run(() -> Watch.of(v.id()), w -> {
                if (gen != generation) return;
                watch = w;
                refreshButtons();
                showRelated();
            }, e -> { });
        }
    }

    private void start(StreamInfo i) {
        info = i;
        storyboard = Storyboard.of(i);
        if (storyboard == null && i.getStreamType() == StreamType.LIVE_STREAM && video.id() != null) loadLiveStoryboard(video.id());
        String thumb = video.thumb;
        int accountPercent = video.watchedPercent;
        video = Video.of(i);
        if (video.thumb == null) video.thumb = thumb;
        if (!Auth.signedIn()) relatedVideos = Yt.related(i);
        Store.watched(video);
        title.setText(video.title);
        meta.setText(metaLine());
        refreshButtons();
        if (!Auth.signedIn()) showRelated();

        boolean live = i.getStreamType() == StreamType.LIVE_STREAM;
        long at = live ? C.TIME_UNSET : Store.position(video.url);
        if (!live && at <= 0 && accountPercent > 0 && accountPercent < 95 && i.getDuration() > 0) {
            at = i.getDuration() * 1000L * accountPercent / 100;
        }
        prepare(at);
        say(null);
        showOverlay(false);
        main.removeCallbacks(report);
        main.postDelayed(report, 20_000);
        String id = video.id();
        long startedAt = Math.max(0, at);
        int gen = generation;
        if (id != null) Bg.run(() -> Tracking.start(id), t -> {
            if (gen != generation || t == null) return;
            tracking = t;
            t.started(startedAt / 1000.0);
        }, e -> { });
    }

    private void prepare(long at) {
        if (info == null || player == null) return;
        MediaSource source = !progressive && !info.getHlsUrl().isEmpty() ? hls(info) : merged(info);
        if (source == null) {
            say("Este vídeo no tiene ninguna versión que se pueda reproducir.");
            return;
        }
        if (at > 0) player.setMediaSource(source, at); else player.setMediaSource(source);
        player.prepare();
        player.setPlayWhenReady(true);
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
                if (Store.autoplay()) playNext(); else showOverlay(true);
            }
        }

        @Override
        public void onIsPlayingChanged(boolean playing) {
            play.setImageResource(playing ? R.drawable.ic_pause : R.drawable.ic_play);
            if (playing) scheduleHide();
        }

        @Override
        public void onPlayerError(@NonNull PlaybackException error) {
            if (info != null && !progressive) {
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

    // ---- overlay

    private void showOverlay(boolean focusPlay) {
        boolean wasVisible = overlay.getVisibility() == View.VISIBLE;
        overlay.setVisibility(View.VISIBLE);
        bottom.setVisibility(View.VISIBLE);
        related.setVisibility(View.GONE);
        findViewById(R.id.top).setVisibility(View.VISIBLE);
        if (focusPlay || !wasVisible) play.requestFocus();
        updateProgress();
        scheduleHide();
    }

    private void hideOverlay() {
        if (player == null || !player.isPlaying()) return;
        overlay.setVisibility(View.GONE);
        view.requestFocus();
    }

    private void keepOverlay() {
        scheduleHide();
    }

    private void scheduleHide() {
        main.removeCallbacks(hide);
        if (related.getVisibility() != View.VISIBLE) main.postDelayed(hide, HIDE_AFTER);
    }

    private void showRelatedRows() {
        if (relatedRows.getAdapter() == null || relatedRows.getAdapter().size() == 0) return;
        main.removeCallbacks(hide);
        bottom.setVisibility(View.GONE);
        findViewById(R.id.top).setVisibility(View.GONE);
        related.setVisibility(View.VISIBLE);
        related.requestFocus();
    }

    /** A live stream's storyboard comes from YouTube's player response; NewPipe does not read it. */
    private void loadLiveStoryboard(String id) {
        int gen = generation;
        Bg.run(() -> {
            org.json.JSONObject r = Innertube.call("player", Innertube.context().put("videoId", id));
            org.json.JSONObject live = Innertube.find(r.optJSONObject("storyboards"), "playerLiveStoryboardSpecRenderer");
            return live == null ? "" : live.optString("spec", "");
        }, spec -> {
            if (gen != generation || spec.isEmpty()) return;
            storyboard = Storyboard.live(spec, this::segmentAt);
        }, e -> { });
    }

    /** The HLS media sequence number of the segment that plays at {@code ms} of the live window. */
    private long segmentAt(long ms) {
        if (player == null || !(player.getCurrentManifest() instanceof androidx.media3.exoplayer.hls.HlsManifest)) return -1;
        androidx.media3.exoplayer.hls.playlist.HlsMediaPlaylist p =
                ((androidx.media3.exoplayer.hls.HlsManifest) player.getCurrentManifest()).mediaPlaylist;
        if (p.segments.isEmpty()) return -1;
        long us = ms * 1000;
        int i = 0;
        while (i + 1 < p.segments.size() && p.segments.get(i + 1).relativeStartTimeUs <= us) i++;
        return p.mediaSequence + i;
    }

    /** The frame at {@code ms} above the bar, where the scrubber is (issue #68). */
    private void showScrub(long ms) {
        main.removeCallbacks(hideScrub);
        if (storyboard == null || player == null || player.getDuration() <= 0) return;
        storyboard.show(findViewById(R.id.scrub_frame), ms);
        boolean live = info != null && info.getStreamType() == StreamType.LIVE_STREAM;
        ((TextView) findViewById(R.id.scrub_time)).setText(live
                ? "-" + Text.duration(Math.max(1, (player.getDuration() - ms) / 1000)) : Text.duration(ms / 1000));
        scrub.setVisibility(View.VISIBLE);
        int[] barAt = new int[2], overlayAt = new int[2];
        bar.getLocationInWindow(barAt);
        overlay.getLocationInWindow(overlayAt);
        int w = scrub.getWidth() > 0 ? scrub.getWidth() : Math.round(224 * getResources().getDisplayMetrics().density);
        float x = barAt[0] - overlayAt[0] + bar.getWidth() * (ms / (float) player.getDuration()) - w / 2f;
        scrub.setTranslationX(Math.max(0, Math.min(overlay.getWidth() - w, x)));
        int h = scrub.getHeight() > 0 ? scrub.getHeight() : Math.round(160 * getResources().getDisplayMetrics().density);
        int[] rowAt = new int[2];
        position.getLocationInWindow(rowAt); // above the times row, so it never covers them
        scrub.setY(rowAt[1] - overlayAt[1] - h - Math.round(6 * getResources().getDisplayMetrics().density));
    }

    private void updateProgress() {
        if (player == null) return;
        long d = player.getDuration();
        boolean live = info != null && info.getStreamType() == StreamType.LIVE_STREAM;
        bar.setDuration(d == C.TIME_UNSET ? 0 : d);
        bar.setPosition(player.getCurrentPosition());
        bar.setBufferedPosition(player.getBufferedPosition());
        position.setText(Text.duration(player.getCurrentPosition() / 1000));
        durationText.setText(live ? "EN DIRECTO" : d == C.TIME_UNSET ? "" : Text.duration(d / 1000));
    }

    private void togglePlay() {
        if (player == null) return;
        if (player.getPlaybackState() == Player.STATE_ENDED) player.seekTo(0);
        player.setPlayWhenReady(!player.getPlayWhenReady());
        scheduleHide();
    }

    private String metaLine() {
        StringBuilder b = new StringBuilder();
        if (video.channel != null) b.append(video.channel);
        String views = video.views >= 0 ? Text.views(video.views) : null;
        if (views != null && !views.isEmpty()) b.append(" • ").append(views);
        if (video.uploaded != null && video.views >= 0) b.append(" • ").append(video.uploaded);
        else if (video.uploaded != null && b.length() > 0) b.append(" • ").append(video.uploaded);
        return b.toString();
    }

    // ---- related and next

    private void showRelated() {
        Surface s = new Surface();
        if (watch != null && !watch.related.isEmpty()) {
            s.shelves.addAll(watch.related);
            relatedVideos = new ArrayList<>();
            for (Surface.Shelf shelf : watch.related) for (Object o : shelf.items) if (o instanceof Video) relatedVideos.add((Video) o);
        } else if (!relatedVideos.isEmpty()) {
            Surface.Shelf shelf = new Surface.Shelf();
            shelf.title = "Vídeos relacionados";
            shelf.items.addAll(relatedVideos);
            s.shelves.add(shelf);
        }
        if (!s.shelves.isEmpty()) relatedRows.show(s);
    }

    private Video nextVideo() {
        for (Video v : relatedVideos) if (!played.contains(v.url)) return v;
        return null;
    }

    private void playNext() {
        Video next = nextVideo();
        if (next == null) {
            Toast.makeText(this, "No hay más vídeos relacionados", Toast.LENGTH_SHORT).show();
            return;
        }
        back.add(video);
        open(next);
    }

    private void playPrevious() {
        if (player != null && player.getCurrentPosition() > 5000) { player.seekTo(0); return; }
        if (back.isEmpty()) return;
        open(back.remove(back.size() - 1));
    }

    // ---- buttons

    private void refreshButtons() {
        boolean signedIn = Auth.signedIn();
        like.setVisibility(signedIn ? View.VISIBLE : View.GONE);
        dislike.setVisibility(signedIn ? View.VISIBLE : View.GONE);
        String status = watch == null ? "INDIFFERENT" : watch.likeStatus;
        like.setActivated(status.equals("LIKE"));
        dislike.setActivated(status.equals("DISLIKE"));
        save.setActivated(signedIn ? savedLater : video != null && Store.inWatchLater(video.url));
        boolean subscribed = watch != null && watch.subscription != null ? watch.subscription.subscribed
                : video != null && video.channelUrl != null && Store.subscribed(video.channelUrl);
        subscribe.setText(subscribed ? "Suscrito" : "Suscribirse");
        subscribe.setActivated(subscribed);
        String picture = watch != null && watch.avatar != null ? watch.avatar
                : info != null ? Text.thumb(info.getUploaderAvatars()) : null;
        if (picture != null) Glide.with(this).load(picture).circleCrop().into(avatar);
        else avatar.setImageResource(R.drawable.ic_subscriptions);
    }

    private String channelUrl() {
        if (watch != null && watch.channelUrl != null) return watch.channelUrl;
        return video == null ? null : video.channelUrl;
    }

    private void openChannel() {
        String url = channelUrl();
        if (url != null) ChannelActivity.start(this, url);
    }

    private void toggleSubscription() {
        if (watch != null && watch.subscription != null) {
            Subscription s = watch.subscription;
            if (s.subscribed) {
                List<String> labels = new ArrayList<>();
                List<Runnable> runs = new ArrayList<>();
                for (MenuItem m : s.bell) {
                    labels.add("Notificaciones: " + m.label);
                    runs.add(() -> Actions.run(this, "Notificaciones: " + m.label, m.endpoint, null));
                }
                labels.add("Anular suscripción");
                runs.add(() -> Actions.run(this, "Suscripción cancelada", s.unsubscribe, ok -> {
                    if (ok) { s.subscribed = false; refreshButtons(); }
                }));
                Menus.show(this, watch.channel == null ? "Canal" : watch.channel, labels, runs);
                return;
            }
            String ep = s.subscribed ? s.unsubscribe : s.subscribe;
            if (ep == null) return;
            Actions.run(this, s.subscribed ? "Suscripción cancelada" : "Te has suscrito", ep, ok -> {
                if (ok) { s.subscribed = !s.subscribed; refreshButtons(); }
            });
            return;
        }
        String url = channelUrl();
        if (url == null) return;
        String picture = info != null ? Text.thumb(info.getUploaderAvatars()) : null;
        boolean now = Store.toggleSubscription(Channel.of(url, video.channel, picture));
        Toast.makeText(this, now ? "Suscrito a " + video.channel : "Suscripción cancelada", Toast.LENGTH_SHORT).show();
        refreshButtons();
    }

    private void rate(String status) {
        if (watch == null || video.id() == null) return;
        String target = watch.likeStatus.equals(status) ? "INDIFFERENT" : status;
        Actions.run(this, target.equals("LIKE") ? "Te gusta este vídeo" : target.equals("DISLIKE") ? "No te gusta este vídeo" : "Valoración quitada",
                Actions.like(video.id(), target), ok -> {
                    if (ok) { watch.likeStatus = target; refreshButtons(); }
                });
    }

    private void toggleSave() {
        if (video == null) return;
        if (Auth.signedIn() && video.id() != null) {
            boolean add = !savedLater;
            Actions.run(this, add ? "Guardado en Ver más tarde" : "Quitado de Ver más tarde", Actions.watchLater(video.id(), add), ok -> {
                if (ok) { savedLater = add; refreshButtons(); }
            });
        } else {
            boolean now = Store.toggleWatchLater(video);
            Toast.makeText(this, now ? "Guardado en Ver más tarde" : "Quitado de Ver más tarde", Toast.LENGTH_SHORT).show();
            refreshButtons();
        }
    }

    private void description() {
        if (info == null) return;
        String text = info.getDescription() == null ? "" : Html.fromHtml(info.getDescription().content(), Html.FROM_HTML_MODE_LEGACY).toString();
        new android.app.AlertDialog.Builder(this).setTitle(video.title)
                .setMessage(metaLine() + "\n\n" + (text.isEmpty() ? "Sin descripción" : text))
                .setPositiveButton("Cerrar", null).show();
    }

    private void subtitles() {
        if (player == null) return;
        List<String> labels = new ArrayList<>();
        List<Runnable> runs = new ArrayList<>();
        labels.add("Desactivados");
        runs.add(() -> player.setTrackSelectionParameters(player.getTrackSelectionParameters().buildUpon()
                .setTrackTypeDisabled(C.TRACK_TYPE_TEXT, true).build()));
        for (Tracks.Group g : player.getCurrentTracks().getGroups()) {
            if (g.getType() != C.TRACK_TYPE_TEXT) continue;
            for (int t = 0; t < g.length; t++) {
                String label = g.getTrackFormat(t).label != null ? g.getTrackFormat(t).label
                        : new java.util.Locale(String.valueOf(g.getTrackFormat(t).language)).getDisplayLanguage(new java.util.Locale("es"));
                int index = t;
                labels.add((g.isTrackSelected(t) ? "✓ " : "") + label);
                runs.add(() -> player.setTrackSelectionParameters(player.getTrackSelectionParameters().buildUpon()
                        .setTrackTypeDisabled(C.TRACK_TYPE_TEXT, false)
                        .setOverrideForType(new TrackSelectionOverride(g.getMediaTrackGroup(), index)).build()));
            }
        }
        if (labels.size() == 1) { Toast.makeText(this, "Este vídeo no tiene subtítulos", Toast.LENGTH_SHORT).show(); return; }
        Menus.show(this, "Subtítulos", labels, runs);
    }

    private void settings() {
        float speed = player == null ? 1f : player.getPlaybackParameters().speed;
        Menus.show(this, "Ajustes", List.of("Calidad: " + (Store.maxQuality() == 0 ? "automática" : Store.maxQuality() + "p"),
                "Velocidad: " + (speed == 1f ? "normal" : speed + "x")), List.of(this::chooseQuality, this::chooseSpeed));
    }

    private void chooseSpeed() {
        float[] speeds = {0.5f, 0.75f, 1f, 1.25f, 1.5f, 1.75f, 2f};
        List<String> labels = new ArrayList<>();
        List<Runnable> runs = new ArrayList<>();
        for (float s : speeds) {
            labels.add(s == 1f ? "Normal" : s + "x");
            runs.add(() -> { if (player != null) player.setPlaybackParameters(new PlaybackParameters(s)); });
        }
        Menus.show(this, "Velocidad", labels, runs);
    }

    private void chooseQuality() {
        if (player == null) return;
        TreeSet<Integer> heights = new TreeSet<>();
        for (Tracks.Group g : player.getCurrentTracks().getGroups()) {
            if (g.getType() != C.TRACK_TYPE_VIDEO) continue;
            for (int t = 0; t < g.length; t++) {
                int h = Math.min(g.getTrackFormat(t).height, g.getTrackFormat(t).width);
                if (g.isTrackSupported(t) && h > 0) heights.add(h);
            }
        }
        int[] offer = heights.isEmpty() ? Quality.COMMON : heights.descendingSet().stream().mapToInt(Integer::intValue).toArray();
        Quality.choose(this, offer, () -> {
            applyQuality();
            if (progressive && info != null && player != null) {
                long at = player.getCurrentPosition();
                MediaSource m = merged(info);
                if (m != null) { player.setMediaSource(m, at); player.prepare(); }
            }
        });
    }

    private void applyQuality() {
        if (player == null) return;
        int q = Store.maxQuality();
        TrackSelectionParameters.Builder b = player.getTrackSelectionParameters().buildUpon();
        if (q == 0) b.clearVideoSizeConstraints().setViewportSizeToPhysicalDisplaySize(this, true);
        else b.clearViewportSizeConstraints().setMinVideoSize(0, 0).setMaxVideoSize(Integer.MAX_VALUE, q);
        player.setTrackSelectionParameters(b.build());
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

    // ---- keys, as on YouTube's TV app

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        if (e.getAction() != KeyEvent.ACTION_DOWN) return super.dispatchKeyEvent(e);
        int k = e.getKeyCode();
        boolean visible = overlay.getVisibility() == View.VISIBLE;
        boolean relatedOn = related.getVisibility() == View.VISIBLE;
        switch (k) {
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE: togglePlay(); showOverlay(false); return true;
            case KeyEvent.KEYCODE_MEDIA_PLAY: if (player != null) player.play(); return true;
            case KeyEvent.KEYCODE_MEDIA_PAUSE: if (player != null) player.pause(); showOverlay(false); return true;
            case KeyEvent.KEYCODE_MEDIA_NEXT: playNext(); return true;
            case KeyEvent.KEYCODE_MEDIA_PREVIOUS: playPrevious(); return true;
            case KeyEvent.KEYCODE_MEDIA_FAST_FORWARD: seek(step(e)); return true;
            case KeyEvent.KEYCODE_MEDIA_REWIND: seek(-step(e)); return true;
            default: break;
        }
        if (message.getVisibility() == View.VISIBLE && info != null
                && (k == KeyEvent.KEYCODE_DPAD_CENTER || k == KeyEvent.KEYCODE_ENTER)) {
            say(null);
            prepare(player == null ? 0 : player.getCurrentPosition());
            return true;
        }
        if (k == KeyEvent.KEYCODE_BACK) {
            if (relatedOn) { showOverlay(true); return true; }
            if (visible && player != null && player.isPlaying()) { overlay.setVisibility(View.GONE); return true; }
            return super.dispatchKeyEvent(e);
        }
        if (!visible) {
            if (k == KeyEvent.KEYCODE_DPAD_LEFT || k == KeyEvent.KEYCODE_DPAD_RIGHT) {
                seek(k == KeyEvent.KEYCODE_DPAD_RIGHT ? step(e) : -step(e));
                return true;
            }
            if (k == KeyEvent.KEYCODE_DPAD_CENTER || k == KeyEvent.KEYCODE_ENTER || k == KeyEvent.KEYCODE_DPAD_UP
                    || k == KeyEvent.KEYCODE_DPAD_DOWN) {
                showOverlay(true);
                return true;
            }
        }
        if (visible && !relatedOn && k == KeyEvent.KEYCODE_DPAD_DOWN) {
            View f = getCurrentFocus();
            if (f != null && f.getParent() == findViewById(R.id.controls)) { showRelatedRows(); return true; }
        }
        if (relatedOn && k == KeyEvent.KEYCODE_DPAD_UP && relatedRows.getSelectedPosition() <= 0) {
            showOverlay(true);
            return true;
        }
        if (getCurrentFocus() == bar && (k == KeyEvent.KEYCODE_DPAD_LEFT || k == KeyEvent.KEYCODE_DPAD_RIGHT)) {
            bar.setKeyTimeIncrement(step(e));
        }
        scheduleHide();
        return super.dispatchKeyEvent(e);
    }

    /** When the previous LEFT/RIGHT (or rewind/fast-forward) event of a held key arrived. */
    private long lastSeekKey;

    /**
     * How far one LEFT/RIGHT moves: the longer the key is held, the faster it goes (issue #70).
     * A tap moves 10 s. Held, the bar runs at 2 min per second of holding after 1 s, 5 min after 2 s,
     * 10 min after 3 s and, from 4 s on, an eighth of the video (or of the live window) per second.
     * The speed is per second, not per step, so it is the same whatever the remote's key repeat rate;
     * a step is never under 10 s. Releasing the key starts again at 10 s.
     */
    private long step(KeyEvent e) {
        long now = e.getEventTime();
        long dt = e.getRepeatCount() == 0 ? 0 : Math.min(500, now - lastSeekKey);
        lastSeekKey = now;
        long held = now - e.getDownTime();
        long perSecond;
        if (e.getRepeatCount() == 0 || held < 1000) perSecond = 0;
        else if (held < 2000) perSecond = 120_000;
        else if (held < 3000) perSecond = 300_000;
        else {
            long d = player == null ? C.TIME_UNSET : player.getDuration();
            perSecond = held < 4000 || d == C.TIME_UNSET ? 600_000 : Math.max(600_000, d / 8);
        }
        return Math.max(10_000, perSecond * dt / 1000);
    }

    private void seek(long by) {
        if (player == null) return;
        long d = player.getDuration();
        long to = Math.max(0, player.getCurrentPosition() + by);
        if (d != C.TIME_UNSET) to = Math.min(to, d - 1000);
        player.seekTo(to);
        bar.setPosition(to);
        showOverlay(false);
        bar.requestFocus();
        showScrub(to);
        main.removeCallbacks(hideScrub);
        main.postDelayed(hideScrub, 1500);
    }

    @Override
    protected void onDestroy() {
        main.removeCallbacksAndMessages(null);
        generation++;
        releasePlayer();
        super.onDestroy();
    }
}
