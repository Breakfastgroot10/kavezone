import React, { useRef, useState } from 'react';
import { Animated, Pressable, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ONBOARDING_KEY, useT, type TKey } from '@/lib/i18n';
import { Button, Row, Txt } from '@/components/ui';

const SLIDES: { icon: React.ComponentProps<typeof Ionicons>['name']; title: TKey; text: TKey; color: string }[] = [
  { icon: 'cafe', title: 'onb.1t', text: 'onb.1x', color: '#1F5E4A' },
  { icon: 'qr-code', title: 'onb.2t', text: 'onb.2x', color: '#2A6F8F' },
  { icon: 'camera', title: 'onb.3t', text: 'onb.3x', color: '#9A3412' },
  { icon: 'pricetags', title: 'onb.4t', text: 'onb.4x', color: '#6D28D9' },
];

/** Első indításkor lapozható bemutató. */
export default function Onboarding() {
  const { t, lang, setLang } = useT();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const x = useRef(new Animated.Value(0)).current;
  const ref = useRef<Animated.FlatList<(typeof SLIDES)[number]> | null>(null);
  const [page, setPage] = useState(0);

  const finish = async () => {
    try { await AsyncStorage.setItem(ONBOARDING_KEY, '1'); } catch { /* nem baj */ }
    router.back();
  };
  const next = () => {
    if (page >= SLIDES.length - 1) { finish(); return; }
    ref.current?.scrollToIndex({ index: page + 1, animated: true });
  };
  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => setPage(Math.round(e.nativeEvent.contentOffset.x / width));

  const bg = x.interpolate({ inputRange: SLIDES.map((_, i) => i * width), outputRange: SLIDES.map((s) => s.color), extrapolate: 'clamp' });

  return (
    <Animated.View style={{ flex: 1, backgroundColor: bg }}>
      <SafeAreaView style={{ flex: 1 }}>
        <Row style={{ justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8 }}>
          <Pressable onPress={() => setLang(lang === 'hu' ? 'en' : 'hu')} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.16)' }} accessibilityLabel="Language">
            <Txt style={{ color: '#fff', fontWeight: '700' }}>{lang === 'hu' ? 'HU · en' : 'hu · EN'}</Txt>
          </Pressable>
          <Pressable onPress={finish} hitSlop={10}><Txt style={{ color: '#fff', fontWeight: '600' }}>{t('onb.skip')}</Txt></Pressable>
        </Row>
        <Animated.FlatList
          ref={ref}
          data={SLIDES}
          keyExtractor={(s) => s.title}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onEnd}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], { useNativeDriver: false })}
          scrollEventThrottle={16}
          renderItem={({ item, index }) => {
            const inR = [(index - 1) * width, index * width, (index + 1) * width];
            const scale = x.interpolate({ inputRange: inR, outputRange: [0.6, 1, 0.6], extrapolate: 'clamp' });
            const rot = x.interpolate({ inputRange: inR, outputRange: ['-25deg', '0deg', '25deg'], extrapolate: 'clamp' });
            const op = x.interpolate({ inputRange: inR, outputRange: [0, 1, 0], extrapolate: 'clamp' });
            const ty = x.interpolate({ inputRange: inR, outputRange: [40, 0, 40], extrapolate: 'clamp' });
            return (
              <View style={{ width, flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 28 }}>
                <Animated.View style={{ width: 170, height: 170, borderRadius: 52, backgroundColor: 'rgba(255,255,255,0.95)', alignItems: 'center', justifyContent: 'center', transform: [{ scale }, { rotate: rot }] }}>
                  <Ionicons name={item.icon} size={84} color={item.color} />
                </Animated.View>
                <Animated.View style={{ gap: 12, opacity: op, transform: [{ translateY: ty }] }}>
                  <Txt style={{ color: '#fff', fontSize: 30, fontWeight: '800', textAlign: 'center' }}>{t(item.title)}</Txt>
                  <Txt style={{ color: 'rgba(255,255,255,0.88)', fontSize: 17, lineHeight: 25, textAlign: 'center' }}>{t(item.text)}</Txt>
                </Animated.View>
              </View>
            );
          }}
        />
        <View style={{ paddingHorizontal: 24, paddingBottom: 20, gap: 18 }}>
          <Row gap={8} style={{ justifyContent: 'center' }}>
            {SLIDES.map((_, i) => {
              const w = x.interpolate({ inputRange: [(i - 1) * width, i * width, (i + 1) * width], outputRange: [8, 26, 8], extrapolate: 'clamp' });
              const o = x.interpolate({ inputRange: [(i - 1) * width, i * width, (i + 1) * width], outputRange: [0.4, 1, 0.4], extrapolate: 'clamp' });
              return <Animated.View key={i} style={{ height: 8, width: w, borderRadius: 4, backgroundColor: '#fff', opacity: o }} />;
            })}
          </Row>
          <Button title={page >= SLIDES.length - 1 ? t('onb.start') : t('onb.next')} onPress={next} variant="secondary" />
        </View>
      </SafeAreaView>
    </Animated.View>
  );
}
