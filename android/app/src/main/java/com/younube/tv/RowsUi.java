package com.younube.tv;

import android.view.ViewGroup;
import android.widget.TextView;

import androidx.leanback.widget.FocusHighlight;
import androidx.leanback.widget.HorizontalGridView;
import androidx.leanback.widget.ListRowPresenter;
import androidx.leanback.widget.RowHeaderPresenter;
import androidx.leanback.widget.RowPresenter;

/** Rows as YouTube's TV app draws them: a small grey title, cards side by side, no zoom, no dimming. */
public final class RowsUi {
    private RowsUi() {}

    public static ListRowPresenter presenter() {
        ListRowPresenter p = new ListRowPresenter(FocusHighlight.ZOOM_FACTOR_NONE, false) {
            @Override
            protected void initializeRowViewHolder(RowPresenter.ViewHolder holder) {
                super.initializeRowViewHolder(holder);
                HorizontalGridView grid = ((ViewHolder) holder).getGridView();
                float d = grid.getResources().getDisplayMetrics().density;
                grid.setHorizontalSpacing(Math.round(24 * d));
                grid.setPadding(Math.round(8 * d), Math.round(8 * d), Math.round(8 * d), Math.round(16 * d));
                grid.setClipToPadding(false);
            }
        };
        p.setShadowEnabled(false);
        p.setSelectEffectEnabled(false);
        p.setKeepChildForeground(false);
        p.setHeaderPresenter(new RowHeaderPresenter() {
            @Override
            public void onBindViewHolder(androidx.leanback.widget.Presenter.ViewHolder vh, Object item) {
                super.onBindViewHolder(vh, item);
                if (vh.view instanceof ViewGroup) style((ViewGroup) vh.view);
                else if (vh.view instanceof TextView) style((TextView) vh.view);
            }
        });
        return p;
    }

    private static void style(ViewGroup g) {
        for (int i = 0; i < g.getChildCount(); i++) {
            if (g.getChildAt(i) instanceof TextView) style((TextView) g.getChildAt(i));
        }
    }

    private static void style(TextView t) {
        t.setTextSize(19);
        t.setTextColor(0xFFAAAAAA);
        t.setAllCaps(false);
        t.setTypeface(android.graphics.Typeface.create("sans-serif-medium", android.graphics.Typeface.NORMAL));
    }
}
