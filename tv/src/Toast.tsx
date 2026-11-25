// A short message at the bottom ("Guardado en Ver más tarde"), the same on every platform (issue #73).
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { u } from './ui';

const listeners = new Set<(m: string) => void>();

export function toast(message: string) {
  listeners.forEach(l => l(message));
}

export function ToastHost() {
  const [m, setM] = useState<string | null>(null);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | null = null;
    const l = (x: string) => {
      setM(x);
      if (t) clearTimeout(t);
      t = setTimeout(() => setM(null), 2500);
    };
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  if (!m) return null;
  return (
    <View pointerEvents="none" style={s.wrap}>
      <Text style={s.text}>{m}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: u(48), alignItems: 'center' },
  text: { color: '#fff', fontSize: u(20), backgroundColor: 'rgba(40,40,40,0.95)', paddingHorizontal: u(24), paddingVertical: u(12), borderRadius: u(10), overflow: 'hidden' },
});
