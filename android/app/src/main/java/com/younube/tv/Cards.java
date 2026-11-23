package com.younube.tv;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/** A tile of YouTube's TV client becomes a card: a video, a channel or a page (playlist, history…). */
public final class Cards {
    private Cards() {}

    static void tiles(JSONArray items, List<Object> out) {
        if (items == null) return;
        for (int i = 0; i < items.length(); i++) {
            JSONObject tile = items.optJSONObject(i).optJSONObject("tileRenderer");
            if (tile == null) continue; // adSlotRenderer and anything that is not a card
            Object card = card(tile);
            if (card != null) out.add(card);
        }
    }

    static Object card(JSONObject tile) {
        String type = tile.optString("contentType");
        JSONObject meta = Innertube.find(tile.optJSONObject("metadata"), "tileMetadataRenderer");
        JSONObject header = Innertube.find(tile.optJSONObject("header"), "tileHeaderRenderer");
        if (meta == null && header != null) meta = Innertube.find(header.optJSONArray("thumbnailOverlays"), "tileMetadataRenderer");
        String title = meta == null ? null : Innertube.text(meta.optJSONObject("title"));
        List<String> lines = lines(meta);
        String thumb = header == null ? null : Innertube.thumb(header.optJSONObject("thumbnail"), 360);
        ArrayList<MenuItem> menu = menu(tile.optJSONObject("onLongPressCommand"));
        JSONObject select = tile.optJSONObject("onSelectCommand");
        JSONObject watch = Innertube.find(select, "watchEndpoint");
        JSONObject reel = Innertube.find(select, "reelWatchEndpoint");
        JSONObject browse = Innertube.find(select, "browseEndpoint");

        boolean toChannel = browse != null && browse.optString("browseId").startsWith("UC");
        if (watch == null && (toChannel || (browse == null && type.equals("TILE_CONTENT_TYPE_CHANNEL")))) {
            String id = browse != null ? browse.optString("browseId") : tile.optString("contentId");
            Channel c = Channel.of("https://www.youtube.com/channel/" + id, title, thumb);
            c.detail = lines.isEmpty() ? null : lines.get(0);
            return c;
        }
        String videoId = watch != null ? watch.optString("videoId", null) : reel != null ? reel.optString("videoId", null) : null;
        if (videoId == null && (type.equals("TILE_CONTENT_TYPE_VIDEO") || type.equals("TILE_CONTENT_TYPE_SHORTS"))) {
            videoId = tile.optString("contentId", null);
        }
        if (videoId == null && browse != null) {
            Playlist p = new Playlist();
            p.browseId = browse.optString("browseId");
            p.params = browse.optString("params", null);
            p.title = title;
            p.thumb = thumb;
            p.detail = String.join(" · ", lines);
            p.menu = menu;
            p.gradient = gradient(header == null ? null : header.optString("backgroundGradient", null));
            return p;
        }
        if (videoId == null) return null;
        Video v = new Video();
        v.url = "https://www.youtube.com/watch?v=" + videoId;
        v.title = title;
        v.thumb = thumb;
        v.views = -1;
        v.menu = menu;
        if (!lines.isEmpty()) v.channel = lines.get(0);
        if (lines.size() > 1) v.uploaded = lines.get(1);
        badges(meta, v);
        overlays(header, v);
        for (MenuItem m : menu) {
            JSONObject b = parse(m.endpoint);
            JSONObject be = b == null ? null : Innertube.find(b, "browseEndpoint");
            if (be != null && be.optString("browseId").startsWith("UC")) v.channelUrl = "https://www.youtube.com/channel/" + be.optString("browseId");
        }
        v.isShort = reel != null || type.equals("TILE_CONTENT_TYPE_SHORTS");
        if (v.isShort && v.uploaded == null) v.uploaded = null;
        return v;
    }

    /** The two colours of "linear-gradient(270deg, #7B3EDB 0%, #36008C 100%)", or null. */
    static int[] gradient(String css) {
        if (css == null) return null;
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("#([0-9A-Fa-f]{6})").matcher(css);
        List<Integer> colors = new ArrayList<>();
        while (m.find()) colors.add(0xFF000000 | Integer.parseInt(m.group(1), 16));
        return colors.size() < 2 ? null : new int[]{colors.get(0), colors.get(1)};
    }

    static ArrayList<MenuItem> menu(JSONObject command) {
        ArrayList<MenuItem> out = new ArrayList<>();
        if (command == null) return out;
        List<JSONObject> items = new ArrayList<>();
        JSONObject menu = Innertube.find(command, "menuRenderer");
        JSONArray list = menu == null ? null : menu.optJSONArray("items");
        if (list != null) {
            for (int i = 0; i < list.length(); i++) {
                JSONObject entry = list.optJSONObject(i);
                JSONObject it = entry.optJSONObject("menuServiceItemRenderer");
                if (it == null) it = entry.optJSONObject("menuNavigationItemRenderer");
                if (it != null) items.add(it);
            }
        } else {
            Innertube.all(command, "menuServiceItemRenderer", items);
            Innertube.all(command, "menuNavigationItemRenderer", items);
        }
        for (JSONObject it : items) {
            String label = Innertube.text(it.optJSONObject("text"));
            JSONObject ep = it.optJSONObject("serviceEndpoint");
            if (ep == null) ep = it.optJSONObject("navigationEndpoint");
            if (label == null || ep == null) continue;
            out.add(new MenuItem(label, ep.toString()));
        }
        return out;
    }

    private static List<String> lines(JSONObject meta) {
        List<String> out = new ArrayList<>();
        JSONArray lines = meta == null ? null : meta.optJSONArray("lines");
        if (lines == null) return out;
        for (int i = 0; i < lines.length(); i++) {
            JSONObject line = lines.optJSONObject(i).optJSONObject("lineRenderer");
            JSONArray items = line == null ? null : line.optJSONArray("items");
            if (items == null) continue;
            StringBuilder b = new StringBuilder();
            for (int j = 0; j < items.length(); j++) {
                JSONObject it = items.optJSONObject(j).optJSONObject("lineItemRenderer");
                if (it == null || it.has("badge")) continue;
                String t = Innertube.text(it.optJSONObject("text"));
                if (t == null || t.isEmpty()) continue;
                if (b.length() > 0) b.append(' ');
                b.append(t);
            }
            if (b.length() > 0) out.add(b.toString().replace(' ', ' '));
        }
        return out;
    }

    /** "Nuevo", "4K"… the small grey boxes before the views. */
    private static void badges(JSONObject meta, Video v) {
        List<JSONObject> badges = new ArrayList<>();
        Innertube.all(meta, "metadataBadgeRenderer", badges);
        StringBuilder b = new StringBuilder();
        for (JSONObject badge : badges) {
            String label = badge.optString("label", null);
            if (label != null && !label.isEmpty()) b.append(b.length() == 0 ? "" : "\u0000").append(label);
        }
        if (b.length() > 0) v.badges = b.toString();
    }

    private static void overlays(JSONObject header, Video v) {
        JSONArray o = header == null ? null : header.optJSONArray("thumbnailOverlays");
        if (o == null) return;
        for (int i = 0; i < o.length(); i++) {
            JSONObject time = o.optJSONObject(i).optJSONObject("thumbnailOverlayTimeStatusRenderer");
            if (time != null) {
                String t = Innertube.text(time.optJSONObject("text"));
                if ("LIVE".equals(time.optString("style")) || (t != null && t.toUpperCase().contains("DIRECTO"))) v.live = true;
                else if (t != null) v.duration = seconds(t);
            }
            JSONObject resume = o.optJSONObject(i).optJSONObject("thumbnailOverlayResumePlaybackRenderer");
            if (resume != null) v.watchedPercent = resume.optInt("percentDurationWatched");
        }
    }

    static long seconds(String t) {
        long s = 0;
        for (String part : t.trim().split(":")) {
            try { s = s * 60 + Long.parseLong(part.trim()); } catch (NumberFormatException e) { return 0; }
        }
        return s;
    }

    static JSONObject parse(String json) {
        try {
            return json == null ? null : new JSONObject(json);
        } catch (org.json.JSONException e) {
            return null;
        }
    }
}
