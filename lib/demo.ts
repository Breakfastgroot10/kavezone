/**
 * DEMÓ MÓD – szerver nélkül.
 * Ha nincs megadva Supabase (.env vagy GitHub-titok), az app ezt használja:
 * kitalált kávézók és értékelések, minden a telefonon tárolódik.
 * A szabályok (napi 1 értékelés, pontszorzó, beváltás) ugyanúgy működnek, mint élesben,
 * de nincs GPS-ellenőrzés, a QR-aktiválás egy gombbal is megy, és a pontok 1 perc után válnak beválthatóvá.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  ActiveCheckin, Article, Cafe, CafeStats, CafeWithStats, Deal, PointsRow, Profile, Redemption, Review, ReviewInput, UserStats,
} from './api';

export const DEMO_USER = 'demo-user';
const KEY = 'kz-demo-v1';
const ACTIVE_MS = 60 * 60 * 1000;
const PENDING_MS = 60 * 1000; // élesben 24 óra
const COUPON_MS = 10 * 60 * 1000;
const BASE = 10;

class DemoError extends Error {
  code: string;
  arg?: string;
  constructor(code: string, arg?: string) { super(code); this.code = code; this.arg = arg; }
}

type R = Omit<Review, 'username' | 'display_name'> & { status: 'visible' | 'hidden'; points: number; confirmed_at: string; checkin_id: string | null; author: string };
type Chk = { id: string; cafe_id: string; created_at: string; expires_at: string; ended_at: string | null };
type Red = Omit<Redemption, 'deals' | 'cafes'>;
type Deal2 = Deal & { active: boolean };

type State = {
  cafes: Cafe[];
  deals: Deal2[];
  articles: Article[];
  reviews: R[];
  checkins: Chk[];
  redemptions: Red[];
  profile: Profile;
  blocks: string[];
  reported: string[];
};

const now = () => new Date();
const iso = (d: Date) => d.toISOString();
const ago = (days: number) => iso(new Date(Date.now() - days * 86400000));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const day = (s: string) => new Date(s).toLocaleDateString('sv-SE', { timeZone: 'Europe/Budapest' });

const cafe = (id: string, name: string, address: string, lat: number, lng: number, description: string, hours: string, partner: boolean): Cafe => ({
  id, name, address, city: 'Budapest', lat, lng, description, cover_url: null, hours,
  is_partner: partner, partner_until: null, owner_id: null, range_m: 100000000,
});

function seed(): State {
  const cafes = [
    cafe('c1', 'Babszem Kávézó', 'Király utca 12.', 47.4993, 19.0609, 'Világos, növényes pörkölő-kávézó a belvárosban, saját blendekkel.', 'H–P 7–19, Szo–V 9–17', true),
    cafe('c2', 'Pörkölde 42', 'Bartók Béla út 42.', 47.4779, 19.0493, 'Specialty filter és espresso, hétvégén cupping.', 'Minden nap 8–18', true),
    cafe('c3', 'Dunaparti Csésze', 'Belgrád rakpart 5.', 47.4911, 19.0530, 'Kilátás a Dunára, házi sütemények.', 'Minden nap 9–20', false),
    cafe('c4', 'Kis Kanál', 'Margit körút 3.', 47.5106, 19.0333, 'Apró sarokhely, a legjobb flat white a körúton.', 'H–P 7–17', false),
    cafe('c5', 'Zöld Bab', 'Ráday utca 20.', 47.4870, 19.0630, 'Csendes, laptopbarát hely, növényi tejek széles választékával.', 'H–V 8–20', true),
  ];
  const r = (id: string, cafe_id: string, author: string, overall: number, kind: string, body: string, days: number, extra: Partial<R> = {}): R => ({
    id, user_id: `u-${author}`, author, cafe_id, overall, taste: overall, value: Math.max(1, overall - 1), mood: overall,
    coffee_kind: kind, body, photo_path: null, created_at: ago(days), multiplier: 1, status: 'visible', points: 10,
    confirmed_at: ago(days - 1), checkin_id: 'x', ...extra,
  });
  return {
    cafes,
    deals: [
      { id: 'd1', cafe_id: 'c1', title: 'Ingyen espresso', description: 'Egy espresso a ház blendjéből.', cost_points: 40, valid_until: null, active: true },
      { id: 'd2', cafe_id: 'c1', title: 'Süti fél áron', description: 'Bármelyik sütemény kávé mellé.', cost_points: 20, valid_until: null, active: true },
      { id: 'd3', cafe_id: 'c2', title: '1+1 filter kávé', description: 'Hozd a barátod is.', cost_points: 60, valid_until: null, active: true },
      { id: 'd4', cafe_id: 'c5', title: 'Ingyen növényi tej', description: 'Bármelyik kávéhoz zab- vagy mandulatej felár nélkül.', cost_points: 15, valid_until: null, active: true },
    ],
    articles: [
      {
        id: 'a1', title: 'Üdv a KávéZone-ban!', title_en: 'Welcome to KávéZone!',
        lead: 'Ez a demó változat: minden adat a telefonodon marad.', lead_en: 'This is the demo version: all data stays on your phone.',
        body: 'Nézz körül a kávézók között, nyisd meg az egyiket, és a „Demó: aktiválás QR nélkül” gombbal úgy teheted, mintha beolvastad volna a pult QR-kódját. Utána írj értékelést fotóval, és nézd meg, hogyan nőnek a pontjaid. A demóban a pontok 1 perc után válnak beválthatóvá (élesben 24 óra), így a kupont is ki tudod próbálni.',
        body_en: 'Browse the cafés, open one, and use the "Demo: check in without QR" button to pretend you scanned the counter QR code. Then post a review with a photo and watch your points grow. In the demo, points become redeemable after 1 minute (24 hours in the real app), so you can try the coupon too.',
        cover_url: null, cafe_id: null, published_at: ago(0),
      },
      {
        id: 'a2', title: 'Mitől jó egy flat white?', title_en: 'What makes a good flat white?',
        lead: 'Dupla ristretto, selymes tej, vékony hab.', lead_en: 'Double ristretto, silky milk, thin foam.',
        body: 'A flat white kisebb, mint a latte, és erősebb kávéízű. A tejet úgy habosítják, hogy fényes, selymes legyen, apró buborékokkal – nem vastag habbal. Ha értékeled, figyelj az ízre és a hőmérsékletre is: túl forró tejjel elveszik az édessége.',
        body_en: 'A flat white is smaller than a latte and tastes stronger. The milk is steamed to a glossy, silky texture with tiny bubbles – not thick foam. When you rate one, pay attention to taste and temperature too: milk that is too hot loses its sweetness.',
        cover_url: null, cafe_id: 'c4', published_at: ago(3),
      },
    ],
    reviews: [
      r('r1', 'c1', 'Anna', 5, 'flat_white', 'Nagyon finom flat white, kedves barista, és szép a hely is. Biztosan visszajövök.', 2, { multiplier: 1.5 }),
      r('r2', 'c1', 'Gergő', 4, 'espresso', 'Jó espresso, kicsit savasabb, mint szeretem, de a hangulat nagyon rendben van.', 5),
      r('r3', 'c2', 'Lili', 5, 'v60', 'A V60 csodás volt, gyümölcsös és tiszta. Itt tényleg értenek a filterhez.', 1, { multiplier: 2 }),
      r('r4', 'c3', 'Bence', 4, 'cappuccino', 'A kilátás miatt érdemes jönni, a cappuccino is rendben volt.', 7),
      r('r5', 'c4', 'Dóra', 5, 'flat_white', 'Kicsi hely, de a flat white kiváló. Reggel kicsit sorba kell állni.', 4),
      r('r6', 'c5', 'Máté', 4, 'iced_latte', 'Zabtejes jeges latte, nagyon jól esett. Jó hely dolgozni.', 3),
    ],
    checkins: [],
    redemptions: [],
    profile: {
      id: DEMO_USER, username: 'demo', display_name: 'Demó Felhasználó', bio: null, favorite_coffees: [],
      lang: 'hu', is_admin: false, terms_accepted_at: null,
    },
    blocks: [],
    reported: [],
  };
}

let S: State | null = null;
async function st(): Promise<State> {
  if (S) return S;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    S = raw ? (JSON.parse(raw) as State) : seed();
  } catch { S = seed(); }
  return S;
}
async function save() { try { if (S) await AsyncStorage.setItem(KEY, JSON.stringify(S)); } catch { /* nem baj */ } }

export async function resetDemo() { S = seed(); await save(); }

// ---------- belépés ----------
const SESSION_KEY = 'kz-demo-session';
export async function demoSession(): Promise<string | null> {
  try { return (await AsyncStorage.getItem(SESSION_KEY)) ? DEMO_USER : null; } catch { return null; }
}
export async function demoSignIn(name?: string) {
  const s = await st();
  if (name && name.trim()) s.profile.display_name = name.trim();
  await save();
  try { await AsyncStorage.setItem(SESSION_KEY, '1'); } catch { /* */ }
}
export async function demoSignOut() { try { await AsyncStorage.removeItem(SESSION_KEY); } catch { /* */ } }

// ---------- segédek ----------
function stats(s: State, cafeId: string): CafeStats {
  const rs = s.reviews.filter((r) => r.cafe_id === cafeId && r.status === 'visible');
  const avg = (k: 'overall' | 'taste' | 'value' | 'mood') => {
    const v = rs.map((r) => r[k]).filter((x): x is number => typeof x === 'number');
    return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null;
  };
  return {
    cafe_id: cafeId, review_count: rs.length, avg_overall: avg('overall'), avg_taste: avg('taste'),
    avg_value: avg('value'), avg_mood: avg('mood'), photo_count: rs.filter((r) => r.photo_path).length,
  };
}
const withStats = (s: State, c: Cafe): CafeWithStats => ({ ...c, stats: stats(s, c.id), partner: c.is_partner });
const toPublic = (s: State, r: R): Review => ({
  id: r.id, user_id: r.user_id, cafe_id: r.cafe_id, overall: r.overall, taste: r.taste, value: r.value, mood: r.mood,
  coffee_kind: r.coffee_kind, body: r.body, photo_path: r.photo_path, created_at: r.created_at, multiplier: r.multiplier,
  username: r.user_id === DEMO_USER ? s.profile.username : r.author.toLowerCase(),
  display_name: r.user_id === DEMO_USER ? s.profile.display_name : r.author,
});
const visited = (s: State, cafeId: string) => s.checkins.some((k) => k.cafe_id === cafeId);
const activeChk = (s: State) => s.checkins.find((k) => !k.ended_at && new Date(k.expires_at) > now()) ?? null;

function points(s: State): PointsRow[] {
  const t = now();
  return s.cafes
    .map((c) => {
      const mine = s.reviews.filter((r) => r.user_id === DEMO_USER && r.cafe_id === c.id && r.status === 'visible');
      const confirmed = mine.filter((r) => new Date(r.confirmed_at) <= t).reduce((a, r) => a + r.points, 0);
      const pending = mine.filter((r) => new Date(r.confirmed_at) > t).reduce((a, r) => a + r.points, 0);
      const spent = s.redemptions.filter((x) => x.cafe_id === c.id).reduce((a, x) => a + x.points, 0);
      return { cafe_id: c.id, cafe_name: c.name, confirmed, pending, spent, available: Math.max(confirmed - spent, 0) };
    })
    .filter((p) => p.confirmed || p.pending || p.spent)
    .sort((a, b) => b.available - a.available);
}

// ---------- ugyanazok a függvények, mint az api.ts-ben ----------
export async function listCafes(): Promise<CafeWithStats[]> {
  const s = await st();
  return [...s.cafes].sort((a, b) => a.name.localeCompare(b.name, 'hu')).map((c) => withStats(s, c));
}
export async function getCafe(id: string): Promise<CafeWithStats> {
  const s = await st();
  const c = s.cafes.find((x) => x.id === id);
  if (!c) throw new DemoError('no_cafe');
  return withStats(s, c);
}
export async function listReviews(cafeId: string, limit = 30): Promise<Review[]> {
  const s = await st();
  return s.reviews
    .filter((r) => r.cafe_id === cafeId && r.status === 'visible' && !s.blocks.includes(r.user_id))
    .sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit).map((r) => toPublic(s, r));
}
export async function listUserReviews(userId: string, limit = 30): Promise<Review[]> {
  const s = await st();
  return s.reviews.filter((r) => r.user_id === userId && r.status === 'visible')
    .sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit).map((r) => toPublic(s, r));
}
export async function visitedCafeIds(): Promise<Set<string>> {
  const s = await st();
  return new Set(s.checkins.map((k) => k.cafe_id));
}
export async function listDeals(cafeId?: string): Promise<(Deal & { cafes: { name: string } | null })[]> {
  const s = await st();
  return s.deals
    .filter((d) => d.active && (!cafeId || d.cafe_id === cafeId) && visited(s, d.cafe_id))
    .sort((a, b) => a.cost_points - b.cost_points)
    .map(({ active: _a, ...d }) => ({ ...d, cafes: { name: s.cafes.find((c) => c.id === d.cafe_id)?.name ?? '' } }));
}
export async function listArticles(): Promise<Article[]> { return (await st()).articles; }
export async function getArticle(id: string): Promise<Article> {
  const a = (await st()).articles.find((x) => x.id === id);
  if (!a) throw new DemoError('not_found');
  return a;
}

/** A demóban a QR-kód helyett a kávézó azonosítójával is lehet aktiválni. */
export async function checkInCafe(cafeId: string) {
  const s = await st();
  const c = s.cafes.find((x) => x.id === cafeId);
  if (!c) throw new DemoError('invalid_qr');
  if (!c.is_partner) throw new DemoError('not_partner');
  s.checkins.forEach((k) => { if (!k.ended_at) k.ended_at = iso(now()); });
  const k: Chk = { id: uid(), cafe_id: c.id, created_at: iso(now()), expires_at: iso(new Date(Date.now() + ACTIVE_MS)), ended_at: null };
  s.checkins.push(k);
  await save();
  return { checkin_id: k.id, cafe_id: c.id, cafe_name: c.name, expires_at: k.expires_at, distance: 0 };
}
export async function checkIn(token: string, _lat: number, _lng: number) {
  // demó QR-kódok: kavezone:checkin:demo-c1-xxxxxxxxxx stb.
  const m = /^demo-(c\d+)-/.exec(token);
  if (!m) throw new DemoError('invalid_qr');
  return checkInCafe(m[1]);
}
export async function getActiveCheckin(): Promise<ActiveCheckin | null> {
  const s = await st();
  const k = activeChk(s);
  if (!k) return null;
  return { checkin_id: k.id, cafe_id: k.cafe_id, cafe_name: s.cafes.find((c) => c.id === k.cafe_id)?.name ?? '', expires_at: k.expires_at };
}
export async function leaveCafe() {
  const s = await st();
  s.checkins.forEach((k) => { if (!k.ended_at) k.ended_at = iso(now()); });
  await save();
}

export async function submitReview(r: ReviewInput) {
  const s = await st();
  const c = s.cafes.find((x) => x.id === r.cafeId);
  if (!c) throw new DemoError('no_cafe');
  const k = activeChk(s);
  if (c.is_partner && (!k || k.cafe_id !== c.id)) throw new DemoError('not_checked_in');
  const today = day(iso(now()));
  if (s.reviews.some((x) => x.user_id === DEMO_USER && x.cafe_id === c.id && day(x.created_at) === today)) throw new DemoError('already_today');
  const photo = !!r.photoPath;
  if (photo && !r.oneCoffee) throw new DemoError('one_coffee_required');
  const full = photo && r.body.trim().length >= 30 && !!r.kind && !!(r.taste && r.value && r.mood);
  const mult = full ? 2 : photo ? 1.5 : 1;
  const pts = c.is_partner ? Math.round(BASE * mult) : 0;
  const rev: R = {
    id: uid(), user_id: DEMO_USER, author: s.profile.display_name ?? 'Demó', cafe_id: c.id, overall: r.overall,
    taste: r.taste, value: r.value, mood: r.mood, coffee_kind: r.kind, body: r.body.trim() || null, photo_path: r.photoPath,
    created_at: iso(now()), multiplier: mult, status: 'visible', points: pts,
    confirmed_at: iso(new Date(Date.now() + PENDING_MS)), checkin_id: c.is_partner && k ? k.id : null,
  };
  s.reviews.push(rev);
  await save();
  return { review_id: rev.id, points: pts, multiplier: mult, confirmed_at: rev.confirmed_at };
}
/** A demóban a fotó a telefonon marad; az útvonalát tároljuk. */
export async function uploadPhoto(uri: string): Promise<string> { return uri; }
export async function deleteReview(id: string) {
  const s = await st();
  s.reviews = s.reviews.filter((r) => !(r.id === id && r.user_id === DEMO_USER));
  await save();
}
export async function reportReview(reviewId: string) {
  const s = await st();
  const r = s.reviews.find((x) => x.id === reviewId);
  if (r?.user_id === DEMO_USER) throw new DemoError('own_review');
  if (!s.reported.includes(reviewId)) s.reported.push(reviewId);
  await save();
}
export async function blockUser(otherId: string) {
  const s = await st();
  if (!s.blocks.includes(otherId)) s.blocks.push(otherId);
  await save();
}
export async function myPoints(): Promise<PointsRow[]> { return points(await st()); }
export async function redeemDeal(dealId: string) {
  const s = await st();
  const d = s.deals.find((x) => x.id === dealId && x.active);
  if (!d) throw new DemoError('no_deal');
  if (!visited(s, d.cafe_id)) throw new DemoError('not_visited');
  const avail = points(s).find((p) => p.cafe_id === d.cafe_id)?.available ?? 0;
  if (avail < d.cost_points) throw new DemoError('not_enough_points');
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const code = Array.from({ length: 6 }, () => abc[Math.floor(Math.random() * abc.length)]).join('');
  const x: Red = { id: uid(), deal_id: d.id, cafe_id: d.cafe_id, points: d.cost_points, code, created_at: iso(now()), expires_at: iso(new Date(Date.now() + COUPON_MS)) };
  s.redemptions.push(x);
  await save();
  return { redemption_id: x.id, code, expires_at: x.expires_at };
}
const fullRed = (s: State, x: Red): Redemption => ({
  ...x,
  deals: { title: s.deals.find((d) => d.id === x.deal_id)?.title ?? '' },
  cafes: { name: s.cafes.find((c) => c.id === x.cafe_id)?.name ?? '' },
});
export async function myRedemptions(limit = 30): Promise<Redemption[]> {
  const s = await st();
  return [...s.redemptions].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit).map((x) => fullRed(s, x));
}
export async function getRedemption(id: string): Promise<Redemption> {
  const s = await st();
  const x = s.redemptions.find((r) => r.id === id);
  if (!x) throw new DemoError('not_found');
  return fullRed(s, x);
}
export async function getProfile(id: string): Promise<Profile | null> {
  const s = await st();
  return id === DEMO_USER ? s.profile : null;
}
export async function updateProfile(patch: Partial<Omit<Profile, 'id' | 'is_admin'>>) {
  const s = await st();
  if (patch.username && s.reviews.some((r) => r.author.toLowerCase() === patch.username)) throw new DemoError('duplicate username');
  s.profile = { ...s.profile, ...patch } as Profile;
  await save();
}
export async function userStats(): Promise<UserStats> {
  const s = await st();
  const rs = s.reviews.filter((r) => r.user_id === DEMO_USER && r.status === 'visible');
  const per = new Map<string, number>();
  rs.forEach((r) => per.set(r.cafe_id, (per.get(r.cafe_id) ?? 0) + 1));
  return {
    reviews: rs.length,
    photos: rs.filter((r) => r.photo_path).length,
    cafes: per.size,
    max_at: Math.max(0, ...per.values()),
    on_site: rs.filter((r) => r.checkin_id).length,
    long_reviews: rs.filter((r) => (r.body ?? '').length >= 120).length,
    redemptions: s.redemptions.length,
  };
}
export async function applyPartner() { /* a demóban nem küld semmit */ }
export async function deleteMyAccount() { await resetDemo(); await demoSignOut(); }
