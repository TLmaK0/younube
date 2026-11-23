package com.younube.tv;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import okhttp3.MediaType;
import okhttp3.Request;
import okhttp3.RequestBody;
import okhttp3.Response;

/**
 * Signing in with a Google account the way YouTube's TV web client does (issue #56): the TV shows a
 * code, the person enters it at google.com/device, and the TV gets a refresh token. The client's
 * credentials and version are read from youtube.com/tv itself, so they follow YouTube's updates.
 * Everything blocks: call it through {@link Bg}.
 */
public final class Auth {
    static final String TV_AGENT = "Mozilla/5.0 (Linux armeabi-v7a; Android 7.1.2; Fire OS 6.0) Cobalt/22.lts.3.306369-gold "
            + "(unlike Gecko) v8/8.8.278.8-jit gles Starboard/13, Amazon_ATV_mediatek8695_2019/NS6294 (Amazon, AFTMM, Wireless) "
            + "com.amazon.firetv.youtube/22.3.r2.v66.0";
    private static final String SCOPE = "http://gdata.youtube.com https://www.googleapis.com/auth/youtube-paid-content";
    private static final String DEVICE_GRANT = "http://oauth.net/grant_type/device/1.0";
    private static final MediaType JSON = MediaType.get("application/json");
    private static final long CLIENT_TTL = 24 * 3600 * 1000L;

    private static SharedPreferences prefs;

    private Auth() {}

    static void init(Context c) {
        prefs = c.getSharedPreferences("account", Context.MODE_PRIVATE);
    }

    // ---- the TV client: id, secret, version, key

    public static final class Client {
        public String id, secret, version, key;
    }

    static synchronized Client client() throws IOException {
        if (System.currentTimeMillis() - prefs.getLong("client.at", 0) < CLIENT_TTL && prefs.contains("client.id")) {
            Client c = new Client();
            c.id = prefs.getString("client.id", null);
            c.secret = prefs.getString("client.secret", null);
            c.version = prefs.getString("client.version", null);
            c.key = prefs.getString("client.key", null);
            return c;
        }
        String html = get("https://www.youtube.com/tv");
        Client c = new Client();
        c.version = find(html, "\"INNERTUBE_CLIENT_VERSION\":\"([^\"]+)\"");
        c.key = find(html, "\"INNERTUBE_API_KEY\":\"([^\"]+)\"");
        String base = find(html, "(/s/_/[^'\"\\s]*m=base)");
        if (base == null || c.version == null) throw new IOException("youtube.com/tv cambió: no se encuentra su cliente");
        String js = get("https://www.youtube.com" + base);
        // The first match is the Android TV client; later ones carry ids that answer 401.
        Matcher m = Pattern.compile("clientId:\"([-\\w]+\\.apps\\.googleusercontent\\.com)\",\\n?[$\\w]+:\"(\\w+)\"").matcher(js);
        if (!m.find()) throw new IOException("youtube.com/tv cambió: no se encuentran sus credenciales");
        c.id = m.group(1);
        c.secret = m.group(2);
        prefs.edit().putString("client.id", c.id).putString("client.secret", c.secret)
                .putString("client.version", c.version).putString("client.key", c.key)
                .putLong("client.at", System.currentTimeMillis()).apply();
        return c;
    }

    // ---- device code

    public static final class Code {
        public String device, user, url;
        public int interval;
        public long expiresAt;
    }

    public static Code start() throws IOException, JSONException {
        Client c = client();
        JSONObject body = new JSONObject().put("client_id", c.id).put("device_id", deviceId())
                .put("model_name", "ytlr::").put("scope", SCOPE);
        JSONObject r = post("https://www.youtube.com/o/oauth2/device/code", body, null);
        if (r.has("error")) throw new IOException("YouTube no dio un código: " + r.optString("error"));
        Code code = new Code();
        code.device = r.getString("device_code");
        code.user = r.getString("user_code");
        code.url = r.optString("verification_url", "https://www.google.com/device");
        code.interval = Math.max(5, r.optInt("interval", 5));
        code.expiresAt = System.currentTimeMillis() + r.optLong("expires_in", 1800) * 1000;
        return code;
    }

    /** One look at whether the code was entered: true when signed in, false while still waiting. */
    public static boolean poll(Code code) throws IOException, JSONException {
        Client c = client();
        JSONObject body = new JSONObject().put("code", code.device).put("client_id", c.id)
                .put("client_secret", c.secret).put("grant_type", DEVICE_GRANT);
        JSONObject r = post("https://www.youtube.com/o/oauth2/token", body, null);
        String error = r.optString("error", "");
        if (error.equals("authorization_pending") || error.equals("slow_down")) return false;
        if (error.equals("access_denied")) throw new IOException("Has rechazado el acceso en el móvil");
        if (error.equals("expired_token")) throw new IOException("El código ha caducado");
        if (!error.isEmpty()) throw new IOException("Error al iniciar sesión: " + error);
        prefs.edit().putString("refresh", r.getString("refresh_token")).apply();
        keep(r);
        account();
        return true;
    }

    // ---- tokens

    public static boolean signedIn() {
        return prefs.contains("refresh");
    }

    /** A valid access token, refreshed when it is about to expire; null when signed out. */
    public static synchronized String token() throws IOException, JSONException {
        if (!signedIn()) return null;
        if (System.currentTimeMillis() < prefs.getLong("access.until", 0) - 60_000) return prefs.getString("access", null);
        Client c = client();
        JSONObject body = new JSONObject().put("refresh_token", prefs.getString("refresh", "")).put("client_id", c.id)
                .put("client_secret", c.secret).put("grant_type", "refresh_token");
        JSONObject r = post("https://www.youtube.com/o/oauth2/token", body, null);
        if (r.optString("error").equals("invalid_grant")) {
            signOut();
            throw new IOException("La sesión ha caducado o se ha revocado: vuelve a iniciar sesión");
        }
        if (r.has("error")) throw new IOException("No se pudo renovar la sesión: " + r.optString("error"));
        keep(r);
        return r.getString("access_token");
    }

    public static void signOut() {
        prefs.edit().remove("refresh").remove("access").remove("access.until")
                .remove("name").remove("photo").remove("handle").apply();
    }

    // ---- the account

    public static String name() { return prefs.getString("name", null); }

    public static String photo() { return prefs.getString("photo", null); }

    public static String handle() { return prefs.getString("handle", null); }

    /** Reads the signed-in account's name, handle and picture. */
    static void account() throws IOException, JSONException {
        JSONObject body = Innertube.context().put("accountReadMask",
                new JSONObject().put("returnOwner", true).put("returnBrandAccounts", true).put("returnPersonaAccounts", false));
        JSONObject r = Innertube.call("account/accounts_list", body);
        JSONObject item = firstSelected(r);
        if (item == null) return;
        SharedPreferences.Editor e = prefs.edit();
        e.putString("name", Innertube.text(item.optJSONObject("accountName")));
        String handle = Innertube.text(item.optJSONObject("channelHandle"));
        if (handle != null) e.putString("handle", handle);
        JSONArray thumbs = item.optJSONObject("accountPhoto") == null ? null
                : item.optJSONObject("accountPhoto").optJSONArray("thumbnails");
        if (thumbs != null && thumbs.length() > 0) {
            String url = thumbs.optJSONObject(thumbs.length() - 1).optString("url");
            e.putString("photo", url.startsWith("//") ? "https:" + url : url);
        }
        e.apply();
    }

    /** The account marked as selected in accounts_list, or the first one. */
    private static JSONObject firstSelected(JSONObject r) {
        java.util.List<JSONObject> items = new java.util.ArrayList<>();
        collect(r, items);
        for (JSONObject i : items) if (i.optBoolean("isSelected")) return i;
        return items.isEmpty() ? null : items.get(0);
    }

    private static void collect(Object node, java.util.List<JSONObject> out) {
        if (node instanceof JSONObject) {
            JSONObject o = (JSONObject) node;
            if (o.optJSONObject("accountItem") != null) out.add(o.optJSONObject("accountItem"));
            for (java.util.Iterator<String> it = o.keys(); it.hasNext(); ) collect(o.opt(it.next()), out);
        } else if (node instanceof JSONArray) {
            JSONArray a = (JSONArray) node;
            for (int i = 0; i < a.length(); i++) collect(a.opt(i), out);
        }
    }

    // ---- plumbing

    private static void keep(JSONObject r) throws JSONException {
        prefs.edit().putString("access", r.getString("access_token"))
                .putLong("access.until", System.currentTimeMillis() + r.optLong("expires_in", 3600) * 1000).apply();
    }

    private static String deviceId() {
        String id = prefs.getString("device", null);
        if (id == null) {
            id = UUID.randomUUID().toString();
            prefs.edit().putString("device", id).apply();
        }
        return id;
    }

    static String get(String url) throws IOException {
        Request req = new Request.Builder().url(url).header("User-Agent", TV_AGENT).build();
        try (Response res = Http.CLIENT.newCall(req).execute()) {
            if (!res.isSuccessful() || res.body() == null) throw new IOException(url + " → HTTP " + res.code());
            return res.body().string();
        }
    }

    static JSONObject post(String url, JSONObject body, String bearer) throws IOException, JSONException {
        Request.Builder b = new Request.Builder().url(url).header("User-Agent", TV_AGENT)
                .post(RequestBody.create(body.toString(), JSON));
        if (bearer != null) b.header("Authorization", "Bearer " + bearer);
        try (Response res = Http.CLIENT.newCall(b.build()).execute()) {
            String text = res.body() == null ? "" : res.body().string();
            if (text.isEmpty()) throw new IOException(url + " → HTTP " + res.code());
            return new JSONObject(text);
        }
    }

    private static String find(String text, String regex) {
        Matcher m = Pattern.compile(regex).matcher(text);
        return m.find() ? m.group(1) : null;
    }
}
