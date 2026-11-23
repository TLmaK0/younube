package com.younube.tv;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;

/** YouTube's own API as its TV web client speaks it, signed in with the account's token. */
public final class Innertube {
    private Innertube() {}

    static JSONObject context() throws IOException, JSONException {
        Auth.Client c = Auth.client();
        JSONObject client = new JSONObject().put("clientName", "TVHTML5").put("clientVersion", c.version)
                .put("hl", "es").put("gl", "ES");
        return new JSONObject().put("context", new JSONObject().put("client", client));
    }

    /** POST youtubei/v1/{endpoint} with the account's token; the body must start from {@link #context()}. */
    static JSONObject call(String endpoint, JSONObject body) throws IOException, JSONException {
        String token = Auth.token();
        if (token == null) throw new IOException("Sin sesión iniciada");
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
}
