/**
 * Profile-based discovery: "People who could use your skills".
 *
 * For every active request in the community, find whether one of the current user's skills
 * (available or ask-first — never unavailable) can meet that need. Ranked with the same secondary
 * factors as `recommend`, so learned preferences visibly reorder comparable opportunities.
 */
import { CONCEPTS_BY_ID, type CategoryId } from './matching/concepts';
import { defaultProvider, type SimilarityProvider } from './matching/semantic';
import { proximity } from './location';
import { personalizationScore, type PreferenceModel } from './preferences';
import { availabilityOverlap, MATCH_THRESHOLD, SOURCE_FACTOR, WEIGHTS } from './recommend';
import type { ReputationSummary } from './reputation';
import type { ExchangeRequest, Profile, UserId, Willingness } from './types';

export type Opportunity = {
  candidateId: UserId;
  requestId: string;
  need: string;
  theyOffer: string;
  yourSkill: string;
  willingness: Willingness;
  category: CategoryId | null;
  strength: number;
  secondary: { personalization: number; proximity: number; availability: number; reputation: number };
  score: number;
  rank: number;
  proximityLabel: string;
  reason: string;
};

export function discoverOpportunities(input: {
  user: Profile;
  profiles: Profile[];
  requests: ExchangeRequest[];
  reputation: Record<UserId, ReputationSummary>;
  preferences: PreferenceModel;
  blocked?: UserId[];
  /** Partners the user already has an open or completed swap with on that request. */
  excludeRequestIds?: string[];
  provider?: SimilarityProvider;
}): Opportunity[] {
  const provider = input.provider ?? defaultProvider;
  const { user } = input;
  const blocked = new Set(input.blocked ?? []);
  const skip = new Set(input.excludeRequestIds ?? []);
  const profilesById = Object.fromEntries(input.profiles.map((p) => [p.id, p]));
  const skills = [...user.skills, ...user.resources].filter((s) => s.willingness !== 'unavailable');
  const out: Opportunity[] = [];

  for (const req of input.requests) {
    if (req.status !== 'active' || req.ownerId === user.id || blocked.has(req.ownerId) || skip.has(req.id)) continue;
    const cand = profilesById[req.ownerId];
    if (!cand) continue;

    let best: { skill: (typeof skills)[number]; strength: number; concept: string | null } | null = null;
    for (const skill of skills) {
      const text = skill.description ? `${skill.label}. ${skill.description}` : skill.label;
      const sim = provider.similarity(req.need, text);
      const factor = skill.willingness === 'available' ? SOURCE_FACTOR.profile_available : SOURCE_FACTOR.profile_ask_first;
      const strength = Math.round(sim.score * factor * 1000) / 1000;
      if (!best || strength > best.strength) best = { skill, strength, concept: sim.conceptB ?? sim.conceptA };
    }
    if (!best || best.strength < MATCH_THRESHOLD) continue;

    const category = best.concept ? CONCEPTS_BY_ID[best.concept]?.category ?? null : null;
    const prox = proximity(user.area, cand.area, { remotePossible: false });
    const secondary = {
      personalization: personalizationScore(input.preferences, { offerCategory: category }),
      proximity: prox.score,
      availability: Math.round(availabilityOverlap(user.availability, cand.availability).score * 1000) / 1000,
      reputation: Math.round((input.reputation[cand.id]?.score ?? 0.75) * 1000) / 1000,
    };
    const score =
      Math.round(
        (WEIGHTS.core * best.strength +
          WEIGHTS.personalization * secondary.personalization +
          WEIGHTS.proximity * secondary.proximity +
          WEIGHTS.availability * secondary.availability +
          WEIGHTS.reputation * secondary.reputation) *
          1000,
      ) / 1000;

    out.push({
      candidateId: cand.id,
      requestId: req.id,
      need: req.need,
      theyOffer: req.offers[0] ?? '',
      yourSkill: best.skill.label,
      willingness: best.skill.willingness,
      category,
      strength: best.strength,
      secondary,
      score,
      rank: 0,
      proximityLabel: prox.label,
      reason:
        `${cand.firstName} needs help your ${best.skill.label.toLowerCase()} skill could cover` +
        (best.skill.willingness === 'ask_first' ? ' (you marked it "ask me first").' : '.'),
    });
  }

  out.sort((a, b) => b.score - a.score || a.candidateId.localeCompare(b.candidateId));
  out.forEach((o, i) => (o.rank = i + 1));
  return out;
}
