import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Linking, Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as Haptics from 'expo-haptics';
import { getCafe, submitReview, uploadPhoto, type CafeWithStats } from '@/lib/api';
import { supabase, PHOTO_BUCKET, DEMO } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { useCheckin, formatClock } from '@/lib/checkin';
import { currentPosition } from '@/lib/geo';
import { useT } from '@/lib/i18n';
import { useTheme, radius } from '@/lib/theme';
import { COFFEE_KINDS } from '@/lib/coffees';
import { errorText } from '@/lib/errors';
import { base64ToBytes } from '@/lib/bytes';
import { StarInput } from '@/components/Stars';
import { Button, Card, Chip, Empty, Field, Loading, Notice, Row, Screen, Txt } from '@/components/ui';

const BASE_POINTS = 10;
const MIN_TEXT = 30;

type Photo = { uri: string; base64: string; takenAt: number };

export default function ReviewScreen() {
  const { cafeId } = useLocalSearchParams<{ cafeId: string }>();
  const id = String(cafeId);
  const c = useTheme();
  const { t, lang } = useT();
  const router = useRouter();
  const { userId } = useAuth();
  const { active, secondsLeft, refresh, deactivate } = useCheckin();
  const [cafe, setCafe] = useState<CafeWithStats | null>(null);
  const [overall, setOverall] = useState(0);
  const [taste, setTaste] = useState(0);
  const [value, setValue] = useState(0);
  const [mood, setMood] = useState(0);
  const [kind, setKind] = useState<string | null>(null);
  const [body, setBody] = useState('');
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [oneCoffee, setOneCoffee] = useState(false);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState('');
  const [done, setDone] = useState<{ points: number; multiplier: number } | null>(null);

  useEffect(() => { getCafe(id).then(setCafe).catch(() => {}); }, [id]);

  const q = useMemo(() => {
    const checks = { photo: !!photo && oneCoffee, text: body.trim().length >= MIN_TEXT, kind: !!kind, subs: !!(taste && value && mood) };
    const full = checks.photo && checks.text && checks.kind && checks.subs;
    const mult = full ? 2 : checks.photo ? 1.5 : 1;
    return { checks, mult, points: Math.round(BASE_POINTS * mult) };
  }, [photo, oneCoffee, body, kind, taste, value, mood]);

  if (!userId) {
    return <Screen edges={['bottom']}><Empty icon="log-in-outline" title={t('scan.loginTitle')} action={<Button title={t('login.cta')} onPress={() => router.replace('/login')} />} /></Screen>;
  }
  if (!cafe) return <Screen edges={['bottom']}><Loading /></Screen>;

  const needsQr = cafe.partner && active?.cafe_id !== id;
  if (needsQr) {
    return (
      <Screen edges={['bottom']}>
        <Empty icon="qr-code-outline" title={t('review.needQrTitle')} text={t('review.needQrText', { name: cafe.name })}
          action={<Button title={t('cafe.scanCta')} icon="scan" onPress={() => { router.back(); router.push('/scan'); }} />} />
      </Screen>
    );
  }

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(t('scan.permTitle'), t('review.cameraNeeded'), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('common.openSettings'), onPress: () => Linking.openSettings() },
      ]);
      return;
    }
    // Csak kamera – galériából nem lehet képet választani, így a fotó tényleg ott, akkor készül.
    const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.9, allowsEditing: true, aspect: [4, 5], exif: false });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    try {
      const ctx = ImageManipulator.manipulate(asset.uri);
      if ((asset.width ?? 0) > 1280) ctx.resize({ width: 1280 });
      const img = await ctx.renderAsync();
      const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.78, base64: true });
      if (!out.base64) throw new Error('no_base64');
      setPhoto({ uri: out.uri, base64: out.base64, takenAt: Date.now() });
      setOneCoffee(false);
    } catch {
      Alert.alert(t('err.unknown'));
    }
  };

  const submit = async () => {
    if (!overall) { Alert.alert(t('review.needOverall')); return; }
    if (photo && !oneCoffee) { Alert.alert(t('err.one_coffee_required')); return; }
    if (photo && Date.now() - photo.takenAt > 30 * 60 * 1000) { Alert.alert(t('review.photoOld')); setPhoto(null); return; }
    setBusy(true);
    let uploaded: string | null = null;
    try {
      setStep(t('review.stepLocation'));
      const pos = DEMO ? { lat: 0, lng: 0 } : await currentPosition();
      if (photo) {
        setStep(t('review.stepUpload'));
        uploaded = await uploadPhoto(userId, DEMO ? new Uint8Array(0) : base64ToBytes(photo.base64), photo.uri);
      }
      setStep(t('review.stepSave'));
      const r = await submitReview({
        cafeId: id, overall, taste: taste || null, value: value || null, mood: mood || null,
        kind, body: body.trim(), photoPath: uploaded, oneCoffee, lat: pos.lat, lng: pos.lng,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setDone({ points: r.points, multiplier: Number(r.multiplier) });
    } catch (e) {
      if (uploaded && !DEMO) supabase.storage.from(PHOTO_BUCKET).remove([uploaded]).catch(() => {});
      if ((e as { code?: string })?.code === 'left_cafe') { deactivate('manual'); router.back(); }
      Alert.alert(t('review.failed'), errorText(e, t));
      refresh();
    } finally {
      setBusy(false); setStep('');
    }
  };

  if (done) {
    return (
      <Screen edges={['bottom']} contentStyle={{ alignItems: 'center', paddingTop: 40 }}>
        <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="checkmark-done" size={48} color={c.accent} />
        </View>
        <Txt variant="h1" style={{ textAlign: 'center' }}>{t('review.thanks')}</Txt>
        {done.points > 0 ? (
          <>
            <Txt style={{ fontSize: 44, fontWeight: '800', color: c.accent }}>+{done.points}</Txt>
            <Txt variant="muted" style={{ textAlign: 'center' }}>{t('review.pointsPending', { name: cafe.name })}</Txt>
          </>
        ) : <Txt variant="muted" style={{ textAlign: 'center' }}>{t('review.noPointsHere')}</Txt>}
        <Button style={{ alignSelf: 'stretch' }} title={t('common.done')} onPress={() => router.back()} />
      </Screen>
    );
  }

  const Check = ({ ok, label }: { ok: boolean; label: string }) => (
    <Row gap={6}>
      <Ionicons name={ok ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={ok ? c.accent : c.muted} />
      <Txt variant="small" style={{ color: ok ? c.fg : c.muted }}>{label}</Txt>
    </Row>
  );

  return (
    <Screen edges={['bottom']}>
      <View style={{ gap: 4 }}>
        <Txt variant="h2">{cafe.name}</Txt>
        {cafe.partner && active ? (
          <Txt variant="muted">{t('checkin.remaining', { time: formatClock(secondsLeft) })}</Txt>
        ) : (
          <Notice icon="information-circle">{t('review.nonPartner')}</Notice>
        )}
      </View>

      <StarInput big label={t('review.overall')} value={overall} onChange={setOverall} />
      <Row gap={14} style={{ flexWrap: 'wrap' }}>
        <StarInput label={t('review.taste')} value={taste} onChange={setTaste} />
        <StarInput label={t('review.value')} value={value} onChange={setValue} />
        <StarInput label={t('review.mood')} value={mood} onChange={setMood} />
      </Row>

      <View style={{ gap: 8 }}>
        <Txt variant="label">{t('review.kind')}</Txt>
        <Row gap={8} style={{ flexWrap: 'wrap' }}>
          {COFFEE_KINDS.map((k) => (
            <Chip key={k.id} label={k[lang]} selected={kind === k.id} onPress={() => setKind(kind === k.id ? null : k.id)} />
          ))}
        </Row>
      </View>

      <Field label={t('review.text')} value={body} onChangeText={setBody} multiline maxLength={1500}
        placeholder={t('review.textPlaceholder')} hint={`${body.trim().length} / ${MIN_TEXT}+ ${t('review.chars')}`} />

      <View style={{ gap: 10 }}>
        <Txt variant="label">{t('review.photo')}</Txt>
        {photo ? (
          <View style={{ gap: 10 }}>
            <Image source={{ uri: photo.uri }} style={{ width: '100%', aspectRatio: 4 / 5, borderRadius: radius.lg, backgroundColor: c.surface2 }} contentFit="cover" />
            <Pressable onPress={() => setOneCoffee(!oneCoffee)} accessibilityRole="checkbox" accessibilityState={{ checked: oneCoffee }}
              style={{ flexDirection: 'row', gap: 10, alignItems: 'center', padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: oneCoffee ? c.accent : c.lineStrong, backgroundColor: oneCoffee ? c.accentSoft : c.surface }}>
              <Ionicons name={oneCoffee ? 'checkbox' : 'square-outline'} size={22} color={oneCoffee ? c.accent : c.muted} />
              <Txt variant="small" style={{ flex: 1 }}>{t('review.oneCoffee')}</Txt>
            </Pressable>
            <Row gap={10}>
              <Button style={{ flex: 1 }} small variant="secondary" icon="camera-reverse" title={t('review.retake')} onPress={takePhoto} />
              <Button style={{ flex: 1 }} small variant="ghost" icon="trash-outline" title={t('review.removePhoto')} onPress={() => setPhoto(null)} />
            </Row>
          </View>
        ) : (
          <Pressable onPress={takePhoto} style={{ borderWidth: 2, borderStyle: 'dashed', borderColor: c.lineStrong, borderRadius: radius.lg, padding: 26, alignItems: 'center', gap: 8, backgroundColor: c.surface }}>
            <Ionicons name="camera" size={34} color={c.accent} />
            <Txt variant="h3">{t('review.takePhoto')}</Txt>
            <Txt variant="muted" style={{ textAlign: 'center' }}>{t('review.photoHint')}</Txt>
          </Pressable>
        )}
      </View>

      {cafe.partner ? (
        <Card style={{ backgroundColor: c.warmSoft, borderColor: c.warmLine }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt variant="h3">{t('review.youGet')}</Txt>
            <Txt style={{ fontSize: 24, fontWeight: '800', color: c.warmFg }}>{q.points} {t('review.pts')} <Txt variant="small" style={{ color: c.warmFg }}>×{q.mult}</Txt></Txt>
          </Row>
          <Check ok={q.checks.photo} label={t('review.chkPhoto')} />
          <Check ok={q.checks.text} label={t('review.chkText', { n: MIN_TEXT })} />
          <Check ok={q.checks.kind} label={t('review.chkKind')} />
          <Check ok={q.checks.subs} label={t('review.chkSubs')} />
          <Txt variant="muted" style={{ fontSize: 13 }}>{t('review.multInfo')}</Txt>
        </Card>
      ) : null}

      <Button title={busy ? step : t('review.submit')} icon="send" loading={busy} disabled={!overall} onPress={submit} />
      <Txt variant="muted" style={{ fontSize: 12, textAlign: 'center' }}>{t('review.rules')}</Txt>
    </Screen>
  );
}
