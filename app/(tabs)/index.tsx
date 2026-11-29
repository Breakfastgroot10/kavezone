import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { listArticles, listCafes, type Article, type CafeWithStats } from '@/lib/api';
import { currentPosition, distanceM, formatDistance } from '@/lib/geo';
import { useT } from '@/lib/i18n';
import { useTheme, radius } from '@/lib/theme';
import { useAuth } from '@/lib/auth';
import { useCheckin, formatClock } from '@/lib/checkin';
import { DEMO } from '@/lib/supabase';
import { CafeCard } from '@/components/CafeCard';
import { Button, Card, Chip, Empty, Loading, Notice, Row, Screen, Txt } from '@/components/ui';

type Filter = 'all' | 'partner' | 'near' | 'top';

export default function Explore() {
  const c = useTheme();
  const { t, lang, locale } = useT();
  const router = useRouter();
  const { profile } = useAuth();
  const { active, secondsLeft } = useCheckin();
  const [cafes, setCafes] = useState<CafeWithStats[] | null>(null);
  const [news, setNews] = useState<Article | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [list, arts] = await Promise.all([listCafes(), listArticles().catch(() => [] as Article[])]);
      setCafes(list);
      setNews(arts[0] ?? null);
    } catch {
      setError(t('common.networkError'));
    }
  }, [t]);

  useEffect(() => { load(); }, [load]);

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const pickFilter = async (f: Filter) => {
    setFilter(f);
    if (f === 'near' && !pos) {
      try { const p = await currentPosition(); setPos({ lat: p.lat, lng: p.lng }); } catch { setFilter('all'); }
    }
  };

  const shown = useMemo(() => {
    if (!cafes) return [];
    const q = query.trim().toLocaleLowerCase(locale);
    let list = cafes.filter((x) => !q || `${x.name} ${x.address} ${x.city}`.toLocaleLowerCase(locale).includes(q));
    if (filter === 'partner') list = list.filter((x) => x.partner);
    if (filter === 'top') list = [...list].sort((a, b) => (b.stats?.avg_overall ?? 0) - (a.stats?.avg_overall ?? 0));
    if (filter === 'near' && pos) list = [...list].sort((a, b) => distanceM(pos.lat, pos.lng, a.lat, a.lng) - distanceM(pos.lat, pos.lng, b.lat, b.lng));
    return list;
  }, [cafes, query, filter, pos, locale]);

  const hello = profile?.display_name ? t('explore.helloName', { name: profile.display_name }) : t('explore.hello');

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <View style={{ gap: 4 }}>
        <Row gap={8}>
          <View style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="cafe" size={17} color={c.onAccent} />
          </View>
          <Txt variant="h3">KávéZone</Txt>
        </Row>
        <Txt variant="h1" style={{ marginTop: 10 }}>{hello}</Txt>
        <Txt variant="muted">{t('explore.subtitle')}</Txt>
        {DEMO ? <View style={{ marginTop: 10 }}><Notice tone="accent" icon="flask">{t('demo.banner')}</Notice></View> : null}
      </View>

      {active ? (
        <Card onPress={() => router.push(`/review/${active.cafe_id}`)} style={{ backgroundColor: c.accent, borderColor: c.accent }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Row gap={10} style={{ flex: 1 }}>
              <Ionicons name="checkmark-circle" size={26} color={c.onAccent} />
              <View style={{ flex: 1 }}>
                <Txt variant="h3" style={{ color: c.onAccent }} numberOfLines={1}>{t('checkin.activeAt', { name: active.cafe_name })}</Txt>
                <Txt variant="small" style={{ color: c.onAccent, opacity: 0.85 }}>{t('checkin.remaining', { time: formatClock(secondsLeft) })}</Txt>
              </View>
            </Row>
            <Txt variant="small" style={{ color: c.onAccent, fontWeight: '700' }}>{t('checkin.writeReview')} ›</Txt>
          </Row>
        </Card>
      ) : null}

      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.surface, borderRadius: radius.pill, borderWidth: 1, borderColor: c.line, paddingHorizontal: 16, minHeight: 48 }}>
          <Ionicons name="search" size={18} color={c.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('explore.search')}
            placeholderTextColor={c.muted}
            style={{ flex: 1, fontSize: 16, color: c.fg, paddingVertical: 10 }}
            returnKeyType="search"
            clearButtonMode="while-editing"
            accessibilityLabel={t('explore.search')}
          />
        </View>
        <Row gap={8} style={{ flexWrap: 'wrap' }}>
          <Chip label={t('explore.all')} selected={filter === 'all'} onPress={() => pickFilter('all')} />
          <Chip label={t('explore.near')} icon="navigate" selected={filter === 'near'} onPress={() => pickFilter('near')} />
          <Chip label={t('explore.partners')} icon="qr-code" selected={filter === 'partner'} onPress={() => pickFilter('partner')} />
          <Chip label={t('explore.top')} icon="star" selected={filter === 'top'} onPress={() => pickFilter('top')} />
        </Row>
      </View>

      {news ? (
        <Card onPress={() => router.push(`/article/${news.id}`)} style={{ backgroundColor: c.warmSoft, borderColor: c.warmLine }}>
          <Txt variant="label" style={{ color: c.warmFg }}>{t('explore.latestNews')}</Txt>
          <Txt variant="h3">{lang === 'en' && news.title_en ? news.title_en : news.title}</Txt>
          {news.lead ? <Txt variant="small" numberOfLines={2}>{lang === 'en' && news.lead_en ? news.lead_en : news.lead}</Txt> : null}
        </Card>
      ) : null}

      {error ? <Notice tone="danger" icon="cloud-offline">{error}</Notice> : null}

      {cafes === null && !error ? <Loading /> : null}

      {cafes && shown.length === 0 ? (
        <Empty icon="cafe-outline" title={t('explore.emptyTitle')} text={t('explore.emptyText')}
          action={<Button small variant="secondary" title={t('partner.cta')} onPress={() => router.push('/partner')} />} />
      ) : null}

      <View style={{ gap: 12 }}>
        {shown.map((cafe) => (
          <CafeCard
            key={cafe.id}
            cafe={cafe}
            distance={pos ? formatDistance(distanceM(pos.lat, pos.lng, cafe.lat, cafe.lng), locale) : null}
            onPress={() => router.push(`/cafe/${cafe.id}`)}
          />
        ))}
      </View>

      {cafes && cafes.length > 0 ? (
        <Pressable onPress={() => router.push('/partner')} style={{ alignItems: 'center', paddingVertical: 8 }}>
          <Txt variant="muted">{t('partner.footer')} <Txt variant="small" style={{ color: c.accent, fontWeight: '700' }}>{t('partner.cta')}</Txt></Txt>
        </Pressable>
      ) : null}
    </Screen>
  );
}
