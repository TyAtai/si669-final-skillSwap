import { MINOR_PER_CREDIT } from './money';
import type { Minor } from './types';

/** Plain-text credit amount for domain messages ("1 credit", "1.5 credits"). */
export function formatMinor(amount: Minor): string {
  const n = amount / MINOR_PER_CREDIT;
  const text = Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, '');
  return `${text} ${amount === MINOR_PER_CREDIT ? 'credit' : 'credits'}`;
}
