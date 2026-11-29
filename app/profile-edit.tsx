import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { useRouter } from 'expo-router';
import { updateProfile } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { COFFEE_KINDS } from '@/lib/coffees';
import { errorText } from '@/lib/errors';
import { Button, Chip, Field, Row, Screen, Txt } from '@/components/ui';

export default function ProfileEdit() {
  const { t, lang } = useT();
  const router = useRouter();
  const { userId, profile, refreshProfile } = useAuth();
  const [name, setName] = useState(profile?.display_name ?? '');
  const [username, setUsername] = useState(profile?.username ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [favs, setFavs] = useState<string[]>(profile?.favorite_coffees ?? []);
  const [busy, setBusy] = useState(false);

  const uname = username.trim().toLowerCase();
  const unameOk = !uname || /^[a-z0-9_.]{3,20}$/.test(uname);

  const toggle = (id: string) => {
    if (favs.includes(id)) setFavs(favs.filter((x) => x !== id));
    else if (favs.length < 3) setFavs([...favs, id]);
    else Alert.alert(t('profileEdit.max3'));
  };

  const save = async () => {
    if (!userId || !unameOk) return;
    setBusy(true);
    try {
      await updateProfile(userId, { display_name: name.trim() || null, username: uname || null, bio: bio.trim() || null, favorite_coffees: favs });
      await refreshProfile();
      router.back();
    } catch (e) {
      const msg = String((e as Error).message ?? '');
      Alert.alert(/duplicate|unique/i.test(msg) ? t('profileEdit.taken') : errorText(e, t));
    } finally { setBusy(false); }
  };

  return (
    <Screen edges={['bottom']}>
      <Field label={t('profileEdit.name')} value={name} onChangeText={setName} maxLength={40} autoComplete="name" />
      <Field label={t('profileEdit.username')} value={username} onChangeText={setUsername} maxLength={20} autoCapitalize="none" autoCorrect={false}
        hint={unameOk ? t('profileEdit.usernameHint') : t('profileEdit.usernameBad')} />
      <Field label={t('profileEdit.bio')} value={bio} onChangeText={setBio} maxLength={200} multiline />
      <View style={{ gap: 8 }}>
        <Txt variant="label">{t('profileEdit.favs', { n: favs.length })}</Txt>
        <Row gap={8} style={{ flexWrap: 'wrap' }}>
          {COFFEE_KINDS.map((k) => <Chip key={k.id} label={k[lang]} icon={favs.includes(k.id) ? 'heart' : undefined} selected={favs.includes(k.id)} onPress={() => toggle(k.id)} />)}
        </Row>
      </View>
      <Button title={t('common.save')} icon="checkmark" loading={busy} disabled={!unameOk} onPress={save} />
    </Screen>
  );
}
