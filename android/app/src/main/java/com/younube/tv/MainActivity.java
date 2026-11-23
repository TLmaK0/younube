package com.younube.tv;

import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.KeyEvent;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.fragment.app.Fragment;
import androidx.fragment.app.FragmentActivity;

import com.bumptech.glide.Glide;

import java.util.ArrayList;
import java.util.List;

/**
 * The home screen as YouTube's TV app lays it out: a rail of icons on the left that opens with its
 * labels when it has the focus, and the chosen section on the right. Resting on a rail entry opens
 * its section; RIGHT goes into it; BACK from the content returns to the rail; BACK on the rail exits.
 */
public class MainActivity extends FragmentActivity {
    private static final class Entry {
        final String label, browseId;
        final int icon;
        final PageFragment.Kind kind;
        View view;

        Entry(String label, int icon, PageFragment.Kind kind, String browseId) {
            this.label = label;
            this.icon = icon;
            this.kind = kind;
            this.browseId = browseId;
        }
    }

    private final Handler main = new Handler(Looper.getMainLooper());
    private final List<Entry> entries = new ArrayList<>();
    private LinearLayout rail;
    private View account;
    private Entry current;
    private boolean open;
    private Runnable pending;
    private String signature;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        setContentView(R.layout.activity_main);
        rail = findViewById(R.id.rail);
        buildRail();
        getWindow().getDecorView().getViewTreeObserver().addOnGlobalFocusChangeListener((old, now) -> {
            boolean inRail = now != null && isInRail(now);
            // Coming from the content, the rail opens on the current section, as the official one.
            if (inRail && old != null && !isInRail(old) && current != null && now != current.view) {
                current.view.requestFocus();
                return;
            }
            setOpen(inRail);
        });
        show(entries.get(1)); // Inicio
        // As the official app: the focus starts on the first card, the rail stays closed.
        rail.post(() -> rail.postDelayed(this::focusContent, 600));
    }

    @Override
    protected void onResume() {
        super.onResume();
        // Signing in or out from Configuración changes what every section shows.
        String now = Auth.signedIn() + "/" + Auth.name();
        if (signature != null && !signature.equals(now)) {
            buildRail();
            Entry home = entries.get(1);
            current = null;
            show(home);
        }
        signature = now;
    }

    private void buildRail() {
        entries.clear();
        LinearLayout items = findViewById(R.id.rail_items);
        LinearLayout bottom = findViewById(R.id.rail_bottom);
        items.removeAllViews();
        bottom.removeAllViews();
        account = accountItem(items);
        add(items, new Entry("Buscar", R.drawable.ic_search, PageFragment.Kind.SEARCH, null));
        add(items, new Entry("Inicio", R.drawable.ic_home, PageFragment.Kind.HOME, "FEwhat_to_watch"));
        add(items, new Entry("Shorts", R.drawable.ic_shorts, PageFragment.Kind.SHORTS, null));
        add(items, new Entry("Suscripciones", R.drawable.ic_subscriptions, PageFragment.Kind.SUBSCRIPTIONS, "FEsubscriptions"));
        add(items, new Entry("Mi biblioteca", R.drawable.ic_library, PageFragment.Kind.LIBRARY, "FElibrary"));
        View rule = new View(this);
        rule.setBackgroundColor(0xFF3F3F3F);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 1);
        lp.setMargins(0, dp(8), 0, dp(8));
        items.addView(rule, lp);
        add(items, new Entry("Videojuegos", R.drawable.ic_gaming, PageFragment.Kind.TOPIC, "FEtopics_gaming"));
        add(items, new Entry("Directo", R.drawable.ic_live, PageFragment.Kind.TOPIC, "FEtopics_live"));
        add(items, new Entry("Pódcasts", R.drawable.ic_podcasts, PageFragment.Kind.TOPIC, "FEtopics_podcasts"));
        add(items, new Entry("Música", R.drawable.ic_music, PageFragment.Kind.TOPIC, "FEtopics_music"));
        add(items, new Entry("Noticias", R.drawable.ic_news, PageFragment.Kind.TOPIC, "FEtopics_news"));
        add(items, new Entry("Deportes", R.drawable.ic_sports, PageFragment.Kind.TOPIC, "FEtopics_sports"));
        add(bottom, new Entry("Configuración", R.drawable.ic_settings, PageFragment.Kind.SETTINGS, null));
        // entries.get(0) is Buscar, get(1) Inicio
        setOpen(false);
    }

    /** The account at the top: its picture (or an outline) and its name; OK opens the account options. */
    private View accountItem(LinearLayout parent) {
        View v = LayoutInflater.from(this).inflate(R.layout.rail_item, parent, false);
        ImageView icon = v.findViewById(R.id.icon);
        TextView label = v.findViewById(R.id.label);
        LinearLayout.LayoutParams lp = (LinearLayout.LayoutParams) v.getLayoutParams();
        lp.bottomMargin = dp(14);
        if (Auth.signedIn()) {
            icon.setImageTintList(null);
            icon.getLayoutParams().width = icon.getLayoutParams().height = dp(27);
            Glide.with(this).load(Auth.photo()).circleCrop().into(icon);
            label.setText(Auth.name() == null ? "Tu cuenta" : Auth.name());
            v.setOnClickListener(x -> Menus.show(this, label.getText().toString(), List.of("Cerrar sesión", "Cancelar"),
                    List.of(() -> { Auth.signOut(); onResume(); }, () -> { })));
        } else {
            icon.setImageResource(R.drawable.ic_account);
            label.setText("Iniciar sesión");
            v.setOnClickListener(x -> startActivity(new Intent(this, LoginActivity.class)));
        }
        parent.addView(v);
        return v;
    }

    private void add(LinearLayout parent, Entry e) {
        View v = LayoutInflater.from(this).inflate(R.layout.rail_item, parent, false);
        ((ImageView) v.findViewById(R.id.icon)).setImageResource(e.icon);
        ((TextView) v.findViewById(R.id.label)).setText(e.label);
        e.view = v;
        v.setOnFocusChangeListener((x, has) -> {
            if (!has || e.kind == null || e == current) return;
            if (pending != null) main.removeCallbacks(pending);
            pending = () -> show(e);
            main.postDelayed(pending, 350);
        });
        v.setOnClickListener(x -> {
            if (e != current) show(e);
            focusContent();
        });
        parent.addView(v);
        entries.add(e);
    }

    private void show(Entry e) {
        if (e.kind == null) return;
        current = e;
        for (Entry x : entries) x.view.setSelected(x == e);
        Fragment page = e.kind == PageFragment.Kind.SEARCH ? SearchPage.of(false)
                : e.kind == PageFragment.Kind.SETTINGS ? new SettingsPage()
                : PageFragment.of(e.kind, e.browseId, e.label);
        getSupportFragmentManager().beginTransaction().replace(R.id.content, page).commitAllowingStateLoss();
    }

    /** The search bar of Inicio opens the Buscar section, as in the official app. */
    void openSearch(boolean voice) {
        Entry search = entries.get(0);
        current = search;
        for (Entry x : entries) x.view.setSelected(x == search);
        getSupportFragmentManager().beginTransaction().replace(R.id.content, SearchPage.of(voice)).commitNow();
        focusContent();
    }

    private void focusContent() {
        Fragment f = getSupportFragmentManager().findFragmentById(R.id.content);
        if (f instanceof PageFragment) ((PageFragment) f).focusContent();
        else if (f instanceof SearchPage) ((SearchPage) f).focusContent();
        else if (f instanceof SettingsPage) ((SettingsPage) f).focusContent();
    }

    private void setOpen(boolean on) {
        if (on == open && rail.getTag() != null) return;
        open = on;
        rail.setTag(on);
        setLabels(findViewById(R.id.rail_items), on);
        setLabels(findViewById(R.id.rail_bottom), on);
        rail.setElevation(on ? dp(8) : 0);
        // The official rail pushes the page aside when it opens instead of covering it.
        View content = findViewById(R.id.content);
        rail.post(() -> content.animate().translationX(on ? Math.max(0, rail.getWidth() - dp(66)) : 0).setDuration(150).start());
    }

    private static void setLabels(LinearLayout group, boolean on) {
        for (int i = 0; i < group.getChildCount(); i++) {
            View label = group.getChildAt(i).findViewById(R.id.label);
            if (label != null) label.setVisibility(on ? View.VISIBLE : View.GONE);
        }
    }

    private boolean isInRail(View v) {
        for (View p = v; p != null; p = p.getParent() instanceof View ? (View) p.getParent() : null) {
            if (p == rail) return true;
        }
        return false;
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        if (e.getAction() == KeyEvent.ACTION_DOWN) {
            View focus = getCurrentFocus();
            boolean inRail = focus != null && isInRail(focus);
            if (e.getKeyCode() == KeyEvent.KEYCODE_DPAD_RIGHT && inRail) {
                focusContent();
                return true;
            }
            if (e.getKeyCode() == KeyEvent.KEYCODE_BACK && !inRail && current != null) {
                current.view.requestFocus();
                return true;
            }
        }
        return super.dispatchKeyEvent(e);
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    @Override
    protected void onStop() {
        Preview.stop();
        super.onStop();
    }
}
