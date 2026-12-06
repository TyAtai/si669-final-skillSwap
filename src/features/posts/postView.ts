import type { ExchangePrefs } from '@/domain/types';

import type { ExchangePref } from './PostCard';

/** Maps a post's exchange preferences to the chip order shown on cards. */
export function prefChips(p: ExchangePrefs): ExchangePref[] {
  const out: ExchangePref[] = [];
  if (p.gift) out.push('gift');
  if (p.swap.enabled) out.push('swap');
  if (p.credits.enabled) out.push('credits');
  if (p.open) out.push('open');
  return out;
}
