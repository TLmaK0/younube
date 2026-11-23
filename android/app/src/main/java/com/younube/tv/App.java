package com.younube.tv;

import android.app.Application;

import org.schabi.newpipe.extractor.NewPipe;
import org.schabi.newpipe.extractor.localization.ContentCountry;
import org.schabi.newpipe.extractor.localization.Localization;

/** Starts the YouTube extractor once, in Spanish and for Spain. Nothing else is shared state. */
public class App extends Application {
    @Override
    public void onCreate() {
        super.onCreate();
        NewPipe.init(Http.downloader(), new Localization("es", "ES"), new ContentCountry("ES"));
        Store.init(this);
        Auth.init(this);
    }
}
