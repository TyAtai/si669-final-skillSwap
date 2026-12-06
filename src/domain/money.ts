import { invariant } from './errors';
import type { Minor } from './types';

/** 100 minor units = 1 credit. */
export const MINOR_PER_CREDIT = 100;
export const STARTER_GRANT: Minor = 2 * MINOR_PER_CREDIT;
/** Upper bound for any single transfer (sanity guard, not a price). */
export const MAX_TRANSFER: Minor = 50 * MINOR_PER_CREDIT;
/** Optional reference only: one credit ≈ one hour of time-based help. Never enforced. */
export const REFERENCE_MINOR_PER_HOUR: Minor = MINOR_PER_CREDIT;

/** Validates a credit amount: positive, finite, safe integer, within the transfer cap. */
export function assertValidAmount(amount: unknown): asserts amount is Minor {
  invariant(
    typeof amount === 'number' && Number.isSafeInteger(amount) && amount > 0 && amount <= MAX_TRANSFER,
    'INVALID_AMOUNT',
    `Credit amount must be a positive whole number of minor units up to ${MAX_TRANSFER}; got ${String(amount)}.`,
  );
}

/** Suggests a reference credit amount for a duration, rounded to the nearest half credit (min 0.5). */
export function referenceCreditsForMinutes(durationMin: number): Minor {
  const half = MINOR_PER_CREDIT / 2;
  return Math.max(half, Math.round((durationMin / 60) * 2) * half);
}
