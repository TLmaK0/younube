package com.younube.tv;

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
        if (Auth.signedIn()) { accountHome(); return; }
        List<Video> unfinished = Store.continueWatching();
        if (!unfinished.isEmpty()) continueRow = Rows.now(rows, "Seguir viendo", cards, unfinished, "Nada a medias");
        List<Channel> subs = Store.subscriptions();
        if (!subs.isEmpty()) {
            Rows.async(rows, "Novedades de tus suscripciones", cards, () -> first(Yt.feed(subs), 30), "Sin vídeos nuevos");
        }
        List<Video> seen = Store.history();
        if (!seen.isEmpty()) {
            Rows.async(rows, "Recomendado para ti", cards, () -> Yt.recommended(seen), "Nada que recomendar todavía");
        }
        Rows.async(rows, "En directo", cards, () -> Yt.kiosk("live"), "Nada en directo");
        Rows.async(rows, "Música", cards, () -> Yt.topic("música éxitos 2026"), "Nada");
        Rows.async(rows, "Videojuegos", cards, () -> Yt.kiosk("trending_gaming"), "Nada");
        Rows.async(rows, "Noticias", cards, () -> Yt.topic("noticias hoy"), "Nada");
        Rows.async(rows, "Deportes", cards, () -> Yt.topic("resumen deportes"), "Nada");
        Rows.async(rows, "Películas y series", cards, () -> Yt.topic("tráiler oficial español"), "Nada");
        Rows.async(rows, "Podcasts", cards, () -> Yt.kiosk("trending_podcasts_episodes"), "Nada");
    }

    // ---- signed in: the account's own home, shelf by shelf, as YouTube orders it

    private final java.util.Map<ArrayObjectAdapter, String> rowMore = new java.util.HashMap<>();
    private final java.util.Set<ArrayObjectAdapter> rowLoading = new java.util.HashSet<>();

    private void accountHome() {
        ArrayObjectAdapter loading = Rows.now(rows, "Recomendados", cards, List.of(new Action("Cargando tu inicio…", "", null)), "");
        setOnItemViewSelectedListener((vh, item, rvh, row) -> {
            if (!(row instanceof androidx.leanback.widget.ListRow)) return;
            ArrayObjectAdapter a = (ArrayObjectAdapter) ((androidx.leanback.widget.ListRow) row).getAdapter();
            if (a.indexOf(item) >= a.size() - 3) moreOfRow(a);
        });
        Bg.run(() -> AccountFeed.browse("FEwhat_to_watch"), page -> {
            if (!isAdded()) return;
            rows.clear();
            addShelves(page);
        }, e -> {
            loading.clear();
            loading.add(new Action("No se pudo cargar tu inicio", Text.error(e) + " — pulsa para reintentar", () -> { rows.clear(); accountHome(); }));
        });
    }

    private void addShelves(AccountFeed.Page page) {
        for (AccountFeed.Shelf s : page.shelves) {
            ArrayObjectAdapter a = Rows.now(rows, s.title, cards, s.items, "");
            if (s.more != null) rowMore.put(a, s.more);
        }
        if (page.next == null) return;
        Bg.run(() -> AccountFeed.nextPage(page.next), next -> { if (isAdded()) addShelves(next); }, e -> { });
    }

    private void moreOfRow(ArrayObjectAdapter a) {
        String more = rowMore.get(a);
        if (more == null || !rowLoading.add(a)) return;
        Bg.run(() -> AccountFeed.moreOfShelf(more), s -> {
            rowLoading.remove(a);
            if (!isAdded()) return;
            a.addAll(a.size(), s.items);
            if (s.more == null) rowMore.remove(a); else rowMore.put(a, s.more);
        }, e -> rowLoading.remove(a));
    }

    private void subscriptions() {
        List<Channel> subs = Store.subscriptions();
        if (subs.isEmpty()) {
            channelsRow = Rows.now(rows, "Canales", cards, subs, "Sin suscripciones: abre un canal y pulsa «Suscribirse»");
            return;
        }
        ArrayObjectAdapter newest = Rows.now(rows, "Lo más nuevo", cards, List.of(new Action("Cargando…", "", null)), "");
        channelsRow = Rows.now(rows, "Canales", cards, subs, "Sin suscripciones");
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
            channelsLast();
        }, e -> {
            newest.clear();
            newest.add(new Action("No se pudo cargar", Text.error(e) + " — pulsa para reintentar", () -> loadFeed(subs, newest)));
        });
    }

    /** The channels row goes below the whole feed. */
    private void channelsLast() {
        for (int i = 0; i < rows.size(); i++) {
            Object r = rows.get(i);
            if (r instanceof androidx.leanback.widget.ListRow && ((androidx.leanback.widget.ListRow) r).getAdapter() == channelsRow) {
                rows.removeItems(i, 1);
                rows.add(r);
                return;
            }
        }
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
        if (Auth.signedIn()) {
            String who = Auth.name() == null ? "tu cuenta" : Auth.name();
            out.add(new Action("Cuenta: " + who, (Auth.handle() == null ? "" : Auth.handle() + " · ") + "Pulsa para cerrar sesión",
                    () -> Menus.show(c, "¿Cerrar sesión de " + who + "?", List.of("Cerrar sesión", "Cancelar"),
                            List.of(() -> { Auth.signOut(); refreshLocal(); }, () -> { }))));
        } else {
            out.add(new Action("Iniciar sesión", "Con tu cuenta de Google: tus suscripciones, recomendaciones e historial",
                    () -> startActivity(new android.content.Intent(c, LoginActivity.class))));
        }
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
