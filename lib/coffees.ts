// A 22 kávéfajta – ugyanaz, mint a webes prototípusban.
export const COFFEE_KINDS: { id: string; hu: string; en: string }[] = [
  { id: 'espresso', hu: 'Espresso', en: 'Espresso' },
  { id: 'ristretto', hu: 'Ristretto', en: 'Ristretto' },
  { id: 'doppio', hu: 'Doppio', en: 'Doppio' },
  { id: 'lungo', hu: 'Lungo', en: 'Lungo' },
  { id: 'americano', hu: 'Americano', en: 'Americano' },
  { id: 'cortado', hu: 'Cortado', en: 'Cortado' },
  { id: 'macchiato', hu: 'Macchiato', en: 'Macchiato' },
  { id: 'cappuccino', hu: 'Cappuccino', en: 'Cappuccino' },
  { id: 'flat_white', hu: 'Flat white', en: 'Flat white' },
  { id: 'latte', hu: 'Latte', en: 'Latte' },
  { id: 'latte_macchiato', hu: 'Latte macchiato', en: 'Latte macchiato' },
  { id: 'mocha', hu: 'Mocha', en: 'Mocha' },
  { id: 'filter', hu: 'Filter', en: 'Filter' },
  { id: 'v60', hu: 'V60', en: 'V60' },
  { id: 'chemex', hu: 'Chemex', en: 'Chemex' },
  { id: 'aeropress', hu: 'AeroPress', en: 'AeroPress' },
  { id: 'french_press', hu: 'French press', en: 'French press' },
  { id: 'cold_brew', hu: 'Cold brew', en: 'Cold brew' },
  { id: 'iced_latte', hu: 'Jeges latte', en: 'Iced latte' },
  { id: 'espresso_tonic', hu: 'Espresso tonic', en: 'Espresso tonic' },
  { id: 'affogato', hu: 'Affogato', en: 'Affogato' },
  { id: 'turkish', hu: 'Török kávé', en: 'Turkish coffee' },
];

export function coffeeName(id: string | null | undefined, lang: 'hu' | 'en'): string {
  if (!id) return '';
  const k = COFFEE_KINDS.find((c) => c.id === id);
  return k ? k[lang] : id;
}
