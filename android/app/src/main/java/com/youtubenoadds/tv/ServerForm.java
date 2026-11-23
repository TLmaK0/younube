package com.youtubenoadds.tv;

import android.app.Activity;
import android.text.InputType;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * The first-run screen: one text field and one button, laid out top to bottom so the remote's
 * D-pad moves between them, and a failure line that always says WHY (a reason code first).
 */
final class ServerForm {
    interface Listener {
        void onServer(String url);
    }

    private ServerForm() {}

    static View build(Activity activity, String prefill, String error, Listener listener) {
        LinearLayout box = new LinearLayout(activity);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setBackgroundColor(0xFF0F0F0F);
        int pad = dp(activity, 48);
        box.setPadding(pad, pad, pad, pad);
        TextView failure = text(activity, 18, 0xFFFF6B6B);
        EditText input = input(activity, prefill);
        Button connect = new Button(activity);
        connect.setText(R.string.server_connect);
        connect.setFocusable(true);
        Runnable submit = () -> submit(input, failure, listener);
        connect.setOnClickListener(v -> submit.run());
        input.setOnEditorActionListener((v, id, event) -> {
            submit.run();
            return true;
        });
        box.addView(label(activity, R.string.server_title, 28, 0xFFFFFFFF));
        box.addView(label(activity, R.string.server_hint, 16, 0xFFAAAAAA));
        box.addView(input, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT));
        box.addView(connect);
        box.addView(failure);
        showFailure(failure, error);
        input.requestFocus();
        return box;
    }

    private static void submit(EditText input, TextView failure, Listener listener) {
        String url = ServerAddress.normalize(input.getText().toString());
        if (url != null) {
            listener.onServer(url);
            return;
        }
        showFailure(failure, input.getContext().getString(R.string.error_invalid_url));
        input.requestFocus();
    }

    private static void showFailure(TextView failure, String error) {
        failure.setText(error == null ? "" : error);
        failure.setVisibility(error == null ? View.GONE : View.VISIBLE);
    }

    private static EditText input(Activity activity, String prefill) {
        EditText input = new EditText(activity);
        input.setSingleLine(true);
        input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        input.setImeOptions(EditorInfo.IME_ACTION_GO);
        input.setTextColor(0xFFFFFFFF);
        input.setTextSize(TypedValue.COMPLEX_UNIT_SP, 22);
        input.setFocusable(true);
        input.setText(prefill);
        input.setSelection(prefill.length());
        return input;
    }

    private static TextView label(Activity activity, int resId, int sp, int color) {
        TextView view = text(activity, sp, color);
        view.setText(resId);
        return view;
    }

    private static TextView text(Activity activity, int sp, int color) {
        TextView view = new TextView(activity);
        view.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        view.setTextColor(color);
        view.setGravity(Gravity.CENTER);
        view.setPadding(0, dp(activity, 8), 0, dp(activity, 8));
        return view;
    }

    private static int dp(Activity activity, int value) {
        return Math.round(value * activity.getResources().getDisplayMetrics().density);
    }
}
