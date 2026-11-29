import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { listArticles, type Article } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { useTheme, radius } from '@/lib/theme';
import { Card, Empty, Loading, Notice, Screen, Txt } from '@/components/ui';

export default function News() {
  const c = useTheme();
  const { t, lang, date } = useT();
  const router = useRouter();
  const [items, setItems] = useState<Article[] | null>(null);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try { setError(false); setItems(await listArticles()); } catch { setError(true); }
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <Screen refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }}>
      <View style={{ gap: 4 }}>
        <Txt variant="h1">{t('news.title')}</Txt>
        <Txt variant="muted">{t('news.subtitle')}</Txt>
      </View>
      {error ? <Notice tone="danger" icon="cloud-offline">{t('common.networkError')}</Notice> : null}
      {items === null && !error ? <Loading /> : null}
      {items && items.length === 0 ? <Empty icon="newspaper-outline" title={t('news.empty')} /> : null}
      <View style={{ gap: 14 }}>
        {(items ?? []).map((a) => (
          <Card key={a.id} onPress={() => router.push(`/article/${a.id}`)} style={{ padding: 0, overflow: 'hidden', gap: 0 }}>
            {a.cover_url ? <Image source={{ uri: a.cover_url }} style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: c.surface2 }} contentFit="cover" transition={200} /> : null}
            <View style={{ padding: 16, gap: 6 }}>
              <Txt variant="label">{date(a.published_at)}</Txt>
              <Txt variant="h3">{lang === 'en' && a.title_en ? a.title_en : a.title}</Txt>
              {a.lead ? <Txt variant="small" numberOfLines={3}>{lang === 'en' && a.lead_en ? a.lead_en : a.lead}</Txt> : null}
            </View>
          </Card>
        ))}
      </View>
      <View style={{ height: 1, borderRadius: radius.sm }} />
    </Screen>
  );
}
