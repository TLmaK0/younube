package com.younube.tv;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;

/**
 * YouTube's own API as its TV web client speaks it. Signed in, every call carries the account's
 * token; signed out, the same pages answer anonymously (topics, channels, playlists).
 */
public final class Innertube {
    private Innertube() {}

    static JSONObject context() throws IOException, JSONException {
        Auth.Client c = Auth.client();
        JSONObject client = new JSONObject().put("clientName", "TVHTML5").put("clientVersion", c.version)
                .put("hl", "es").put("gl", "ES");
        return new JSONObject().put("context", new JSONObject().put("client", client));
    }

    /** POST youtubei/v1/{endpoint}; the body must start from {@link #context()}. */
    static JSONObject call(String endpoint, JSONObject body) throws IOException, JSONException {
        String token = Auth.token();
        Auth.Client c = Auth.client();
        String url = "https://www.youtube.com/youtubei/v1/" + endpoint + "?prettyPrint=false"
                + (c.key == null ? "" : "&key=" + c.key);
        JSONObject r = Auth.post(url, body, token);
        JSONObject error = r.optJSONObject("error");
        if (error != null) throw new IOException("YouTube: " + error.optInt("code") + " " + error.optString("message"));
        return r;
    }

    /** The text of {simpleText} or {runs:[{text}]}; null when there is none. */
    static String text(JSONObject t) {
        if (t == null) return null;
        if (t.has("simpleText")) return t.optString("simpleText");
        JSONArray runs = t.optJSONArray("runs");
        if (runs == null) return null;
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < runs.length(); i++) b.append(runs.optJSONObject(i).optString("text"));
        return b.toString();
    }

    /** The first object under {@code key}, depth first. */
    static JSONObject find(Object node, String key) {
        if (node instanceof JSONObject) {
            JSONObject o = (JSONObject) node;
            if (o.optJSONObject(key) != null) return o.optJSONObject(key);
            for (java.util.Iterator<String> it = o.keys(); it.hasNext(); ) {
                JSONObject f = find(o.opt(it.next()), key);
                if (f != null) return f;
            }
        } else if (node instanceof JSONArray) {
            JSONArray a = (JSONArray) node;
            for (int i = 0; i < a.length(); i++) {
                JSONObject f = find(a.opt(i), key);
                if (f != null) return f;
            }
        }
        return null;
    }

    /** Every object under {@code key}, depth first. */
    static void all(Object node, String key, java.util.List<JSONObject> out) {
        if (node instanceof JSONObject) {
            JSONObject o = (JSONObject) node;
            if (o.optJSONObject(key) != null) out.add(o.optJSONObject(key));
            for (java.util.Iterator<String> it = o.keys(); it.hasNext(); ) all(o.opt(it.next()), key, out);
        } else if (node instanceof JSONArray) {
            JSONArray a = (JSONArray) node;
            for (int i = 0; i < a.length(); i++) all(a.opt(i), key, out);
        }
    }

    static String url(String u) {
        return u == null ? null : u.startsWith("//") ? "https:" + u : u;
    }

    /** The picture closest to {@code height} px in {thumbnails:[…]}. */
    static String thumb(JSONObject holder, int height) {
        JSONArray a = holder == null ? null : holder.optJSONArray("thumbnails");
        if (a == null || a.length() == 0) return null;
        JSONObject best = a.optJSONObject(0);
        for (int i = 0; i < a.length(); i++) {
            JSONObject x = a.optJSONObject(i);
            if (Math.abs(x.optInt("height") - height) < Math.abs(best.optInt("height") - height)) best = x;
        }
        return url(best.optString("url"));
    }
}
