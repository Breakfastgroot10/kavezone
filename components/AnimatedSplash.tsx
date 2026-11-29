import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Ellipse, Path } from 'react-native-svg';
import { useTheme } from '@/lib/theme';
import { useT } from '@/lib/i18n';

const BEANS = [
  { x: -120, y: 60, r: '64deg', size: 30, delay: 300 },
  { x: 120, y: 90, r: '-52deg', size: 40, delay: 180 },
  { x: -30, y: 150, r: '12deg', size: 26, delay: 420 },
  { x: 60, y: -150, r: '-8deg', size: 24, delay: 360 },
  { x: -110, y: -110, r: '30deg', size: 22, delay: 240 },
];

function Bean({ size, color, crease }: { size: number; color: string; crease: string }) {
  return (
    <Svg width={size} height={size * 1.4} viewBox="0 0 40 56">
      <Ellipse cx="20" cy="28" rx="16" ry="24" fill={color} />
      <Path d="M20 7c-8 10 8 22 0 42" fill="none" stroke={crease} strokeWidth="3.4" strokeLinecap="round" />
    </Svg>
  );
}

/** Indításkor: logó + repülő kávébabok + név, kb. 1,6 mp. */
export function AnimatedSplash({ onDone }: { onDone: () => void }) {
  const c = useTheme();
  const { t } = useT();
  const logo = useRef(new Animated.Value(0)).current;
  const beans = useRef(BEANS.map(() => new Animated.Value(0))).current;
  const name = useRef(new Animated.Value(0)).current;
  const out = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!alive) return;
      if (reduce) {
        logo.setValue(1); name.setValue(1); beans.forEach((b) => b.setValue(1));
        setTimeout(() => alive && onDone(), 500);
        return;
      }
      Animated.sequence([
        Animated.parallel([
          Animated.spring(logo, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }),
          ...beans.map((b, i) => Animated.timing(b, { toValue: 1, duration: 700, delay: BEANS[i].delay, easing: Easing.out(Easing.back(1.6)), useNativeDriver: true })),
          Animated.timing(name, { toValue: 1, duration: 500, delay: 450, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        ]),
        Animated.delay(350),
        Animated.timing(out, { toValue: 0, duration: 320, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
      ]).start(() => alive && onDone());
    });
    return () => { alive = false; };
  }, [beans, logo, name, onDone, out]);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.splash, alignItems: 'center', justifyContent: 'center', opacity: out }]} pointerEvents="none">
      <View style={{ width: 120, height: 120, alignItems: 'center', justifyContent: 'center' }}>
        {BEANS.map((b, i) => (
          <Animated.View key={i} style={{
            position: 'absolute',
            opacity: beans[i],
            transform: [
              { translateX: beans[i].interpolate({ inputRange: [0, 1], outputRange: [0, b.x] }) },
              { translateY: beans[i].interpolate({ inputRange: [0, 1], outputRange: [0, b.y] }) },
              { rotate: beans[i].interpolate({ inputRange: [0, 1], outputRange: ['0deg', b.r] }) },
              { scale: beans[i].interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) },
            ],
          }}>
            <Bean size={b.size} color={c.bean} crease={c.beanCrease} />
          </Animated.View>
        ))}
        <Animated.View style={{
          width: 116, height: 116, borderRadius: 36, backgroundColor: '#FAF8F5', alignItems: 'center', justifyContent: 'center',
          shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 20, shadowOffset: { width: 0, height: 12 },
          transform: [{ scale: logo.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }], opacity: logo,
        }}>
          <Ionicons name="cafe-outline" size={64} color="#1F5E4A" />
        </Animated.View>
      </View>
      <Animated.View style={{ marginTop: 34, alignItems: 'center', opacity: name, transform: [{ translateY: name.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
        <Text style={{ fontSize: 40, fontWeight: '800', color: '#FAF8F5', letterSpacing: -0.5 }}>
          Kávé<Text style={{ color: '#A8D5C2' }}>Zone</Text>
        </Text>
        <Text style={{ marginTop: 6, fontSize: 15, color: '#D7E9E1' }}>{t('splash.tagline')}</Text>
      </Animated.View>
    </Animated.View>
  );
}
