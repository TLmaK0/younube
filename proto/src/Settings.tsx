// Configuración, as YouTube's TV app (android/art/reference/youtube-tv-5.30/settings*.png, #79): the
// options grouped on the left; the focused one's panel on the right, its choices as pills with ✓.
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Icon } from './Icon';
import { set as setSetting, Settings as S, useSettings } from './settings';
import { C, u } from './ui';

type Choice = { label: string; on: boolean; press: () => void };
type Option = { key: string; group: string; icon: string; title: string; text: string; note?: string; choices: Choice[] };

const VERSION = '0.2 (React Native, #73)';

export function Settings({ account, onSignIn, onSignOut, takeFocus }: { account: { name: string } | null; onSignIn: () => void; onSignOut: () => void; takeFocus: boolean }) {
  const s = useSettings();
  const pick = <K extends keyof S>(k: K, v: S[K]) => () => setSetting({ [k]: v } as Partial<S>);
  const options: Option[] = [
    account
      ? { key: 'account', group: 'CUENTA', icon: 'account', title: account.name, text: 'Has iniciado sesión con tu cuenta de Google.', choices: [{ label: 'Cerrar sesión', on: false, press: onSignOut }] }
      : { key: 'account', group: 'CUENTA', icon: 'account', title: 'Iniciar sesión', text: 'Con un código, desde el móvil o el ordenador: tus suscripciones, tu historial y tus listas.', choices: [{ label: 'Iniciar sesión', on: false, press: onSignIn }] },
    {
      key: 'autoplay', group: 'REPRODUCCIÓN', icon: 'next', title: 'Reproducción automática del siguiente vídeo', text: 'Cuando termine un vídeo, reproducir otro automáticamente',
      choices: [{ label: 'Activado', on: s.autoplay, press: pick('autoplay', true) }, { label: 'Desactivado', on: !s.autoplay, press: pick('autoplay', false) }],
    },
    {
      key: 'previews', group: 'REPRODUCCIÓN', icon: 'play', title: 'Vistas previas', text: 'Reproducir los vídeos sin sonido al detenerte en ellos',
      choices: [{ label: 'Activadas', on: s.previews, press: pick('previews', true) }, { label: 'Desactivadas', on: !s.previews, press: pick('previews', false) }],
    },
    {
      key: 'quality', group: 'REPRODUCCIÓN', icon: 'settings', title: 'Calidad de vídeo', text: 'La calidad más alta que usará YouNube en esta tele', note: 'Automática elige según tu conexión.',
      choices: ([0, 1080, 720, 480] as const).map(q => ({ label: q ? `${q}p` : 'Automática', on: s.quality === q, press: pick('quality', q) })),
    },
    { key: 'version', group: 'INFORMACIÓN', icon: 'list', title: 'Versión', text: VERSION, choices: [] },
  ];
  const [focused, setFocused] = useState('account');
  const shown = options.find(o => o.key === focused) ?? options[0];

  return (
    <View style={{ flex: 1 }}>
      <Text style={st.h}>Configuración</Text>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <ScrollView style={st.list}>
          {options.map((o, i) => (
            <View key={o.key}>
              {i === 0 || options[i - 1].group !== o.group ? <Text style={st.group}>{o.group}</Text> : null}
              <Pressable
                focusable
                hasTVPreferredFocus={takeFocus && i === 0}
                onFocus={() => setFocused(o.key)}
                onPress={() => o.choices.length === 1 && o.choices[0].press()}
                style={({ focused: f }) => [st.item, focused === o.key && st.itemShown, f && st.itemOn]}>
                {({ focused: f }) => <Text numberOfLines={1} style={[st.itemText, f && { color: '#000' }]}>{o.title}</Text>}
              </Pressable>
            </View>
          ))}
        </ScrollView>
        <View style={st.panel}>
          <View style={st.panelIcon}>
            <Icon name={shown.icon} size={u(56)} color="#fff" />
          </View>
          <Text style={st.panelTitle}>{shown.title}</Text>
          <Text style={st.panelText}>{shown.text}</Text>
          <View style={{ marginTop: u(36) }}>
            {shown.choices.map(c => (
              <Pressable key={c.label} focusable onPress={c.press} style={({ focused: f }) => [st.pill, f && st.pillOn]}>
                {({ focused: f }) => (
                  <>
                    <Text style={[st.pillText, f && { color: '#000' }]}>{c.label}</Text>
                    {c.on ? <Text style={[st.check, f && { color: '#000' }]}>✓</Text> : null}
                  </>
                )}
              </Pressable>
            ))}
          </View>
          {shown.note ? <Text style={st.note}>{shown.note}</Text> : null}
        </View>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  h: { color: '#fff', fontSize: u(34), fontWeight: '700', marginBottom: u(24) },
  list: { width: u(296), flexGrow: 0, borderRightWidth: 1, borderRightColor: '#333', paddingRight: u(16) },
  group: { color: C.sub, fontSize: u(15), fontWeight: '700', marginTop: u(12), marginBottom: u(6), marginLeft: u(12) },
  item: { height: u(52), borderRadius: u(10), justifyContent: 'center', paddingHorizontal: u(12) },
  itemShown: { backgroundColor: '#272727' },
  itemOn: { backgroundColor: '#f1f1f1' },
  itemText: { color: '#fff', fontSize: u(20), fontWeight: '500' },
  panel: { flex: 1, alignItems: 'center', paddingHorizontal: u(24) },
  panelIcon: { width: u(120), height: u(120), borderRadius: u(60), backgroundColor: '#272727', alignItems: 'center', justifyContent: 'center', marginTop: u(10) },
  panelTitle: { color: '#fff', fontSize: u(32), fontWeight: '700', marginTop: u(26), textAlign: 'center' },
  panelText: { color: C.sub, fontSize: u(19), marginTop: u(8), textAlign: 'center' },
  pill: { width: u(418), height: u(62), borderRadius: u(31), backgroundColor: '#272727', flexDirection: 'row', alignItems: 'center', paddingHorizontal: u(40), marginBottom: u(10) },
  pillOn: { backgroundColor: '#fff' },
  pillText: { color: '#fff', fontSize: u(20), fontWeight: '500', flex: 1 },
  check: { color: '#fff', fontSize: u(24) },
  note: { color: C.sub, fontSize: u(15), marginTop: u(26), textAlign: 'center' },
});
