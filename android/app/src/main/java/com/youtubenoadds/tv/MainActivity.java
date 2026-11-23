package com.youtubenoadds.tv;

import android.os.Bundle;

import androidx.fragment.app.FragmentActivity;

/** The home screen: a left rail of sections (Inicio, Suscripciones, Biblioteca, Ajustes) and search. */
public class MainActivity extends FragmentActivity {
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (state == null) {
            getSupportFragmentManager().beginTransaction()
                    .replace(android.R.id.content, new MainFragment())
                    .commit();
        }
    }
}
