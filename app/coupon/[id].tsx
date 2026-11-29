import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useKeepAwake } from 'expo-keep-awake';
import Svg, { Circle } from 'react-native-svg';
import { getRedemption, type Redemption } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { formatClock } from '@/lib/checkin';
import { Loading, Txt } from '@/components/ui';

/**
 * Élő kupon: a pultos ránéz, és a ketyegő óra + forgó gyűrű mutatja,
 * hogy nem képernyőkép. 10 perc után lejár.
 */
export default function Coupon() {
  useKeepAwake();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, locale } = useT();
  const router = useRouter();
  const [r, setR] = useState<Redemption | null>(null);
  const [now, setNow] = useState(Date.now());
  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => { getRedemption(String(id)).then(setR).catch(() => router.back()); }, [id, router]);
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(i); }, []);
  useEffect(() => {
    const a = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 3000, easing: Easing.linear, useNativeDriver: true }));
    const b = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 900, useNativeDriver: true }),
    ]));
    a.start(); b.start();
    return () => { a.stop(); b.stop(); };
  }, [spin, pulse]);

  const left = r ? Math.max(0, Math.round((new Date(r.expires_at).getTime() - now) / 1000)) : 0;
  const expired = !!r && left <= 0;
  const bg = expired ? '#57534E' : '#1F5E4A';

  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      <SafeAreaView style={{ flex: 1, padding: 20, justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Txt variant="label" style={{ color: '#D7E9E1' }}>{t('coupon.label')}</Txt>
          <Pressable onPress={() => router.back()} hitSlop={12} accessibilityLabel={t('common.close')}
            style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="close" size={24} color="#fff" />
          </Pressable>
        </View>

        {!r ? <Loading /> : (
          <View style={{ alignItems: 'center', gap: 18 }}>
            <Txt variant="h2" style={{ color: '#fff', textAlign: 'center' }}>{r.deals?.title ?? t('deals.deal')}</Txt>
            <Txt variant="body" style={{ color: '#D7E9E1', textAlign: 'center' }}>{r.cafes?.name}</Txt>

            <View style={{ width: 250, height: 250, alignItems: 'center', justifyContent: 'center' }}>
              <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}>
                <Svg width={250} height={250} viewBox="0 0 250 250">
                  <Circle cx="125" cy="125" r="115" stroke="rgba(255,255,255,0.18)" strokeWidth="10" fill="none" />
                  {!expired ? <Circle cx="125" cy="125" r="115" stroke="#FCD34D" strokeWidth="10" fill="none" strokeLinecap="round" strokeDasharray="180 543" /> : null}
                </Svg>
              </Animated.View>
              <Txt style={{ color: '#fff', fontSize: 46, fontWeight: '800', letterSpacing: 6, fontVariant: ['tabular-nums'] }} selectable>{r.code}</Txt>
              <Animated.View style={{ opacity: expired ? 1 : pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }), marginTop: 8 }}>
                <Txt style={{ color: '#FCEAA8', fontSize: 20, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
                  {new Date(now).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </Txt>
              </Animated.View>
            </View>

            <View style={{ backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 999, paddingHorizontal: 18, paddingVertical: 10 }}>
              <Txt style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>
                {expired ? t('coupon.expired') : t('coupon.validFor', { time: formatClock(left) })}
              </Txt>
            </View>
          </View>
        )}

        <Txt variant="small" style={{ color: '#D7E9E1', textAlign: 'center' }}>{t('coupon.howto')}</Txt>
      </SafeAreaView>
    </View>
  );
}
