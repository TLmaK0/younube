package com.youtubenoadds.tv;

import android.os.Handler;
import android.os.Looper;

import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Runs network work off the main thread and hands the result back on it. */
public final class Bg {
    public interface Ok<T> { void on(T value); }
    public interface Err { void on(Exception e); }

    static final ExecutorService POOL = Executors.newFixedThreadPool(6);
    static final Handler MAIN = new Handler(Looper.getMainLooper());

    private Bg() {}

    public static <T> void run(Callable<T> work, Ok<T> ok, Err err) {
        POOL.execute(() -> {
            try {
                T value = work.call();
                MAIN.post(() -> ok.on(value));
            } catch (Exception e) {
                MAIN.post(() -> err.on(e));
            }
        });
    }
}
