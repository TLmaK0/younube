package com.younube.tv;

import android.content.Context;

import androidx.leanback.widget.ArrayObjectAdapter;
import androidx.leanback.widget.HeaderItem;
import androidx.leanback.widget.ListRow;
import androidx.leanback.widget.OnItemViewClickedListener;

import java.util.List;
import java.util.concurrent.Callable;

/** Building rows of cards that fill themselves from the network. */
public final class Rows {
    private Rows() {}

    /** Adds a row that shows "Cargando…" until {@code load} answers, then its cards or the failure. */
    public static ArrayObjectAdapter async(ArrayObjectAdapter rows, String title, androidx.leanback.widget.PresenterSelector p,
                                           Callable<List<?>> load, String empty) {
        ArrayObjectAdapter cards = new ArrayObjectAdapter(p);
        rows.add(new ListRow(new HeaderItem(title), cards));
        fill(cards, load, empty);
        return cards;
    }

    static void fill(ArrayObjectAdapter cards, Callable<List<?>> load, String empty) {
        cards.clear();
        cards.add(new Action("Cargando…", "", null));
        Bg.run(load, items -> set(cards, items, empty),
                e -> {
                    cards.clear();
                    cards.add(new Action("No se pudo cargar", Text.error(e) + " — pulsa para reintentar",
                            () -> fill(cards, load, empty)));
                });
    }

    public static void set(ArrayObjectAdapter cards, List<?> items, String empty) {
        cards.clear();
        if (items.isEmpty()) cards.add(new Action(empty, "", null));
        else cards.addAll(0, items);
    }

    public static ArrayObjectAdapter now(ArrayObjectAdapter rows, String title, androidx.leanback.widget.PresenterSelector p, List<?> items, String empty) {
        ArrayObjectAdapter cards = new ArrayObjectAdapter(p);
        set(cards, items, empty);
        rows.add(new ListRow(new HeaderItem(title), cards));
        return cards;
    }

    /** Pressing a card: a video plays, a channel opens, an action runs. */
    public static OnItemViewClickedListener clicks(Context c) {
        return (vh, item, rvh, row) -> open(c, item);
    }

    public static void open(Context c, Object item) {
        if (item instanceof Video) PlayerActivity.start(c, (Video) item);
        else if (item instanceof Channel) ChannelActivity.start(c, ((Channel) item).url);
        else if (item instanceof Playlist) {
            Playlist p = (Playlist) item;
            BrowseActivity.start(c, p.browseId, p.params, p.title);
        }
        else if (item instanceof Action && ((Action) item).run != null) ((Action) item).run.run();
    }
}
