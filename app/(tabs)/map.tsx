import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT, type Region } from 'react-native-maps';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { listCafes, visitedCafeIds, type CafeWithStats } from '@/lib/api';
import { currentPosition, distanceM, formatDistance } from '@/lib/geo';
import { useT } from '@/lib/i18n';
import { useTheme, radius } from '@/lib/theme';
import { useAuth } from '@/lib/auth';
import { Stars } from '@/components/Stars';
import { CafeCard } from '@/components/CafeCard';
import { Button, Notice, Row, Screen, Tag, Txt } from '@/components/ui';

const BUDAPEST: Region = { latitude: 47.4979, longitude: 19.0402, latitudeDelta: 0.07, longitudeDelta: 0.07 };

/**
 * iOS-en a react-native-maps az Apple Térképet használja – kulcs nélkül.
 * Androidon a saját buildben (APK) Google Maps-kulcs kell; ha nincs megadva,
 * a térkép helyett távolság szerint rendezett listát mutatunk, hogy az app ne omoljon össze.
 */
const MAPS_OK =
  Platform.OS !== 'android' ||
  Constants.executionEnvironment === 'storeClient' || // Expo Go-ban van beépített kulcs
  !!(Constants.expoConfig?.extra as { hasMapsKey?: boolean } | undefined)?.hasMapsKey;

export default function MapScreen() {
  return MAPS_OK ? <MapViewScreen /> : <NearbyList />;
}

function NearbyList() {
  const { t, locale } = useT();
  const router = useRouter();
  const [cafes, setCafes] = useState<CafeWithStats[] | null>(null);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);

  useFocusEffect(useCallback(() => { listCafes().then(setCafes).catch(() => setCafes([])); }, []));
  useEffect(() => { currentPosition().then((p) => setPos({ lat: p.lat, lng: p.lng })).catch(() => {}); }, []);

  const list = (cafes ?? []).slice().sort((a, b) =>
    pos ? distanceM(pos.lat, pos.lng, a.lat, a.lng) - distanceM(pos.lat, pos.lng, b.lat, b.lng) : a.name.localeCompare(b.name, locale));

  return (
    <Screen>
      <Txt variant="h1">{t('map.title')}</Txt>
      <Notice tone="accent" icon="map-outline">{t('map.noKey')}</Notice>
      <View style={{ gap: 12 }}>
        {list.map((cafe) => (
          <CafeCard key={cafe.id} cafe={cafe}
            distance={pos ? formatDistance(distanceM(pos.lat, pos.lng, cafe.lat, cafe.lng), locale) : null}
            onPress={() => router.push(`/cafe/${cafe.id}`)} />
        ))}
      </View>
    </Screen>
  );
}

function MapViewScreen() {
  const c = useTheme();
  const { t, num } = useT();
  const router = useRouter();
  const { userId } = useAuth();
  const mapRef = useRef<MapView>(null);
  const [cafes, setCafes] = useState<CafeWithStats[]>([]);
  const [visited, setVisited] = useState<Set<string>>(new Set());
  const [sel, setSel] = useState<CafeWithStats | null>(null);

  const load = useCallback(async () => {
    try {
      const [list, v] = await Promise.all([listCafes(), userId ? visitedCafeIds() : Promise.resolve(new Set<string>())]);
      setCafes(list);
      setVisited(v);
    } catch { /* offline */ }
  }, [userId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  useEffect(() => {
    currentPosition()
      .then((p) => mapRef.current?.animateToRegion({ latitude: p.lat, longitude: p.lng, latitudeDelta: 0.03, longitudeDelta: 0.03 }, 600))
      .catch(() => {});
  }, []);

  const locateMe = async () => {
    try {
      const p = await currentPosition();
      mapRef.current?.animateToRegion({ latitude: p.lat, longitude: p.lng, latitudeDelta: 0.02, longitudeDelta: 0.02 }, 500);
    } catch { /* nincs engedély */ }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        provider={PROVIDER_DEFAULT}
        initialRegion={BUDAPEST}
        showsUserLocation
        showsCompass={false}
        onPress={() => setSel(null)}
      >
        {cafes.map((cafe) => (
          <Marker
            key={cafe.id}
            coordinate={{ latitude: cafe.lat, longitude: cafe.lng }}
            onPress={(e) => { e.stopPropagation?.(); setSel(cafe); }}
            tracksViewChanges={false}
            accessibilityLabel={cafe.name}
          >
            <View style={[pin.wrap, { backgroundColor: cafe.partner ? c.accent : c.surface, borderColor: cafe.partner ? c.surface : c.lineStrong }, sel?.id === cafe.id && { transform: [{ scale: 1.2 }] }]}>
              <Ionicons name="cafe" size={16} color={cafe.partner ? c.onAccent : c.bean} />
            </View>
          </Marker>
        ))}
      </MapView>

      <SafeAreaView edges={['top']} style={{ position: 'absolute', top: 0, left: 0, right: 0 }} pointerEvents="box-none">
        <Row style={{ justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 8 }}>
          <View style={[float.pill, { backgroundColor: c.surface }]}>
            <Txt variant="h3">{t('map.title')}</Txt>
          </View>
          <Pressable onPress={locateMe} style={[float.btn, { backgroundColor: c.surface }]} accessibilityLabel={t('map.locate')}>
            <Ionicons name="navigate" size={20} color={c.accent} />
          </Pressable>
        </Row>
      </SafeAreaView>

      {sel ? (
        <View style={[float.sheet, { backgroundColor: c.surface, borderColor: c.line }]}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Txt variant="h3">{sel.name}</Txt>
              <Txt variant="muted">{sel.address}</Txt>
              <Row gap={6}>
                {sel.stats && sel.stats.review_count > 0 ? (
                  <>
                    <Stars value={sel.stats.avg_overall} size={13} />
                    <Txt variant="muted" style={{ fontSize: 13 }}>{num(sel.stats.avg_overall ?? 0, 1)} ({sel.stats.review_count})</Txt>
                  </>
                ) : <Txt variant="muted" style={{ fontSize: 13 }}>{t('cafe.noReviews')}</Txt>}
              </Row>
              <Row gap={6} style={{ marginTop: 2, flexWrap: 'wrap' }}>
                {sel.partner ? <Tag label={t('cafe.partner')} icon="qr-code" /> : null}
                {sel.partner ? (visited.has(sel.id)
                  ? <Tag tone="warm" icon="pricetag" label={t('map.dealsOpen')} />
                  : <Tag tone="muted" icon="lock-closed" label={t('map.dealsLocked')} />) : null}
              </Row>
            </View>
            <Pressable onPress={() => setSel(null)} hitSlop={10} accessibilityLabel={t('common.close')}>
              <Ionicons name="close-circle" size={26} color={c.muted} />
            </Pressable>
          </Row>
          <Button title={t('map.open')} icon="arrow-forward" onPress={() => router.push(`/cafe/${sel.id}`)} />
        </View>
      ) : null}
    </View>
  );
}

const pin = StyleSheet.create({
  wrap: {
    width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 2,
    shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 3,
  },
});

const float = StyleSheet.create({
  pill: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.pill, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  btn: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  sheet: {
    position: 'absolute', left: 12, right: 12, bottom: Platform.OS === 'ios' ? 16 : 12, borderRadius: radius.lg, padding: 16, gap: 14, borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 8,
  },
});
