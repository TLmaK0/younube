package com.youtubenoadds.tv;

/** A card that does something when pressed instead of opening a video or a channel. */
public class Action {
    public final String title;
    public final String detail;
    public final Runnable run;

    public Action(String title, String detail, Runnable run) {
        this.title = title;
        this.detail = detail;
        this.run = run;
    }
}
