package com.youtubenoadds.tv;

import android.content.Intent;
import android.os.Bundle;

import androidx.core.content.ContextCompat;
import androidx.fragment.app.Fragment;
import androidx.leanback.app.BrowseSupportFragment;
import androidx.leanback.widget.ArrayObjectAdapter;
import androidx.leanback.widget.HeaderItem;
import androidx.leanback.widget.ListRowPresenter;
import androidx.leanback.widget.PageRow;

public class MainFragment extends BrowseSupportFragment {
    static final long HOME = 1, SUBSCRIPTIONS = 2, LIBRARY = 3, SETTINGS = 4;

    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);
        setTitle(getString(R.string.app_name));
        setHeadersState(HEADERS_ENABLED);
        setHeadersTransitionOnBackEnabled(true);
        setBrandColor(ContextCompat.getColor(requireContext(), R.color.rail));
        setSearchAffordanceColor(ContextCompat.getColor(requireContext(), R.color.accent));
        setOnSearchClickedListener(v -> startActivity(new Intent(requireContext(), SearchActivity.class)));

        getMainFragmentRegistry().registerFragment(PageRow.class, new FragmentFactory<Fragment>() {
            @Override
            public Fragment createFragment(Object row) {
                return Section.of(((PageRow) row).getHeaderItem().getId());
            }
        });

        ArrayObjectAdapter rail = new ArrayObjectAdapter(new ListRowPresenter());
        rail.add(new PageRow(new HeaderItem(HOME, "Inicio")));
        rail.add(new PageRow(new HeaderItem(SUBSCRIPTIONS, "Suscripciones")));
        rail.add(new PageRow(new HeaderItem(LIBRARY, "Biblioteca")));
        rail.add(new PageRow(new HeaderItem(SETTINGS, "Ajustes")));
        setAdapter(rail);
    }
}
