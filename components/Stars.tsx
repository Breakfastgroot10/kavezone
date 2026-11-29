import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/lib/theme';
import { Txt } from './ui';

export function Stars({ value, size = 14 }: { value: number | null | undefined; size?: number }) {
  const c = useTheme();
  const v = value ?? 0;
  return (
    <View style={{ flexDirection: 'row', gap: 1 }} accessibilityLabel={`${v.toFixed(1)} / 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Ionicons key={i} size={size} color={v >= i - 0.25 ? c.star : v >= i - 0.75 ? c.star : c.starOff}
          name={v >= i - 0.25 ? 'star' : v >= i - 0.75 ? 'star-half' : 'star-outline'} />
      ))}
    </View>
  );
}

export function StarInput({ label, value, onChange, big }: { label: string; value: number; onChange: (v: number) => void; big?: boolean }) {
  const c = useTheme();
  const size = big ? 38 : 28;
  return (
    <View style={{ gap: 6 }}>
      <Txt variant="label">{label}</Txt>
      <View style={{ flexDirection: 'row', gap: 4 }} accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 5, now: value }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => onChange(Math.max(1, Math.min(5, value + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Pressable key={i} hitSlop={4} onPress={() => { Haptics.selectionAsync().catch(() => {}); onChange(i); }}>
            <Ionicons name={value >= i ? 'star' : 'star-outline'} size={size} color={value >= i ? c.star : c.starOff} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}
