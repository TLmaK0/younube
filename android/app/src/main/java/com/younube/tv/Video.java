package com.younube.tv;

import org.json.JSONException;
import org.json.JSONObject;
import org.schabi.newpipe.extractor.Image;
import org.schabi.newpipe.extractor.stream.StreamInfo;
import org.schabi.newpipe.extractor.stream.StreamInfoItem;
import org.schabi.newpipe.extractor.stream.StreamType;

import java.io.Serializable;
import java.util.List;

/** One video as the app shows it on a card and keeps it in the library. */
public class Video implements Serializable {
    public String url;
    public String title;
    public String channel;
    public String channelUrl;
    public String thumb;
    public long duration;   // seconds, 0 when unknown or live
    public long views;      // -1 when unknown
    public String uploaded; // "hace 2 días", may be null
    public boolean live;
    public long date;       // epoch millis of the upload, 0 when unknown (feed sorting)
    public int watchedPercent; // from the account (0 when unknown)
    public String badges;      // "Nuevo", "4K"… as YouTube shows them on the card
    public boolean isShort;    // a Short: drawn as a vertical card
    public java.util.ArrayList<MenuItem> menu = new java.util.ArrayList<>(); // YouTube's own options, when signed in

    public String id() {
        int i = url == null ? -1 : url.indexOf("v=");
        return i < 0 ? null : url.substring(i + 2, Math.min(url.length(), i + 13));
    }

    static Video of(StreamInfoItem it) {
        Video v = new Video();
        v.url = it.getUrl();
        v.title = it.getName();
        v.channel = it.getUploaderName();
        v.channelUrl = it.getUploaderUrl();
        v.thumb = Text.thumb(it.getThumbnails());
        v.duration = Math.max(0, it.getDuration());
        v.views = it.getViewCount();
        v.uploaded = it.getTextualUploadDate();
        v.live = it.getStreamType() == StreamType.LIVE_STREAM;
        if (it.getUploadDate() != null) v.date = it.getUploadDate().offsetDateTime().toInstant().toEpochMilli();
        if (v.date > 0) v.uploaded = Text.ago(v.date);
        return v;
    }

    static Video of(StreamInfo info) {
        Video v = new Video();
        v.url = info.getUrl();
        v.title = info.getName();
        v.channel = info.getUploaderName();
        v.channelUrl = info.getUploaderUrl();
        v.thumb = Text.thumb(info.getThumbnails());
        v.duration = Math.max(0, info.getDuration());
        v.views = info.getViewCount();
        v.uploaded = info.getTextualUploadDate();
        v.live = info.getStreamType() == StreamType.LIVE_STREAM;
        if (info.getUploadDate() != null) v.date = info.getUploadDate().offsetDateTime().toInstant().toEpochMilli();
        if (v.date > 0) v.uploaded = Text.ago(v.date);
        else if (v.uploaded != null && v.uploaded.matches("\\d{4}-.*")) v.uploaded = null;
        return v;
    }

    JSONObject json() throws JSONException {
        return new JSONObject().put("url", url).put("title", title).put("channel", channel)
                .put("channelUrl", channelUrl).put("thumb", thumb).put("duration", duration)
                .put("views", views).put("uploaded", uploaded).put("live", live).put("date", date);
    }

    static Video from(JSONObject o) {
        Video v = new Video();
        v.url = o.optString("url");
        v.title = o.optString("title");
        v.channel = o.optString("channel");
        v.channelUrl = o.optString("channelUrl");
        v.thumb = o.optString("thumb");
        v.duration = o.optLong("duration");
        v.views = o.optLong("views", -1);
        v.uploaded = o.isNull("uploaded") ? null : o.optString("uploaded", null);
        v.live = o.optBoolean("live");
        v.date = o.optLong("date");
        if (v.date > 0) v.uploaded = Text.ago(v.date);
        return v;
    }

    static String best(List<Image> images) { return Text.thumb(images); }
}
