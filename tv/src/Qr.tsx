// A QR code drawn as one SVG path (the sign-in's link, as YouTube's TV app shows next to its code).
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import qrcode from 'qrcode-generator';

export function Qr({ value, size }: { value: string; size: number }) {
  const { d, n } = useMemo(() => {
    const q = qrcode(0, 'M');
    q.addData(value);
    q.make();
    const count = q.getModuleCount();
    let path = '';
    for (let y = 0; y < count; y++) for (let x = 0; x < count; x++) if (q.isDark(y, x)) path += `M${x} ${y}h1v1h-1z`;
    return { d: path, n: count };
  }, [value]);
  // White with a quiet zone of 2 modules, so phones read it on a dark screen.
  const quiet = 2;
  return (
    <View style={[s.box, { width: size, height: size, borderRadius: size * 0.04 }]}>
      <Svg width={size} height={size} viewBox={`${-quiet} ${-quiet} ${n + quiet * 2} ${n + quiet * 2}`}>
        <Path d={d} fill="#000" />
      </Svg>
    </View>
  );
}

const s = StyleSheet.create({ box: { backgroundColor: '#fff', overflow: 'hidden' } });
