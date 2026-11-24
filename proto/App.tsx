// YouNube on React Native for TV: one codebase for Android TV, Apple TV and webOS (issue #73 prototype).
import React, { useCallback, useEffect, useState } from 'react';
import { Platform, Settings, StatusBar, View } from 'react-native';
import { Home } from './src/Home';
import { Login } from './src/Login';
import { Player } from './src/Player';
import { signedIn, Video } from './src/youtube';

type Screen = { name: 'home' } | { name: 'login' } | { name: 'player'; video: Video };

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const [account, setAccount] = useState(false);
  const toHome = useCallback(() => {
    signedIn().then(setAccount, () => {});
    setScreen({ name: 'home' });
  }, []);
  useEffect(() => {
    signedIn().then(setAccount, () => {});
    // Testing on the Apple TV simulator, where keys can't be sent: `simctl launch … -play <videoId>`.
    const play = Platform.OS === 'ios' ? Settings.get('play') : null;
    if (typeof play === 'string' && play) setScreen({ name: 'player', video: { kind: 'video', id: play, title: '' } });
  }, []);
  return (
    <View style={{ flex: 1, backgroundColor: '#0f0f0f' }}>
      <StatusBar hidden />
      {screen.name === 'home' ? (
        <Home signedIn={account} onPlay={v => setScreen({ name: 'player', video: v })} onAccount={() => setScreen({ name: 'login' })} />
      ) : null}
      {screen.name === 'login' ? <Login onDone={toHome} /> : null}
      {screen.name === 'player' ? <Player video={screen.video} onBack={toHome} /> : null}
    </View>
  );
}
