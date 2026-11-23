package com.younube.tv;

import android.content.Intent;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.fragment.app.Fragment;

import java.util.ArrayList;
import java.util.List;

/**
 * Configuración as YouTube's TV app lays it out: the settings listed on the left under their
 * sections, and the focused one explained on the right with its choices as pills (✓ the current).
 */
public class SettingsPage extends Fragment {
    private static final class Choice {
        final String label;
        final boolean current;
        final Runnable run;

        Choice(String label, boolean current, Runnable run) {
            this.label = label;
            this.current = current;
            this.run = run;
        }
    }

    private interface Panel { void fill(); }

    private LinearLayout list, options;
    private ImageView icon;
    private TextView title, text, note;
    private String focusedLabel;

    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, ViewGroup parent, Bundle state) {
        return inflater.inflate(R.layout.fragment_settings, parent, false);
    }

    @Override
    public void onViewCreated(@NonNull View view, Bundle state) {
        list = view.findViewById(R.id.list);
        options = view.findViewById(R.id.panel_options);
        icon = view.findViewById(R.id.panel_icon);
        title = view.findViewById(R.id.panel_title);
        text = view.findViewById(R.id.panel_text);
        note = view.findViewById(R.id.panel_note);
        build();
    }

    @Override
    public void onResume() {
        super.onResume();
        if (list != null) build(); // signing in comes back here
    }

    public void focusContent() {
        if (list.getChildCount() > 1) list.getChildAt(1).requestFocus();
    }

    private void build() {
        list.removeAllViews();
        header("CUENTA");
        if (Auth.signedIn()) {
            String who = Auth.name() == null ? "Tu cuenta" : Auth.name();
            item(who, () -> panel(R.drawable.ic_account, who,
                    (Auth.handle() == null ? "" : Auth.handle() + " · ") + "Tus suscripciones, recomendaciones e historial vienen de esta cuenta.",
                    List.of(new Choice("Cerrar sesión", false, () -> { Auth.signOut(); restart(); })), null));
        } else {
            item("Iniciar sesión", () -> panel(R.drawable.ic_account, "Iniciar sesión",
                    "Con tu cuenta de Google: tus suscripciones, recomendaciones, historial y listas.",
                    List.of(new Choice("Iniciar sesión", false, () -> startActivity(new Intent(requireContext(), LoginActivity.class)))), null));
        }

        header("REPRODUCCIÓN");
        item("Reproducción automática del siguiente vídeo", () -> panel(R.drawable.ic_next, "Reproducción automática del siguiente vídeo",
                "Cuando termine un vídeo, reproducir otro automáticamente",
                onOff(Store.autoplay(), on -> Store.autoplay(on)), null));
        item("Vistas previas", () -> panel(R.drawable.ic_play, "Vistas previas",
                "Reproducir sin sonido el vídeo en el que te detienes",
                onOff(Store.previews(), on -> { Store.previews(on); if (!on) Preview.stop(); }), null));
        item("Calidad de vídeo", () -> panel(R.drawable.ic_settings, "Calidad de vídeo",
                "La calidad más alta que se reproducirá", quality(), "Automática usa la resolución de esta tele."));

        header("PRIVACIDAD");
        item("Borrar historial de reproducciones", () -> panel(R.drawable.ic_library, "Borrar historial de reproducciones",
                "Borra el historial y las posiciones guardadas en esta tele (" + Store.history().size() + " vídeos)",
                List.of(new Choice("Borrar historial", false, () -> {
                    Store.clearHistory();
                    Toast.makeText(requireContext(), "Historial borrado", Toast.LENGTH_SHORT).show();
                    refresh();
                })), Auth.signedIn() ? "El historial de tu cuenta se gestiona desde Mi biblioteca → Historial." : null));

        header("INFORMACIÓN");
        item("Versión de la aplicación", () -> panel(R.drawable.logo, "YouNube " + BuildConfig.VERSION_NAME,
                "Sin anuncios, sin servidor: la tele habla directamente con YouTube.", List.of(), null));
    }

    // ---- the list

    private void header(String label) {
        TextView t = new TextView(requireContext());
        t.setText(label);
        t.setTextColor(0xFFAAAAAA);
        t.setTextSize(13);
        t.setTypeface(null, android.graphics.Typeface.BOLD);
        int d = dp(12);
        t.setPadding(d, list.getChildCount() == 0 ? 0 : dp(10), d, dp(6));
        list.addView(t);
    }

    private void item(String label, Panel panel) {
        TextView t = (TextView) LayoutInflater.from(requireContext()).inflate(R.layout.settings_item, list, false);
        t.setText(label);
        t.setOnFocusChangeListener((v, has) -> {
            if (!has) return;
            focusedLabel = label;
            panel.fill();
        });
        t.setOnClickListener(v -> {
            View first = options.getChildCount() > 0 ? options.getChildAt(0) : null;
            if (first != null) first.requestFocus();
        });
        t.setTag(panel);
        list.addView(t);
        if (focusedLabel == null && list.getChildCount() == 2) { focusedLabel = label; panel.fill(); }
    }

    /** Fills the panel again after a change, keeping the same setting. */
    private void refresh() {
        for (int i = 0; i < list.getChildCount(); i++) {
            View v = list.getChildAt(i);
            if (v.getTag() instanceof Panel && ((TextView) v).getText().toString().equals(focusedLabel)) {
                ((Panel) v.getTag()).fill();
                return;
            }
        }
    }

    // ---- the panel

    private void panel(int iconRes, String heading, String body, List<Choice> choices, String footnote) {
        icon.setImageResource(iconRes);
        icon.setImageTintList(iconRes == R.drawable.logo ? null : android.content.res.ColorStateList.valueOf(0xFFF1F1F1));
        title.setText(heading);
        text.setText(body);
        note.setText(footnote == null ? "" : footnote);
        options.removeAllViews();
        for (Choice c : choices) {
            View o = LayoutInflater.from(requireContext()).inflate(R.layout.settings_option, options, false);
            ((TextView) o.findViewById(R.id.label)).setText(c.label);
            o.findViewById(R.id.check).setVisibility(c.current ? View.VISIBLE : View.INVISIBLE);
            if (choices.size() == 1) ((TextView) o.findViewById(R.id.label)).setGravity(android.view.Gravity.CENTER);
            o.setOnClickListener(v -> { c.run.run(); refresh(); });
            options.addView(o);
        }
    }

    private List<Choice> onOff(boolean on, java.util.function.Consumer<Boolean> set) {
        return List.of(new Choice("Activado", on, () -> set.accept(true)), new Choice("Desactivado", !on, () -> set.accept(false)));
    }

    private List<Choice> quality() {
        List<Choice> out = new ArrayList<>();
        int q = Store.maxQuality();
        out.add(new Choice("Automática", q == 0, () -> Store.maxQuality(0)));
        for (int h : new int[]{2160, 1080, 720, 480}) out.add(new Choice(h + "p" + (h == 2160 ? " (4K)" : ""), q == h, () -> Store.maxQuality(h)));
        return out;
    }

    private void restart() {
        startActivity(new Intent(requireContext(), MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TASK | Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }
}
