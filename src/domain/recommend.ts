/**
 * Reciprocal recommendation engine.
 *
 * Pipeline
 *  1. Candidate retrieval        every profile except the current user
 *  2. Eligibility filtering      blocked, dismissed, not discoverable, incompatible format
 *  3. Concept matching           SimilarityProvider (concept taxonomy + lexical overlap)
 *  4. Directional compatibility  F = can the candidate meet my need?  R = can I meet theirs?
 *  5. Classification             direct → alternative → partial → exploratory (or excluded)
 *  6. Secondary factors          personalization, proximity, availability, reputation (all 0–1)
 *  7. Ranking                    classification tier first, then weighted score within the tier
 *  8. Explanations               generated only from the recorded evidence
 */
import { CATEGORY_LABELS, CONCEPTS_BY_ID, conceptPhrase, type CategoryId } from './matching/concepts';
import { defaultProvider, type SimilarityProvider } from './matching/semantic';
import { AREAS, canBeRemote, formatsCompatible, proximity } from './location';
import { personalizationScore, type PreferenceModel } from './preferences';
import type { ReputationSummary } from './reputation';
import type {
  Capability,
  Evidence,
  EvidenceSource,
  ExcludedCandidate,
  ExchangeRequest,
  MatchClassification,
  Profile,
  Recommendation,
  RecommendationRun,
  ReverseStatus,
  TimeSlot,
  UserId,
  Willingness,
} from './types';

// ---------------------------------------------------------------------------------------------
// Tunable constants (heuristics, not validated weights)
// ---------------------------------------------------------------------------------------------

/** Minimum source-weighted strength for a directional match to count as evidence. */
export const MATCH_THRESHOLD = 0.5;

/** How much each evidence source is trusted. */
export const SOURCE_FACTOR = {
  request_offer: 1.0, // explicitly offered right now
  profile_available: 0.92, // on profile, marked available
  profile_ask_first: 0.72, // on profile, "ask me first" — tentative
  interest: 0.6, // an interest is weaker evidence than a need
} as const;

export const WEIGHTS = {
  core: 0.7,
  personalization: 0.1,
  proximity: 0.08,
  availability: 0.07,
  reputation: 0.05,
} as const;

/** Exploratory matches have unknown reverse demand: core uses F, discounted, never a fake R. */
export const EXPLORATORY_DISCOUNT = 0.4;

export const CLASSIFICATION_ORDER: MatchClassification[] = ['direct', 'alternative', 'partial', 'exploratory'];

// ---------------------------------------------------------------------------------------------

export function harmonicMean(f: number, r: number): number {
  if (f + r === 0) return 0;
  return (2 * f * r) / (f + r);
}

export function availabilityOverlap(a: TimeSlot[], b: TimeSlot[]): { score: number; shared: TimeSlot[] } {
  if (a.length === 0 || b.length === 0) return { score: 0.5, shared: [] };
  const shared = a.filter((s) => b.includes(s));
  if (shared.length === 0) return { score: 0.2, shared };
  return { score: 0.4 + 0.6 * (shared.length / Math.min(a.length, b.length)), shared };
}

const SLOT_LABEL: Record<TimeSlot, string> = {
  weekday_mornings: 'weekday mornings',
  weekday_afternoons: 'weekday afternoons',
  weekday_evenings: 'weekday evenings',
  weekends: 'weekends',
};

export function availabilityLabel(shared: TimeSlot[]): string {
  if (shared.length === 0) return 'Schedules differ';
  if (shared.length === 1) return `Both free ${SLOT_LABEL[shared[0]!]}`;
  return `Both free ${SLOT_LABEL[shared[0]!]} and ${SLOT_LABEL[shared[1]!]}`;
}

type Source = { text: string; source: EvidenceSource; willingness: Willingness; factor: number };

function capabilityText(c: Capability): string {
  return c.description ? `${c.label}. ${c.description}` : c.label;
}

function capabilitySources(profile: Profile): Source[] {
  return [...profile.skills, ...profile.resources]
    .filter((c) => c.willingness !== 'unavailable')
    .map((c) => ({
      text: capabilityText(c),
      source: 'profile_skill' as const,
      willingness: c.willingness,
      factor: c.willingness === 'available' ? SOURCE_FACTOR.profile_available : SOURCE_FACTOR.profile_ask_first,
    }));
}

function displayText(text: string): string {
  // First sentence of a capability ("Python programming. I TA'd EECS 183…") reads best in explanations.
  return text.split('. ')[0]!.trim();
}

type Best = { evidence: Evidence; strength: number } | null;

function bestMatch(
  provider: SimilarityProvider,
  direction: 'forward' | 'reverse',
  pairs: { cand: Source; user: Source }[],
  extraFactor = 1,
): Best {
  let best: Best = null;
  for (const { cand, user } of pairs) {
    const sim = provider.similarity(cand.text, user.text);
    if (sim.score <= 0) continue;
    const strength = Math.round(sim.score * cand.factor * user.factor * extraFactor * 1000) / 1000;
    if (!best || strength > best.strength) {
      best = {
        strength,
        evidence: {
          direction,
          candidateSource: cand.source,
          candidateText: displayText(cand.text),
          userSource: user.source,
          userText: displayText(user.text),
          candidateConcept: sim.conceptA,
          userConcept: sim.conceptB,
          similarity: sim.score,
          strength,
          willingness: direction === 'forward' ? cand.willingness : user.willingness,
          tentative:
            cand.willingness === 'ask_first' || user.willingness === 'ask_first' || cand.source === 'interest',
        },
      };
    }
  }
  return best;
}

export type RecommendInput = {
  user: Profile;
  request: ExchangeRequest;
  profiles: Profile[];
  requests: ExchangeRequest[];
  reputation: Record<UserId, ReputationSummary>;
  preferences: PreferenceModel;
  blocked?: UserId[];
  dismissed?: UserId[];
  provider?: SimilarityProvider;
};

function categoryOf(conceptId: string | null): CategoryId | null {
  return conceptId ? CONCEPTS_BY_ID[conceptId]?.category ?? null : null;
}

function conceptRemote(provider: SimilarityProvider, text: string): boolean {
  const ids = provider.concepts(text);
  if (ids.length === 0) return true;
  return ids.some((id) => CONCEPTS_BY_ID[id]?.remote);
}

export function recommend(input: RecommendInput): RecommendationRun {
  const provider = input.provider ?? defaultProvider;
  const { user, request, preferences } = input;
  const blocked = new Set(input.blocked ?? []);
  const dismissed = new Set(input.dismissed ?? []);
  const results: Recommendation[] = [];
  const excluded: ExcludedCandidate[] = [];

  const userNeed: Source = { text: request.need, source: 'request_need', willingness: 'available', factor: 1 };
  const userExplicitOffers: Source[] = request.offers
    .filter((o) => o.trim().length > 0)
    .map((text) => ({ text, source: 'request_offer', willingness: 'available', factor: 1 }));
  const userAltSkills: Source[] = request.openToAlternatives ? capabilitySources(user) : [];

  for (const cand of input.profiles) {
    // ---- 1–2. Retrieval & eligibility ---------------------------------------------------------
    if (cand.id === user.id) {
      excluded.push({ candidateId: cand.id, reason: 'self', detail: 'Current user' });
      continue;
    }
    if (blocked.has(cand.id)) {
      excluded.push({ candidateId: cand.id, reason: 'blocked', detail: 'Blocked by you' });
      continue;
    }
    if (dismissed.has(cand.id)) {
      excluded.push({ candidateId: cand.id, reason: 'dismissed', detail: 'You dismissed this suggestion' });
      continue;
    }
    const candRequests = input.requests.filter((r) => r.ownerId === cand.id && r.status === 'active');
    if (candRequests.length === 0 && !cand.discoverable) {
      excluded.push({
        candidateId: cand.id,
        reason: 'not_discoverable',
        detail: 'No active request and not accepting profile invitations',
      });
      continue;
    }
    if (!formatsCompatible(request.format, cand.preferredFormat)) {
      excluded.push({
        candidateId: cand.id,
        reason: 'format_incompatible',
        detail: `Request is ${request.format.replace('_', ' ')}, ${cand.firstName} prefers ${cand.preferredFormat.replace('_', ' ')}`,
      });
      continue;
    }

    // ---- 3–4a. Forward: can the candidate meet my need? ---------------------------------------
    const candOffers: Source[] = candRequests.flatMap((r) =>
      r.offers.map((text) => ({ text, source: 'request_offer' as const, willingness: 'available' as const, factor: SOURCE_FACTOR.request_offer })),
    );
    const candSkills = cand.discoverable || candRequests.some((r) => r.openToAlternatives) ? capabilitySources(cand) : [];
    const forward = bestMatch(
      provider,
      'forward',
      [...candOffers, ...candSkills].map((c) => ({ cand: c, user: userNeed })),
    );
    const F = forward?.strength ?? 0;

    if (!forward || F < MATCH_THRESHOLD) {
      // Was there a matching skill the candidate marked unavailable? Record that specifically.
      const unavailable = [...cand.skills, ...cand.resources]
        .filter((c) => c.willingness === 'unavailable')
        .some((c) => provider.similarity(capabilityText(c), request.need).score >= MATCH_THRESHOLD);
      excluded.push(
        unavailable
          ? { candidateId: cand.id, reason: 'skill_unavailable', detail: `${cand.firstName} has a matching skill but marked it unavailable`, bestForward: F }
          : { candidateId: cand.id, reason: 'cannot_meet_need', detail: `Nothing ${cand.firstName} offers matches "${request.need}"`, bestForward: F },
      );
      continue;
    }

    // ---- 4b. Reverse: can I meet the candidate's needs? ---------------------------------------
    const candNeeds: Source[] = candRequests.map((r) => ({ text: r.need, source: 'request_need', willingness: 'available', factor: 1 }));
    const candInterests: Source[] = cand.interests.map((i) => ({
      text: i.description ? `${i.label}. ${i.description}` : i.label,
      source: 'interest',
      willingness: 'available',
      factor: SOURCE_FACTOR.interest,
    }));

    const direct = bestMatch(provider, 'reverse', candNeeds.flatMap((n) => userExplicitOffers.map((u) => ({ cand: n, user: u }))));
    const alt = bestMatch(provider, 'reverse', candNeeds.flatMap((n) => userAltSkills.map((u) => ({ cand: n, user: u }))));
    const interest = bestMatch(
      provider,
      'reverse',
      candInterests.flatMap((n) => [...userExplicitOffers, ...userAltSkills].map((u) => ({ cand: n, user: u }))),
    );

    // ---- 5. Classification --------------------------------------------------------------------
    let classification: MatchClassification;
    let reverse: ReverseStatus;
    let reverseEvidence: Evidence | null = null;
    const forwardExplicit = forward.evidence.candidateSource === 'request_offer';

    if (direct && direct.strength >= MATCH_THRESHOLD) {
      classification = forwardExplicit ? 'direct' : 'alternative';
      reverse = { kind: 'confirmed', basis: 'explicit_offer', score: direct.strength };
      reverseEvidence = direct.evidence;
    } else if (alt && alt.strength >= MATCH_THRESHOLD) {
      classification = 'alternative';
      reverse = { kind: 'confirmed', basis: 'profile_skill', score: alt.strength };
      reverseEvidence = alt.evidence;
    } else if (interest && interest.strength >= MATCH_THRESHOLD * SOURCE_FACTOR.interest) {
      classification = 'partial';
      reverse = { kind: 'inferred', basis: 'interest', score: interest.strength };
      reverseEvidence = interest.evidence;
    } else if (cand.openToAlternatives) {
      classification = 'exploratory';
      reverse = candNeeds.length > 0 ? { kind: 'incompatible' } : { kind: 'unknown' };
    } else {
      excluded.push({
        candidateId: cand.id,
        reason: 'no_reciprocal_opportunity',
        detail:
          candNeeds.length > 0
            ? `${cand.firstName}'s needs don't match anything you offer, and they're not open to alternatives`
            : `No known reciprocal interest, and ${cand.firstName} isn't open to alternatives`,
        bestForward: F,
      });
      continue;
    }

    const R = reverse.kind === 'confirmed' || reverse.kind === 'inferred' ? reverse.score : null;
    const reciprocal = R !== null ? round(harmonicMean(F, R)) : null;
    const core = reciprocal ?? round(F * EXPLORATORY_DISCOUNT);

    // ---- 6. Secondary factors -----------------------------------------------------------------
    const remotePossible = canBeRemote(request.format, cand.preferredFormat) && conceptRemote(provider, request.need);
    const prox = proximity(user.area, cand.area, { remotePossible });
    const avail = availabilityOverlap(user.availability, cand.availability);
    const rep = input.reputation[cand.id];
    const near = prox.relation === 'same' || prox.relation === 'nearby';
    const personalization = personalizationScore(preferences, {
      requestCategory: categoryOf(forward.evidence.userConcept),
      offerCategory: reverseEvidence ? categoryOf(reverseEvidence.userConcept) : null,
      near: remotePossible ? undefined : near,
      remote: remotePossible ? true : undefined,
    });
    const secondary = {
      personalization,
      proximity: prox.score,
      availability: round(avail.score),
      reputation: round(rep?.score ?? 0.75),
    };

    const score = round(
      WEIGHTS.core * core +
        WEIGHTS.personalization * secondary.personalization +
        WEIGHTS.proximity * secondary.proximity +
        WEIGHTS.availability * secondary.availability +
        WEIGHTS.reputation * secondary.reputation,
    );

    const evidence = [forward.evidence, ...(reverseEvidence ? [reverseEvidence] : [])];
    const suggestedAlternativeOffers =
      classification === 'alternative' && reverseEvidence && reverseEvidence.userSource === 'profile_skill'
        ? [{ label: reverseEvidence.userText, willingness: reverseEvidence.willingness, forNeed: reverseEvidence.candidateText }]
        : classification === 'partial' && reverseEvidence
          ? [{ label: reverseEvidence.userText, willingness: reverseEvidence.willingness, forNeed: reverseEvidence.candidateText }]
          : [];

    const rec: Recommendation = {
      candidateId: cand.id,
      requestId: request.id,
      classification,
      forward: F,
      reverse,
      reciprocal,
      core,
      secondary,
      score,
      rank: 0,
      evidence,
      suggestedAlternativeOffers,
      proximityLabel: prox.label,
      availabilityLabel: availabilityLabel(avail.shared),
      explanations: [],
    };
    rec.explanations = explain(rec, cand, user, rep);
    results.push(rec);
  }

  // ---- 7. Classification-aware ranking --------------------------------------------------------
  results.sort(
    (a, b) =>
      CLASSIFICATION_ORDER.indexOf(a.classification) - CLASSIFICATION_ORDER.indexOf(b.classification) ||
      b.score - a.score ||
      a.candidateId.localeCompare(b.candidateId),
  );
  results.forEach((r, i) => (r.rank = i + 1));
  return { results, excluded };
}

// ---------------------------------------------------------------------------------------------
// 8. Explanations — generated strictly from evidence
// ---------------------------------------------------------------------------------------------

export function explain(rec: Recommendation, cand: Profile, user: Profile, rep?: ReputationSummary): string[] {
  const out: string[] = [];
  const name = cand.firstName;
  const fwd = rec.evidence.find((e) => e.direction === 'forward')!;
  const rev = rec.evidence.find((e) => e.direction === 'reverse');
  const theyProvide = conceptPhrase(fwd.candidateConcept, fwd.candidateText);
  const theyNeed = rev ? conceptPhrase(rev.candidateConcept, rev.candidateText) : '';
  const youProvide = rev ? conceptPhrase(rev.userConcept, rev.userText) : '';

  switch (rec.classification) {
    case 'direct':
      out.push('You both offer what the other person is looking for.');
      out.push(`${name} offers ${theyProvide} and is looking for ${theyNeed}.`);
      break;
    case 'alternative':
      if (rev?.userSource === 'profile_skill') {
        out.push(
          `${name} needs ${theyNeed}, which is listed on your profile` +
            (rev.willingness === 'ask_first' ? ' as "ask me first".' : '.'),
        );
      } else if (rev) {
        out.push(`${name} is looking for ${theyNeed}, which you're offering.`);
      }
      out.push(
        fwd.candidateSource === 'request_offer'
          ? `${name} is offering ${theyProvide}.`
          : `${name} lists ${theyProvide} on their profile but hasn't offered it for a swap yet.`,
      );
      break;
    case 'partial':
      out.push(`${name} is interested in ${theyNeed}. Ask whether they'd like to exchange.`);
      out.push(`${name} can provide ${theyProvide}. Interest isn't a request, so this swap is unconfirmed.`);
      break;
    case 'exploratory':
      out.push(`${name} can provide ${theyProvide} and is open to discussing other offers.`);
      out.push(
        rec.reverse.kind === 'incompatible'
          ? `Nothing you listed matches what ${name} is currently looking for, so you'd need to suggest something.`
          : `We don't know yet what ${name} would like in return.`,
      );
      break;
  }

  if (fwd.willingness === 'ask_first') out.push(`${name} marked this skill "ask me first", so it hasn't been offered yet.`);
  if (rev?.willingness === 'ask_first' && rec.classification === 'partial') {
    out.push(`It would use your ${youProvide}, which you marked "ask me first".`);
  }

  if (rec.proximityLabel === 'Same area') out.push(`You are both located around ${AREAS[user.area].label}.`);
  else if (rec.proximityLabel === 'Remote available') out.push(`This can happen over video, so distance matters less.`);
  else if (rec.proximityLabel === 'Nearby') out.push(`${name} is nearby, around ${AREAS[cand.area].label}.`);

  if (rep?.isNew) out.push(`${name} is a new member with no reviews yet.`);

  if (rec.secondary.personalization >= 0.6) {
    const cat = categoryOf(rev?.userConcept ?? null) ?? categoryOf(fwd.userConcept);
    if (cat) out.push(`Ranked a little higher because of your recent ${CATEGORY_LABELS[cat].toLowerCase()} swaps.`);
  }
  return out;
}

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}
