package com.younube.tv;

import android.content.Context;
import android.graphics.drawable.ColorDrawable;
import android.view.ViewGroup;

import androidx.leanback.widget.ImageCardView;
import androidx.leanback.widget.Presenter;

import com.bumptech.glide.Glide;

/** One presenter for every card: videos, channels, actions and search suggestions. */
public class CardPresenter extends Presenter {
    private final Runnable onLibraryChanged;

    public CardPresenter(Runnable onLibraryChanged) {
        this.onLibraryChanged = onLibraryChanged;
    }

    @Override
    public ViewHolder onCreateViewHolder(ViewGroup parent) {
        ImageCardView card = new ImageCardView(parent.getContext());
        card.setFocusable(true);
        card.setFocusableInTouchMode(true);
        card.setInfoVisibility(ImageCardView.CARD_REGION_VISIBLE_ALWAYS);
        return new ViewHolder(card);
    }

    @Override
    public void onBindViewHolder(ViewHolder vh, Object item) {
        ImageCardView card = (ImageCardView) vh.view;
        Context c = card.getContext();
        card.setOnLongClickListener(null);
        card.setBadgeImage(null);
        if (item instanceof Video) {
            Video v = (Video) item;
            size(card, 240, 135);
            card.setTitleText(v.title);
            card.setContentText(Text.line(v));
            image(card, v.thumb, false);
            card.setOnLongClickListener(x -> { Menus.video(c, v, onLibraryChanged); return true; });
        } else if (item instanceof Channel) {
            Channel ch = (Channel) item;
            size(card, 135, 135);
            card.setTitleText(ch.name);
            card.setContentText(ch.detail != null ? ch.detail : ch.subscribers >= 0 ? Text.count(ch.subscribers) + " suscriptores" : "Canal");
            image(card, ch.avatar, true);
            card.setOnLongClickListener(x -> { Menus.channel(c, ch, onLibraryChanged); return true; });
        } else if (item instanceof Action) {
            Action a = (Action) item;
            // As big as a video card, so grids keep their columns aligned.
            size(card, 240, 135);
            card.setMainImage(new ColorDrawable(0xFF272727));
            card.setTitleText(a.title);
            card.setContentText(a.detail);
        } else {
            textOnly(card, 200);
            card.setTitleText(String.valueOf(item));
            card.setContentText("Buscar");
        }
    }

    @Override
    public void onUnbindViewHolder(ViewHolder vh) {
        ImageCardView card = (ImageCardView) vh.view;
        Glide.with(card.getContext().getApplicationContext()).clear(card.getMainImageView());
        card.setMainImage(null);
        card.setOnLongClickListener(null);
    }

    private static void textOnly(ImageCardView card, int wDp) {
        size(card, wDp, 1);
        card.getMainImageView().setVisibility(android.view.View.GONE);
    }

    private static void size(ImageCardView card, int wDp, int hDp) {
        card.getMainImageView().setVisibility(android.view.View.VISIBLE);
        float d = card.getResources().getDisplayMetrics().density;
        card.setMainImageDimensions(Math.round(wDp * d), Math.round(hDp * d));
    }

    private static void image(ImageCardView card, String url, boolean round) {
        card.setMainImage(new ColorDrawable(0xFF272727));
        if (url == null || url.isEmpty()) return;
        var req = Glide.with(card.getContext().getApplicationContext()).load(url).centerCrop();
        if (round) req = req.circleCrop();
        req.into(card.getMainImageView());
    }
}
