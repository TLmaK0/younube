// Sign in with a TV code, as the former Java app's LoginActivity.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Qr } from './Qr';
import { useBack } from './tv';
import { C, u } from './ui';
import { signIn } from './youtube';

export function Login({ onDone }: { onDone: () => void }) {
  const [code, setCode] = useState<{ code: string; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // One sign-in per visit to this screen; leaving it cancels it (it must not close what comes next).
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    let alive = true;
    const s = signIn((c, url) => alive && setCode({ code: c, url }));
    s.done.then(() => alive && done.current(), e => alive && setError(String(e?.message ?? e)));
    return () => {
      alive = false;
      s.cancel();
    };
  }, []);
  useBack(
    useCallback(() => {
      onDone();
      return true;
    }, [onDone]),
  );

  return (
    <View style={s.screen}>
      <Text style={s.h}>Inicia sesión en YouNube</Text>
      {code ? (
        <View style={s.row}>
          <View style={s.steps}>
            <Text style={s.p}>En tu móvil u ordenador, ve a</Text>
            <Text style={s.url}>{code.url.replace(/^https?:\/\//, '')}</Text>
            <Text style={s.p}>e introduce este código</Text>
            <Text style={s.code}>{code.code}</Text>
          </View>
          <View style={s.qrBox}>
            {/* The link with the code already filled in (Google's page takes it as user_code). */}
            <Qr value={code.url + (code.url.includes('?') ? '&' : '?') + 'user_code=' + encodeURIComponent(code.code)} size={u(260)} />
            <Text style={s.qrHint}>O escanea este código con el móvil</Text>
          </View>
        </View>
      ) : error ? (
        <Text style={s.error}>{error}</Text>
      ) : (
        <ActivityIndicator color="#fff" size="large" />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' },
  h: { color: '#fff', fontSize: u(34), fontWeight: '700', marginBottom: u(40) },
  p: { color: C.sub, fontSize: u(22), marginVertical: u(6) },
  url: { color: '#3ea6ff', fontSize: u(28), fontWeight: '600', marginVertical: u(6) },
  code: { color: '#fff', fontSize: u(56), fontWeight: '700', letterSpacing: u(6), marginTop: u(20) },
  error: { color: '#f88', fontSize: u(20) },
  row: { flexDirection: 'row', alignItems: 'center' },
  steps: { alignItems: 'center', marginRight: u(80) },
  qrBox: { alignItems: 'center' },
  qrHint: { color: C.sub, fontSize: u(18), marginTop: u(16) },
});
