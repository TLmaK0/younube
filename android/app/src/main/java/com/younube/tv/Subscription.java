package com.younube.tv;

import org.json.JSONObject;

import java.io.Serializable;

/** A channel's subscribe button as YouTube sends it: the state and the two commands. */
public class Subscription implements Serializable {
    public boolean subscribed;
    public String channelId;
    public String subscribe;   // JSON of subscribeEndpoint
    public String unsubscribe; // JSON of unsubscribeEndpoint

    static Subscription of(JSONObject button) {
        Subscription s = new Subscription();
        s.subscribed = button.optBoolean("subscribed");
        s.channelId = button.optString("channelId", null);
        JSONObject sub = Innertube.find(button, "subscribeEndpoint");
        JSONObject unsub = Innertube.find(button, "unsubscribeEndpoint");
        try {
            if (sub != null) s.subscribe = new JSONObject().put("subscribeEndpoint", sub).toString();
            if (unsub != null) s.unsubscribe = new JSONObject().put("unsubscribeEndpoint", unsub).toString();
        } catch (org.json.JSONException ignored) { }
        return s;
    }
}
