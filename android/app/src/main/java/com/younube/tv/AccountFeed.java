package com.younube.tv;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

/**
 * The signed-in account's own pages, as YouTube's TV client receives them (issue #56): the home
 * shelves (Recomendados, Canales que más ves, Subidas recientes, then the topics), each one able
 * to load more. Ad slots are dropped; playlists open on their first video.
 */
public final class AccountFeed {
    private AccountFeed() {}

    public static final class Shelf {
        public String title;
        public final List<Object> items = new ArrayList<>();
        public String more; // continuation of this row, null at its end
    }

    public static final class Page {
        public final List<Shelf> shelves = new ArrayList<>();
        public String next; // continuation of the page, null at its end
    }

    /** First page of a browse id: FEwhat_to_watch (home), FEsubscriptions, FEhistory… */
    public static Page browse(String browseId) throws IOException, JSONException {
        JSONObject r = Innertube.call("browse", Innertube.context().put("browseId", browseId));
        JSONObject list = find(r.optJSONObject("contents"), "sectionListRenderer");
        if (list == null) throw new IOException("YouTube cambió la portada: no hay secciones");
        return page(list.optJSONArray("contents"), list.optJSONArray("continuations"));
    }

    public static Page nextPage(String continuation) throws IOException, JSONException {
        JSONObject r = Innertube.call("browse", Innertube.context().put("continuation", continuation));
        JSONObject c = r.optJSONObject("continuationContents");
        JSONObject list = c == null ? null : c.optJSONObject("sectionListContinuation");
        if (list == null) return new Page();
        return page(list.optJSONArray("contents"), list.optJSONArray("continuations"));
    }

    /** More cards for one row. */
    public static Shelf moreOfShelf(String continuation) throws IOException, JSONException {
        JSONObject r = Innertube.call("browse", Innertube.context().put("continuation", continuation));
        JSONObject c = r.optJSONObject("continuationContents");
        JSONObject list = c == null ? null : c.optJSONObject("horizontalListContinuation");
        Shelf s = new Shelf();
        if (list == null) return s;
        tiles(list.optJSONArray("items"), s.items);
        s.more = continuation(list.optJSONArray("continuations"));
        return s;
    }

    // ---- parsing

    private static Page page(JSONArray sections, JSONArray continuations) {
        Page p = new Page();
        p.next = continuation(continuations);
        if (sections == null) return p;
        for (int i = 0; i < sections.length(); i++) {
            JSONObject shelf = sections.optJSONObject(i).optJSONObject("shelfRenderer");
            if (shelf == null) continue; // promo shelves, buttons
            JSONObject list = shelf.optJSONObject("content") == null ? null
                    : shelf.optJSONObject("content").optJSONObject("horizontalListRenderer");
            if (list == null) continue;
            Shelf s = new Shelf();
            s.title = shelfTitle(shelf);
            tiles(list.optJSONArray("items"), s.items);
            s.more = continuation(list.optJSONArray("continuations"));
            if (!s.items.isEmpty()) p.shelves.add(s);
        }
        return p;
    }

    private static String shelfTitle(JSONObject shelf) {
        JSONObject h = shelf.optJSONObject("headerRenderer");
        JSONObject header = h == null ? null : h.optJSONObject("shelfHeaderRenderer");
        if (header == null) return "";
        String t = Innertube.text(header.optJSONObject("title"));
        if (t != null) return t;
        JSONObject lockup = header.optJSONObject("avatarLockup");
        JSONObject r = lockup == null ? null : lockup.optJSONObject("avatarLockupRenderer");
        t = r == null ? null : Innertube.text(r.optJSONObject("title"));
        return t == null ? "" : t;
    }

    private static void tiles(JSONArray items, List<Object> out) {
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
        JSONObject meta = tile.optJSONObject("metadata") == null ? null
                : tile.optJSONObject("metadata").optJSONObject("tileMetadataRenderer");
        JSONObject header = tile.optJSONObject("header") == null ? null
                : tile.optJSONObject("header").optJSONObject("tileHeaderRenderer");
        String title = meta == null ? null : Innertube.text(meta.optJSONObject("title"));
        List<String> lines = lines(meta);
        String thumb = thumb(header);
        if (type.equals("TILE_CONTENT_TYPE_CHANNEL")) {
            Channel c = Channel.of("https://www.youtube.com/channel/" + tile.optString("contentId"), title, thumb);
            c.detail = lines.isEmpty() ? null : lines.get(0);
            return c;
        }
        String videoId = videoId(tile);
        if (videoId == null) return null;
        Video v = new Video();
        v.url = "https://www.youtube.com/watch?v=" + videoId;
        v.title = title;
        v.thumb = thumb;
        v.views = -1;
        if (!lines.isEmpty()) v.channel = lines.get(0);
        if (lines.size() > 1) v.uploaded = lines.get(1);
        overlays(header, v);
        if (type.equals("TILE_CONTENT_TYPE_PLAYLIST") && v.uploaded == null) v.uploaded = "Lista";
        return v;
    }

    /** The video a tile opens: its own id, or the first video of a playlist or mix. */
    private static String videoId(JSONObject tile) {
        JSONObject cmd = tile.optJSONObject("onSelectCommand");
        JSONObject watch = cmd == null ? null : find(cmd, "watchEndpoint");
        if (watch != null && watch.has("videoId")) return watch.optString("videoId");
        String type = tile.optString("contentType");
        if (type.equals("TILE_CONTENT_TYPE_VIDEO") || type.equals("TILE_CONTENT_TYPE_SHORTS")) {
            String id = tile.optString("contentId");
            return id.isEmpty() ? null : id;
        }
        return null;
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
                String t = it == null ? null : Innertube.text(it.optJSONObject("text"));
                if (t == null || t.isEmpty()) continue;
                if (b.length() > 0) b.append(t.equals("•") ? " " : " ");
                b.append(t);
            }
            if (b.length() > 0) out.add(b.toString().replace(' ', ' '));
        }
        return out;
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

    private static String thumb(JSONObject header) {
        JSONObject t = header == null ? null : header.optJSONObject("thumbnail");
        JSONArray a = t == null ? null : t.optJSONArray("thumbnails");
        if (a == null || a.length() == 0) return null;
        JSONObject best = a.optJSONObject(0);
        for (int i = 0; i < a.length(); i++) {
            JSONObject x = a.optJSONObject(i);
            if (Math.abs(x.optInt("height") - 360) < Math.abs(best.optInt("height") - 360)) best = x;
        }
        String url = best.optString("url");
        return url.startsWith("//") ? "https:" + url : url;
    }

    private static String continuation(JSONArray continuations) {
        if (continuations == null || continuations.length() == 0) return null;
        JSONObject c = continuations.optJSONObject(0);
        JSONObject next = c.optJSONObject("nextContinuationData");
        if (next == null) next = c.optJSONObject("reloadContinuationData");
        return next == null ? null : next.optString("continuation", null);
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
}
