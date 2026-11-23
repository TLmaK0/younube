package com.youtubenoadds.tv;

import android.net.Uri;
import android.text.TextUtils;

/** What the user typed in the server form, turned into the base URL of a Clearplay server. */
final class ServerAddress {
    private ServerAddress() {}

    /** The base URL ("http://192.168.1.20:8091"), or null when it is not an http(s) address. */
    static String normalize(String raw) {
        String url = raw == null ? "" : raw.trim();
        if (!url.contains("://")) url = "http://" + url;
        while (url.endsWith("/")) url = url.substring(0, url.length() - 1);
        if (url.endsWith("/tv")) url = url.substring(0, url.length() - 3);
        Uri uri = Uri.parse(url);
        boolean web = "http".equals(uri.getScheme()) || "https".equals(uri.getScheme());
        return web && !TextUtils.isEmpty(uri.getHost()) ? url : null;
    }

    /** The server's TV interface. */
    static String tvUrl(String server) {
        return server + "/tv";
    }
}
