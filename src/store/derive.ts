/**
 * Pure derivations from app data (recommendations, discovery, reputation). Used by selectors and by
 * store actions; recalculated on demand, never persisted.
 */
import { discoverOpportunities, type Opportunity } from '@/domain/discover';
import { neutralPreferences } from '@/domain/preferences';
import { recommend } from '@/domain/recommend';
import { reputationMap, type ReputationSummary } from '@/domain/reputation';
import type { RecommendationRun, UserId } from '@/domain/types';

import type { SeedData } from '@/data/seed';

export function completedCounts(data: SeedData): Record<UserId, number> {
  // Seeded profiles already count their historical swaps; only swaps created after seeding add to it.
  const counts: Record<UserId, number> = {};
  for (const s of Object.values(data.swaps)) {
    if (s.status !== 'completed' || s.id === 'swap_kenji') continue;
    counts[s.partnerId] = (counts[s.partnerId] ?? 0) + 1;
    counts[data.currentUserId] = (counts[data.currentUserId] ?? 0) + 1;
  }
  return counts;
}

export function reputations(data: SeedData): Record<UserId, ReputationSummary> {
  return reputationMap(Object.values(data.profiles), data.reviews, completedCounts(data));
}

export function recommendationsFor(data: SeedData, requestId: string): RecommendationRun | null {
  const request = data.requests[requestId];
  if (!request) return null;
  return recommend({
    user: data.profiles[data.currentUserId]!,
    request,
    profiles: Object.values(data.profiles),
    requests: Object.values(data.requests),
    reputation: reputations(data),
    preferences: data.preferences,
    blocked: data.blocked,
    dismissed: data.dismissed[requestId] ?? [],
  });
}

/** Partners the user already has a pending, active or completed swap with. */
export function engagedPartners(data: SeedData): Set<UserId> {
  return new Set(
    Object.values(data.swaps)
      .filter((s) => s.status === 'proposed' || s.status === 'active' || s.status === 'completed')
      .map((s) => s.partnerId),
  );
}

export function opportunities(data: SeedData, preferences = data.preferences): Opportunity[] {
  const engaged = engagedPartners(data);
  return discoverOpportunities({
    user: data.profiles[data.currentUserId]!,
    profiles: Object.values(data.profiles),
    requests: Object.values(data.requests).filter((r) => !engaged.has(r.ownerId)),
    reputation: reputations(data),
    preferences,
    blocked: data.blocked,
  });
}

export function discoveryRanks(data: SeedData, neutral = false): Record<UserId, number> {
  const opps = opportunities(data, neutral ? neutralPreferences() : data.preferences);
  return Object.fromEntries(opps.map((o) => [o.candidateId, o.rank]));
}
