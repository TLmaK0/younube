// A card's menu (its long press), as YouTube's TV app: a panel on the right over the dimmed page, the
// focus kept inside; BACK closes it (issue #73).
import React, { useCallback } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { consumeLongPress, FocusGuide, useBack } from './tv';
import { u } from './ui';

export type MenuEntry = { label: string; onPress: () => void };

export function Menu({ title, entries, onClose }: { title: string; entries: MenuEntry[]; onClose: () => void }) {
  useBack(
    useCallback(() => {
      onClose();
      return true;
    }, [onClose]),
  );
  return (
    <View style={s.dim}>
      <FocusGuide trap style={s.panel}>
        <Text numberOfLines={3} style={s.title}>{title}</Text>
        <ScrollView>
          {entries.map((e, i) => (
            <Pressable
              key={e.label + i}
              focusable
              hasTVPreferredFocus={i === 0}
              onPress={() => {
                // The long OK that opened the menu ends here, on its first entry: not a choice.
                if (consumeLongPress()) return;
                onClose();
                e.onPress();
              }}
              style={({ focused }) => [s.item, focused && s.itemOn]}>
              {({ focused }) => <Text style={[s.label, focused && { color: '#000' }]}>{e.label}</Text>}
            </Pressable>
          ))}
        </ScrollView>
      </FocusGuide>
    </View>
  );
}

const s = StyleSheet.create({
  dim: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'flex-end' },
  panel: { width: u(460), height: '100%', backgroundColor: '#212121', paddingHorizontal: u(28), paddingTop: u(56) },
  title: { color: '#fff', fontSize: u(24), fontWeight: '700', marginBottom: u(24) },
  item: { height: u(56), borderRadius: u(10), justifyContent: 'center', paddingHorizontal: u(18) },
  itemOn: { backgroundColor: '#fff' },
  label: { color: '#fff', fontSize: u(21), fontWeight: '500' },
});
