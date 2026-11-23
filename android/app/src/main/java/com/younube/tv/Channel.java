package com.younube.tv;

import org.json.JSONException;
import org.json.JSONObject;
import org.schabi.newpipe.extractor.channel.ChannelInfoItem;

import java.io.Serializable;

/** A channel card: in search results and in the subscriptions list. */
public class Channel implements Serializable {
    public String url;
    public String name;
    public String avatar;
    public long subscribers = -1;
    public String detail; // "2,27 M de suscriptores" as YouTube writes it, when known

    /** The channel id (UC…) inside its url. */
    public String id() {
        int i = url == null ? -1 : url.indexOf("/channel/");
        return i < 0 ? null : url.substring(i + 9).replaceAll("[/?].*", "");
    }

    static Channel of(ChannelInfoItem it) {
        Channel c = new Channel();
        c.url = it.getUrl();
        c.name = it.getName();
        c.avatar = Text.thumb(it.getThumbnails());
        c.subscribers = it.getSubscriberCount();
        return c;
    }

    static Channel of(String url, String name, String avatar) {
        Channel c = new Channel();
        c.url = url;
        c.name = name;
        c.avatar = avatar;
        return c;
    }

    JSONObject json() throws JSONException {
        return new JSONObject().put("url", url).put("name", name).put("avatar", avatar);
    }

    static Channel from(JSONObject o) {
        return of(o.optString("url"), o.optString("name"), o.optString("avatar"));
    }
}
