package com.younube.tv;

import android.app.AlertDialog;
import android.content.Context;
import android.widget.Toast;

import java.util.ArrayList;
import java.util.List;

/** What a long press of OK offers on a card. */
public final class Menus {
    private Menus() {}

    public static void video(Context c, Video v, Runnable changed) {
        if (!v.menu.isEmpty()) { youtube(c, v, changed); return; }
        List<String> labels = new ArrayList<>();
        List<Runnable> runs = new ArrayList<>();
        labels.add("Reproducir");
        runs.add(() -> PlayerActivity.start(c, v));
        if (v.channelUrl != null && !v.channelUrl.isEmpty()) {
            labels.add("Ir al canal: " + v.channel);
            runs.add(() -> ChannelActivity.start(c, v.channelUrl));
        }
        boolean later = Store.inWatchLater(v.url);
        labels.add(later ? "Quitar de Ver más tarde" : "Guardar en Ver más tarde");
        runs.add(() -> {
            boolean now = Store.toggleWatchLater(v);
            Toast.makeText(c, now ? "Guardado en Ver más tarde" : "Quitado de Ver más tarde", Toast.LENGTH_SHORT).show();
            if (changed != null) changed.run();
        });
        if (Store.position(v.url) > 0 || inHistory(v)) {
            labels.add("Quitar del historial");
            runs.add(() -> {
                Store.forget(v);
                Store.position(v.url, 0, 0);
                if (changed != null) changed.run();
            });
        }
        show(c, v.title, labels, runs);
    }

    /** Signed in: YouTube's own options for the card, run on the account. */
    static void youtube(Context c, Video v, Runnable changed) {
        List<String> labels = new ArrayList<>();
        List<Runnable> runs = new ArrayList<>();
        for (MenuItem m : v.menu) {
            labels.add(m.label);
            runs.add(() -> {
                if (m.label.equals("Reproducir")) { PlayerActivity.start(c, v); return; }
                Actions.run(c, m.label, m.endpoint, ok -> { if (ok && changed != null && m.label.startsWith("Quitar")) changed.run(); });
            });
        }
        show(c, v.title, labels, runs);
    }

    public static void channel(Context c, Channel ch, Runnable changed) {
        List<String> labels = new ArrayList<>();
        List<Runnable> runs = new ArrayList<>();
        labels.add("Abrir canal");
        runs.add(() -> ChannelActivity.start(c, ch.url));
        labels.add(Store.subscribed(ch.url) ? "Cancelar suscripción" : "Suscribirse");
        runs.add(() -> {
            boolean now = Store.toggleSubscription(ch);
            Toast.makeText(c, now ? "Suscrito a " + ch.name : "Suscripción cancelada", Toast.LENGTH_SHORT).show();
            if (changed != null) changed.run();
        });
        show(c, ch.name, labels, runs);
    }

    static void show(Context c, String title, List<String> labels, List<Runnable> runs) {
        new AlertDialog.Builder(c)
                .setTitle(title)
                .setItems(labels.toArray(new String[0]), (d, which) -> runs.get(which).run())
                .show();
    }

    private static boolean inHistory(Video v) {
        for (Video h : Store.history()) if (h.url.equals(v.url)) return true;
        return false;
    }
}
