package com.youtubenoadds.tv;

import android.os.Bundle;
import android.widget.Toast;

import androidx.leanback.app.VerticalGridSupportFragment;
import androidx.leanback.widget.ArrayObjectAdapter;
import androidx.leanback.widget.FocusHighlight;
import androidx.leanback.widget.VerticalGridPresenter;

import org.schabi.newpipe.extractor.Page;
import org.schabi.newpipe.extractor.linkhandler.ListLinkHandler;

public class ChannelGrid extends VerticalGridSupportFragment {
    private ArrayObjectAdapter items;
    private String url;
    private Channel channel;
    private ListLinkHandler tab;
    private Page next;
    private boolean loading;

    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);
        url = requireArguments().getString("url");
        VerticalGridPresenter grid = new VerticalGridPresenter(FocusHighlight.ZOOM_FACTOR_MEDIUM, false);
        grid.setNumberOfColumns(4);
        grid.setShadowEnabled(false);
        setGridPresenter(grid);
        items = new ArrayObjectAdapter(new CardPresenter(null));
        setAdapter(items);
        setTitle("Canal");
        setOnItemViewClickedListener(Rows.clicks(requireContext()));
        setOnItemViewSelectedListener((vh, item, rvh, row) -> {
            int i = items.indexOf(item);
            if (i >= 0 && i > items.size() - 9 && next != null) more();
        });
        load();
    }

    private void load() {
        items.clear();
        items.add(new Action("Cargando canal…", "", null));
        Bg.run(() -> Yt.channel(url), page -> {
            if (!isAdded()) return;
            channel = page.channel;
            tab = page.handler;
            next = page.next;
            setTitle(channel.name + (page.subscribers >= 0 ? " · " + Text.count(page.subscribers) + " suscriptores" : ""));
            items.clear();
            items.add(subscribeAction());
            items.addAll(items.size(), page.items);
            if (page.items.isEmpty()) items.add(new Action("Este canal no tiene vídeos", "", null));
        }, e -> {
            items.clear();
            items.add(new Action("No se pudo abrir el canal", Text.error(e) + " — pulsa para reintentar", this::load));
        });
    }

    private Action subscribeAction() {
        boolean on = Store.subscribed(channel.url);
        return new Action(on ? "✓ Suscrito" : "Suscribirse", on ? "Pulsa para cancelar la suscripción" : "Sus vídeos saldrán en Suscripciones", () -> {
            boolean now = Store.toggleSubscription(channel);
            Toast.makeText(requireContext(), now ? "Suscrito a " + channel.name : "Suscripción cancelada", Toast.LENGTH_SHORT).show();
            items.replace(0, subscribeAction());
        });
    }

    private void more() {
        if (loading || tab == null) return;
        loading = true;
        Page page = next;
        Bg.run(() -> Yt.channelMore(tab, page), more -> {
            loading = false;
            if (!isAdded()) return;
            items.addAll(items.size(), more.items);
            next = more.next;
        }, e -> loading = false);
    }
}
