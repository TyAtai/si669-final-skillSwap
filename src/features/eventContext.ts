import { CONCEPTS_BY_ID, type CategoryId } from '@/domain/matching/concepts';
import type { Recommendation } from '@/domain/types';

/** Preference-relevant categories of a recommendation, taken from its evidence. */
export function recommendationContext(rec: Recommendation): { offerCategory: CategoryId | null; requestCategory: CategoryId | null } {
  const fwd = rec.evidence.find((e) => e.direction === 'forward');
  const rev = rec.evidence.find((e) => e.direction === 'reverse');
  const cat = (id: string | null | undefined) => (id ? CONCEPTS_BY_ID[id]?.category ?? null : null);
  return { requestCategory: cat(fwd?.userConcept), offerCategory: cat(rev?.userConcept) };
}
