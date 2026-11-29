import { supabase, PHOTO_BUCKET, DEMO } from './supabase';
import * as demo from './demo';

export type Cafe = {
  id: string;
  name: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  description: string | null;
  cover_url: string | null;
  hours: string | null;
  is_partner: boolean;
  partner_until: string | null;
  owner_id: string | null;
  range_m: number | null;
};

export type CafeStats = {
  cafe_id: string;
  review_count: number;
  avg_overall: number | null;
  avg_taste: number | null;
  avg_value: number | null;
  avg_mood: number | null;
  photo_count: number;
};

export type CafeWithStats = Cafe & { stats: CafeStats | null; partner: boolean };

export type Review = {
  id: string;
  user_id: string;
  cafe_id: string;
  overall: number;
  taste: number | null;
  value: number | null;
  mood: number | null;
  coffee_kind: string | null;
  body: string | null;
  photo_path: string | null;
  created_at: string;
  multiplier: number;
  username: string | null;
  display_name: string | null;
};

export type Deal = {
  id: string;
  cafe_id: string;
  title: string;
  description: string | null;
  cost_points: number;
  valid_until: string | null;
};

export type Article = {
  id: string;
  title: string;
  title_en: string | null;
  lead: string | null;
  lead_en: string | null;
  body: string;
  body_en: string | null;
  cover_url: string | null;
  cafe_id: string | null;
  published_at: string;
};

export type PointsRow = {
  cafe_id: string;
  cafe_name: string;
  confirmed: number;
  pending: number;
  spent: number;
  available: number;
};

export type ActiveCheckin = { checkin_id: string; cafe_id: string; cafe_name: string; expires_at: string };

export type Redemption = {
  id: string;
  deal_id: string;
  cafe_id: string;
  points: number;
  code: string;
  created_at: string;
  expires_at: string;
  deals?: { title: string } | null;
  cafes?: { name: string } | null;
};

export type UserStats = {
  reviews: number;
  photos: number;
  cafes: number;
  max_at: number;
  on_site: number;
  long_reviews: number;
  redemptions: number;
};

export type Profile = {
  id: string;
  username: string | null;
  display_name: string | null;
  bio: string | null;
  favorite_coffees: string[];
  lang: 'hu' | 'en';
  is_admin: boolean;
  terms_accepted_at: string | null;
};

/** A szerver hibakódja (pl. "too_far:320" → { code: "too_far", arg: "320" }) */
export class ApiError extends Error {
  code: string;
  arg?: string;
  constructor(message: string) {
    super(message);
    const [code, arg] = message.split(':');
    this.code = (code || 'unknown').trim();
    this.arg = arg?.trim();
  }
}

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new ApiError(res.error.message);
  return res.data as T;
}

const today = () => new Date().toISOString().slice(0, 10);

export function isPartnerActive(c: Pick<Cafe, 'is_partner' | 'partner_until'>): boolean {
  return c.is_partner && (!c.partner_until || c.partner_until >= today());
}

// ---------- kávézók ----------
export async function listCafes(): Promise<CafeWithStats[]> {
  if (DEMO) return demo.listCafes();
  const [cafes, stats] = await Promise.all([
    supabase.from('cafes').select('*').order('name'),
    supabase.from('cafe_stats').select('*'),
  ]);
  const byId = new Map<string, CafeStats>((check(stats) as CafeStats[]).map((s) => [s.cafe_id, s]));
  return (check(cafes) as Cafe[]).map((c) => ({ ...c, stats: byId.get(c.id) ?? null, partner: isPartnerActive(c) }));
}

export async function getCafe(id: string): Promise<CafeWithStats> {
  if (DEMO) return demo.getCafe(id);
  const [cafe, stats] = await Promise.all([
    supabase.from('cafes').select('*').eq('id', id).single(),
    supabase.from('cafe_stats').select('*').eq('cafe_id', id).maybeSingle(),
  ]);
  const c = check(cafe) as Cafe;
  return { ...c, stats: (check(stats) as CafeStats | null) ?? null, partner: isPartnerActive(c) };
}

export async function listReviews(cafeId: string, limit = 30): Promise<Review[]> {
  if (DEMO) return demo.listReviews(cafeId, limit);
  return check(
    await supabase.from('public_reviews').select('*').eq('cafe_id', cafeId).order('created_at', { ascending: false }).limit(limit),
  ) as Review[];
}

export async function listUserReviews(userId: string, limit = 30): Promise<Review[]> {
  if (DEMO) return demo.listUserReviews(userId, limit);
  return check(
    await supabase.from('public_reviews').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(limit),
  ) as Review[];
}

/** Ahol már jártál (legalább egy QR-aktiválás). */
export async function visitedCafeIds(): Promise<Set<string>> {
  if (DEMO) return demo.visitedCafeIds();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return new Set();
  const rows = check(await supabase.from('checkins').select('cafe_id').eq('user_id', u.user.id)) as { cafe_id: string }[];
  return new Set(rows.map((r) => r.cafe_id));
}

/** Az adatbázis csak azokat az akciókat adja vissza, ahol már jártál. */
export async function listDeals(cafeId?: string): Promise<(Deal & { cafes: { name: string } | null })[]> {
  if (DEMO) return demo.listDeals(cafeId);
  let q = supabase.from('deals').select('id, cafe_id, title, description, cost_points, valid_until, cafes(name)').eq('active', true);
  if (cafeId) q = q.eq('cafe_id', cafeId);
  const rows = check(await q.order('cost_points')) as (Deal & { cafes: { name: string } | null })[];
  return rows.filter((d) => !d.valid_until || d.valid_until >= today());
}

// ---------- hírek ----------
export async function listArticles(): Promise<Article[]> {
  if (DEMO) return demo.listArticles();
  return check(await supabase.from('articles').select('*').order('published_at', { ascending: false }).limit(50)) as Article[];
}

export async function getArticle(id: string): Promise<Article> {
  if (DEMO) return demo.getArticle(id);
  return check(await supabase.from('articles').select('*').eq('id', id).single()) as Article;
}

// ---------- QR-aktiválás ----------
export async function checkIn(token: string, lat: number, lng: number) {
  if (DEMO) return demo.checkIn(token, lat, lng);
  const rows = check(await supabase.rpc('check_in', { p_token: token, p_lat: lat, p_lng: lng })) as
    { checkin_id: string; cafe_id: string; cafe_name: string; expires_at: string; distance: number }[];
  return rows[0];
}

export async function getActiveCheckin(): Promise<ActiveCheckin | null> {
  if (DEMO) return demo.getActiveCheckin();
  const rows = check(await supabase.rpc('active_checkin')) as ActiveCheckin[];
  return rows[0] ?? null;
}

export async function leaveCafe(): Promise<void> {
  if (DEMO) return demo.leaveCafe();
  check(await supabase.rpc('leave_cafe'));
}

// ---------- értékelés ----------
export type ReviewInput = {
  cafeId: string;
  overall: number;
  taste: number | null;
  value: number | null;
  mood: number | null;
  kind: string | null;
  body: string;
  photoPath: string | null;
  oneCoffee: boolean;
  lat: number;
  lng: number;
};

export async function submitReview(r: ReviewInput) {
  if (DEMO) return demo.submitReview(r);
  const rows = check(
    await supabase.rpc('submit_review', {
      p_cafe: r.cafeId,
      p_overall: r.overall,
      p_taste: r.taste,
      p_value: r.value,
      p_mood: r.mood,
      p_kind: r.kind,
      p_body: r.body,
      p_photo_path: r.photoPath,
      p_one_coffee: r.oneCoffee,
      p_lat: r.lat,
      p_lng: r.lng,
    }),
  ) as { review_id: string; points: number; multiplier: number; confirmed_at: string }[];
  return rows[0];
}

export async function uploadPhoto(userId: string, bytes: Uint8Array, localUri: string): Promise<string> {
  if (DEMO) return demo.uploadPhoto(localUri);
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  check(await supabase.storage.from(PHOTO_BUCKET).upload(path, bytes, { contentType: 'image/jpeg', upsert: false }));
  return path;
}

export async function deleteReview(id: string, photoPath: string | null) {
  if (DEMO) return demo.deleteReview(id);
  check(await supabase.from('reviews').delete().eq('id', id));
  if (photoPath) await supabase.storage.from(PHOTO_BUCKET).remove([photoPath]);
}

export async function reportReview(reviewId: string, reason: string, note?: string) {
  if (DEMO) return demo.reportReview(reviewId);
  check(await supabase.rpc('report_review', { p_review: reviewId, p_reason: reason, p_note: note ?? null }));
}

export async function blockUser(myId: string, otherId: string) {
  if (DEMO) return demo.blockUser(otherId);
  check(await supabase.from('blocks').upsert({ user_id: myId, blocked_id: otherId }));
}

// ---------- pontok és kuponok ----------
export async function myPoints(): Promise<PointsRow[]> {
  if (DEMO) return demo.myPoints();
  return check(await supabase.rpc('my_points')) as PointsRow[];
}

export async function redeemDeal(dealId: string) {
  if (DEMO) return demo.redeemDeal(dealId);
  const rows = check(await supabase.rpc('redeem_deal', { p_deal: dealId })) as { redemption_id: string; code: string; expires_at: string }[];
  return rows[0];
}

export async function myRedemptions(limit = 30): Promise<Redemption[]> {
  if (DEMO) return demo.myRedemptions(limit);
  return check(
    await supabase.from('redemptions').select('*, deals(title), cafes(name)').order('created_at', { ascending: false }).limit(limit),
  ) as Redemption[];
}

export async function getRedemption(id: string): Promise<Redemption> {
  if (DEMO) return demo.getRedemption(id);
  return check(await supabase.from('redemptions').select('*, deals(title), cafes(name)').eq('id', id).single()) as Redemption;
}

// ---------- profil ----------
export async function getProfile(id: string): Promise<Profile | null> {
  if (DEMO) return demo.getProfile(id);
  return check(await supabase.from('profiles').select('*').eq('id', id).maybeSingle()) as Profile | null;
}

export async function updateProfile(id: string, patch: Partial<Omit<Profile, 'id' | 'is_admin'>>) {
  if (DEMO) return demo.updateProfile(patch);
  check(await supabase.from('profiles').update(patch).eq('id', id));
}

export async function userStats(userId?: string): Promise<UserStats> {
  if (DEMO) return demo.userStats();
  const rows = check(await supabase.rpc('user_stats', userId ? { p_user: userId } : {})) as UserStats[];
  return rows[0] ?? { reviews: 0, photos: 0, cafes: 0, max_at: 0, on_site: 0, long_reviews: 0, redemptions: 0 };
}

export async function applyPartner(userId: string, a: { cafe_name: string; address: string; contact: string; message: string }) {
  if (DEMO) return demo.applyPartner();
  check(await supabase.from('partner_applications').insert({ user_id: userId, ...a }));
}

export async function deleteMyAccount(userId: string) {
  if (DEMO) return demo.deleteMyAccount();
  // előbb a saját fotók törlése a tárolóból, aztán a fiók
  const { data } = await supabase.storage.from(PHOTO_BUCKET).list(userId, { limit: 1000 });
  if (data && data.length) await supabase.storage.from(PHOTO_BUCKET).remove(data.map((f) => `${userId}/${f.name}`));
  check(await supabase.rpc('delete_my_account'));
  await supabase.auth.signOut();
}
