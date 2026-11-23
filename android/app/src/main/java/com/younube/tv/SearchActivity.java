package com.younube.tv;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognizerIntent;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.KeyEvent;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.EditText;
import android.widget.Toast;

import androidx.fragment.app.FragmentActivity;
import androidx.leanback.app.RowsSupportFragment;
import androidx.leanback.widget.ArrayObjectAdapter;
import androidx.leanback.widget.HeaderItem;
import androidx.leanback.widget.ListRow;

import org.schabi.newpipe.extractor.Page;

import java.util.ArrayList;
import java.util.List;

/** A text box (keyboard or voice), suggestions while typing, results in rows that keep loading. */
public class SearchActivity extends FragmentActivity {
    private static final int VOICE = 1;
    private static final int PER_ROW = 20;

    private final Handler main = new Handler(Looper.getMainLooper());
    private EditText box;
    private RowsSupportFragment results;
    private ArrayObjectAdapter rows;
    private androidx.leanback.widget.PresenterSelector cards;
    private String query = "";
    private Page next;
    private boolean loadingMore;
    private int generation;
    private final Runnable suggestNow = this::suggest;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        setContentView(R.layout.activity_search);
        box = findViewById(R.id.query);
        cards = CardPresenter.selector(null);
        rows = new ArrayObjectAdapter(RowsUi.presenter());
        results = (RowsSupportFragment) getSupportFragmentManager().findFragmentById(R.id.results);
        results.setAdapter(rows);
        results.setOnItemViewClickedListener((vh, item, rvh, row) -> {
            if (item instanceof String) { box.setText((String) item); search(); }
            else Rows.open(this, item);
        });
        results.setOnItemViewSelectedListener((vh, item, rvh, row) -> {
            // Reaching the last row asks YouTube for the next page of results.
            if (row != null && rows.indexOf(row) == rows.size() - 1 && next != null) more();
        });

        box.setOnEditorActionListener((v, action, ev) -> {
            boolean enter = ev != null && ev.getKeyCode() == KeyEvent.KEYCODE_ENTER && ev.getAction() == KeyEvent.ACTION_DOWN;
            if (action == EditorInfo.IME_ACTION_SEARCH || action == EditorInfo.IME_ACTION_DONE || enter) {
                search();
                return true;
            }
            return false;
        });
        box.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int a, int b, int c) { }
            @Override public void onTextChanged(CharSequence s, int a, int b, int c) { }
            @Override public void afterTextChanged(Editable s) {
                main.removeCallbacks(suggestNow);
                main.postDelayed(suggestNow, 250);
            }
        });
        findViewById(R.id.voice).setOnClickListener(v -> voice());
        box.requestFocus();
        if (getIntent().getBooleanExtra("voice", false)) main.postDelayed(this::voice, 200);
        main.postDelayed(() -> {
            InputMethodManager im = (InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
            if (im != null) im.showSoftInput(box, InputMethodManager.SHOW_IMPLICIT);
        }, 300);
    }

    private void suggest() {
        String q = box.getText().toString().trim();
        if (q.isEmpty() || q.equals(query)) return;
        int gen = ++generation;
        Bg.run(() -> Yt.suggest(q), list -> {
            if (gen != generation) return;
            rows.clear();
            ArrayObjectAdapter s = new ArrayObjectAdapter(cards);
            s.addAll(0, list);
            if (!list.isEmpty()) rows.add(new ListRow(new HeaderItem("Sugerencias"), s));
        }, e -> { });
    }

    private void search() {
        String q = box.getText().toString().trim();
        if (q.isEmpty()) return;
        query = q;
        next = null;
        int gen = ++generation;
        hideKeyboard();
        rows.clear();
        ArrayObjectAdapter loading = new ArrayObjectAdapter(cards);
        loading.add(new Action("Buscando «" + q + "»…", "", null));
        rows.add(new ListRow(new HeaderItem("Resultados"), loading));
        Bg.run(() -> Yt.search(q), page -> {
            if (gen != generation) return;
            rows.clear();
            List<Object> channels = new ArrayList<>(), videos = new ArrayList<>();
            for (Object o : page.items) (o instanceof Channel ? channels : videos).add(o);
            if (!channels.isEmpty()) Rows.now(rows, "Canales", cards, channels, "");
            addVideoRows(videos, "Vídeos");
            if (videos.isEmpty() && channels.isEmpty()) Rows.now(rows, "Resultados", cards, List.of(), "Sin resultados para «" + q + "»");
            next = page.next;
            results.setSelectedPosition(0);
            if (rows.size() > 0) results.getView().requestFocus();
        }, e -> {
            if (gen != generation) return;
            rows.clear();
            Rows.now(rows, "Resultados", cards, List.of(new Action("No se pudo buscar", Text.error(e) + " — pulsa para reintentar", this::search)), "");
        });
    }

    private void more() {
        if (loadingMore) return;
        loadingMore = true;
        String q = query;
        Page page = next;
        int gen = generation;
        Bg.run(() -> Yt.searchMore(q, page), more -> {
            loadingMore = false;
            if (gen != generation) return;
            List<Object> videos = new ArrayList<>();
            for (Object o : more.items) if (o instanceof Video) videos.add(o);
            addVideoRows(videos, "Más resultados");
            next = more.next;
        }, e -> loadingMore = false);
    }

    private void addVideoRows(List<Object> videos, String title) {
        for (int i = 0; i < videos.size(); i += PER_ROW) {
            Rows.now(rows, i == 0 ? title : "", cards, videos.subList(i, Math.min(videos.size(), i + PER_ROW)), "");
        }
    }

    private void voice() {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "es-ES")
                .putExtra(RecognizerIntent.EXTRA_PROMPT, "Di qué quieres ver");
        try {
            startActivityForResult(i, VOICE);
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "Esta tele no tiene búsqueda por voz", Toast.LENGTH_SHORT).show();
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != VOICE || result != RESULT_OK || data == null) return;
        ArrayList<String> said = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
        if (said == null || said.isEmpty()) return;
        box.setText(said.get(0));
        search();
    }

    private void hideKeyboard() {
        InputMethodManager im = (InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
        if (im != null) im.hideSoftInputFromWindow(box.getWindowToken(), 0);
    }

    @Override
    protected void onStop() {
        Preview.stop();
        super.onStop();
    }
}
