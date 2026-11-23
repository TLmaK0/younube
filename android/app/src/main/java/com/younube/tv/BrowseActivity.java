package com.younube.tv;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.widget.TextView;

import androidx.fragment.app.FragmentActivity;

/** A page of its own: a playlist, Historial, Ver más tarde, Vídeos que me gustan… */
public class BrowseActivity extends FragmentActivity {
    public static void start(Context c, String browseId, String params, String title) {
        c.startActivity(new Intent(c, BrowseActivity.class).putExtra("browseId", browseId)
                .putExtra("params", params).putExtra("title", title));
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        setContentView(R.layout.fragment_page);
        getWindow().getDecorView().setBackgroundColor(getColor(R.color.background));
        TextView title = findViewById(R.id.title);
        title.setVisibility(android.view.View.VISIBLE);
        float d = getResources().getDisplayMetrics().density;
        title.setPadding(Math.round(56 * d), title.getPaddingTop(), 0, title.getPaddingBottom());
        ((android.view.ViewGroup.MarginLayoutParams) findViewById(R.id.rows).getLayoutParams()).setMarginStart(Math.round(44 * d));
        title.setText(getIntent().getStringExtra("title"));
        if (state != null) return;
        SurfaceRows rows = SurfaceRows.of(getIntent().getStringExtra("browseId"), getIntent().getStringExtra("params"), null);
        rows.onLoaded(s -> {
            if (s.title != null && (title.getText() == null || title.getText().length() == 0)) title.setText(s.title);
        });
        getSupportFragmentManager().beginTransaction().replace(R.id.rows, rows).commit();
    }

    @Override
    protected void onStop() {
        Preview.stop();
        super.onStop();
    }
}
