package com.youtubenoadds.tv;

import org.schabi.newpipe.extractor.Image;

import java.util.List;
import java.util.Locale;

/** How numbers, durations and pictures are shown. */
public final class Text {
    private Text() {}

    /** The picture closest to 360 px high: sharp on a card, light to download. */
    static String thumb(List<Image> images) {
        if (images == null || images.isEmpty()) return null;
        Image best = images.get(0);
        for (Image i : images) {
            int h = i.getHeight() <= 0 ? 360 : i.getHeight();
            int bh = best.getHeight() <= 0 ? 360 : best.getHeight();
            if (Math.abs(h - 360) < Math.abs(bh - 360)) best = i;
        }
        String u = best.getUrl();
        return u.startsWith("//") ? "https:" + u : u;
    }

    public static String duration(long s) {
        if (s <= 0) return "";
        long h = s / 3600, m = (s % 3600) / 60, sec = s % 60;
        return h > 0 ? String.format(Locale.ROOT, "%d:%02d:%02d", h, m, sec)
                : String.format(Locale.ROOT, "%d:%02d", m, sec);
    }

    public static String count(long n) {
        if (n < 0) return "";
        if (n < 1000) return String.valueOf(n);
        if (n < 1_000_000) return (n / 1000) + " mil";
        double m = n / 1_000_000.0;
        return (m < 10 ? String.format(new Locale("es", "ES"), "%.1f", m) : String.valueOf((long) m)) + " M";
    }

    /** "hace 3 días" from an epoch-millis date; null when unknown. */
    public static String ago(long millis) {
        if (millis <= 0) return null;
        long s = Math.max(0, (System.currentTimeMillis() - millis) / 1000);
        if (s < 3600) return unit(Math.max(1, s / 60), "minuto", "minutos");
        if (s < 86400) return unit(s / 3600, "hora", "horas");
        if (s < 7 * 86400) return unit(s / 86400, "día", "días");
        if (s < 30 * 86400) return unit(s / (7 * 86400), "semana", "semanas");
        if (s < 365 * 86400) return unit(s / (30 * 86400), "mes", "meses");
        return unit(s / (365 * 86400), "año", "años");
    }

    private static String unit(long n, String one, String many) {
        return "hace " + n + " " + (n == 1 ? one : many);
    }

    public static String views(long n) {
        return n < 0 ? "" : count(n) + " visualizaciones";
    }

    /** "Canal · 12:34 · 1,2 M visualizaciones · hace 2 días" with what is known. */
    public static String line(Video v) {
        StringBuilder b = new StringBuilder();
        add(b, v.channel);
        add(b, v.live ? "EN DIRECTO" : duration(v.duration));
        add(b, views(v.views));
        add(b, v.uploaded);
        return b.toString();
    }

    private static void add(StringBuilder b, String part) {
        if (part == null || part.isEmpty()) return;
        if (b.length() > 0) b.append(" · ");
        b.append(part);
    }

    /** A failure as the person reads it: what went wrong, never a blank screen. */
    public static String error(Exception e) {
        String name = e.getClass().getSimpleName();
        String msg = e.getMessage();
        if (name.contains("ReCaptcha")) return "YouTube pide verificación (demasiadas peticiones). Espera unos minutos.";
        if (e instanceof java.io.IOException) return "Sin conexión con YouTube: " + (msg == null ? name : msg);
        return name + (msg == null ? "" : ": " + msg);
    }
}
