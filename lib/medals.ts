import type { UserStats } from './api';

export type MedalDef = {
  key: keyof UserStats;
  goals: [number, number, number];
  icon: 'cafe' | 'camera' | 'compass' | 'location' | 'qr-code' | 'newspaper' | 'pricetag';
  hu: { title: string; unit: string };
  en: { title: string; unit: string };
};

export const MEDALS: MedalDef[] = [
  { key: 'reviews', goals: [1, 10, 50], icon: 'cafe', hu: { title: 'Kávékóstoló', unit: 'értékelés' }, en: { title: 'Coffee Taster', unit: 'reviews' } },
  { key: 'photos', goals: [3, 15, 40], icon: 'camera', hu: { title: 'Kávéfotós', unit: 'fotós értékelés' }, en: { title: 'Coffee Photographer', unit: 'photo reviews' } },
  { key: 'cafes', goals: [3, 10, 25], icon: 'compass', hu: { title: 'Felfedező', unit: 'különböző kávézó' }, en: { title: 'Explorer', unit: 'different cafés' } },
  { key: 'max_at', goals: [3, 10, 25], icon: 'location', hu: { title: 'Törzsvendég', unit: 'értékelés egy helyen' }, en: { title: 'Regular', unit: 'reviews at one place' } },
  { key: 'on_site', goals: [1, 10, 30], icon: 'qr-code', hu: { title: 'Helyszíni riporter', unit: 'QR-rel igazolt értékelés' }, en: { title: 'On-site Reporter', unit: 'QR-verified reviews' } },
  { key: 'long_reviews', goals: [3, 15, 40], icon: 'newspaper', hu: { title: 'Kávékritikus', unit: 'részletes vélemény' }, en: { title: 'Coffee Critic', unit: 'detailed reviews' } },
  { key: 'redemptions', goals: [1, 5, 20], icon: 'pricetag', hu: { title: 'Kuponvadász', unit: 'beváltott kedvezmény' }, en: { title: 'Deal Hunter', unit: 'redeemed deals' } },
];

export const TIERS = [
  { hu: 'Bronz', en: 'Bronze', dark: '#8A4F26', mid: '#C07A44', light: '#F3C9A3' },
  { hu: 'Ezüst', en: 'Silver', dark: '#59626A', mid: '#A7AEB5', light: '#F3F5F7' },
  { hu: 'Arany', en: 'Gold', dark: '#8A650A', mid: '#D9A520', light: '#FCEAA8' },
];

/** -1 = még nincs meg, 0 = bronz, 1 = ezüst, 2 = arany */
export function tierOf(m: MedalDef, value: number): number {
  let t = -1;
  m.goals.forEach((g, i) => { if (value >= g) t = i; });
  return t;
}

export function nextGoal(m: MedalDef, value: number): number | null {
  const g = m.goals.find((x) => value < x);
  return g ?? null;
}
