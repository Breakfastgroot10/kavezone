import React, { useEffect, useState } from 'react';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View } from 'react-native';
import { I18nProvider, useT } from '@/lib/i18n';
import { AuthProvider, useAuth } from '@/lib/auth';
import { CheckinProvider } from '@/lib/checkin';
import { isConfigured } from '@/lib/supabase';
import { useTheme } from '@/lib/theme';
import { AnimatedSplash } from '@/components/AnimatedSplash';
import { Button, Empty, Screen } from '@/components/ui';
import { ONBOARDING_KEY } from '@/lib/i18n';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <I18nProvider>
        <AuthProvider>
          <CheckinProvider>
            <Root />
          </CheckinProvider>
        </AuthProvider>
      </I18nProvider>
    </SafeAreaProvider>
  );
}

function Root() {
  const c = useTheme();
  const { t, ready: langReady } = useT();
  const { ready: authReady } = useAuth();
  const router = useRouter();
  const [splashDone, setSplashDone] = useState(false);
  const ready = langReady && authReady;

  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);

  // első indításkor a bemutató
  useEffect(() => {
    if (!splashDone) return;
    AsyncStorage.getItem(ONBOARDING_KEY).then((v) => { if (!v) router.push('/onboarding'); }).catch(() => {});
  }, [splashDone, router]);

  if (!isConfigured) {
    return (
      <Screen>
        <Empty icon="construct" title="Hiányzik a .env fájl" text="Másold le a .env.example fájlt .env néven, írd bele a Supabase URL-t és kulcsot, majd indítsd újra: npx expo start --clear" />
      </Screen>
    );
  }
  if (!ready) return <View style={{ flex: 1, backgroundColor: c.splash }} />;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerTintColor: c.accent,
          headerStyle: { backgroundColor: c.bg },
          headerTitleStyle: { color: c.fg, fontWeight: '700' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: c.bg },
          headerBackTitle: t('common.back'),
          animation: 'default',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'KávéZone' }} />
        <Stack.Screen name="login" options={{ presentation: 'modal', title: t('login.title') }} />
        <Stack.Screen name="cafe/[id]" options={{ title: '' }} />
        <Stack.Screen name="review/[cafeId]" options={{ presentation: 'modal', title: t('review.title') }} />
        <Stack.Screen name="coupon/[id]" options={{ presentation: 'fullScreenModal', headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="article/[id]" options={{ title: '' }} />
        <Stack.Screen name="deals" options={{ title: t('deals.title') }} />
        <Stack.Screen name="profile-edit" options={{ presentation: 'modal', title: t('profileEdit.title') }} />
        <Stack.Screen name="partner" options={{ title: t('partner.title') }} />
        <Stack.Screen name="onboarding" options={{ presentation: 'fullScreenModal', headerShown: false, animation: 'fade' }} />
      </Stack>
      {!splashDone ? <AnimatedSplash onDone={() => setSplashDone(true)} /> : null}
    </View>
  );
}

export function ErrorBoundary({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <Screen>
      <Empty icon="warning" title="Hiba történt / Something went wrong" text={error.message} action={<Button title="Újra / Retry" icon="refresh" onPress={retry} />} />
    </Screen>
  );
}
