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
                grid.setHorizontalSpacing(Math.round(12 * d));
                grid.setPadding(0, Math.round(8 * d), Math.round(8 * d), Math.round(16 * d));
                grid.setClipToPadding(false);
                // The focused card stays at the row's left edge, as in the official app.
                grid.setWindowAlignment(androidx.leanback.widget.BaseGridView.WINDOW_ALIGN_NO_EDGE);
                grid.setWindowAlignmentOffsetPercent(androidx.leanback.widget.BaseGridView.WINDOW_ALIGN_OFFSET_PERCENT_DISABLED);
                grid.setWindowAlignmentOffset(Math.round(12 * d));
                grid.setItemAlignmentOffsetPercent(0);
                grid.setItemAlignmentOffset(0);
            }

            @Override
            protected void onRowViewAttachedToWindow(RowPresenter.ViewHolder vh) {
                super.onRowViewAttachedToWindow(vh);
                // Leanback's header dock indents the row title; the official title starts with the cards.
                if (vh.view.getParent() instanceof ViewGroup) {
                    ViewGroup container = (ViewGroup) vh.view.getParent();
                    if (container.getChildCount() > 0) {
                        android.view.View dock = container.getChildAt(0);
                        dock.setPaddingRelative(0, dock.getPaddingTop(), 0, dock.getPaddingBottom());
                    }
                }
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
                float d = vh.view.getResources().getDisplayMetrics().density;
                vh.view.setPadding(Math.round(12 * d), vh.view.getPaddingTop(), 0, vh.view.getPaddingBottom());
                if (vh.view.getLayoutParams() instanceof ViewGroup.MarginLayoutParams) {
                    ((ViewGroup.MarginLayoutParams) vh.view.getLayoutParams()).setMarginStart(0);
                }
            }
        });
        return p;
    }

    /** The rows start where the official ones do: right after the rail, a little under the header. */
    public static void align(androidx.leanback.app.RowsSupportFragment f) {
        androidx.leanback.widget.VerticalGridView g = f.getVerticalGridView();
        if (g == null) return;
        float d = g.getResources().getDisplayMetrics().density;
        g.setPadding(0, 0, 0, g.getPaddingBottom());
        g.setClipToPadding(true);
        g.setWindowAlignment(androidx.leanback.widget.BaseGridView.WINDOW_ALIGN_NO_EDGE);
        g.setWindowAlignmentOffsetPercent(androidx.leanback.widget.BaseGridView.WINDOW_ALIGN_OFFSET_PERCENT_DISABLED);
        g.setWindowAlignmentOffset(Math.round(34 * d));
        g.setItemAlignmentOffsetPercent(0);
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
