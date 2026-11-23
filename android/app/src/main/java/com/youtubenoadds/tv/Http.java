package com.youtubenoadds.tv;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

import okhttp3.OkHttpClient;
import okhttp3.RequestBody;
import okhttp3.ResponseBody;

import org.schabi.newpipe.extractor.downloader.Downloader;
import org.schabi.newpipe.extractor.downloader.Request;
import org.schabi.newpipe.extractor.downloader.Response;
import org.schabi.newpipe.extractor.exceptions.ReCaptchaException;

/** The one HTTP client of the app: the extractor's requests and the player's media go through it. */
public final class Http {
    static final String USER_AGENT =
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:128.0) Gecko/20100101 Firefox/128.0";

    public static final OkHttpClient CLIENT = new OkHttpClient.Builder()
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)
            .build();

    private Http() {}

    static Downloader downloader() {
        return new Downloader() {
            @Override
            public Response execute(Request request) throws IOException, ReCaptchaException {
                byte[] data = request.dataToSend();
                RequestBody body = data == null ? null : RequestBody.create(data);
                okhttp3.Request.Builder b = new okhttp3.Request.Builder()
                        .url(request.url())
                        .method(request.httpMethod(), body)
                        .header("User-Agent", USER_AGENT);
                for (Map.Entry<String, List<String>> h : request.headers().entrySet()) {
                    b.removeHeader(h.getKey());
                    for (String v : h.getValue()) b.addHeader(h.getKey(), v);
                }
                try (okhttp3.Response res = CLIENT.newCall(b.build()).execute()) {
                    if (res.code() == 429) throw new ReCaptchaException("reCaptcha", request.url());
                    ResponseBody rb = res.body();
                    return new Response(res.code(), res.message(), res.headers().toMultimap(),
                            rb == null ? null : rb.string(), res.request().url().toString());
                }
            }
        };
    }
}
