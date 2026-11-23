package com.younube.tv;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

/** What YouTube's TV client knows around a video: its channel, the account's state on it, related rows. */
public final class Watch {
    public String channel, channelUrl, avatar, subscribers;
    public Subscription subscription;
    public String likeStatus = "INDIFFERENT";
    public final List<Surface.Shelf> related = new ArrayList<>();

    public static Watch of(String videoId) throws IOException, JSONException {
        JSONObject r = Innertube.call("next", Innertube.context().put("videoId", videoId));
        Watch w = new Watch();
        JSONObject owner = Innertube.find(r, "videoOwnerRenderer");
        if (owner != null) {
            w.channel = Innertube.text(owner.optJSONObject("title"));
            w.avatar = Innertube.thumb(owner.optJSONObject("thumbnail"), 88);
            w.subscribers = Innertube.text(owner.optJSONObject("subscriberCountText"));
            JSONObject browse = Innertube.find(owner.optJSONObject("navigationEndpoint"), "browseEndpoint");
            if (browse != null) w.channelUrl = "https://www.youtube.com/channel/" + browse.optString("browseId");
        }
        JSONObject sub = Innertube.find(r, "subscribeButtonRenderer");
        if (sub != null) w.subscription = Subscription.of(sub);
        JSONObject like = Innertube.find(r, "likeButtonRenderer");
        if (like != null) w.likeStatus = like.optString("likeStatus", "INDIFFERENT");
        Surface s = Surface.parse(r);
        w.related.addAll(s.shelves);
        return w;
    }
}
