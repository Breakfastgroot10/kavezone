import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import type { CafeWithStats } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { Card, Row, Tag, Txt } from './ui';
import { Stars } from './Stars';

export function CafeCard({ cafe, distance, onPress }: { cafe: CafeWithStats; distance?: string | null; onPress: () => void }) {
  const c = useTheme();
  const { t, num } = useT();
  const s = cafe.stats;
  return (
    <Card onPress={onPress} style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
      <View style={{ width: 64, height: 64, borderRadius: 16, overflow: 'hidden', backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
        {cafe.cover_url ? <Image source={{ uri: cafe.cover_url }} style={{ width: 64, height: 64 }} contentFit="cover" /> : <Ionicons name="cafe" size={28} color={c.bean} />}
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Txt variant="h3" numberOfLines={1}>{cafe.name}</Txt>
        <Txt variant="muted" numberOfLines={1}>{cafe.address}{distance ? ` · ${distance}` : ''}</Txt>
        <Row gap={6}>
          {s && s.review_count > 0 ? (
            <>
              <Stars value={s.avg_overall} size={13} />
              <Txt variant="muted" style={{ fontSize: 13 }}>{num(s.avg_overall ?? 0, 1)} ({s.review_count})</Txt>
            </>
          ) : (
            <Txt variant="muted" style={{ fontSize: 13 }}>{t('cafe.noReviews')}</Txt>
          )}
          {cafe.partner ? <Tag label={t('cafe.partner')} icon="qr-code" /> : null}
        </Row>
      </View>
      <Ionicons name="chevron-forward" size={18} color={c.muted} />
    </Card>
  );
}
