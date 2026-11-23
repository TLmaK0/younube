package com.younube.tv;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognizerIntent;
import android.view.Gravity;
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
 * Search inside the home screen, as YouTube's TV app has it: the mic and the query on top, an
 * on-screen keyboard driven by the D-pad, suggestions beside it, and rows of results below.
 */
public class SearchPage extends Fragment {
    private static final int VOICE = 7;
    private static final String[] LETTERS = {"ABCDEFG", "HIJKLMN", "ÑOPQRST", "UVWXYZ-"};
    private static final String[] SYMBOLS = {"1234567", "890.,'?", "!@#&()_", ":;/\"+*="};

    private final Handler main = new Handler(Looper.getMainLooper());
    private final StringBuilder query = new StringBuilder();
    private TextView field;
    private LinearLayout suggestions, keyboard;
    private SurfaceRows rows;
    private boolean symbols;
    private int generation;
    private final Runnable suggestNow = this::suggest;

    public static SearchPage of(boolean voice) {
        SearchPage p = new SearchPage();
        Bundle b = new Bundle();
        b.putBoolean("voice", voice);
        p.setArguments(b);
        return p;
    }

    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, ViewGroup parent, Bundle state) {
        return inflater.inflate(R.layout.fragment_search, parent, false);
    }

    @Override
    public void onViewCreated(@NonNull View view, Bundle state) {
        field = view.findViewById(R.id.query);
        suggestions = view.findViewById(R.id.suggestions);
        keyboard = view.findViewById(R.id.keyboard);
        view.findViewById(R.id.mic).setOnClickListener(v -> voice());
        field.setOnClickListener(v -> search());
        buildKeyboard();
        rows = SurfaceRows.of(null, null, null);
        getChildFragmentManager().beginTransaction().replace(R.id.rows, rows).commitNow();
        recommended();
        if (requireArguments().getBoolean("voice")) main.postDelayed(this::voice, 300);
    }

    /** Puts the focus on the keyboard's first key (from the rail). */
    public void focusContent() {
        if (keyboard.getChildCount() > 0) ((ViewGroup) keyboard.getChildAt(0)).getChildAt(0).requestFocus();
    }

    // ---- the keyboard

    private void buildKeyboard() {
        keyboard.removeAllViews();
        String[] rowsOfKeys = symbols ? SYMBOLS : LETTERS;
        for (int r = 0; r < rowsOfKeys.length; r++) {
            LinearLayout line = new LinearLayout(requireContext());
            line.setOrientation(LinearLayout.HORIZONTAL);
            for (char ch : rowsOfKeys[r].toCharArray()) line.addView(key(String.valueOf(ch), () -> type(String.valueOf(ch))));
            if (r == 0) line.addView(iconKey(R.drawable.ic_backspace, () -> backspace()));
            if (r == 1) line.addView(key(symbols ? "ABC" : "&123", () -> { symbols = !symbols; buildKeyboard(); focusContent(); }));
            if (r == 2) line.addView(key("···", this::systemKeyboard));
            keyboard.addView(line);
        }
        LinearLayout actions = new LinearLayout(requireContext());
        actions.setOrientation(LinearLayout.HORIZONTAL);
        actions.addView(wide("ESPACIO", () -> type(" ")));
        actions.addView(wide("BORRAR", () -> { query.setLength(0); changed(); }));
        actions.addView(wide("BUSCAR", this::search));
        keyboard.addView(actions);
    }

    private TextView key(String label, Runnable run) {
        TextView t = new TextView(requireContext());
        t.setText(label);
        t.setTextColor(getResources().getColorStateList(R.color.chip_text, null));
        t.setTextSize(label.length() > 1 ? 15 : 20);
        if (label.length() > 1) t.setTypeface(null, android.graphics.Typeface.BOLD);
        t.setGravity(Gravity.CENTER);
        t.setBackgroundResource(R.drawable.key);
        t.setFocusable(true);
        t.setOnClickListener(v -> run.run());
        int size = dp(label.length() > 1 ? 56 : 44);
        t.setLayoutParams(new LinearLayout.LayoutParams(size, dp(33)));
        return t;
    }

    private View iconKey(int icon, Runnable run) {
        ImageView i = new ImageView(requireContext());
        i.setImageResource(icon);
        i.setImageTintList(getResources().getColorStateList(R.color.chip_text, null));
        i.setPadding(dp(7), dp(5), dp(7), dp(5));
        i.setBackgroundResource(R.drawable.key);
        i.setFocusable(true);
        i.setOnClickListener(v -> run.run());
        i.setLayoutParams(new LinearLayout.LayoutParams(dp(56), dp(33)));
        return i;
    }

    private TextView wide(String label, Runnable run) {
        TextView t = key(label, run);
        t.setBackgroundResource(R.drawable.key_wide);
        t.setTextSize(13);
        t.setPadding(dp(8), 0, dp(8), 0);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(26));
        lp.setMargins(0, dp(6), dp(6), 0);
        t.setLayoutParams(lp);
        return t;
    }

    private void type(String s) {
        query.append(s.toLowerCase());
        changed();
    }

    private void backspace() {
        if (query.length() > 0) query.setLength(query.length() - 1);
        changed();
    }

    private void changed() {
        field.setText(query);
        main.removeCallbacks(suggestNow);
        main.postDelayed(suggestNow, 250);
    }

    /** The TV's own keyboard (or a connected one), for whoever prefers it. */
    private void systemKeyboard() {
        android.widget.EditText edit = new android.widget.EditText(requireContext());
        edit.setText(query);
        edit.setSingleLine(true);
        edit.setImeOptions(android.view.inputmethod.EditorInfo.IME_ACTION_SEARCH);
        android.app.AlertDialog d = new android.app.AlertDialog.Builder(requireContext()).setTitle("Buscar").setView(edit)
                .setPositiveButton("Buscar", (x, w) -> { query.setLength(0); query.append(edit.getText()); changed(); search(); })
                .setNegativeButton("Cancelar", null).create();
        edit.setOnEditorActionListener((v, a, e) -> { d.getButton(android.app.AlertDialog.BUTTON_POSITIVE).performClick(); return true; });
        d.show();
    }

    // ---- suggestions and results

    private void suggest() {
        String q = query.toString().trim();
        int gen = ++generation;
        if (q.isEmpty()) { suggestions.removeAllViews(); return; }
        Bg.run(() -> Yt.suggest(q), list -> {
            if (gen != generation || !isAdded()) return;
            suggestions.removeAllViews();
            for (String s : list.subList(0, Math.min(6, list.size()))) {
                TextView t = (TextView) LayoutInflater.from(requireContext()).inflate(R.layout.suggestion, suggestions, false);
                t.setText(s);
                t.setOnClickListener(v -> { query.setLength(0); query.append(s); field.setText(query); search(); });
                suggestions.addView(t);
            }
        }, e -> { });
    }

    private void search() {
        String q = query.toString().trim();
        if (q.isEmpty()) return;
        int gen = ++generation;
        Bg.run(() -> Yt.search(q), page -> {
            if (gen != generation || !isAdded()) return;
            Surface s = new Surface();
            List<Object> channels = new ArrayList<>(), videos = new ArrayList<>();
            for (Object o : page.items) (o instanceof Channel ? channels : videos).add(o);
            if (!channels.isEmpty()) s.shelves.add(shelf("Canales", channels));
            for (int i = 0; i < videos.size(); i += 12) s.shelves.add(shelf(i == 0 ? "Resultados de «" + q + "»" : "", videos.subList(i, Math.min(videos.size(), i + 12))));
            if (s.shelves.isEmpty()) s.shelves.add(shelf("Sin resultados para «" + q + "»", List.of(new Action("Prueba con otras palabras", "", null))));
            rows.show(s);
            rows.getView().requestFocus();
        }, e -> Toast.makeText(requireContext(), "No se pudo buscar: " + Text.error(e), Toast.LENGTH_LONG).show());
    }

    /** Before typing: what YouTube recommends (signed in) or nothing to distract. */
    private void recommended() {
        if (!Auth.signedIn()) return;
        Bg.run(() -> Surface.browse("FEwhat_to_watch"), home -> {
            if (!isAdded() || home.shelves.isEmpty() || query.length() > 0) return;
            Surface s = new Surface();
            Surface.Shelf first = home.shelves.get(0);
            s.shelves.add(shelf("De búsquedas recomendadas", first.items));
            rows.show(s);
        }, e -> { });
    }

    private static Surface.Shelf shelf(String title, List<?> items) {
        Surface.Shelf s = new Surface.Shelf();
        s.title = title;
        s.items.addAll(items);
        return s;
    }

    private void voice() {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "es-ES")
                .putExtra(RecognizerIntent.EXTRA_PROMPT, "Di qué quieres ver");
        try {
            startActivityForResult(i, VOICE);
        } catch (ActivityNotFoundException e) {
            Toast.makeText(requireContext(), "Esta tele no tiene búsqueda por voz", Toast.LENGTH_SHORT).show();
        }
    }

    @Override
    public void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != VOICE || result != android.app.Activity.RESULT_OK || data == null) return;
        ArrayList<String> said = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
        if (said == null || said.isEmpty()) return;
        query.setLength(0);
        query.append(said.get(0));
        field.setText(query);
        search();
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }
}
