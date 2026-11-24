// Configuración (prototype, issue #73): the account; the rest of the Android app's settings come later.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { u, C } from './ui';

export function Settings({ account, onSignIn, onSignOut, takeFocus }: { account: { name: string } | null; onSignIn: () => void; onSignOut: () => void; takeFocus: boolean }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={s.h}>Configuración</Text>
      <Text style={s.group}>CUENTA</Text>
      <Pressable focusable hasTVPreferredFocus={takeFocus} onPress={account ? onSignOut : onSignIn} style={({ focused }) => [s.item, focused && s.itemOn]}>
        {({ focused }) => (
          <>
            <Text style={[s.title, focused && { color: '#000' }]}>{account ? 'Cerrar sesión' : 'Iniciar sesión'}</Text>
            <Text style={[s.sub, focused && { color: '#333' }]}>{account ? account.name : 'Con un código, desde el móvil'}</Text>
          </>
        )}
      </Pressable>
      <Text style={s.group}>INFORMACIÓN</Text>
      <View style={s.item}>
        <Text style={s.title}>Versión</Text>
        <Text style={s.sub}>Prototipo React Native (#73)</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  h: { color: '#fff', fontSize: u(34), fontWeight: '700', marginBottom: u(24) },
  group: { color: C.sub, fontSize: u(15), fontWeight: '600', marginTop: u(16), marginBottom: u(8) },
  item: { width: u(520), borderRadius: u(12), paddingVertical: u(12), paddingHorizontal: u(18) },
  itemOn: { backgroundColor: '#fff' },
  title: { color: '#fff', fontSize: u(21), fontWeight: '500' },
  sub: { color: C.sub, fontSize: u(16), marginTop: u(4) },
});
