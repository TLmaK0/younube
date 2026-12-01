// The player's Configuración panel (#93), as YouTube's TV app 7.32
// (art/reference/youtube-tv-7.32/player-settings*.png): the page goes dark, the video shrinks to the
// left and the panel lists, on the right, each setting with its icon, its value under it and a
// chevron; a list (Calidad, Subtítulos, Pista de audio, Velocidad) replaces it with its title and
// a ✓ on the one chosen, focused when it opens. BACK goes from a list to the panel, then closes it.
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FocusGuide, useBack } from './tv';
import { Icon } from './Icon';
import { u } from './ui';
import type { AudioTrack, CaptionTrack, Quality } from './audio';

export type PlayerChoices = {
  quality: number; // 0: automatic
  captions?: string; // NAME, none: off
  audio?: AudioTrack; // the one playing
  rate: number;
  loop: boolean;
};

type Props = PlayerChoices & {
  qualities: Quality[];
  captionTracks: CaptionTrack[];
  audioTracks: AudioTrack[];
  onQuality: (h: number) => void;
  onCaptions: (name: string | undefined) => void;
  onAudio: (name: string) => void;
  onRate: (r: number) => void;
  onLoop: (on: boolean) => void;
  onClose: () => void;
};

/** Where the video goes while the panel is open (player-settings.png at 1280×720). */
export const SHRUNK = { position: 'absolute' as const, left: u(36), top: u(146), width: u(764), height: u(430), borderRadius: u(24), overflow: 'hidden' as const };

const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
export const speedLabel = (r: number) => (r === 1 ? 'Normal' : String(r).replace('.', ',') + '×');

type Row = { label: string; detail?: string; on?: boolean; pick: () => void };
type List = { title: string; rows: Row[] };

export function PlayerSettings(p: Props) {
  const [list, setList] = useState<List | null>(null);
  useBack(
    useCallback(() => {
      if (list) setList(null);
      else p.onClose();
      return true;
    }, [list, p.onClose]),
  );

  const top = p.qualities[0]?.height;
  const auto = top ? `Automática (${top}p)` : 'Automática';
  const captionLabel = p.captionTracks.find(t => t.name === p.captions)?.label;
  const pick = (f: () => void) => () => {
    f();
    setList(null);
  };

  const qualityList = (): List => ({
    title: 'Calidad del vídeo actual',
    rows: [
      { label: top ? `Automática • ${top}p` : 'Automática', detail: top ? `Máxima: ${top}p` : undefined, on: !p.quality, pick: pick(() => p.onQuality(0)) },
      ...p.qualities.map(q => ({ label: `${q.height}p`, on: p.quality === q.height, pick: pick(() => p.onQuality(q.height)) })),
    ],
  });
  const captionsList = (): List => ({
    title: 'Subtítulos',
    rows: [
      { label: 'Desactivados', on: !captionLabel, pick: pick(() => p.onCaptions(undefined)) },
      ...p.captionTracks.map(t => ({ label: t.label, on: t.name === p.captions, pick: pick(() => p.onCaptions(t.name)) })),
    ],
  });
  const audioList = (): List => ({
    title: 'Pista de audio',
    rows: p.audioTracks.map(t => ({ label: t.label, on: t.name === p.audio?.name, pick: pick(() => p.onAudio(t.name)) })),
  });
  const speedList = (): List => ({
    title: 'Velocidad del vídeo',
    rows: SPEEDS.map(r => ({ label: speedLabel(r), on: r === p.rate, pick: pick(() => p.onRate(r)) })),
  });

  if (list) {
    const chosen = Math.max(0, list.rows.findIndex(r => r.on));
    return (
      // Its own key: the panel's entries go, and the chosen one takes the focus, scrolled into view.
      <Panel key={list.title} title={list.title} at={chosen}>
        {list.rows.map((r, i) => (
          <Item key={list.title + i} first={i === chosen} label={r.label} detail={r.detail} end={r.on ? 'check' : undefined} onPress={r.pick} />
        ))}
      </Panel>
    );
  }
  const qualityNow = p.quality ? `${p.quality}p` : auto;
  return (
    <Panel key="Configuración" title="Configuración" at={0}>
      <Item first icon="hd" label="Calidad" detail={qualityNow} end="chevron" onPress={() => setList(qualityList())} />
      {p.captionTracks.length ? <Item icon="cc_outline" label="Subtítulos" detail={captionLabel ? 'Activados' : 'Desactivados'} end="chevron" onPress={() => setList(captionsList())} /> : null}
      {p.audioTracks.length && p.audio ? <Item icon="voice" label="Pista de audio" detail={p.audio.label} end="chevron" onPress={() => setList(audioList())} /> : null}
      <Item icon="speed" label="Velocidad" detail={speedLabel(p.rate)} end="chevron" onPress={() => setList(speedList())} />
      <Item icon="repeat" label="Repetir" end={p.loop ? 'box_checked' : 'box'} onPress={() => p.onLoop(!p.loop)} />
    </Panel>
  );
}

const ROW = u(72); // an entry and the gap under it

function Panel({ title, at, children }: { title: string; at: number; children: React.ReactNode }) {
  return (
    <View style={s.screen}>
      <FocusGuide trap style={s.panel}>
        <Text style={s.title}>{title}</Text>
        <ScrollView contentOffset={{ x: 0, y: Math.max(0, at - 3) * ROW }} contentContainerStyle={{ paddingBottom: u(24) }}>{children}</ScrollView>
      </FocusGuide>
    </View>
  );
}

function Item({ first, icon, label, detail, end, onPress }: { first?: boolean; icon?: string; label: string; detail?: string; end?: string; onPress: () => void }) {
  return (
    <Pressable focusable hasTVPreferredFocus={first} onPress={onPress} style={({ focused }) => [s.item, focused && s.itemOn]}>
      {({ focused }) => {
        const color = focused ? '#0f0f0f' : '#f1f1f1';
        return (
          <>
            {icon ? <View style={s.icon}><Icon name={icon} size={u(24)} color={color} /></View> : null}
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={[s.label, { color }]}>{label}</Text>
              {detail ? <Text numberOfLines={1} style={[s.detail, focused && { color: '#606060' }]}>{detail}</Text> : null}
            </View>
            {end ? <Icon name={end} size={u(24)} color={color} /> : null}
          </>
        );
      }}
    </Pressable>
  );
}

const s = StyleSheet.create({
  // The dark page behind the shrunk video (the video is drawn by Player, under this, at SHRUNK).
  screen: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 },
  panel: { position: 'absolute', left: u(836), top: 0, width: u(408), bottom: 0 },
  title: { color: '#f1f1f1', fontSize: u(23), fontWeight: '700', marginTop: u(26), marginBottom: u(22) },
  item: { flexDirection: 'row', alignItems: 'center', minHeight: u(64), borderRadius: u(12), backgroundColor: '#272727', paddingHorizontal: u(16), marginBottom: u(8) },
  itemOn: { backgroundColor: '#f1f1f1' },
  icon: { width: u(24), marginLeft: u(6), marginRight: u(22) },
  label: { fontSize: u(19), fontWeight: '500' },
  detail: { color: '#aaa', fontSize: u(14), marginTop: u(2) },
});
