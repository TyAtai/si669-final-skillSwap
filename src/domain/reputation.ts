/**
 * Reputation with a Bayesian prior, so a new member is treated as neutral rather than unreliable.
 */
import type { Profile, Review, UserId } from './types';

export const PRIOR_MEAN = 4.0;
export const PRIOR_WEIGHT = 3;

export type ReputationSummary = {
  ratingCount: number;
  ratingAverage: number | null;
  completedSwaps: number;
  /** Bayesian-adjusted mean on the 1–5 scale. */
  adjusted: number;
  /** Adjusted mean normalised to 0–1 for ranking. */
  score: number;
  isNew: boolean;
};

export function bayesianScore(ratingSum: number, ratingCount: number): number {
  return (PRIOR_WEIGHT * PRIOR_MEAN + ratingSum) / (PRIOR_WEIGHT + ratingCount);
}

export function summarizeReputation(profile: Profile, reviews: Review[], completedSwapsSince = 0): ReputationSummary {
  const about = reviews.filter((r) => r.subjectId === profile.id);
  const seed = profile.seedReputation ?? { ratingSum: 0, ratingCount: 0, completedSwaps: 0 };
  const ratingSum = seed.ratingSum + about.reduce((s, r) => s + r.rating, 0);
  const ratingCount = seed.ratingCount + about.length;
  const adjusted = bayesianScore(ratingSum, ratingCount);
  const completedSwaps = seed.completedSwaps + completedSwapsSince;
  return {
    ratingCount,
    ratingAverage: ratingCount > 0 ? Math.round((ratingSum / ratingCount) * 10) / 10 : null,
    completedSwaps,
    adjusted,
    score: (adjusted - 1) / 4,
    isNew: ratingCount === 0 && completedSwaps === 0,
  };
}

export function reputationMap(
  profiles: Profile[],
  reviews: Review[],
  completedByUser: Record<UserId, number> = {},
): Record<UserId, ReputationSummary> {
  return Object.fromEntries(profiles.map((p) => [p.id, summarizeReputation(p, reviews, completedByUser[p.id] ?? 0)]));
}
