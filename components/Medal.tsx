import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop, G } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { TIERS } from '@/lib/medals';
import { useTheme } from '@/lib/theme';

/** Érme-medál: bronz / ezüst / arany, -1 = még nincs meg (szürke). */
export function Medal({ tier, icon, size = 76, id }: { tier: number; icon: React.ComponentProps<typeof Ionicons>['name']; size?: number; id: string }) {
  const c = useTheme();
  const locked = tier < 0;
  const t = TIERS[Math.max(0, tier)];
  const dark = locked ? c.lineStrong : t.dark;
  const mid = locked ? c.surface2 : t.mid;
  const light = locked ? c.surface : t.light;
  const gid = `m-${id}`;
  const stars = locked ? 0 : tier + 1;
  return (
    <View style={{ width: size, height: size * 1.18, alignItems: 'center' }}>
      <Svg width={size} height={size * 1.18} viewBox="0 0 100 118">
        <Defs>
          <LinearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={light} />
            <Stop offset="0.55" stopColor={mid} />
            <Stop offset="1" stopColor={dark} />
          </LinearGradient>
        </Defs>
        {/* szalag */}
        <Path d="M30 70 L22 114 L38 104 L46 116 L52 76 Z" fill={locked ? c.line : '#1F5E4A'} opacity={locked ? 1 : 0.9} />
        <Path d="M70 70 L78 114 L62 104 L54 116 L48 76 Z" fill={locked ? c.lineStrong : '#2A7A60'} opacity={locked ? 1 : 0.9} />
        {/* érme */}
        <Circle cx="50" cy="48" r="42" fill={dark} />
        <Circle cx="50" cy="46" r="40" fill={`url(#${gid})`} />
        <Circle cx="50" cy="46" r="31" fill="none" stroke={light} strokeOpacity={locked ? 0.6 : 0.7} strokeWidth="2" />
        <G opacity={0.9}>
          {Array.from({ length: stars }).map((_, k) => {
            const x = 50 + (k - (stars - 1) / 2) * 12;
            return <Path key={k} transform={`translate(${x - 5} 78) scale(0.42)`} d="M12 2l3 7 7 .6-5.3 4.6 1.6 7L12 17.3 5.7 21.2l1.6-7L2 9.6 9 9z" fill={light} />;
          })}
        </G>
      </Svg>
      <View style={{ position: 'absolute', top: size * 0.24, alignItems: 'center', justifyContent: 'center', width: size }}>
        <Ionicons name={locked ? 'lock-closed' : icon} size={size * 0.34} color={locked ? c.muted : dark} />
      </View>
    </View>
  );
}
