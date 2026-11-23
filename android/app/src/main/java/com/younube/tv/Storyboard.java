package com.younube.tv;

import android.graphics.Bitmap;
import android.widget.ImageView;

import com.bumptech.glide.Glide;
import com.bumptech.glide.request.target.CustomTarget;
import com.bumptech.glide.request.transition.Transition;

import org.schabi.newpipe.extractor.stream.Frameset;
import org.schabi.newpipe.extractor.stream.StreamInfo;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * YouTube's storyboard (issue #68): sheets of small frames of the video, one every few seconds.
 * Shows the frame for a position in an ImageView, cropping it out of its sheet.
 */
class Storyboard {
    private final Frameset frames;
    private final Map<Integer, Bitmap> sheets = new HashMap<>();
    private final Map<Integer, Boolean> loading = new HashMap<>();
    private long wanted = -1;
    private ImageView target;

    private Storyboard(Frameset frames) {
        this.frames = frames;
    }

    /** For a live stream: [sheet, left, top, right, bottom] of the frame at {@code ms}, or null. */
    interface Locator { int[] at(long ms); }

    /**
     * A live stream's storyboard: YouTube adds a 3x3 sheet (M&lt;n&gt;.jpg) for every nine media
     * segments, so the frame of a position is the frame of the HLS segment playing there.
     */
    static Storyboard live(String spec, java.util.function.LongUnaryOperator segmentAt) {
        if (spec == null) return null;
        String[] p = spec.split("#");
        if (p.length < 5) return null;
        String template = p[0];
        int w = Integer.parseInt(p[1]), h = Integer.parseInt(p[2]), cols = Integer.parseInt(p[3]), rows = Integer.parseInt(p[4]);
        int perSheet = cols * rows;
        return new Storyboard(null) {
            @Override
            int[] bounds(long ms) {
                long sq = segmentAt.applyAsLong(ms);
                if (sq < 0) return null;
                int i = (int) (sq % perSheet);
                int x = (i % cols) * w, y = (i / cols) * h;
                return new int[]{(int) (sq / perSheet), x, y, x + w, y + h};
            }

            @Override
            String url(int sheet) {
                return template.replace("$M", String.valueOf(sheet));
            }
        };
    }

    int[] bounds(long ms) {
        return frames.getFrameBoundsAt(ms);
    }

    String url(int sheet) {
        return sheet < 0 || sheet >= frames.getUrls().size() ? null : frames.getUrls().get(sheet);
    }

    /** The sharpest set no wider than 320 px, or null when YouTube has none for this video. */
    static Storyboard of(StreamInfo info) {
        List<Frameset> sets = info == null ? null : info.getPreviewFrames();
        if (sets == null || sets.isEmpty()) return null;
        Frameset best = null;
        for (Frameset f : sets) {
            if (f.getUrls().isEmpty() || f.getFrameWidth() > 320) continue;
            if (best == null || f.getFrameWidth() > best.getFrameWidth()) best = f;
        }
        return best == null ? null : new Storyboard(best);
    }

    void show(ImageView into, long positionMs) {
        target = into;
        wanted = positionMs;
        int[] b = bounds(positionMs);
        if (b == null) return;
        int page = b[0];
        Bitmap sheet = sheets.get(page);
        if (sheet != null) { crop(into, sheet, b); return; }
        String url = url(page);
        if (Boolean.TRUE.equals(loading.get(page)) || url == null) return;
        loading.put(page, true);
        Glide.with(into.getContext().getApplicationContext()).asBitmap().load(url)
                .into(new CustomTarget<Bitmap>() {
                    @Override
                    public void onResourceReady(Bitmap bitmap, Transition<? super Bitmap> t) {
                        sheets.put(page, bitmap);
                        loading.remove(page);
                        int[] now = target == null || wanted < 0 ? null : bounds(wanted);
                        if (now != null && now[0] == page) crop(target, bitmap, now);
                    }

                    @Override
                    public void onLoadCleared(android.graphics.drawable.Drawable placeholder) {
                        loading.remove(page);
                    }

                    @Override
                    public void onLoadFailed(android.graphics.drawable.Drawable error) {
                        loading.remove(page);
                    }
                });
    }

    private static void crop(ImageView into, Bitmap sheet, int[] b) {
        int left = Math.max(0, b[1]), top = Math.max(0, b[2]);
        int w = Math.min(sheet.getWidth() - left, b[3] - b[1]), h = Math.min(sheet.getHeight() - top, b[4] - b[2]);
        if (w <= 0 || h <= 0) return;
        into.setImageBitmap(Bitmap.createBitmap(sheet, left, top, w, h));
    }
}
