import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import { checkIn, getActiveCheckin, getCafe, leaveCafe, type ActiveCheckin } from './api';
import { currentPosition, distanceM, LEAVE_M } from './geo';
import { useAuth } from './auth';
import { useT } from './i18n';
import { DEMO } from './supabase';
import { checkInCafe } from './demo';

type Active = ActiveCheckin & { lat: number; lng: number; leaveM: number };

type CheckinState = {
  active: Active | null;
  /** hátralévő másodpercek */
  secondsLeft: number;
  refresh: () => Promise<void>;
  activate: (qrText: string) => Promise<Active>;
  /** csak demó módban: aktiválás QR-kód nélkül */
  activateDemo: (cafeId: string) => Promise<Active>;
  deactivate: (reason?: 'left' | 'manual' | 'expired') => Promise<void>;
};

const Ctx = createContext<CheckinState>({
  active: null,
  secondsLeft: 0,
  refresh: async () => {},
  activate: async () => { throw new Error('no provider'); },
  activateDemo: async () => { throw new Error('no provider'); },
  deactivate: async () => {},
});

/** A QR-kód tartalma: "kavezone:checkin:<token>" */
export function parseQr(text: string): string | null {
  const m = /^kavezone:checkin:([A-Za-z0-9_-]{16,64})$/.exec(text.trim());
  return m ? m[1] : null;
}

export function CheckinProvider({ children }: { children: React.ReactNode }) {
  const { userId } = useAuth();
  const { t } = useT();
  const [active, setActive] = useState<Active | null>(null);
  const [now, setNow] = useState(Date.now());
  const watchRef = useRef<Location.LocationSubscription | null>(null);

  const load = useCallback(async () => {
    if (!userId) { setActive(null); return; }
    try {
      const a = await getActiveCheckin();
      if (!a) { setActive(null); return; }
      const c = await getCafe(a.cafe_id);
      setActive({ ...a, lat: c.lat, lng: c.lng, leaveM: Math.max(LEAVE_M, c.range_m ?? 0) });
    } catch { /* offline: marad a régi állapot */ }
  }, [userId]);

  useEffect(() => { load(); }, [load]);

  // visszatéréskor újra ellenőrizzük (lejárt? elmentél?)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') load(); });
    return () => sub.remove();
  }, [load]);

  const deactivate = useCallback(async (reason: 'left' | 'manual' | 'expired' = 'manual') => {
    setActive(null);
    try { await leaveCafe(); } catch { /* a szerver úgyis lejáratja */ }
    if (reason === 'left') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      Alert.alert(t('checkin.leftTitle'), t('checkin.leftText'));
    }
  }, [t]);

  // óra + lejárat
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);

  const secondsLeft = active ? Math.max(0, Math.round((new Date(active.expires_at).getTime() - now) / 1000)) : 0;

  useEffect(() => {
    if (active && secondsLeft <= 0) { setActive(null); }
  }, [active, secondsLeft]);

  // helyfigyelés, amíg aktív: ha elhagyod a kávézót, megszűnik az aktiválás
  useEffect(() => {
    let cancelled = false;
    if (!active || DEMO) return;
    (async () => {
      try {
        const sub = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.Balanced, distanceInterval: 20, timeInterval: 15000 },
          (loc) => {
            const d = distanceM(loc.coords.latitude, loc.coords.longitude, active.lat, active.lng);
            const acc = loc.coords.accuracy ?? 0;
            if (d - Math.min(acc, 100) > active.leaveM) deactivate('left');
          },
        );
        if (cancelled) sub.remove(); else watchRef.current = sub;
      } catch { /* nincs engedély: a szerver a beküldéskor úgyis ellenőriz */ }
    })();
    return () => { cancelled = true; watchRef.current?.remove(); watchRef.current = null; };
  }, [active, deactivate]);

  const activate = useCallback(async (qrText: string) => {
    const token = parseQr(qrText);
    if (!token) throw Object.assign(new Error('invalid_qr'), { code: 'invalid_qr' });
    const pos = DEMO ? { lat: 0, lng: 0 } : await currentPosition();
    return finish(await checkIn(token, pos.lat, pos.lng));
  }, []);

  const activateDemo = useCallback(async (cafeId: string) => finish(await checkInCafe(cafeId)), []);

  async function finish(r: { checkin_id: string; cafe_id: string; cafe_name: string; expires_at: string }): Promise<Active> {
    const c = await getCafe(r.cafe_id);
    const a: Active = { checkin_id: r.checkin_id, cafe_id: r.cafe_id, cafe_name: r.cafe_name, expires_at: r.expires_at, lat: c.lat, lng: c.lng, leaveM: Math.max(LEAVE_M, c.range_m ?? 0) };
    setNow(Date.now());
    setActive(a);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    return a;
  }

  return (
    <Ctx.Provider value={{ active, secondsLeft, refresh: load, activate, activateDemo, deactivate }}>{children}</Ctx.Provider>
  );
}

export const useCheckin = () => useContext(Ctx);

export function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}
