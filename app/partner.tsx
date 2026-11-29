import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { applyPartner } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { errorText } from '@/lib/errors';
import { Button, Card, Empty, Field, Row, Screen, Txt } from '@/components/ui';

/**
 * Partnerjelentkezés. Szándékosan nincs benne ár és fizetés:
 * a díjat az app-on kívül, e-mailben egyezteted (lásd README – App Store szabályok).
 */
export default function Partner() {
  const c = useTheme();
  const { t } = useT();
  const router = useRouter();
  const { userId } = useAuth();
  const [cafeName, setCafeName] = useState('');
  const [address, setAddress] = useState('');
  const [contact, setContact] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const perks: [React.ComponentProps<typeof Ionicons>['name'], string][] = [
    ['qr-code', t('partner.perk1')],
    ['pricetags', t('partner.perk2')],
    ['stats-chart', t('partner.perk3')],
    ['shield-checkmark', t('partner.perk4')],
  ];

  const send = async () => {
    if (!userId) { router.push('/login'); return; }
    if (!cafeName.trim() || !address.trim() || !contact.trim()) { Alert.alert(t('partner.fillAll')); return; }
    setBusy(true);
    try {
      await applyPartner(userId, { cafe_name: cafeName.trim(), address: address.trim(), contact: contact.trim(), message: message.trim() });
      setSent(true);
    } catch (e) { Alert.alert(errorText(e, t)); } finally { setBusy(false); }
  };

  if (sent) return <Screen edges={['bottom']}><Empty icon="mail-open-outline" title={t('partner.sentTitle')} text={t('partner.sentText')} action={<Button title={t('common.done')} onPress={() => router.back()} />} /></Screen>;

  return (
    <Screen edges={['bottom']}>
      <View style={{ gap: 6 }}>
        <Txt variant="h1">{t('partner.headline')}</Txt>
        <Txt variant="muted">{t('partner.intro')}</Txt>
      </View>
      <Card>
        {perks.map(([icon, text]) => (
          <Row key={text} gap={12} style={{ paddingVertical: 4 }}>
            <Ionicons name={icon} size={20} color={c.accent} />
            <Txt variant="body" style={{ flex: 1 }}>{text}</Txt>
          </Row>
        ))}
      </Card>
      <Field label={t('partner.cafeName')} value={cafeName} onChangeText={setCafeName} />
      <Field label={t('partner.address')} value={address} onChangeText={setAddress} />
      <Field label={t('partner.contact')} value={contact} onChangeText={setContact} autoCapitalize="none" keyboardType="email-address" hint={t('partner.contactHint')} />
      <Field label={t('partner.message')} value={message} onChangeText={setMessage} multiline />
      <Button title={userId ? t('partner.send') : t('login.cta')} icon="send" loading={busy} onPress={send} />
    </Screen>
  );
}
