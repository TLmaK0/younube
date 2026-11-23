package com.younube.tv;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * Everything the household keeps, on the TV itself: subscriptions, history (with where each video
 * was left), watch later and the preferred quality. No account, nothing leaves the TV.
 */
public final class Store {
    private static final int HISTORY_MAX = 300;
    private static SharedPreferences prefs;

    private Store() {}

    static void init(Context c) {
        prefs = c.getSharedPreferences("library", Context.MODE_PRIVATE);
    }

    // ---- subscriptions

    public static List<Channel> subscriptions() {
        List<Channel> out = new ArrayList<>();
        JSONArray a = array("subscriptions");
        for (int i = 0; i < a.length(); i++) out.add(Channel.from(a.optJSONObject(i)));
        return out;
    }

    public static boolean subscribed(String url) {
        for (Channel c : subscriptions()) if (c.url.equals(url)) return true;
        return false;
    }

    /** Subscribes or unsubscribes; answers whether it is now subscribed. */
    public static boolean toggleSubscription(Channel c) {
        List<Channel> list = subscriptions();
        boolean removed = list.removeIf(x -> x.url.equals(c.url));
        if (!removed) list.add(0, c);
        JSONArray a = new JSONArray();
        try {
            for (Channel x : list) a.put(x.json());
        } catch (JSONException ignored) { }
        save("subscriptions", a);
        return !removed;
    }

    // ---- history and positions

    public static List<Video> history() { return videos("history"); }

    public static void watched(Video v) {
        List<Video> list = history();
        list.removeIf(x -> x.url.equals(v.url));
        list.add(0, v);
        while (list.size() > HISTORY_MAX) list.remove(list.size() - 1);
        saveVideos("history", list);
    }

    public static void forget(Video v) {
        List<Video> list = history();
        list.removeIf(x -> x.url.equals(v.url));
        saveVideos("history", list);
    }

    public static void clearHistory() {
        prefs.edit().remove("history").remove("positions").apply();
    }

    /** Milliseconds where the video was left; 0 when never watched or watched to the end. */
    public static long position(String url) {
        return positions().optLong(url, 0);
    }

    public static void position(String url, long ms, long durationMs) {
        JSONObject p = positions();
        try {
            boolean finished = durationMs > 0 && ms > durationMs - 15_000;
            if (finished || ms < 5_000) p.remove(url); else p.put(url, ms);
            if (durationMs > 0) p.put(url + "#d", durationMs);
        } catch (JSONException ignored) { }
        prefs.edit().putString("positions", p.toString()).apply();
    }

    /** Fraction (0..1) of the video already seen, for the "continue watching" row. */
    public static float progress(String url) {
        JSONObject p = positions();
        long d = p.optLong(url + "#d", 0);
        return d <= 0 ? 0 : Math.min(1f, p.optLong(url, 0) / (float) d);
    }

    public static List<Video> continueWatching() {
        List<Video> out = new ArrayList<>();
        for (Video v : history()) if (position(v.url) > 0 && !v.live) out.add(v);
        return out;
    }

    // ---- watch later

    public static List<Video> watchLater() { return videos("later"); }

    public static boolean inWatchLater(String url) {
        for (Video v : watchLater()) if (v.url.equals(url)) return true;
        return false;
    }

    /** Adds or removes; answers whether it is now in the list. */
    public static boolean toggleWatchLater(Video v) {
        List<Video> list = watchLater();
        boolean removed = list.removeIf(x -> x.url.equals(v.url));
        if (!removed) list.add(0, v);
        saveVideos("later", list);
        return !removed;
    }

    // ---- settings

    /** Highest video height to play; 0 means automatic (the screen's own size). */
    public static int maxQuality() { return prefs.getInt("quality", 0); }

    public static void maxQuality(int height) { prefs.edit().putInt("quality", height).apply(); }

    public static boolean previews() { return prefs.getBoolean("previews", true); }

    public static void previews(boolean on) { prefs.edit().putBoolean("previews", on).apply(); }

    public static boolean autoplay() { return prefs.getBoolean("autoplay", true); }

    public static void autoplay(boolean on) { prefs.edit().putBoolean("autoplay", on).apply(); }

    // ---- plumbing

    private static JSONObject positions() {
        try {
            return new JSONObject(prefs.getString("positions", "{}"));
        } catch (JSONException e) {
            return new JSONObject();
        }
    }

    private static JSONArray array(String key) {
        try {
            return new JSONArray(prefs.getString(key, "[]"));
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    private static List<Video> videos(String key) {
        List<Video> out = new ArrayList<>();
        JSONArray a = array(key);
        for (int i = 0; i < a.length(); i++) out.add(Video.from(a.optJSONObject(i)));
        return out;
    }

    private static void saveVideos(String key, List<Video> list) {
        JSONArray a = new JSONArray();
        try {
            for (Video v : list) a.put(v.json());
        } catch (JSONException ignored) { }
        save(key, a);
    }

    private static void save(String key, JSONArray a) {
        prefs.edit().putString(key, a.toString()).apply();
    }
}
