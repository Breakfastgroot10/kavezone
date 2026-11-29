import React, { useCallback, useState } from 'react';
import { Alert, Linking, Platform, Pressable, View } from 'react-native';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import {
  blockUser, deleteReview, getCafe, listDeals, listReviews, myPoints, redeemDeal, reportReview, visitedCafeIds,
  type CafeWithStats, type Deal, type Review,
} from '@/lib/api';
import { photoUrl, DEMO } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { useCheckin, formatClock } from '@/lib/checkin';
import { useT } from '@/lib/i18n';
import { useTheme, radius } from '@/lib/theme';
import { coffeeName } from '@/lib/coffees';
import { errorText } from '@/lib/errors';
import { Stars } from '@/components/Stars';
import { Button, Card, Empty, Loading, Notice, Row, Screen, Section, Tag, Txt } from '@/components/ui';

export default function CafeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const cafeId = String(id);
  const c = useTheme();
  const { t, lang, num, date } = useT();
  const router = useRouter();
  const { userId } = useAuth();
  const { active, secondsLeft, activateDemo } = useCheckin();
  const [cafe, setCafe] = useState<CafeWithStats | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [visited, setVisited] = useState(false);
  const [avail, setAvail] = useState(0);
  const [pending, setPending] = useState(0);
  const [error, setError] = useState(false);
  const [busyDeal, setBusyDeal] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [cf, rv] = await Promise.all([getCafe(cafeId), listReviews(cafeId)]);
      setCafe(cf); setReviews(rv);
      if (userId) {
        const [v, d, p] = await Promise.all([visitedCafeIds(), listDeals(cafeId), myPoints()]);
        setVisited(v.has(cafeId)); setDeals(d);
        const row = p.find((x) => x.cafe_id === cafeId);
        setAvail(row?.available ?? 0); setPending(row?.pending ?? 0);
      }
    } catch { setError(true); }
  }, [cafeId, userId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (error && !cafe) return <Screen edges={[]}><Empty icon="cafe-outline" title={t('common.notFound')} /></Screen>;
  if (!cafe) return <Screen edges={[]}><Loading /></Screen>;

  const activeHere = active?.cafe_id === cafeId;
  const isOwner = !!userId && cafe.owner_id === userId;
  const s = cafe.stats;

  const openMaps = () => {
    const q = encodeURIComponent(`${cafe.name}, ${cafe.address}, ${cafe.city}`);
    const url = Platform.OS === 'ios'
      ? `https://maps.apple.com/?q=${q}&ll=${cafe.lat},${cafe.lng}`
      : `geo:${cafe.lat},${cafe.lng}?q=${q}`;
    Linking.openURL(url).catch(() => {});
  };

  const startReview = () => {
    if (!userId) { router.push('/login'); return; }
    router.push(`/review/${cafeId}`);
  };

  const redeem = (d: Deal) => {
    Alert.alert(d.title, t('deals.confirm', { n: d.cost_points }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('deals.redeem'),
        onPress: async () => {
          setBusyDeal(d.id);
          try {
            const r = await redeemDeal(d.id);
            router.push(`/coupon/${r.redemption_id}`);
            load();
          } catch (e) { Alert.alert(errorText(e, t)); } finally { setBusyDeal(null); }
        },
      },
    ]);
  };

  const reviewMenu = (r: Review) => {
    if (!userId) { router.push('/login'); return; }
    if (r.user_id === userId) {
      Alert.alert(t('review.mine'), undefined, [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('review.delete'), style: 'destructive', onPress: async () => { try { await deleteReview(r.id, r.photo_path); load(); } catch (e) { Alert.alert(errorText(e, t)); } } },
      ]);
      return;
    }
    const report = (reason: string) => async () => {
      try { await reportReview(r.id, reason); Alert.alert(t('report.thanks'), t('report.thanksText')); } catch (e) { Alert.alert(errorText(e, t)); }
    };
    // Androidon egy ablakban legfeljebb 3 gomb fér el, ezért két lépésben
    Alert.alert(t('report.menu'), undefined, [
      {
        text: t('report.title'),
        onPress: () => Alert.alert(t('report.title'), t('report.text'), [
          { text: t('report.fake'), onPress: report('fake') },
          { text: t('report.notHere'), onPress: report('not_here') },
          { text: t('report.offensive'), onPress: report('offensive') },
        ], { cancelable: true }),
      },
      {
        text: t('report.block'), style: 'destructive',
        onPress: async () => { try { await blockUser(userId, r.user_id); load(); } catch (e) { Alert.alert(errorText(e, t)); } },
      },
      { text: t('common.cancel'), style: 'cancel' },
    ]);
  };

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: cafe.name }} />
      {cafe.cover_url ? (
        <Image source={{ uri: cafe.cover_url }} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: radius.lg, backgroundColor: c.surface2 }} contentFit="cover" />
      ) : null}

      <View style={{ gap: 6 }}>
        <Row gap={8} style={{ flexWrap: 'wrap' }}>
          {cafe.partner ? <Tag label={t('cafe.partner')} icon="qr-code" /> : <Tag tone="muted" label={t('cafe.notPartner')} />}
          {visited ? <Tag tone="warm" icon="footsteps" label={t('cafe.visited')} /> : null}
        </Row>
        <Txt variant="h1">{cafe.name}</Txt>
        <Pressable onPress={openMaps} accessibilityRole="link">
          <Row gap={6}><Ionicons name="location-outline" size={16} color={c.accent} /><Txt variant="small" style={{ color: c.accent, fontWeight: '600' }}>{cafe.address}, {cafe.city}</Txt></Row>
        </Pressable>
        {cafe.hours ? <Row gap={6}><Ionicons name="time-outline" size={16} color={c.muted} /><Txt variant="muted">{cafe.hours}</Txt></Row> : null}
        {cafe.description ? <Txt variant="body" style={{ marginTop: 4 }}>{cafe.description.replace(/^\[DEMO\]\s*/, '')}</Txt> : null}
      </View>

      <Card style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
        <View style={{ alignItems: 'center', width: 86, gap: 4 }}>
          <Txt style={{ fontSize: 40, fontWeight: '800', color: c.fg }}>{s && s.review_count ? num(s.avg_overall ?? 0, 1) : '–'}</Txt>
          <Stars value={s?.avg_overall ?? 0} size={12} />
          <Txt variant="muted" style={{ fontSize: 12 }}>{t('cafe.reviewsN', { n: s?.review_count ?? 0 })}</Txt>
        </View>
        <View style={{ flex: 1, gap: 8 }}>
          {([['taste', s?.avg_taste], ['value', s?.avg_value], ['mood', s?.avg_mood]] as const).map(([k, v]) => (
            <View key={k} style={{ gap: 3 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Txt variant="small">{t(`review.${k}`)}</Txt>
                <Txt variant="small" style={{ fontWeight: '700' }}>{v ? num(v, 1) : '–'}</Txt>
              </Row>
              <View style={{ height: 6, borderRadius: 3, backgroundColor: c.surface2 }}>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: c.star, width: `${((v ?? 0) / 5) * 100}%` }} />
              </View>
            </View>
          ))}
        </View>
      </Card>

      {/* Értékelés indítása */}
      {isOwner ? (
        <Notice tone="accent" icon="storefront">{t('cafe.ownerNote')}</Notice>
      ) : cafe.partner ? (
        activeHere ? (
          <Card style={{ backgroundColor: c.accentSoft, borderColor: c.accentSoft }}>
            <Row gap={8}><Ionicons name="checkmark-circle" size={20} color={c.accent} /><Txt variant="h3" style={{ color: c.accent }}>{t('checkin.activeHere', { time: formatClock(secondsLeft) })}</Txt></Row>
            <Button title={t('checkin.writeReview')} icon="create" onPress={startReview} />
          </Card>
        ) : (
          <Card>
            <Row gap={8}><Ionicons name="qr-code" size={20} color={c.accent} /><Txt variant="h3">{t('cafe.scanTitle')}</Txt></Row>
            <Txt variant="muted">{t('cafe.scanText')}</Txt>
            <Button title={t('cafe.scanCta')} icon="scan" onPress={() => router.push('/scan')} />
            {DEMO ? (
              <Button variant="secondary" icon="flash" title={t('demo.activate')}
                onPress={async () => {
                  if (!userId) { router.push('/login'); return; }
                  try { await activateDemo(cafeId); load(); } catch (e) { Alert.alert(errorText(e, t)); }
                }} />
            ) : null}
          </Card>
        )
      ) : (
        <Card>
          <Txt variant="muted">{t('cafe.nonPartnerText')}</Txt>
          <Button variant="secondary" title={t('cafe.reviewHere')} icon="create-outline" onPress={startReview} />
        </Card>
      )}

      {/* Pontok és akciók – csak partnernél */}
      {cafe.partner && userId ? (
        <Section title={t('cafe.dealsTitle')} right={<Tag tone="accent" icon="sparkles" label={t('cafe.yourPoints', { n: avail })} />}>
          {pending ? <Txt variant="muted">{t('cafe.pendingPoints', { n: pending })}</Txt> : null}
          {!visited ? (
            <Notice icon="lock-closed">{t('cafe.dealsLocked')}</Notice>
          ) : deals.length === 0 ? (
            <Txt variant="muted">{t('cafe.noDeals')}</Txt>
          ) : deals.map((d) => (
            <Card key={d.id}>
              <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt variant="h3">{d.title}</Txt>
                  {d.description ? <Txt variant="muted">{d.description}</Txt> : null}
                  {d.valid_until ? <Txt variant="muted" style={{ fontSize: 12 }}>{t('deals.until', { d: date(d.valid_until) })}</Txt> : null}
                </View>
                <Tag tone="warm" label={t('deals.cost', { n: d.cost_points })} />
              </Row>
              <Button small title={avail >= d.cost_points ? t('deals.redeem') : t('deals.missing', { n: d.cost_points - avail })}
                disabled={avail < d.cost_points} loading={busyDeal === d.id} onPress={() => redeem(d)} />
            </Card>
          ))}
        </Section>
      ) : null}

      <Section title={t('cafe.reviewsTitle')}>
        {reviews.length === 0 ? <Txt variant="muted">{t('cafe.beFirst')}</Txt> : reviews.map((r) => {
          const img = photoUrl(r.photo_path);
          return (
            <Card key={r.id}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Row gap={8} style={{ flex: 1 }}>
                  <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
                    <Txt style={{ fontWeight: '800', color: c.muted }}>{(r.display_name || r.username || '?').slice(0, 1).toUpperCase()}</Txt>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Txt variant="small" style={{ fontWeight: '700' }} numberOfLines={1}>{r.display_name || r.username || t('me.anon')}</Txt>
                    <Txt variant="muted" style={{ fontSize: 12 }}>{date(r.created_at)}</Txt>
                  </View>
                </Row>
                <Pressable onPress={() => reviewMenu(r)} hitSlop={12} accessibilityLabel={t('report.menu')}>
                  <Ionicons name="ellipsis-horizontal" size={20} color={c.muted} />
                </Pressable>
              </Row>
              <Row gap={8} style={{ flexWrap: 'wrap' }}>
                <Stars value={r.overall} />
                {r.coffee_kind ? <Tag tone="muted" icon="cafe" label={coffeeName(r.coffee_kind, lang)} /> : null}
                {r.multiplier > 1 ? <Tag tone="accent" icon="flash" label={`×${num(r.multiplier, 1)}`} /> : null}
              </Row>
              {img ? <Image source={{ uri: img }} style={{ width: '100%', aspectRatio: 4 / 5, borderRadius: radius.md, backgroundColor: c.surface2 }} contentFit="cover" transition={200} accessibilityLabel={t('review.photoAlt')} /> : null}
              {r.body ? <Txt variant="body">{r.body}</Txt> : null}
            </Card>
          );
        })}
      </Section>
    </Screen>
  );
}
