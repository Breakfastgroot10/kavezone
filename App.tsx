/**
 * KávéZone – androidos/iOS-es keret az eredeti webes apphoz.
 * Az app maga a web/kavezone.html (pontosan ugyanaz, mint a webes változat),
 * az adatokat a web/shim.js tárolja a telefonon (ez a fájl menti el őket).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Linking, PermissionsAndroid, Platform, StyleSheet, useColorScheme, View } from 'react-native';
import { WebView, type WebViewMessageEvent, type WebViewNavigation } from 'react-native-webview';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import appHtml from './web/appHtml';

SplashScreen.preventAutoHideAsync().catch(() => {});

const BASE_URL = 'https://kavezone.local/';
const DB_FILE = 'kavezone-db.json';
const CAMERA_ROUTES = ['#beolvasas', '#ertekeles', '#profil-szerkesztes', '#uj-kavezo'];

function readStore(): string {
  try {
    const f = new File(Paths.document, DB_FILE);
    if (f.exists) return f.textSync();
  } catch { /* első indítás */ }
  return '';
}

function writeStore(json: string) {
  try {
    const f = new File(Paths.document, DB_FILE);
    if (!f.exists) f.create();
    f.write(json);
  } catch { /* nem baj, legközelebb újra próbálja */ }
}

async function askCamera() {
  if (Platform.OS !== 'android') return;
  try {
    const has = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.CAMERA);
    if (!has) await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
  } catch { /* */ }
}

async function shareFile(filename: string, data: string) {
  try {
    const safe = filename.replace(/[^A-Za-z0-9._-]/g, '_');
    const f = new File(Paths.cache, safe);
    if (f.exists) f.delete();
    f.create();
    f.write(data);
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(f.uri, { mimeType: safe.endsWith('.svg') ? 'image/svg+xml' : 'application/octet-stream', dialogTitle: safe });
    }
  } catch { /* */ }
}

export default function App() {
  const dark = useColorScheme() === 'dark';
  const bg = dark ? '#141210' : '#FAF8F5';
  const web = useRef<WebView>(null);
  const canGoBack = useRef(false);
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    const stored = readStore();
    const inject = stored ? `window.__KZ_STORE__=${stored.replace(/</g, '\\u003c')};` : '';
    setHtml(appHtml.replace('/*__KZ_STORE__*/', inject));
  }, []);

  // Android vissza gomb: előbb az appon belül lép vissza
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canGoBack.current && web.current) { web.current.goBack(); return true; }
      return false;
    });
    return () => sub.remove();
  }, []);

  const onMessage = useCallback((e: WebViewMessageEvent) => {
    let m: { type?: string; data?: string; hash?: string; url?: string; filename?: string };
    try { m = JSON.parse(e.nativeEvent.data); } catch { return; }
    if (m.type === 'save' && typeof m.data === 'string') writeStore(m.data);
    else if (m.type === 'route' && m.hash && CAMERA_ROUTES.some((r) => m.hash!.startsWith(r))) askCamera();
    else if (m.type === 'open' && m.url) Linking.openURL(m.url).catch(() => {});
    else if (m.type === 'download' && m.filename && typeof m.data === 'string') shareFile(m.filename, m.data);
  }, []);

  const onNav = useCallback((n: WebViewNavigation) => { canGoBack.current = n.canGoBack; }, []);

  // csak a saját oldalunk töltődhet be a keretben, minden más link a böngészőben nyílik
  const onShouldStart = useCallback((req: { url: string }) => {
    const u = req.url;
    if (u.startsWith(BASE_URL) || u.startsWith('about:') || u.startsWith('data:') || u.startsWith('blob:')) return true;
    Linking.openURL(u).catch(() => {});
    return false;
  }, []);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.fill, { backgroundColor: bg }]} edges={['top', 'bottom', 'left', 'right']}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        {html !== null ? (
          <WebView
            ref={web}
            style={[styles.fill, { backgroundColor: bg }]}
            originWhitelist={['*']}
            source={{ html, baseUrl: BASE_URL }}
            javaScriptEnabled
            domStorageEnabled
            allowFileAccess
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            setSupportMultipleWindows={false}
            overScrollMode="never"
            bounces={false}
            pullToRefreshEnabled={false}
            textZoom={100}
            onMessage={onMessage}
            onNavigationStateChange={onNav}
            onShouldStartLoadWithRequest={onShouldStart}
            onLoadEnd={() => SplashScreen.hideAsync().catch(() => {})}
          />
        ) : (
          <View style={styles.fill} />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
