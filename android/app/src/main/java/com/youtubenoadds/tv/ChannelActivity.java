package com.youtubenoadds.tv;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;

import androidx.fragment.app.FragmentActivity;

/** A channel: subscribe, and all its videos in a grid that keeps loading. */
public class ChannelActivity extends FragmentActivity {
    public static void start(Context c, String url) {
        c.startActivity(new Intent(c, ChannelActivity.class).putExtra("url", url));
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (state == null) {
            ChannelGrid grid = new ChannelGrid();
            Bundle b = new Bundle();
            b.putString("url", getIntent().getStringExtra("url"));
            grid.setArguments(b);
            getSupportFragmentManager().beginTransaction().replace(android.R.id.content, grid).commit();
        }
    }
}
