import { ApiError } from './api';
import { GeoError } from './geo';
import type { TKey } from './i18n';

type T = (k: TKey, v?: Record<string, string | number>) => string;

/** A szerver és a telefon hibakódjait érthető üzenetté alakítja. */
export function errorText(e: unknown, t: T): string {
  if (e instanceof GeoError) return t(`err.geo_${e.code}` as TKey);
  const code = e instanceof ApiError ? e.code : (e as { code?: string })?.code ?? (e as Error)?.message ?? '';
  const arg = e instanceof ApiError ? e.arg : undefined;
  const known: Record<string, TKey> = {
    invalid_qr: 'err.invalid_qr',
    not_partner: 'err.not_partner',
    too_far: 'err.too_far',
    too_many_attempts: 'err.too_many_attempts',
    not_checked_in: 'err.not_checked_in',
    left_cafe: 'err.left_cafe',
    already_today: 'err.already_today',
    own_cafe: 'err.own_cafe',
    one_coffee_required: 'err.one_coffee_required',
    not_enough_points: 'err.not_enough_points',
    not_visited: 'err.not_visited',
    no_deal: 'err.no_deal',
    not_signed_in: 'err.not_signed_in',
    own_review: 'err.own_review',
  };
  if (known[code]) return t(known[code], { m: arg ?? '?' });
  if (/network|fetch/i.test(String((e as Error)?.message ?? ''))) return t('common.networkError');
  return t('err.unknown');
}
