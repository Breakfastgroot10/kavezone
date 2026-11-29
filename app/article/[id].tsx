import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { getArticle, type Article } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { useTheme, radius } from '@/lib/theme';
import { Button, Empty, Loading, Screen, Txt } from '@/components/ui';

export default function ArticleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useTheme();
  const { t, lang, date } = useT();
  const router = useRouter();
  const [a, setA] = useState<Article | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => { getArticle(String(id)).then(setA).catch(() => setError(true)); }, [id]);

  if (error) return <Screen edges={[]}><Empty icon="newspaper-outline" title={t('common.notFound')} /></Screen>;
  if (!a) return <Screen edges={[]}><Loading /></Screen>;
  const en = lang === 'en';
  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: '' }} />
      {a.cover_url ? <Image source={{ uri: a.cover_url }} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: radius.lg, backgroundColor: c.surface2 }} contentFit="cover" /> : null}
      <View style={{ gap: 8 }}>
        <Txt variant="label">{date(a.published_at)}</Txt>
        <Txt variant="h1">{en && a.title_en ? a.title_en : a.title}</Txt>
        {a.lead ? <Txt variant="body" style={{ fontWeight: '600' }}>{en && a.lead_en ? a.lead_en : a.lead}</Txt> : null}
      </View>
      <Txt variant="body" selectable>{en && a.body_en ? a.body_en : a.body}</Txt>
      {a.cafe_id ? <Button variant="secondary" icon="cafe" title={t('news.openCafe')} onPress={() => router.push(`/cafe/${a.cafe_id}`)} /> : null}
    </Screen>
  );
}
