import * as Location from 'expo-location';

export type Position = { lat: number; lng: number; accuracy: number | null };

export class GeoError extends Error {
  code: 'denied' | 'mocked' | 'unavailable';
  constructor(code: 'denied' | 'mocked' | 'unavailable') { super(code); this.code = code; }
}

export async function ensureLocationPermission(): Promise<boolean> {
  const cur = await Location.getForegroundPermissionsAsync();
  if (cur.granted) return true;
  if (!cur.canAskAgain) return false;
  const res = await Location.requestForegroundPermissionsAsync();
  return res.granted;
}

/** Friss, pontos helyzet. Hamisított (mock) helyzetet nem fogad el. */
export async function currentPosition(): Promise<Position> {
  if (!(await ensureLocationPermission())) throw new GeoError('denied');
  let loc: Location.LocationObject;
  try {
    loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
  } catch {
    throw new GeoError('unavailable');
  }
  if (loc.mocked) throw new GeoError('mocked');
  return { lat: loc.coords.latitude, lng: loc.coords.longitude, accuracy: loc.coords.accuracy ?? null };
}

export function distanceM(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDistance(m: number, locale: string): string {
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toLocaleString(locale, { maximumFractionDigits: 1 })} km`;
}

/** Ugyanaz, mint a szerveren (schema.sql → kz_setting). */
export const RANGE_M = 150;
export const LEAVE_M = 250;
