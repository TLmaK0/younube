package com.youtubenoadds.tv;

import android.content.Context;

import java.util.ArrayList;
import java.util.List;

/** The quality choice: automatic (the screen's size) or a highest height, kept for every video. */
public final class Quality {
    static final int[] COMMON = {2160, 1440, 1080, 720, 480, 360};

    private Quality() {}

    /** {@code heights} are the ones on offer, highest first; the choice is saved, then {@code after} runs. */
    public static void choose(Context c, int[] heights, Runnable after) {
        List<String> labels = new ArrayList<>();
        List<Runnable> runs = new ArrayList<>();
        int now = Store.maxQuality();
        labels.add((now == 0 ? "✓ " : "") + "Automática");
        runs.add(() -> { Store.maxQuality(0); after.run(); });
        for (int h : heights) {
            labels.add((now == h ? "✓ " : "") + h + "p" + (h >= 2160 ? " (4K)" : ""));
            runs.add(() -> { Store.maxQuality(h); after.run(); });
        }
        Menus.show(c, "Calidad de vídeo", labels, runs);
    }
}
