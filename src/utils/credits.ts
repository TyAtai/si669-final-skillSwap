import { MINOR_PER_CREDIT } from '@/domain/money';

export { MINOR_PER_CREDIT };

export function toMinor(credits: number): number {
  const minor = Math.round(credits * MINOR_PER_CREDIT);
  if (!Number.isSafeInteger(minor)) throw new RangeError(`Invalid credit amount: ${credits}`);
  return minor;
}

/** "1 credit", "2 credits", "1.5 credits", "0.25 credits". Integers stay clean; fractions keep up to 2 decimals. */
export function formatCredits(minor: number): string {
  if (!Number.isInteger(minor)) throw new RangeError(`Credits must be integer minor units, got ${minor}`);
  const sign = minor < 0 ? '−' : '';
  const abs = Math.abs(minor);
  const whole = Math.floor(abs / MINOR_PER_CREDIT);
  const frac = abs % MINOR_PER_CREDIT;
  const num = frac === 0 ? `${whole}` : `${whole}.${String(frac).padStart(2, '0').replace(/0$/, '')}`;
  const unit = abs === MINOR_PER_CREDIT ? 'credit' : 'credits';
  return `${sign}${num} ${unit}`;
}
