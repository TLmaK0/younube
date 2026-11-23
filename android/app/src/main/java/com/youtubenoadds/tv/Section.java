package com.youtubenoadds.tv;

import android.content.Context;
import android.os.Bundle;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.leanback.app.RowsSupportFragment;
import androidx.leanback.widget.ArrayObjectAdapter;
import androidx.leanback.widget.ListRowPresenter;

import java.util.ArrayList;
import java.util.List;

/** The rows of one section of the rail. Local rows refresh every time the section comes back. */
public class Section extends RowsSupportFragment {
    private long id;
    private ArrayObjectAdapter rows;
    private CardPresenter cards;
    private ArrayObjectAdapter continueRow, historyRow, laterRow, channelsRow, settingsRow;
    private boolean resumedOnce;

    static Section of(long id) {
        Section s = new Section();
        Bundle b = new Bundle();
        b.putLong("id", id);
        s.setArguments(b);
        return s;
    }

    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);
        id = requireArguments().getLong("id");
        cards = new CardPresenter(this::refreshLocal);
        ListRowPresenter rp = new ListRowPresenter();
        rp.setShadowEnabled(false);
        rows = new ArrayObjectAdapter(rp);
        setAdapter(rows);
        setOnItemViewClickedListener(Rows.clicks(requireContext()));
        build();
    }

    @Override
    public void onViewCreated(@NonNull android.view.View view, Bundle state) {
        super.onViewCreated(view, state);
        if (getMainFragmentAdapter().getFragmentHost() != null) {
            getMainFragmentAdapter().getFragmentHost().notifyDataReady(getMainFragmentAdapter());
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        if (resumedOnce) refreshLocal();
        resumedOnce = true;
    }

    private void build() {
        if (id == MainFragment.HOME) home();
        else if (id == MainFragment.SUBSCRIPTIONS) subscriptions();
        else if (id == MainFragment.LIBRARY) library();
        else settings();
    }

    private void home() {
        continueRow = Rows.now(rows, "Seguir viendo", cards, Store.continueWatching(), "Aquí aparecerá lo que dejes a medias");
        List<Channel> subs = Store.subscriptions();
        if (!subs.isEmpty()) {
            Rows.async(rows, "Novedades de tus suscripciones", cards, () -> first(Yt.feed(subs), 30), "Sin vídeos nuevos");
        }
        Rows.async(rows, "Tendencias", cards, () -> Yt.kiosk("Trending"), "Nada en tendencias");
        Rows.async(rows, "Música", cards, () -> Yt.kiosk("trending_music"), "Nada");
        Rows.async(rows, "Videojuegos", cards, () -> Yt.kiosk("trending_gaming"), "Nada");
        Rows.async(rows, "Películas y series", cards, () -> Yt.kiosk("trending_movies_and_shows"), "Nada");
        Rows.async(rows, "En directo", cards, () -> Yt.kiosk("live"), "Nada en directo");
    }

    private void subscriptions() {
        List<Channel> subs = Store.subscriptions();
        channelsRow = Rows.now(rows, "Canales", cards, subs,
                "Sin suscripciones: abre un canal y pulsa «Suscribirse»");
        if (subs.isEmpty()) return;
        ArrayObjectAdapter newest = Rows.now(rows, "Lo más nuevo", cards, List.of(new Action("Cargando…", "", null)), "");
        loadFeed(subs, newest);
    }

    /** The feed in rows of 30: the newest first, the rest below it. */
    private void loadFeed(List<Channel> subs, ArrayObjectAdapter newest) {
        Bg.run(() -> Yt.feed(subs), all -> {
            if (!isAdded()) return;
            Rows.set(newest, first(all, 30), "Sin vídeos");
            for (int i = 30; i < all.size(); i += 30) {
                Rows.now(rows, i == 30 ? "Anteriores" : "", cards, all.subList(i, Math.min(all.size(), i + 30)), "");
            }
        }, e -> {
            newest.clear();
            newest.add(new Action("No se pudo cargar", Text.error(e) + " — pulsa para reintentar", () -> loadFeed(subs, newest)));
        });
    }

    private void library() {
        continueRow = Rows.now(rows, "Seguir viendo", cards, Store.continueWatching(), "Nada a medias");
        laterRow = Rows.now(rows, "Ver más tarde", cards, Store.watchLater(),
                "Vacío: mantén pulsado OK sobre un vídeo para guardarlo");
        historyRow = Rows.now(rows, "Historial", cards, Store.history(), "Aún no has visto nada");
        channelsRow = Rows.now(rows, "Suscripciones", cards, Store.subscriptions(), "Sin suscripciones");
    }

    private void settings() {
        settingsRow = Rows.now(rows, "Ajustes", cards, settingActions(), "");
    }

    private List<Object> settingActions() {
        Context c = requireContext();
        List<Object> out = new ArrayList<>();
        int q = Store.maxQuality();
        out.add(new Action("Calidad de vídeo", q == 0 ? "Automática (según la pantalla)" : "Hasta " + q + "p",
                () -> Quality.choose(c, Quality.COMMON, this::refreshLocal)));
        out.add(new Action("Reproducción automática", Store.autoplay() ? "Activada: al acabar, sigue con otro vídeo" : "Desactivada",
                () -> { Store.autoplay(!Store.autoplay()); refreshLocal(); }));
        out.add(new Action("Borrar historial", Store.history().size() + " vídeos", () -> {
            Store.clearHistory();
            Toast.makeText(c, "Historial borrado", Toast.LENGTH_SHORT).show();
            refreshLocal();
        }));
        out.add(new Action("Versión", BuildConfig.VERSION_NAME + " · sin anuncios, sin cuenta, sin servidor", null));
        return out;
    }

    /** Library rows and settings are read again from the TV's own storage. */
    void refreshLocal() {
        if (!isAdded()) return;
        if (continueRow != null) Rows.set(continueRow, Store.continueWatching(), "Nada a medias");
        if (historyRow != null) Rows.set(historyRow, Store.history(), "Aún no has visto nada");
        if (laterRow != null) Rows.set(laterRow, Store.watchLater(), "Vacío");
        if (channelsRow != null) Rows.set(channelsRow, Store.subscriptions(), "Sin suscripciones");
        if (settingsRow != null) Rows.set(settingsRow, settingActions(), "");
    }

    private static List<Object> first(List<Video> all, int n) {
        return new ArrayList<>(all.subList(0, Math.min(n, all.size())));
    }
}
