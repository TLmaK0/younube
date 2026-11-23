package com.younube.tv;

import org.json.JSONObject;

import java.security.SecureRandom;

import okhttp3.Request;
import okhttp3.Response;

/**
 * Tells the account what was watched, the way YouTube's TV client does (issue #56): the playback
 * ping when a video starts and watch-time pings while it plays, so it shows in Historial and in
 * "Seguir viendo". Only signed in; failures are silent, playback never depends on them.
 */
public final class Tracking {
    private static final String CPN_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    private final String cpn;
    private String playbackUrl, watchtimeUrl;
    private double lastSeconds;

    private Tracking() {
        SecureRandom r = new SecureRandom();
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < 16; i++) b.append(CPN_CHARS.charAt(r.nextInt(CPN_CHARS.length())));
        cpn = b.toString();
    }

    /** Asks YouTube for the video's tracking addresses; null when signed out or when it fails. */
    static Tracking start(String videoId) {
        if (!Auth.signedIn()) return null;
        try {
            JSONObject r = Innertube.call("player", Innertube.context().put("videoId", videoId)
                    .put("cpn", "").put("racyCheckOk", true).put("contentCheckOk", true));
            JSONObject pt = r.optJSONObject("playbackTracking");
            if (pt == null) return null;
            Tracking t = new Tracking();
            t.playbackUrl = url(pt.optJSONObject("videostatsPlaybackUrl"));
            t.watchtimeUrl = url(pt.optJSONObject("videostatsWatchtimeUrl"));
            return t;
        } catch (Exception e) {
            return null;
        }
    }

    /** The video started at {@code seconds}. */
    void started(double seconds) {
        lastSeconds = seconds;
        ping(playbackUrl, "&ver=2&cpn=" + cpn + "&fs=0&rtn=0&rt=0&cmt=" + fmt(seconds));
    }

    /** It played from the last report until {@code seconds} of {@code length}. */
    void watched(double seconds, double length, boolean playing) {
        if (seconds <= lastSeconds && playing) return;
        String q = "&ver=2&cpn=" + cpn + "&cmt=" + fmt(seconds) + "&st=" + fmt(lastSeconds) + "&et=" + fmt(seconds)
                + "&len=" + fmt(length) + "&state=" + (playing ? "playing" : "paused") + "&final=" + (playing ? 0 : 1);
        lastSeconds = seconds;
        ping(watchtimeUrl, q);
    }

    private static String fmt(double s) {
        return String.format(java.util.Locale.ROOT, "%.3f", s);
    }

    private static void ping(String base, String query) {
        if (base == null) return;
        Bg.POOL.execute(() -> {
            try {
                String token = Auth.token();
                Request.Builder b = new Request.Builder().url(base + query).header("User-Agent", Auth.TV_AGENT);
                if (token != null) b.header("Authorization", "Bearer " + token);
                try (Response ignored = Http.CLIENT.newCall(b.build()).execute()) { /* fire and forget */ }
            } catch (Exception ignored) { }
        });
    }

    private static String url(JSONObject holder) {
        return holder == null ? null : holder.optString("baseUrl", null);
    }
}
