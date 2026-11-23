package com.younube.tv;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.fragment.app.FragmentActivity;

import com.bumptech.glide.Glide;

/**
 * A channel as YouTube's TV app shows it: avatar, name, subscribers, "Ver en directo" when it is
 * live, the subscribe button in its real state, and the channel's own rows (live now first).
 */
public class ChannelActivity extends FragmentActivity {
    public static void start(Context c, String url) {
        c.startActivity(new Intent(c, ChannelActivity.class).putExtra("url", url));
    }

    private Button subscribe;
    private Surface.Header header;
    private Channel channel;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        setContentView(R.layout.activity_channel);
        String url = getIntent().getStringExtra("url");
        channel = Channel.of(url, "", null);
        subscribe = findViewById(R.id.subscribe);
        subscribe.setOnClickListener(v -> toggle());
        String id = channel.id();
        SurfaceRows rows = SurfaceRows.of(null, null, null);
        getSupportFragmentManager().beginTransaction().replace(R.id.rows, rows).commitNow();
        rows.onLoaded(s -> {
            header = s.header;
            if (header != null) bind();
            rows.onLoaded(null);
        });
        if (id != null) rows.load(id, null);
        else Toast.makeText(this, "Canal desconocido: " + url, Toast.LENGTH_LONG).show();
    }

    private void bind() {
        channel.name = header.title;
        channel.avatar = header.avatar;
        ((TextView) findViewById(R.id.name)).setText(header.title);
        ((TextView) findViewById(R.id.detail)).setText(header.detail);
        Glide.with(this).load(header.avatar).circleCrop().into((ImageView) findViewById(R.id.avatar));
        Button live = findViewById(R.id.live);
        if (header.playVideoId != null) {
            live.setVisibility(android.view.View.VISIBLE);
            if (header.playLabel != null) live.setText(header.playLabel);
            live.setOnClickListener(v -> {
                Video video = new Video();
                video.url = "https://www.youtube.com/watch?v=" + header.playVideoId;
                video.title = header.title;
                PlayerActivity.start(this, video);
            });
        }
        refreshSubscribe();
    }

    /** Subscribed: the bell's choices and unsubscribing, as the official button offers them. */
    private void subscribedMenu(Subscription s) {
        java.util.List<String> labels = new java.util.ArrayList<>();
        java.util.List<Runnable> runs = new java.util.ArrayList<>();
        for (MenuItem m : s.bell) {
            labels.add("Notificaciones: " + m.label);
            runs.add(() -> Actions.run(this, "Notificaciones: " + m.label, m.endpoint, null));
        }
        labels.add("Anular suscripción");
        runs.add(() -> Actions.run(this, "Suscripción cancelada", s.unsubscribe, ok -> {
            if (ok) { s.subscribed = false; refreshSubscribe(); }
        }));
        Menus.show(this, header.title, labels, runs);
    }

    private boolean subscribed() {
        if (Auth.signedIn() && header != null && header.subscription != null) return header.subscription.subscribed;
        return Store.subscribed(channel.url);
    }

    private void refreshSubscribe() {
        boolean on = subscribed();
        subscribe.setText(on ? "Suscrito" : "Suscribirse");
        subscribe.setActivated(on);
        subscribe.setCompoundDrawablesRelativeWithIntrinsicBounds(on ? R.drawable.ic_bell_small : 0, 0, 0, 0);
        subscribe.setCompoundDrawableTintList(subscribe.getTextColors());
        subscribe.setCompoundDrawablePadding(on ? Math.round(6 * getResources().getDisplayMetrics().density) : 0);
    }

    private void toggle() {
        if (Auth.signedIn() && header != null && header.subscription != null) {
            Subscription s = header.subscription;
            if (s.subscribed) { subscribedMenu(s); return; }
            String ep = s.subscribed ? s.unsubscribe : s.subscribe;
            if (ep == null) return;
            Actions.run(this, s.subscribed ? "Suscripción cancelada" : "Te has suscrito", ep, ok -> {
                if (ok) { s.subscribed = !s.subscribed; refreshSubscribe(); }
            });
        } else {
            boolean now = Store.toggleSubscription(channel);
            Toast.makeText(this, now ? "Suscrito a " + channel.name : "Suscripción cancelada", Toast.LENGTH_SHORT).show();
            refreshSubscribe();
        }
    }

    @Override
    protected void onStop() {
        Preview.stop();
        super.onStop();
    }
}
