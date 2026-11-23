package com.younube.tv;

import org.schabi.newpipe.extractor.InfoItem;
import org.schabi.newpipe.extractor.ListExtractor;
import org.schabi.newpipe.extractor.Page;
import org.schabi.newpipe.extractor.ServiceList;
import org.schabi.newpipe.extractor.StreamingService;
import org.schabi.newpipe.extractor.channel.ChannelInfo;
import org.schabi.newpipe.extractor.channel.ChannelInfoItem;
import org.schabi.newpipe.extractor.channel.tabs.ChannelTabInfo;
import org.schabi.newpipe.extractor.channel.tabs.ChannelTabs;
import org.schabi.newpipe.extractor.feed.FeedInfo;
import org.schabi.newpipe.extractor.kiosk.KioskExtractor;
import org.schabi.newpipe.extractor.linkhandler.ListLinkHandler;
import org.schabi.newpipe.extractor.search.SearchInfo;
import org.schabi.newpipe.extractor.stream.StreamInfo;
import org.schabi.newpipe.extractor.stream.StreamInfoItem;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

/** Every question the app asks YouTube. All of them block: call them through {@link Bg}. */
public final class Yt {
    static final StreamingService YT = ServiceList.YouTube;
    private static final long CACHE_MS = 10 * 60 * 1000;
    private static final Map<String, Object[]> CACHE = new HashMap<>();
    // Its own threads: the feed waits on them from a Bg thread, so they must not share Bg's pool.
    private static final ExecutorService FEED = Executors.newFixedThreadPool(8);

    private Yt() {}

    /** A page of cards and where the next one starts (null at the end). */
    public static class Paged {
        public final List<Object> items = new ArrayList<>();
        public Page next;
        public ListLinkHandler handler;
    }

    // ---- kiosks: Trending, trending_music, trending_gaming, trending_movies_and_shows, live

    public static List<Object> kiosk(String id) throws Exception {
        @SuppressWarnings("unchecked")
        List<Object> hit = (List<Object>) cached("kiosk:" + id);
        if (hit != null) return hit;
        KioskExtractor<? extends InfoItem> k = YT.getKioskList().getExtractorById(id, null);
        k.fetchPage();
        List<Object> out = cards(k.getInitialPage().getItems());
        remember("kiosk:" + id, out);
        return out;
    }

    /** A home row made from a search: only videos, kept for ten minutes. */
    public static List<Object> topic(String q) throws Exception {
        @SuppressWarnings("unchecked")
        List<Object> hit = (List<Object>) cached("topic:" + q);
        if (hit != null) return hit;
        SearchInfo info = SearchInfo.getInfo(YT, YT.getSearchQHFactory().fromQuery(q, List.of("videos"), ""));
        List<Object> out = cards(info.getRelatedItems());
        remember("topic:" + q, out);
        return out;
    }

    /** Related videos of the last ones watched, mixed, without anything already seen. */
    public static List<Object> recommended(List<Video> history) throws Exception {
        List<Future<StreamInfo>> jobs = new ArrayList<>();
        for (Video v : history.subList(0, Math.min(4, history.size()))) jobs.add(FEED.submit(() -> stream(v.url)));
        java.util.Set<String> seen = new java.util.HashSet<>();
        for (Video v : history) seen.add(v.url);
        List<List<Video>> lists = new ArrayList<>();
        for (Future<StreamInfo> j : jobs) {
            try { lists.add(related(j.get())); } catch (Exception ignored) { }
        }
        if (lists.isEmpty()) throw new java.io.IOException("no se pudieron leer los vídeos vistos");
        List<Object> out = new ArrayList<>();
        for (int i = 0; out.size() < 40 && i < 25; i++) {
            for (List<Video> l : lists) {
                if (i < l.size() && seen.add(l.get(i).url)) out.add(l.get(i));
            }
        }
        return out;
    }

    // ---- search

    public static List<String> suggest(String q) throws Exception {
        return YT.getSuggestionExtractor().suggestionList(q);
    }

    public static Paged search(String q) throws Exception {
        SearchInfo info = SearchInfo.getInfo(YT, YT.getSearchQHFactory().fromQuery(q));
        Paged p = new Paged();
        p.items.addAll(cards(info.getRelatedItems()));
        p.next = info.getNextPage();
        return p;
    }

    public static Paged searchMore(String q, Page page) throws Exception {
        ListExtractor.InfoItemsPage<InfoItem> more =
                SearchInfo.getMoreItems(YT, YT.getSearchQHFactory().fromQuery(q), page);
        Paged p = new Paged();
        p.items.addAll(cards(more.getItems()));
        p.next = more.getNextPage();
        return p;
    }

    // ---- channels

    public static class ChannelPage extends Paged {
        public Channel channel;
        public String banner;
        public long subscribers = -1;
        public String description;
    }

    public static ChannelPage channel(String url) throws Exception {
        ChannelInfo info = ChannelInfo.getInfo(YT, url);
        ChannelPage p = new ChannelPage();
        p.channel = Channel.of(info.getUrl(), info.getName(), Text.thumb(info.getAvatars()));
        p.banner = Text.thumb(info.getBanners());
        p.subscribers = info.getSubscriberCount();
        p.description = info.getDescription();
        ListLinkHandler videos = null;
        for (ListLinkHandler tab : info.getTabs()) {
            if (tab.getContentFilters().contains(ChannelTabs.VIDEOS)) videos = tab;
        }
        if (videos == null && !info.getTabs().isEmpty()) videos = info.getTabs().get(0);
        if (videos != null) {
            ChannelTabInfo tab = ChannelTabInfo.getInfo(YT, videos);
            p.items.addAll(cards(tab.getRelatedItems()));
            p.next = tab.getNextPage();
            p.handler = videos;
        }
        return p;
    }

    public static Paged channelMore(ListLinkHandler tab, Page page) throws Exception {
        ListExtractor.InfoItemsPage<InfoItem> more = ChannelTabInfo.getMoreItems(YT, tab, page);
        Paged p = new Paged();
        p.items.addAll(cards(more.getItems()));
        p.next = more.getNextPage();
        return p;
    }

    // ---- subscriptions feed: each channel's RSS, newest first

    public static List<Video> feed(List<Channel> channels) throws Exception {
        List<Future<List<Video>>> jobs = new ArrayList<>();
        for (Channel c : channels) {
            jobs.add(FEED.submit(() -> {
                List<Video> vs = new ArrayList<>();
                try {
                    FeedInfo f = FeedInfo.getInfo(YT, c.url);
                    for (StreamInfoItem it : f.getRelatedItems()) {
                        Video v = Video.of(it);
                        if (v.channel == null || v.channel.isEmpty()) v.channel = c.name;
                        vs.add(v);
                    }
                } catch (Exception ignored) {
                    // one channel failing never hides the others
                }
                return vs;
            }));
        }
        List<Video> all = new ArrayList<>();
        for (Future<List<Video>> j : jobs) all.addAll(j.get());
        Collections.sort(all, (a, b) -> Long.compare(b.date, a.date));
        return all.size() > 120 ? new ArrayList<>(all.subList(0, 120)) : all;
    }

    // ---- watching

    public static StreamInfo stream(String url) throws Exception {
        StreamInfo hit = (StreamInfo) cached("stream:" + url);
        if (hit != null) return hit;
        StreamInfo info = StreamInfo.getInfo(YT, url);
        remember("stream:" + url, info);
        return info;
    }

    public static List<Video> related(StreamInfo info) {
        List<Video> out = new ArrayList<>();
        for (InfoItem it : info.getRelatedItems()) {
            if (it instanceof StreamInfoItem) out.add(Video.of((StreamInfoItem) it));
        }
        return out;
    }

    // ---- plumbing

    /** Videos and channels become cards; playlists and anything else are left out. */
    static List<Object> cards(List<? extends InfoItem> items) {
        List<Object> out = new ArrayList<>();
        for (InfoItem it : items) {
            if (it instanceof StreamInfoItem) out.add(Video.of((StreamInfoItem) it));
            else if (it instanceof ChannelInfoItem) out.add(Channel.of((ChannelInfoItem) it));
        }
        return out;
    }

    private static synchronized Object cached(String key) {
        Object[] e = CACHE.get(key);
        return e != null && System.currentTimeMillis() - (Long) e[0] < CACHE_MS ? e[1] : null;
    }

    private static synchronized void remember(String key, Object value) {
        CACHE.put(key, new Object[]{System.currentTimeMillis(), value});
    }
}
