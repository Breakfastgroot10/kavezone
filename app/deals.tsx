import React, { useCallback, useMemo, useState } from 'react';
import { Alert, TextInput, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { listDeals, myPoints, redeemDeal, type Deal } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { useTheme, radius } from '@/lib/theme';
import { errorText } from '@/lib/errors';
import { Button, Card, Empty, Loading, Row, Screen, Tag, Txt } from '@/components/ui';

type D = Deal & { cafes: { name: string } | null };

/** „Akcióid”: csak azoknak a kávézóknak az akciói, ahol már jártál (ezt az adatbázis szűri). */
export default function Deals() {
  const c = useTheme();
  const { t, locale } = useT();
  const router = useRouter();
  const { userId } = useAuth();
  const [deals, setDeals] = useState<D[] | null>(null);
  const [avail, setAvail] = useState<Record<string, number>>({});
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) { setDeals([]); return; }
    try {
      const [d, p] = await Promise.all([listDeals(), myPoints()]);
      setDeals(d);
      setAvail(Object.fromEntries(p.map((x) => [x.cafe_id, x.available])));
    } catch { setDeals([]); }
  }, [userId]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const shown = useMemo(() => {
    const s = q.trim().toLocaleLowerCase(locale);
    return (deals ?? []).filter((d) => !s || `${d.title} ${d.description ?? ''} ${d.cafes?.name ?? ''}`.toLocaleLowerCase(locale).includes(s));
  }, [deals, q, locale]);

  const redeem = (d: D) => {
    Alert.alert(d.title, t('deals.confirm', { n: d.cost_points }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('deals.redeem'), onPress: async () => {
          setBusy(d.id);
          try { const r = await redeemDeal(d.id); router.push(`/coupon/${r.redemption_id}`); load(); }
          catch (e) { Alert.alert(errorText(e, t)); }
          finally { setBusy(null); }
        },
      },
    ]);
  };

  if (!userId) return <Screen edges={[]}><Empty icon="pricetags-outline" title={t('scan.loginTitle')} action={<Button title={t('login.cta')} onPress={() => router.push('/login')} />} /></Screen>;

  return (
    <Screen edges={[]}>
      <Txt variant="muted">{t('deals.subtitle')}</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.surface, borderRadius: radius.pill, borderWidth: 1, borderColor: c.line, paddingHorizontal: 16, minHeight: 48 }}>
        <Ionicons name="search" size={18} color={c.muted} />
        <TextInput value={q} onChangeText={setQ} placeholder={t('deals.search')} placeholderTextColor={c.muted}
          style={{ flex: 1, fontSize: 16, color: c.fg, paddingVertical: 10 }} accessibilityLabel={t('deals.search')} clearButtonMode="while-editing" />
      </View>
      {deals === null ? <Loading /> : shown.length === 0 ? (
        <Empty icon="pricetags-outline" title={t('deals.emptyTitle')} text={t('deals.emptyText')} />
      ) : shown.map((d) => {
        const have = avail[d.cafe_id] ?? 0;
        return (
          <Card key={d.id}>
            <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="label">{d.cafes?.name}</Txt>
                <Txt variant="h3">{d.title}</Txt>
                {d.description ? <Txt variant="muted">{d.description}</Txt> : null}
              </View>
              <Tag tone="warm" label={t('deals.cost', { n: d.cost_points })} />
            </Row>
            <Row style={{ justifyContent: 'space-between' }}>
              <Txt variant="muted" style={{ fontSize: 13 }}>{t('cafe.yourPoints', { n: have })}</Txt>
              <Button small title={have >= d.cost_points ? t('deals.redeem') : t('deals.missing', { n: d.cost_points - have })}
                disabled={have < d.cost_points} loading={busy === d.id} onPress={() => redeem(d)} />
            </Row>
          </Card>
        );
      })}
    </Screen>
  );
}
