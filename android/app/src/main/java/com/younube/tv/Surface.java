package com.younube.tv;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

/**
 * Any page of YouTube's TV client, read the same way: rows of cards (shelves), a grid (history,
 * watch later, playlists), the channel list of Suscripciones (tabs) and a channel's header. Ad
 * slots never become cards. Everything blocks: call it through {@link Bg}.
 */
public final class Surface {
    public static final class Shelf {
        public String title = "";
        public final List<Object> items = new ArrayList<>();
        public String more;      // continuation of this row, null at its end
        public boolean grid;     // a grid: shown as rows of cards, more loads below
    }

    public static final class Tab {
        public String title, thumb, continuation, browseId, params;
        public boolean fresh;    // has new videos (the blue dot)
        public boolean all;      // the "Todo" entry
    }

    public static final class Header {
        public String title, avatar, banner, detail, channelId, playVideoId, playLabel;
        public Subscription subscription;
    }

    public String title;
    public Header header;
    public final List<Shelf> shelves = new ArrayList<>();
    public final List<Tab> tabs = new ArrayList<>();
    public String next;          // continuation of the page

    // ---- loading

    public static Surface browse(String browseId) throws IOException, JSONException {
        return browse(browseId, null);
    }

    public static Surface browse(String browseId, String params) throws IOException, JSONException {
        JSONObject body = Innertube.context().put("browseId", browseId);
        if (params != null) body.put("params", params);
        return parse(Innertube.call("browse", body));
    }

    public static Surface more(String continuation) throws IOException, JSONException {
        return parse(Innertube.call("browse", Innertube.context().put("continuation", continuation)));
    }

    /** More cards for a row or a grid. */
    public static Shelf moreOf(String continuation) throws IOException, JSONException {
        JSONObject r = Innertube.call("browse", Innertube.context().put("continuation", continuation));
        Shelf s = new Shelf();
        JSONObject c = r.optJSONObject("continuationContents");
        if (c == null) return s;
        for (String k : new String[]{"horizontalListContinuation", "gridContinuation", "playlistVideoListContinuation"}) {
            JSONObject list = c.optJSONObject(k);
            if (list == null) continue;
            JSONArray items = list.has("items") ? list.optJSONArray("items") : list.optJSONArray("contents");
            Cards.tiles(items, s.items);
            s.more = continuation(list.optJSONArray("continuations"));
        }
        return s;
    }

    // ---- parsing

    static Surface parse(JSONObject r) {
        Surface out = new Surface();
        JSONObject nav = Innertube.find(r, "tvSecondaryNavRenderer");
        if (nav != null) tabs(nav, out);
        JSONObject header = Innertube.find(r, "channelHeaderRenderer");
        if (header != null) out.header = header(header);
        JSONObject surfaceHeader = Innertube.find(r, "tvSurfaceHeaderRenderer");
        if (surfaceHeader != null) out.title = Innertube.text(surfaceHeader.optJSONObject("title"));
        JSONObject meta = Innertube.find(r, "entityMetadataRenderer");
        if (meta != null && out.title == null) out.title = Innertube.text(meta.optJSONObject("title"));

        JSONObject list = Innertube.find(r, "sectionListRenderer");
        if (list == null) list = Innertube.find(r, "sectionListContinuation");
        if (list != null) {
            shelves(list.optJSONArray("contents"), out.shelves);
            out.next = continuation(list.optJSONArray("continuations"));
        }
        for (String k : new String[]{"gridRenderer", "playlistVideoListRenderer", "gridContinuation", "playlistVideoListContinuation"}) {
            JSONObject grid = Innertube.find(r, k);
            if (grid == null) continue;
            Shelf s = new Shelf();
            s.grid = true;
            Cards.tiles(grid.has("items") ? grid.optJSONArray("items") : grid.optJSONArray("contents"), s.items);
            s.more = continuation(grid.optJSONArray("continuations"));
            if (!s.items.isEmpty()) out.shelves.add(s);
            break;
        }
        return out;
    }

    private static void shelves(JSONArray sections, List<Shelf> out) {
        if (sections == null) return;
        for (int i = 0; i < sections.length(); i++) {
            JSONObject shelf = sections.optJSONObject(i).optJSONObject("shelfRenderer");
            if (shelf == null) continue;
            JSONObject content = shelf.optJSONObject("content");
            JSONObject list = content == null ? null : content.optJSONObject("horizontalListRenderer");
            if (list == null && content != null) list = content.optJSONObject("gridRenderer");
            if (list == null) continue;
            Shelf s = new Shelf();
            s.title = shelfTitle(shelf);
            Cards.tiles(list.optJSONArray("items"), s.items);
            s.more = continuation(list.optJSONArray("continuations"));
            if (!s.items.isEmpty()) out.add(s);
        }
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

    private static void tabs(JSONObject nav, Surface out) {
        out.title = Innertube.text(nav.optJSONObject("title"));
        List<JSONObject> tabs = new ArrayList<>();
        Innertube.all(nav.optJSONArray("sections"), "tabRenderer", tabs);
        for (JSONObject t : tabs) {
            Tab tab = new Tab();
            Object title = t.opt("title");
            tab.title = title instanceof JSONObject ? Innertube.text((JSONObject) title) : t.optString("title");
            tab.thumb = Innertube.thumb(t.optJSONObject("thumbnail"), 88);
            JSONObject browse = Innertube.find(t.optJSONObject("endpoint"), "browseEndpoint");
            if (browse != null) {
                tab.browseId = browse.optString("browseId", null);
                tab.params = browse.optString("params", null);
            }
            JSONObject reload = Innertube.find(t.optJSONObject("content"), "reloadContinuationData");
            if (reload != null) tab.continuation = reload.optString("continuation", null);
            tab.fresh = t.optJSONObject("presentationStyle") != null
                    && "NEW_CONTENT".equals(t.optJSONObject("presentationStyle").optString("style"));
            tab.all = t.optJSONObject("icon") != null;
            out.tabs.add(tab);
        }
    }

    private static Header header(JSONObject h) {
        Header out = new Header();
        out.title = Innertube.text(h.optJSONObject("title"));
        out.avatar = Innertube.thumb(h.optJSONObject("avatar") == null ? Innertube.find(h, "avatar") : h.optJSONObject("avatar"), 176);
        out.banner = Innertube.thumb(h.optJSONObject("banner"), 360);
        List<JSONObject> lines = new ArrayList<>();
        Innertube.all(h, "lineItemRenderer", lines);
        StringBuilder b = new StringBuilder();
        for (JSONObject l : lines) {
            String t = Innertube.text(l.optJSONObject("text"));
            if (t != null && !t.equals("•")) b.append(b.length() == 0 ? "" : " • ").append(t.replace(' ', ' '));
        }
        if (b.length() > 0) out.detail = b.toString();
        JSONObject sub = Innertube.find(h, "subscribeButtonRenderer");
        if (sub != null) {
            out.subscription = Subscription.of(sub);
            out.channelId = sub.optString("channelId", null);
        }
        List<JSONObject> buttons = new ArrayList<>();
        Innertube.all(h, "buttonRenderer", buttons);
        for (JSONObject button : buttons) {
            JSONObject watch = Innertube.find(button, "watchEndpoint");
            if (watch != null && watch.has("videoId") && out.playVideoId == null) {
                out.playVideoId = watch.optString("videoId");
                out.playLabel = Innertube.text(button.optJSONObject("text")); // "Ver en directo", "Reproducir mix"…
            }
        }
        return out;
    }

    static String continuation(JSONArray continuations) {
        if (continuations == null || continuations.length() == 0) return null;
        JSONObject c = continuations.optJSONObject(0);
        JSONObject next = c.optJSONObject("nextContinuationData");
        if (next == null) next = c.optJSONObject("reloadContinuationData");
        return next == null ? null : next.optString("continuation", null);
    }
}
