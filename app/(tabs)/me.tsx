import React, { useCallback, useState } from 'react';
import { Alert, Linking, Pressable, Switch, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  deleteMyAccount, listUserReviews, myPoints, myRedemptions, userStats,
  type PointsRow, type Redemption, type Review, type UserStats,
} from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { useTheme, radius } from '@/lib/theme';
import { MEDALS, TIERS, nextGoal, tierOf } from '@/lib/medals';
import { coffeeName } from '@/lib/coffees';
import { Medal } from '@/components/Medal';
import { Stars } from '@/components/Stars';
import { Button, Card, Empty, Row, Screen, Section, Tag, Txt } from '@/components/ui';

const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL ?? '';
const TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL ?? '';
const SUPPORT_EMAIL = process.env.EXPO_PUBLIC_SUPPORT_EMAIL ?? '';

export default function Me() {
  const c = useTheme();
  const { t, lang, setLang, date } = useT();
  const router = useRouter();
  const { userId, profile, signOut } = useAuth();
  const [points, setPoints] = useState<PointsRow[]>([]);
  const [coupons, setCoupons] = useState<Redemption[]>([]);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [openMedal, setOpenMedal] = useState<number | null>(null);

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      const [p, r, s, rv] = await Promise.all([myPoints(), myRedemptions(10), userStats(), listUserReviews(userId, 10)]);
      setPoints(p); setCoupons(r); setStats(s); setReviews(rv);
    } catch { /* offline */ }
  }, [userId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const settings = (
    <Section title={t('me.settings')}>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row gap={10}><Ionicons name="language" size={20} color={c.muted} /><Txt variant="body">{t('me.language')}</Txt></Row>
          <Row gap={8}>
            <Txt variant="small" style={{ fontWeight: lang === 'hu' ? '800' : '400' }}>HU</Txt>
            <Switch value={lang === 'en'} onValueChange={(v) => setLang(v ? 'en' : 'hu')} trackColor={{ true: c.accent, false: c.lineStrong }} accessibilityLabel="English" />
            <Txt variant="small" style={{ fontWeight: lang === 'en' ? '800' : '400' }}>EN</Txt>
          </Row>
        </Row>
      </Card>
      <Card>
        <LinkRow icon="storefront-outline" label={t('partner.cta')} onPress={() => router.push('/partner')} />
        {PRIVACY_URL ? <LinkRow icon="shield-checkmark-outline" label={t('me.privacy')} onPress={() => Linking.openURL(PRIVACY_URL)} /> : null}
        {TERMS_URL ? <LinkRow icon="document-text-outline" label={t('me.terms')} onPress={() => Linking.openURL(TERMS_URL)} /> : null}
        {SUPPORT_EMAIL ? <LinkRow icon="mail-outline" label={`${t('me.support')}: ${SUPPORT_EMAIL}`} onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} /> : null}
        <LinkRow icon="play-circle-outline" label={t('me.tutorial')} onPress={() => router.push('/onboarding')} />
      </Card>
    </Section>
  );

  if (!userId) {
    return (
      <Screen>
        <Empty icon="person-circle-outline" title={t('me.guestTitle')} text={t('me.guestText')}
          action={<Button title={t('login.cta')} icon="log-in" onPress={() => router.push('/login')} />} />
        {settings}
      </Screen>
    );
  }

  const name = profile?.display_name || profile?.username || t('me.anon');
  const initials = name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const totalAvail = points.reduce((s, p) => s + p.available, 0);
  const totalPending = points.reduce((s, p) => s + p.pending, 0);
  const nowIso = new Date().toISOString();
  const liveCoupons = coupons.filter((x) => x.expires_at > nowIso);

  const confirmDelete = () => {
    Alert.alert(t('me.deleteTitle'), t('me.deleteText'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('me.deleteConfirm'), style: 'destructive',
        onPress: async () => {
          try { await deleteMyAccount(userId); router.replace('/'); } catch { Alert.alert(t('err.unknown')); }
        },
      },
    ]);
  };

  return (
    <Screen refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }}>
      <Row gap={14}>
        <View style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Txt style={{ color: c.onAccent, fontSize: 26, fontWeight: '800' }}>{initials || '☕'}</Txt>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="h2" numberOfLines={1}>{name}</Txt>
          {profile?.username ? <Txt variant="muted">@{profile.username}</Txt> : <Txt variant="muted">{t('me.noUsername')}</Txt>}
        </View>
        <Button small variant="secondary" icon="create-outline" title={t('me.edit')} onPress={() => router.push('/profile-edit')} />
      </Row>
      {profile?.bio ? <Txt variant="body">{profile.bio}</Txt> : null}
      {profile?.favorite_coffees?.length ? (
        <Row gap={8} style={{ flexWrap: 'wrap' }}>
          <Txt variant="label">{t('me.favorites')}</Txt>
          {profile.favorite_coffees.map((k) => <Tag key={k} tone="warm" icon="heart" label={coffeeName(k, lang)} />)}
        </Row>
      ) : null}

      <Section title={t('me.points')} right={<Button small variant="ghost" title={t('deals.title')} icon="pricetags" onPress={() => router.push('/deals')} />}>
        <Row gap={10}>
          <Card style={{ flex: 1, alignItems: 'flex-start' }}>
            <Txt variant="label">{t('me.available')}</Txt>
            <Txt style={{ fontSize: 30, fontWeight: '800', color: c.accent }}>{totalAvail}</Txt>
          </Card>
          <Card style={{ flex: 1, alignItems: 'flex-start' }}>
            <Txt variant="label">{t('me.pending')}</Txt>
            <Txt style={{ fontSize: 30, fontWeight: '800', color: c.star }}>{totalPending}</Txt>
          </Card>
        </Row>
        <Txt variant="muted">{t('me.pointsInfo')}</Txt>
        {points.length === 0 ? <Txt variant="muted">{t('me.noPoints')}</Txt> : (
          <Card style={{ gap: 0, paddingVertical: 4 }}>
            {points.map((p, i) => (
              <Pressable key={p.cafe_id} onPress={() => router.push(`/cafe/${p.cafe_id}`)}
                style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: c.line, gap: 10 }}>
                <Ionicons name="cafe-outline" size={18} color={c.bean} />
                <Txt variant="body" style={{ flex: 1 }} numberOfLines={1}>{p.cafe_name}</Txt>
                {p.pending ? <Txt variant="muted" style={{ fontSize: 13 }}>+{p.pending} {t('me.pendingShort')}</Txt> : null}
                <Txt variant="num">{p.available}</Txt>
              </Pressable>
            ))}
          </Card>
        )}
      </Section>

      {liveCoupons.length ? (
        <Section title={t('me.liveCoupons')}>
          {liveCoupons.map((x) => (
            <Card key={x.id} onPress={() => router.push(`/coupon/${x.id}`)} style={{ backgroundColor: c.accent, borderColor: c.accent }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <Txt variant="h3" style={{ color: c.onAccent }}>{x.deals?.title ?? t('deals.deal')}</Txt>
                  <Txt variant="small" style={{ color: c.onAccent, opacity: 0.85 }}>{x.cafes?.name}</Txt>
                </View>
                <Ionicons name="chevron-forward" size={20} color={c.onAccent} />
              </Row>
            </Card>
          ))}
        </Section>
      ) : null}

      <Section title={t('me.medals')}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' }}>
          {MEDALS.map((m, i) => {
            const v = stats ? stats[m.key] : 0;
            const tier = tierOf(m, v);
            const goal = nextGoal(m, v);
            const open = openMedal === i;
            return (
              <Pressable key={m.key} onPress={() => setOpenMedal(open ? null : i)} style={{ width: '30%', alignItems: 'center', gap: 4 }}
                accessibilityLabel={`${m[lang].title}: ${tier >= 0 ? TIERS[tier][lang] : t('me.locked')}`}>
                <Medal tier={tier} icon={m.icon} id={m.key} size={70} />
                <Txt variant="small" style={{ fontWeight: '700', textAlign: 'center' }} numberOfLines={2}>{m[lang].title}</Txt>
                <Txt variant="muted" style={{ fontSize: 12, textAlign: 'center' }}>
                  {open ? `${v} ${m[lang].unit}` : goal ? `${v} / ${goal}` : TIERS[2][lang]}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      </Section>

      <Section title={t('me.myReviews')}>
        {reviews.length === 0 ? <Txt variant="muted">{t('me.noReviews')}</Txt> : reviews.map((r) => (
          <Card key={r.id} onPress={() => router.push(`/cafe/${r.cafe_id}`)}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Stars value={r.overall} />
              <Txt variant="muted" style={{ fontSize: 13 }}>{date(r.created_at)}</Txt>
            </Row>
            {r.coffee_kind ? <Txt variant="small" style={{ fontWeight: '700' }}>{coffeeName(r.coffee_kind, lang)}</Txt> : null}
            {r.body ? <Txt variant="small" numberOfLines={2}>{r.body}</Txt> : null}
          </Card>
        ))}
      </Section>

      {settings}

      <View style={{ gap: 10 }}>
        <Button variant="secondary" icon="log-out-outline" title={t('me.signOut')} onPress={signOut} />
        <Button variant="ghost" title={t('me.delete')} onPress={confirmDelete} style={{ opacity: 0.8 }} />
      </View>
    </Screen>
  );
}

function LinkRow({ icon, label, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void }) {
  const c = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, opacity: pressed ? 0.6 : 1, borderRadius: radius.sm })}>
      <Ionicons name={icon} size={20} color={c.muted} />
      <Txt variant="body" style={{ flex: 1 }}>{label}</Txt>
      <Ionicons name="chevron-forward" size={18} color={c.muted} />
    </Pressable>
  );
}
