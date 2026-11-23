package com.younube.tv;

import android.content.Context;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.leanback.widget.Presenter;

import com.bumptech.glide.Glide;

/** Every card, drawn as YouTube's TV app draws it: videos, pages, channels, actions, suggestions. */
public class CardPresenter extends Presenter {
    private static final int VIDEO = 0, CHANNEL = 1, SHORT = 2;
    private final Runnable onLibraryChanged;
    private final int kind;

    public CardPresenter(Runnable onLibraryChanged) {
        this(onLibraryChanged, VIDEO);
    }

    private CardPresenter(Runnable onLibraryChanged, int kind) {
        this.onLibraryChanged = onLibraryChanged;
        this.kind = kind;
    }

    /** A selector so channels get round cards and everything else the 16:9 card. */
    public static androidx.leanback.widget.PresenterSelector selector(Runnable onLibraryChanged) {
        CardPresenter video = new CardPresenter(onLibraryChanged, VIDEO);
        CardPresenter channel = new CardPresenter(onLibraryChanged, CHANNEL);
        CardPresenter shortCard = new CardPresenter(onLibraryChanged, SHORT);
        return new androidx.leanback.widget.PresenterSelector() {
            @Override
            public Presenter getPresenter(Object item) {
                if (item instanceof Channel) return channel;
                return item instanceof Video && ((Video) item).isShort ? shortCard : video;
            }

            @Override
            public Presenter[] getPresenters() {
                return new Presenter[]{video, channel, shortCard};
            }
        };
    }

    @Override
    public ViewHolder onCreateViewHolder(ViewGroup parent) {
        int layout = kind == CHANNEL ? R.layout.card_channel : R.layout.card_video;
        View v = LayoutInflater.from(parent.getContext()).inflate(layout, parent, false);
        if (kind == SHORT) {
            // Shorts are vertical cards, as in the official Shorts rows.
            float d = parent.getResources().getDisplayMetrics().density;
            v.getLayoutParams().width = Math.round(153 * d);
            v.findViewById(R.id.frame).getLayoutParams().height = Math.round(272 * d);
        }
        return new ViewHolder(v);
    }

    @Override
    public void onBindViewHolder(ViewHolder vh, Object item) {
        View v = vh.view;
        Context c = v.getContext();
        ImageView thumb = v.findViewById(R.id.thumb);
        TextView title = v.findViewById(R.id.title);
        TextView channel = v.findViewById(R.id.channel);
        v.setOnLongClickListener(null);
        v.setOnFocusChangeListener(null);
        if (item instanceof Channel) {
            Channel ch = (Channel) item;
            title.setText(ch.name);
            channel.setText(ch.detail != null ? ch.detail : ch.subscribers >= 0 ? Text.count(ch.subscribers) + " suscriptores" : "");
            Glide.with(c.getApplicationContext()).load(ch.avatar).circleCrop().into(thumb);
            v.setOnLongClickListener(x -> { Menus.channel(c, ch, onLibraryChanged); return true; });
            return;
        }
        TextView duration = v.findViewById(R.id.duration);
        TextView meta = v.findViewById(R.id.meta);
        TextView center = v.findViewById(R.id.center);
        View progress = v.findViewById(R.id.progress);
        LinearLayout badges = v.findViewById(R.id.badges);
        badges.removeAllViews();
        center.setVisibility(View.GONE);
        duration.setVisibility(View.GONE);
        progress.getLayoutParams().width = 0;
        progress.requestLayout();
        thumb.setImageDrawable(null);
        if (item instanceof Video) {
            Video video = (Video) item;
            title.setText(video.title);
            channel.setText(video.channel);
            meta.setText(metaLine(video));
            if (video.live) show(duration, "EN DIRECTO", 0xFFCC0000);
            else if (video.duration > 0) show(duration, Text.duration(video.duration), 0xCC000000);
            int pct = video.watchedPercent > 0 ? video.watchedPercent : Math.round(Store.progress(video.url) * 100);
            if (pct > 0 && !video.live) {
                v.findViewById(R.id.frame).post(() -> {
                    progress.getLayoutParams().width = (v.findViewById(R.id.frame).getWidth() - 4) * Math.min(pct, 100) / 100;
                    progress.requestLayout();
                });
            }
            if (video.badges != null) for (String b : video.badges.split("\u0000")) badges.addView(badge(c, b));
            load(c, video.thumb, thumb);
            v.setOnLongClickListener(x -> { Menus.video(c, video, onLibraryChanged); return true; });
            v.setOnFocusChangeListener((x, has) -> { if (has) Preview.focus(v, video); else Preview.blur(v); });
        } else if (item instanceof Playlist) {
            Playlist p = (Playlist) item;
            title.setText(p.gradient != null ? "" : p.title);
            channel.setText(p.detail);
            meta.setText("");
            if (p.thumb == null) { center.setVisibility(View.VISIBLE); center.setText(p.title); }
            if (p.gradient != null) {
                android.graphics.drawable.GradientDrawable g = new android.graphics.drawable.GradientDrawable(
                        android.graphics.drawable.GradientDrawable.Orientation.RIGHT_LEFT, p.gradient);
                g.setCornerRadius(12 * c.getResources().getDisplayMetrics().density);
                thumb.setImageDrawable(g);
                center.setTextSize(26);
                center.setTypeface(null, android.graphics.Typeface.BOLD);
            } else {
                center.setTextSize(20);
                load(c, p.thumb, thumb);
            }
        } else if (item instanceof Action) {
            Action a = (Action) item;
            title.setText(a.title);
            channel.setText(a.detail);
            meta.setText("");
            center.setVisibility(View.VISIBLE);
            center.setText(a.title);
        } else {
            title.setText(String.valueOf(item));
            channel.setText("Buscar");
            meta.setText("");
            center.setVisibility(View.VISIBLE);
            center.setText(String.valueOf(item));
        }
    }

    @Override
    public void onUnbindViewHolder(ViewHolder vh) {
        ImageView thumb = vh.view.findViewById(R.id.thumb);
        Glide.with(vh.view.getContext().getApplicationContext()).clear(thumb);
        Preview.blur(vh.view);
        vh.view.setOnLongClickListener(null);
    }

    private static String metaLine(Video v) {
        if (v.uploaded != null && v.views < 0) return v.uploaded;
        StringBuilder b = new StringBuilder();
        if (v.views >= 0) b.append(Text.views(v.views));
        if (v.uploaded != null) b.append(b.length() > 0 ? " • " : "").append(v.uploaded);
        return b.toString();
    }

    private static void show(TextView t, String text, int color) {
        t.setVisibility(View.VISIBLE);
        t.setText(text);
        t.getBackground().mutate().setTint(color);
    }

    private static TextView badge(Context c, String text) {
        TextView t = new TextView(c);
        t.setText(text);
        t.setTextColor(0xFFF1F1F1);
        t.setTextSize(13);
        t.setBackgroundResource(R.drawable.meta_badge_bg);
        int p = Math.round(4 * c.getResources().getDisplayMetrics().density);
        t.setPadding(p, 0, p, 0);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.setMarginEnd(p + 2);
        t.setLayoutParams(lp);
        return t;
    }

    private static void load(Context c, String url, ImageView into) {
        if (url == null || url.isEmpty()) return;
        int r = Math.round(12 * c.getResources().getDisplayMetrics().density);
        Glide.with(c.getApplicationContext()).load(url)
                .transform(new com.bumptech.glide.load.resource.bitmap.CenterCrop(),
                        new com.bumptech.glide.load.resource.bitmap.RoundedCorners(r))
                .into(into);
    }
}
