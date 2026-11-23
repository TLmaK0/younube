package com.younube.tv;

import android.graphics.Bitmap;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.KeyEvent;
import android.view.View;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.fragment.app.FragmentActivity;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;

/** Shows a code to enter at google.com/device and waits until it is entered (issue #56). */
public class LoginActivity extends FragmentActivity {
    private final Handler main = new Handler(Looper.getMainLooper());
    private TextView code, url, status;
    private ImageView qr;
    private Auth.Code current;
    private boolean failed;
    private int generation;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        setContentView(R.layout.activity_login);
        code = findViewById(R.id.code);
        url = findViewById(R.id.url);
        status = findViewById(R.id.status);
        qr = findViewById(R.id.qr);
        newCode();
    }

    private void newCode() {
        failed = false;
        int gen = ++generation;
        code.setText("···· ····");
        status.setText("Pidiendo un código a YouTube…");
        Bg.run(Auth::start, c -> {
            if (gen != generation) return;
            current = c;
            code.setText(c.user);
            String shown = c.url.replaceFirst("^https?://(www\\.)?", "");
            url.setText(shown);
            qr.setImageBitmap(qr(c.url));
            qr.setVisibility(View.VISIBLE);
            status.setText("Esperando a que introduzcas el código…");
            schedule(gen);
        }, e -> fail(gen, e));
    }

    private void schedule(int gen) {
        main.postDelayed(() -> {
            if (gen != generation || current == null) return;
            if (System.currentTimeMillis() > current.expiresAt) { newCode(); return; }
            Bg.run(() -> Auth.poll(current), done -> {
                if (gen != generation) return;
                if (done) {
                    String who = Auth.name();
                    Toast.makeText(this, "Sesión iniciada" + (who == null ? "" : " como " + who), Toast.LENGTH_LONG).show();
                    setResult(RESULT_OK);
                    finish();
                } else {
                    schedule(gen);
                }
            }, e -> {
                if (e.getMessage() != null && e.getMessage().contains("caducado")) newCode();
                else fail(gen, e);
            });
        }, current.interval * 1000L);
    }

    private void fail(int gen, Exception e) {
        if (gen != generation) return;
        failed = true;
        status.setText(Text.error(e) + "\nPulsa OK para pedir otro código.");
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        int k = e.getKeyCode();
        if (failed && e.getAction() == KeyEvent.ACTION_DOWN && (k == KeyEvent.KEYCODE_DPAD_CENTER || k == KeyEvent.KEYCODE_ENTER)) {
            newCode();
            return true;
        }
        return super.dispatchKeyEvent(e);
    }

    @Override
    protected void onDestroy() {
        generation++;
        main.removeCallbacksAndMessages(null);
        super.onDestroy();
    }

    private static Bitmap qr(String text) {
        try {
            int size = 360;
            BitMatrix m = new QRCodeWriter().encode(text, BarcodeFormat.QR_CODE, size, size);
            Bitmap b = Bitmap.createBitmap(size, size, Bitmap.Config.RGB_565);
            for (int x = 0; x < size; x++) {
                for (int y = 0; y < size; y++) b.setPixel(x, y, m.get(x, y) ? Color.BLACK : Color.WHITE);
            }
            return b;
        } catch (Exception e) {
            return null;
        }
    }
}
