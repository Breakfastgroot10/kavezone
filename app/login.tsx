import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Linking, Platform, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase, DEMO } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { updateProfile } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { useTheme, radius } from '@/lib/theme';
import { Button, Field, Row, Screen, Txt } from '@/components/ui';

const TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL ?? '';
const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL ?? '';

/** Belépés e-mailes egyszer használatos kóddal (jelszó nélkül). Jelszavas mód: az App Store-ellenőrök fiókjához. */
export default function Login() {
  return DEMO ? <DemoLogin /> : <EmailLogin />;
}

/** Demó mód: belépés szerver és e-mail nélkül. */
function DemoLogin() {
  const c = useTheme();
  const { t } = useT();
  const router = useRouter();
  const { signInDemo } = useAuth();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Screen edges={['bottom']}>
      <View style={{ alignItems: 'center', gap: 10, paddingTop: 8 }}>
        <View style={{ width: 72, height: 72, borderRadius: 22, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="cafe" size={38} color={c.onAccent} />
        </View>
        <Txt variant="h2" style={{ textAlign: 'center' }}>{t('login.demoTitle')}</Txt>
        <Txt variant="muted" style={{ textAlign: 'center' }}>{t('login.demoText')}</Txt>
      </View>
      <Field label={t('profileEdit.name')} value={name} onChangeText={setName} maxLength={40} placeholder="Bence" />
      <Button title={t('login.demoCta')} icon="log-in" loading={busy} onPress={async () => { setBusy(true); await signInDemo(name); setBusy(false); router.back(); }} />
    </Screen>
  );
}

function EmailLogin() {
  const c = useTheme();
  const { t } = useT();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [sent, setSent] = useState(false);
  const [withPassword, setWithPassword] = useState(false);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);

  const mail = email.trim().toLowerCase();
  const mailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail);

  const afterLogin = async () => {
    const { data } = await supabase.auth.getUser();
    if (data.user) await updateProfile(data.user.id, { terms_accepted_at: new Date().toISOString() }).catch(() => {});
    router.back();
  };

  const sendCode = async () => {
    if (!mailOk || !agree) return;
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({ email: mail, options: { shouldCreateUser: true } });
    setBusy(false);
    if (error) { Alert.alert(t('login.failed'), /rate|seconds/i.test(error.message) ? t('login.wait') : error.message); return; }
    setSent(true);
  };

  const verify = async () => {
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ email: mail, token: code.trim(), type: 'email' });
    setBusy(false);
    if (error) { Alert.alert(t('login.badCode')); return; }
    await afterLogin();
  };

  const passwordLogin = async () => {
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: mail, password });
    setBusy(false);
    if (error) { Alert.alert(t('login.failed'), t('login.badPassword')); return; }
    await afterLogin();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={['bottom']}>
        <View style={{ alignItems: 'center', gap: 10, paddingTop: 8 }}>
          <View style={{ width: 72, height: 72, borderRadius: 22, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="cafe" size={38} color={c.onAccent} />
          </View>
          <Txt variant="h2" style={{ textAlign: 'center' }}>{sent ? t('login.checkMail') : t('login.headline')}</Txt>
          <Txt variant="muted" style={{ textAlign: 'center' }}>{sent ? t('login.codeSent', { email: mail }) : t('login.intro')}</Txt>
        </View>

        {!sent ? (
          <>
            <Field label={t('login.email')} value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" placeholder="nev@pelda.hu" />
            {withPassword ? (
              <>
                <Field label={t('login.password')} value={password} onChangeText={setPassword} secureTextEntry textContentType="password" />
                <Button title={t('login.cta')} loading={busy} disabled={!mailOk || !password} onPress={passwordLogin} />
              </>
            ) : (
              <>
                <Pressable onPress={() => setAgree(!agree)} accessibilityRole="checkbox" accessibilityState={{ checked: agree }}
                  style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', padding: 12, borderRadius: radius.md, backgroundColor: c.surface, borderWidth: 1, borderColor: agree ? c.accent : c.line }}>
                  <Ionicons name={agree ? 'checkbox' : 'square-outline'} size={22} color={agree ? c.accent : c.muted} />
                  <Txt variant="small" style={{ flex: 1 }}>{t('login.agree')}</Txt>
                </Pressable>
                {TERMS_URL || PRIVACY_URL ? (
                  <Row gap={18} style={{ justifyContent: 'center' }}>
                    {TERMS_URL ? <Pressable onPress={() => Linking.openURL(TERMS_URL)}><Txt variant="small" style={{ color: c.accent, fontWeight: '700' }}>{t('me.terms')}</Txt></Pressable> : null}
                    {PRIVACY_URL ? <Pressable onPress={() => Linking.openURL(PRIVACY_URL)}><Txt variant="small" style={{ color: c.accent, fontWeight: '700' }}>{t('me.privacy')}</Txt></Pressable> : null}
                  </Row>
                ) : null}
                <Button title={t('login.sendCode')} icon="mail" loading={busy} disabled={!mailOk || !agree} onPress={sendCode} />
              </>
            )}
            <Pressable onPress={() => setWithPassword(!withPassword)} style={{ alignItems: 'center', padding: 8 }}>
              <Txt variant="muted">{withPassword ? t('login.useCode') : t('login.usePassword')}</Txt>
            </Pressable>
          </>
        ) : (
          <>
            <Field label={t('login.code')} value={code} onChangeText={(v) => setCode(v.replace(/\D/g, ''))} keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="one-time-code" maxLength={10}
              style={{ fontSize: 26, letterSpacing: 8, textAlign: 'center', fontWeight: '700' }} />
            <Button title={t('login.verify')} loading={busy} disabled={code.length < 6} onPress={verify} />
            <Row gap={16} style={{ justifyContent: 'center' }}>
              <Pressable onPress={() => { setSent(false); setCode(''); }}><Txt variant="small" style={{ color: c.accent, fontWeight: '700' }}>{t('login.changeEmail')}</Txt></Pressable>
              <Pressable onPress={sendCode}><Txt variant="small" style={{ color: c.accent, fontWeight: '700' }}>{t('login.resend')}</Txt></Pressable>
            </Row>
          </>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}
