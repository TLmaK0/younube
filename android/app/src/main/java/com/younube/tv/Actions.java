package com.younube.tv;

import android.content.Context;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

/** Runs a command YouTube attached to a menu or a button: on the account, or as navigation. */
public final class Actions {
    private Actions() {}

    /** Runs {@code endpoint} (JSON); {@code done} gets true when it worked, on the main thread. */
    public static void run(Context c, String label, String endpoint, Bg.Ok<Boolean> done) {
        JSONObject e = Cards.parse(endpoint);
        if (e == null) return;
        if (navigate(c, e)) return;
        if (e.has("addToPlaylistEndpoint")) { addToPlaylist(c, e.optJSONObject("addToPlaylistEndpoint").optString("videoId")); return; }
        Bg.run(() -> { service(e); return true; }, ok -> {
            Toast.makeText(c, message(label), Toast.LENGTH_SHORT).show();
            if (done != null) done.on(true);
        }, err -> {
            Toast.makeText(c, "No se pudo: " + Text.error(err), Toast.LENGTH_LONG).show();
            if (done != null) done.on(false);
        });
    }

    /** Opens what a navigation command points at; false when it is not one. */
    static boolean navigate(Context c, JSONObject e) {
        JSONObject watch = e.optJSONObject("watchEndpoint");
        if (watch != null) {
            Video v = new Video();
            v.url = "https://www.youtube.com/watch?v=" + watch.optString("videoId");
            v.title = "";
            PlayerActivity.start(c, v);
            return true;
        }
        JSONObject browse = e.optJSONObject("browseEndpoint");
        if (browse != null) {
            String id = browse.optString("browseId");
            if (id.startsWith("UC")) ChannelActivity.start(c, "https://www.youtube.com/channel/" + id);
            else BrowseActivity.start(c, id, browse.optString("params", null), null);
            return true;
        }
        return false;
    }

    /** Account commands, synchronous. */
    static void service(JSONObject e) throws IOException, JSONException {
        JSONObject body = Innertube.context();
        if (e.has("playlistEditEndpoint")) {
            JSONObject p = e.optJSONObject("playlistEditEndpoint");
            body.put("playlistId", p.optString("playlistId")).put("actions", p.optJSONArray("actions"));
            if (p.has("params")) body.put("params", p.optString("params"));
            check(Innertube.call("browse/edit_playlist", body));
        } else if (e.has("likeEndpoint")) {
            JSONObject l = e.optJSONObject("likeEndpoint");
            body.put("target", l.optJSONObject("target"));
            String status = l.optString("status");
            Innertube.call(status.equals("LIKE") ? "like/like" : status.equals("DISLIKE") ? "like/dislike" : "like/removelike", body);
        } else if (e.has("feedbackEndpoint")) {
            body.put("feedbackTokens", new JSONArray().put(e.optJSONObject("feedbackEndpoint").optString("feedbackToken")));
            Innertube.call("feedback", body);
        } else if (e.has("subscribeEndpoint") || e.has("unsubscribeEndpoint")) {
            boolean sub = e.has("subscribeEndpoint");
            JSONObject s = e.optJSONObject(sub ? "subscribeEndpoint" : "unsubscribeEndpoint");
            body.put("channelIds", s.optJSONArray("channelIds"));
            if (s.has("params")) body.put("params", s.optString("params"));
            Innertube.call(sub ? "subscription/subscribe" : "subscription/unsubscribe", body);
        } else if (e.has("modifyChannelNotificationPreferenceEndpoint")) {
            body.put("params", e.optJSONObject("modifyChannelNotificationPreferenceEndpoint").optString("params"));
            Innertube.call("notification/modify_channel_preference", body);
        } else {
            throw new IOException("acción no disponible en YouNube");
        }
    }

    private static void check(JSONObject r) throws IOException {
        String status = r.optString("status", "STATUS_SUCCEEDED");
        if (!status.equals("STATUS_SUCCEEDED")) throw new IOException(status);
    }

    // ---- the commands the player and cards use directly

    public static String like(String videoId, String status) {
        try {
            return new JSONObject().put("likeEndpoint", new JSONObject().put("status", status)
                    .put("target", new JSONObject().put("videoId", videoId))).toString();
        } catch (JSONException e) {
            return null;
        }
    }

    public static String watchLater(String videoId, boolean add) {
        try {
            JSONObject action = add ? new JSONObject().put("addedVideoId", videoId).put("action", "ACTION_ADD_VIDEO")
                    : new JSONObject().put("removedVideoId", videoId).put("action", "ACTION_REMOVE_VIDEO_BY_VIDEO_ID");
            return new JSONObject().put("playlistEditEndpoint", new JSONObject().put("playlistId", "WL")
                    .put("actions", new JSONArray().put(action))).toString();
        } catch (JSONException e) {
            return null;
        }
    }

    // ---- add to playlist: the account's playlists, as YouTube lists them

    static void addToPlaylist(Context c, String videoId) {
        Bg.run(() -> {
            JSONObject r = Innertube.call("playlist/get_add_to_playlist",
                    Innertube.context().put("videoIds", new JSONArray().put(videoId)));
            List<JSONObject> options = new ArrayList<>();
            Innertube.all(r, "playlistAddToOptionRenderer", options);
            return options;
        }, options -> {
            if (options.isEmpty()) { Toast.makeText(c, "No tienes listas de reproducción", Toast.LENGTH_SHORT).show(); return; }
            List<String> labels = new ArrayList<>();
            List<Runnable> runs = new ArrayList<>();
            for (JSONObject o : options) {
                boolean in = "ALL".equals(o.optString("containsSelectedVideos"));
                String name = Innertube.text(o.optJSONObject("title"));
                labels.add((in ? "✓ " : "") + name);
                runs.add(() -> {
                    try {
                        JSONObject action = in ? new JSONObject().put("removedVideoId", videoId).put("action", "ACTION_REMOVE_VIDEO_BY_VIDEO_ID")
                                : new JSONObject().put("addedVideoId", videoId).put("action", "ACTION_ADD_VIDEO");
                        String ep = new JSONObject().put("playlistEditEndpoint", new JSONObject()
                                .put("playlistId", o.optString("playlistId")).put("actions", new JSONArray().put(action))).toString();
                        run(c, in ? "Quitado de " + name : "Guardado en " + name, ep, null);
                    } catch (JSONException ignored) { }
                });
            }
            Menus.show(c, "Guardar en…", labels, runs);
        }, e -> Toast.makeText(c, "No se pudo: " + Text.error(e), Toast.LENGTH_LONG).show());
    }

    /** What to say once a menu command worked: its label, turned into a confirmation. */
    static String message(String label) {
        if (label == null) return "Hecho";
        if (label.startsWith("Guardar para ver más tarde")) return "Guardado en Ver más tarde";
        if (label.startsWith("Quitar")) return "Quitado";
        return label;
    }
}
