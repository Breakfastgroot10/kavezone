import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Linking, StyleSheet, View } from 'react-native';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Svg, { Circle } from 'react-native-svg';
import { useT } from '@/lib/i18n';
import { useTheme, radius } from '@/lib/theme';
import { useAuth } from '@/lib/auth';
import { useCheckin, formatClock } from '@/lib/checkin';
import { DEMO } from '@/lib/supabase';
import { errorText } from '@/lib/errors';
import { Button, Card, Empty, Notice, Row, Screen, Txt } from '@/components/ui';

const ACTIVE_SECONDS = 60 * 60;

export default function Scan() {
  const { userId } = useAuth();
  const { active } = useCheckin();
  const { t } = useT();
  const router = useRouter();
  if (!userId) {
    return (
      <Screen>
        <Empty icon="qr-code-outline" title={t('scan.loginTitle')} text={t('scan.loginText')}
          action={<Button title={t('login.cta')} icon="log-in" onPress={() => router.push('/login')} />} />
      </Screen>
    );
  }
  return active ? <ActiveView /> : <Scanner />;
}

function Scanner() {
  const c = useTheme();
  const { t } = useT();
  const [focused, setFocused] = useState(true);
  useFocusEffect(useCallback(() => { setFocused(true); return () => setFocused(false); }, []));
  const [perm, requestPerm] = useCameraPermissions();
  const { activate } = useCheckin();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lock = useRef(false);
  const line = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(line, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(line, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [line]);

  const onScan = useCallback(async (r: BarcodeScanningResult) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      await activate(r.data);
    } catch (e) {
      setError(errorText(e, t));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setTimeout(() => { lock.current = false; }, 2500);
    } finally {
      setBusy(false);
    }
  }, [activate, t]);

  if (!perm) return <Screen><View /></Screen>;
  if (!perm.granted) {
    return (
      <Screen>
        <Empty icon="camera-outline" title={t('scan.permTitle')} text={t('scan.permText')}
          action={perm.canAskAgain
            ? <Button title={t('scan.permAllow')} icon="camera" onPress={requestPerm} />
            : <Button title={t('common.openSettings')} icon="settings" onPress={() => Linking.openSettings()} />} />
      </Screen>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      {focused ? (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={busy ? undefined : onScan}
        />
      ) : null}
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]} pointerEvents="none">
        <View style={{ width: 250, height: 250, borderRadius: 28, borderWidth: 3, borderColor: 'rgba(255,255,255,0.9)', overflow: 'hidden' }}>
          <Animated.View style={{ height: 3, backgroundColor: c.star, transform: [{ translateY: line.interpolate({ inputRange: [0, 1], outputRange: [10, 236] }) }] }} />
        </View>
      </View>
      <View style={{ position: 'absolute', top: 70, left: 20, right: 20, alignItems: 'center', gap: 6 }}>
        <Txt variant="h2" style={{ color: '#fff', textAlign: 'center' }}>{t('scan.title')}</Txt>
        <Txt variant="small" style={{ color: 'rgba(255,255,255,0.85)', textAlign: 'center' }}>{t('scan.hint')}</Txt>
      </View>
      <View style={{ position: 'absolute', bottom: 28, left: 16, right: 16, gap: 10 }}>
        {busy ? <Notice tone="accent" icon="locate">{t('scan.checking')}</Notice> : null}
        {error ? <Notice tone="danger" icon="alert-circle">{error}</Notice> : null}
        <View style={{ backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: radius.md, padding: 12 }}>
          <Txt variant="small" style={{ color: '#fff' }}>{DEMO ? t('demo.scanHint') : t('scan.rules')}</Txt>
        </View>
      </View>
    </View>
  );
}

function ActiveView() {
  const c = useTheme();
  const { t } = useT();
  const router = useRouter();
  const { active, secondsLeft, deactivate } = useCheckin();
  if (!active) return null;
  const p = Math.min(1, secondsLeft / ACTIVE_SECONDS);
  const R = 92;
  const L = 2 * Math.PI * R;
  return (
    <Screen contentStyle={{ alignItems: 'stretch' }}>
      <View style={{ alignItems: 'center', gap: 8, paddingTop: 12 }}>
        <Txt variant="label" style={{ color: c.accent }}>{t('checkin.activeLabel')}</Txt>
        <Txt variant="h1" style={{ textAlign: 'center' }}>{active.cafe_name}</Txt>
      </View>
      <View style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={220} height={220} viewBox="0 0 220 220">
          <Circle cx="110" cy="110" r={R} stroke={c.line} strokeWidth="12" fill="none" />
          <Circle cx="110" cy="110" r={R} stroke={c.accent} strokeWidth="12" fill="none" strokeLinecap="round"
            strokeDasharray={`${L}`} strokeDashoffset={L * (1 - p)} transform="rotate(-90 110 110)" />
        </Svg>
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          <Ionicons name="cafe" size={30} color={c.bean} />
          <Txt style={{ fontSize: 40, fontWeight: '800', color: c.fg, fontVariant: ['tabular-nums'] }}>{formatClock(secondsLeft)}</Txt>
          <Txt variant="muted">{t('checkin.minutesLeft')}</Txt>
        </View>
      </View>
      <Button title={t('checkin.writeReview')} icon="create" onPress={() => router.push(`/review/${active.cafe_id}`)} />
      <Row gap={10}>
        <Button style={{ flex: 1 }} variant="secondary" title={t('checkin.openCafe')} onPress={() => router.push(`/cafe/${active.cafe_id}`)} />
        <Button style={{ flex: 1 }} variant="secondary" title={t('checkin.end')} onPress={() => deactivate('manual')} />
      </Row>
      <Card>
        <Row gap={10} style={{ alignItems: 'flex-start' }}>
          <Ionicons name="information-circle" size={20} color={c.muted} />
          <Txt variant="muted" style={{ flex: 1 }}>{t('checkin.info')}</Txt>
        </Row>
      </Card>
    </Screen>
  );
}
