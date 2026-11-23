package com.younube.tv;

import android.os.Bundle;

import androidx.leanback.app.RowsSupportFragment;
import androidx.leanback.widget.ArrayObjectAdapter;
import androidx.leanback.widget.HeaderItem;
import androidx.leanback.widget.ListRow;
import androidx.leanback.widget.PresenterSelector;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * The rows of a page of YouTube's TV client: Inicio, a topic, Mi biblioteca, a playlist, a channel,
 * a subscription. Rows load more cards at their end; grids become rows of three that grow below.
 */
public class SurfaceRows extends RowsSupportFragment {
    public interface Loaded { void on(Surface s); }

    private static final int GRID_COLUMNS = 3;
    private ArrayObjectAdapter rows;
    private PresenterSelector cards;
    private final Map<Object, String> more = new HashMap<>();
    private final Set<Object> loading = new HashSet<>();
    private ListRow gridTail;      // last row of a grid, where more cards go
    private String gridMore;
    private String pageMore;
    private int generation;
    private Loaded loaded;
    private String filter;

    public static SurfaceRows of(String browseId, String params, String filter) {
        SurfaceRows f = new SurfaceRows();
        Bundle b = new Bundle();
        b.putString("browseId", browseId);
        b.putString("params", params);
        b.putString("filter", filter);
        f.setArguments(b);
        return f;
    }

    public void onLoaded(Loaded l) { loaded = l; }

    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);
        cards = CardPresenter.selector(this::reload);
        rows = new ArrayObjectAdapter(RowsUi.presenter());
        setAdapter(rows);
        setOnItemViewClickedListener(Rows.clicks(requireContext()));
        setOnItemViewSelectedListener((vh, item, rvh, row) -> {
            if (!(row instanceof ListRow)) return;
            ListRow r = (ListRow) row;
            ArrayObjectAdapter a = (ArrayObjectAdapter) r.getAdapter();
            if (a.indexOf(item) >= a.size() - 3) moreOfRow(r);
            int index = rows.indexOf(row);
            if (r == gridTail || index >= rows.size() - 2) { moreOfGrid(); morePage(); }
        });
        filter = getArguments() == null ? null : getArguments().getString("filter");
        String id = getArguments() == null ? null : getArguments().getString("browseId");
        if (id != null) load(id, getArguments().getString("params"));
    }

    void reload() {
        String id = getArguments() == null ? null : getArguments().getString("browseId");
        if (id != null) load(id, getArguments().getString("params"));
    }

    public void load(String browseId, String params) {
        int gen = ++generation;
        clear();
        Rows.now(rows, "", cards, List.of(new Action("Cargando…", "", null)), "");
        Bg.run(() -> Surface.browse(browseId, params), s -> {
            if (gen != generation || !isAdded()) return;
            show(s);
        }, e -> {
            if (gen != generation) return;
            clear();
            Rows.now(rows, "", cards, List.of(new Action("No se pudo cargar", Text.error(e) + " — pulsa para reintentar",
                    () -> load(browseId, params))), "");
        });
    }

    /** Loads the content of a continuation (a subscription's channel, for one). */
    public void loadContinuation(String continuation) {
        int gen = ++generation;
        clear();
        Rows.now(rows, "", cards, List.of(new Action("Cargando…", "", null)), "");
        Bg.run(() -> Surface.more(continuation), s -> {
            if (gen != generation || !isAdded()) return;
            show(s);
        }, e -> {
            if (gen != generation) return;
            clear();
            Rows.now(rows, "", cards, List.of(new Action("No se pudo cargar", Text.error(e), null)), "");
        });
    }

    public void show(Surface s) {
        generation++;
        clear();
        add(s);
        if (rows.size() == 0) Rows.now(rows, "", cards, List.of(new Action("Aquí no hay nada todavía", "", null)), "");
        if (loaded != null) loaded.on(s);
    }

    private void clear() {
        rows.clear();
        more.clear();
        loading.clear();
        gridTail = null;
        gridMore = null;
        pageMore = null;
    }

    private void add(Surface s) {
        for (Surface.Shelf shelf : s.shelves) {
            if (filter != null && !shelf.title.toLowerCase().contains(filter)) continue;
            if (shelf.grid) {
                addGrid(shelf.title, shelf.items);
                gridMore = shelf.more;
            } else {
                ArrayObjectAdapter a = new ArrayObjectAdapter(cards);
                a.addAll(0, shelf.items);
                ListRow row = new ListRow(new HeaderItem(shelf.title), a);
                rows.add(row);
                if (shelf.more != null) more.put(row, shelf.more);
            }
        }
        pageMore = s.next;
    }

    private void addGrid(String title, List<Object> items) {
        List<Object> pending = new ArrayList<>(items);
        if (gridTail != null) {
            ArrayObjectAdapter tail = (ArrayObjectAdapter) gridTail.getAdapter();
            while (tail.size() < GRID_COLUMNS && !pending.isEmpty()) tail.add(pending.remove(0));
        }
        boolean first = gridTail == null;
        for (int i = 0; i < pending.size(); i += GRID_COLUMNS) {
            ArrayObjectAdapter a = new ArrayObjectAdapter(cards);
            a.addAll(0, pending.subList(i, Math.min(pending.size(), i + GRID_COLUMNS)));
            gridTail = new ListRow(new HeaderItem(first && i == 0 ? (title == null ? "" : title) : ""), a);
            rows.add(gridTail);
        }
    }

    private void moreOfRow(ListRow r) {
        String c = more.get(r);
        if (c == null || !loading.add(r)) return;
        int gen = generation;
        Bg.run(() -> Surface.moreOf(c), s -> {
            loading.remove(r);
            if (gen != generation || !isAdded()) return;
            ArrayObjectAdapter a = (ArrayObjectAdapter) r.getAdapter();
            a.addAll(a.size(), s.items);
            if (s.more == null) more.remove(r); else more.put(r, s.more);
        }, e -> loading.remove(r));
    }

    private void moreOfGrid() {
        String c = gridMore;
        if (c == null || !loading.add("grid")) return;
        int gen = generation;
        Bg.run(() -> Surface.moreOf(c), s -> {
            loading.remove("grid");
            if (gen != generation || !isAdded()) return;
            addGrid("", s.items);
            gridMore = s.more;
        }, e -> loading.remove("grid"));
    }

    private void morePage() {
        String c = pageMore;
        if (c == null || !loading.add("page")) return;
        int gen = generation;
        Bg.run(() -> Surface.more(c), s -> {
            loading.remove("page");
            if (gen != generation || !isAdded()) return;
            add(s);
        }, e -> loading.remove("page"));
    }
}
