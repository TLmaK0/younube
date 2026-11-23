package com.younube.tv;

import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageView;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.fragment.app.Fragment;
import androidx.leanback.widget.VerticalGridView;
import androidx.recyclerview.widget.RecyclerView;

import com.bumptech.glide.Glide;

import java.util.ArrayList;
import java.util.List;

/**
 * One section of the rail: its header (the search bar on Inicio, a title elsewhere) and its rows.
 * Signed in, every section is YouTube's own page; signed out, Inicio, Suscripciones and Mi
 * biblioteca are the TV's local library, and the topics are YouTube's pages read anonymously.
 */
public class PageFragment extends Fragment {
    public enum Kind { HOME, SHORTS, SUBSCRIPTIONS, LIBRARY, TOPIC, SETTINGS }

    private final Handler main = new Handler(Looper.getMainLooper());
    private Kind kind;
    private SurfaceRows surface;

    public static PageFragment of(Kind kind, String browseId, String title) {
        PageFragment f = new PageFragment();
        Bundle b = new Bundle();
        b.putString("kind", kind.name());
        b.putString("browseId", browseId);
        b.putString("title", title);
        f.setArguments(b);
        return f;
    }

    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, ViewGroup parent, Bundle state) {
        return inflater.inflate(R.layout.fragment_page, parent, false);
    }

    @Override
    public void onViewCreated(@NonNull View view, Bundle state) {
        kind = Kind.valueOf(requireArguments().getString("kind"));
        String browseId = requireArguments().getString("browseId");
        boolean signedIn = Auth.signedIn();
        if (kind == Kind.HOME) {
            view.findViewById(R.id.searchbar).setVisibility(View.VISIBLE);
            view.findViewById(R.id.search).setOnClickListener(v -> startActivity(new Intent(requireContext(), SearchActivity.class)));
            view.findViewById(R.id.mic).setOnClickListener(v -> startActivity(new Intent(requireContext(), SearchActivity.class).putExtra("voice", true)));
        } else {
            TextView title = view.findViewById(R.id.title);
            title.setVisibility(View.VISIBLE);
            title.setText(requireArguments().getString("title"));
        }
        if (state != null) return; // the child fragment is restored by the system

        Fragment rows;
        if (kind == Kind.SETTINGS) rows = Section.of(Section.SETTINGS);
        else if (!signedIn && kind == Kind.HOME) rows = Section.of(Section.HOME);
        else if (!signedIn && kind == Kind.SUBSCRIPTIONS) rows = Section.of(Section.SUBSCRIPTIONS);
        else if (!signedIn && kind == Kind.LIBRARY) rows = Section.of(Section.LIBRARY);
        else if (kind == Kind.SHORTS) rows = surface = SurfaceRows.of(signedIn ? "FEwhat_to_watch" : "FEtopics_music", null, "shorts");
        else if (kind == Kind.SUBSCRIPTIONS) rows = surface = SurfaceRows.of(null, null, null);
        else rows = surface = SurfaceRows.of(browseId, null, null);
        getChildFragmentManager().beginTransaction().replace(R.id.rows, rows).commitNow();
        if (kind == Kind.SUBSCRIPTIONS && signedIn) subscriptions(view);
    }

    /** Puts the focus on the first card (from the rail). */
    public void focusContent() {
        View v = getView() == null ? null : getView().findViewById(R.id.rows);
        if (v != null) v.requestFocus();
    }

    // ---- Suscripciones: the channel list on the left, the chosen channel's videos on the right

    private void subscriptions(View view) {
        VerticalGridView side = view.findViewById(R.id.side);
        side.setVisibility(View.VISIBLE);
        view.findViewById(R.id.side_rule).setVisibility(View.VISIBLE);
        side.setVerticalSpacing(Math.round(4 * getResources().getDisplayMetrics().density));
        surface.onLoaded(s -> {
            if (side.getAdapter() == null && !s.tabs.isEmpty()) {
                TabAdapter a = new TabAdapter(s.tabs, s);
                side.setAdapter(a);
            }
            surface.onLoaded(null);
        });
        surface.load("FEsubscriptions", null);
        TextView title = view.findViewById(R.id.title);
        View rule = view.findViewById(R.id.side_rule);
        // As the official page: in the videos, the channel list folds and the title names the channel.
        view.getViewTreeObserver().addOnGlobalFocusChangeListener((old, now) -> {
            if (now == null || getView() == null) return;
            boolean inRows = isInside(now, view.findViewById(R.id.rows));
            boolean inSide = isInside(now, side);
            if (inRows && side.getVisibility() == View.VISIBLE) {
                side.setVisibility(View.GONE);
                rule.setVisibility(View.GONE);
                TabAdapter a = (TabAdapter) side.getAdapter();
                Surface.Tab t = a == null ? null : a.tabs.get(a.selected);
                title.setTextSize(20);
                title.setTypeface(null, android.graphics.Typeface.NORMAL);
                title.setText(t == null || t.all ? "Todas las suscripciones" : t.title);
            } else if (inSide) {
                title.setTextSize(27);
                title.setTypeface(null, android.graphics.Typeface.BOLD);
                title.setText(requireArguments().getString("title"));
            }
        });
        surface.setOnKeyIntercept(e -> {
            if (e.getAction() != android.view.KeyEvent.ACTION_DOWN || e.getKeyCode() != android.view.KeyEvent.KEYCODE_DPAD_LEFT
                    || side.getVisibility() == View.VISIBLE || !surface.atRowStart()) return false;
            side.setVisibility(View.VISIBLE);
            rule.setVisibility(View.VISIBLE);
            TabAdapter a = (TabAdapter) side.getAdapter();
            side.setSelectedPosition(a == null ? 0 : a.selected);
            side.requestFocus();
            return true;
        });
    }

    private static boolean isInside(View v, View parent) {
        for (View p = v; p != null; p = p.getParent() instanceof View ? (View) p.getParent() : null) if (p == parent) return true;
        return false;
    }

    private class TabAdapter extends RecyclerView.Adapter<RecyclerView.ViewHolder> {
        final List<Surface.Tab> tabs;
        final Surface all;
        int selected = 0;
        Runnable pending;

        TabAdapter(List<Surface.Tab> tabs, Surface all) {
            this.tabs = new ArrayList<>(tabs);
            this.all = all;
        }

        @NonNull
        @Override
        public RecyclerView.ViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int type) {
            View v = LayoutInflater.from(parent.getContext()).inflate(R.layout.side_item, parent, false);
            return new RecyclerView.ViewHolder(v) { };
        }

        @Override
        public void onBindViewHolder(@NonNull RecyclerView.ViewHolder h, int position) {
            Surface.Tab t = tabs.get(position);
            View v = h.itemView;
            boolean separator = !t.all && t.browseId == null && t.continuation == null;
            v.setFocusable(!separator);
            v.findViewById(R.id.icon).setVisibility(separator ? View.GONE : View.VISIBLE);
            ((TextView) v.findViewById(R.id.label)).setTextSize(separator ? 13 : 16);
            ((TextView) v.findViewById(R.id.label)).setText(t.title);
            ImageView icon = v.findViewById(R.id.icon);
            v.findViewById(R.id.dot).setVisibility(t.fresh ? View.VISIBLE : View.GONE);
            if (t.all) {
                icon.setImageResource(R.drawable.ic_list);
                icon.setImageTintList(getResources().getColorStateList(R.color.on_focus, null));
            } else {
                icon.setImageTintList(null);
                Glide.with(v.getContext().getApplicationContext()).load(t.thumb).circleCrop().into(icon);
            }
            v.setSelected(position == selected);
            v.setOnFocusChangeListener((x, has) -> {
                if (!has) return;
                int p = h.getBindingAdapterPosition();
                if (p == selected) return;
                main.removeCallbacks(pending == null ? () -> { } : pending);
                pending = () -> choose(p);
                main.postDelayed(pending, 400);
            });
            v.setOnClickListener(x -> {
                choose(h.getBindingAdapterPosition());
                surface.getView().requestFocus();
            });
        }

        void choose(int p) {
            if (p < 0 || p == selected) return;
            int old = selected;
            selected = p;
            notifyItemChanged(old);
            notifyItemChanged(p);
            Surface.Tab t = tabs.get(p);
            if (t.all) surface.show(all);
            else if (t.continuation != null) surface.loadContinuation(t.continuation);
            else surface.load(t.browseId, t.params);
        }

        @Override
        public int getItemCount() { return tabs.size(); }
    }
}
