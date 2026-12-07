/**
 * SkillSwap domain model. Pure data — no React, no IO.
 *
 * Vocabulary (deliberately distinct):
 *  - need      something a user currently wants (lives on an ExchangeRequest)
 *  - offer     something a user currently intends to provide (lives on an ExchangeRequest)
 *  - skill     something a user is capable of providing (profile; may or may not be offered)
 *  - resource  something a user possesses and may share (profile)
 *  - interest  something a user might enjoy or want, but is not actively requesting (profile)
 */

export type UserId = string;

export type AreaId = 'north' | 'central' | 'south' | 'downtown' | 'kerrytown' | 'burns_park' | 'ypsilanti';

/** Per-skill willingness. Having a skill never obliges anyone to offer it. */
export type Willingness = 'available' | 'ask_first' | 'unavailable';

export type ExchangeFormat = 'in_person' | 'remote' | 'either';

export type TimeSlot = 'weekday_mornings' | 'weekday_afternoons' | 'weekday_evenings' | 'weekends';

export type Capability = {
  id: string;
  kind: 'skill' | 'resource';
  /** Short label, e.g. "Python programming". */
  label: string;
  /** Original natural-language description, kept verbatim for matching and display. */
  description?: string;
  willingness: Willingness;
};

export type Interest = {
  id: string;
  label: string;
  description?: string;
};

export type Profile = {
  id: UserId;
  name: string;
  /** Short first name used in explanations. */
  firstName: string;
  avatarKey?: string;
  /** e.g. "MS Information, 2nd year" */
  tagline: string;
  bio: string;
  area: AreaId;
  availability: TimeSlot[];
  preferredFormat: ExchangeFormat;
  /** Open to swap proposals that involve something other than what they listed. */
  openToAlternatives: boolean;
  /** Opted in to being invited from their profile even without an active request. */
  discoverable: boolean;
  skills: Capability[];
  resources: Capability[];
  interests: Interest[];
  joinedAt: number;
  /** Seeded reputation history (completed swaps before the demo began). */
  seedReputation?: { ratingSum: number; ratingCount: number; completedSwaps: number };
};

export type RequestStatus = 'active' | 'paused' | 'closed';

export type ExchangeRequest = {
  id: string;
  ownerId: UserId;
  /** What the owner needs, in their own words. */
  need: string;
  /** What the owner can offer in return (first entry is the primary offer). */
  offers: string[];
  details?: string;
  format: ExchangeFormat;
  timing?: string;
  /** Open to alternative offers that involve the owner's other profile skills. */
  openToAlternatives: boolean;
  status: RequestStatus;
  createdAt: number;
  updatedAt: number;
};

// ---------------------------------------------------------------------------------------------
// Messaging, proposals and swaps
// ---------------------------------------------------------------------------------------------

export type Message = {
  id: string;
  conversationId: string;
  /** Author user id, or 'system' for lifecycle notes. */
  from: UserId | 'system';
  text: string;
  at: number;
  /** Attached swap (proposal card) when the message announces a proposal or new version. */
  swapId?: string;
  /** True when the message was produced by the scripted demo counterpart. */
  simulated?: boolean;
};

export type Conversation = {
  id: string;
  /** The other participant (the current user is always the other side in this prototype). */
  partnerId: UserId;
  /** Request that led to the conversation, if any. The request is not an agreement. */
  requestId?: string;
  /** Match classification at the time the conversation started (context only). */
  origin?: { classification: MatchClassification; requestId: string };
  createdAt: number;
  updatedAt: number;
  lastReadAt: number;
};

export type SwapTerms = {
  /** What the current user (proposer side A) provides. */
  userGives: string;
  /** What the partner provides. */
  partnerGives: string;
  details?: string;
  format: ExchangeFormat;
  location?: string;
  timing?: string;
};

export type SwapStatus = 'proposed' | 'active' | 'completed' | 'declined' | 'cancelled';

export type Swap = {
  id: string;
  conversationId: string;
  partnerId: UserId;
  requestId?: string;
  /** Increments whenever terms change; acceptance is tied to a specific version. */
  version: number;
  terms: SwapTerms;
  /** Version each side accepted (undefined = has not accepted the current terms). */
  acceptedVersion: { user?: number; partner?: number };
  completionConfirmed: { user: boolean; partner: boolean };
  status: SwapStatus;
  createdAt: number;
  updatedAt: number;
  acceptedAt?: number;
  completedAt?: number;
  history: { at: number; label: string }[];
};

export type Review = {
  id: string;
  swapId: string;
  authorId: UserId;
  subjectId: UserId;
  rating: number; // 1–5
  reliability: number; // 1–5
  communication: number; // 1–5
  completedAsAgreed: boolean;
  comment?: string;
  at: number;
};

// ---------------------------------------------------------------------------------------------
// Recommendation output
// ---------------------------------------------------------------------------------------------

export type MatchClassification = 'direct' | 'alternative' | 'partial' | 'exploratory';

export type EvidenceSource =
  | 'request_offer' // listed as an offer on an active request
  | 'request_need' // listed as a need on an active request
  | 'profile_skill' // a skill/resource on the profile (not currently offered)
  | 'interest'; // an expressed interest (weaker than a need)

export type Evidence = {
  direction: 'forward' | 'reverse';
  /** Where the candidate-side text came from. */
  candidateSource: EvidenceSource;
  candidateText: string;
  /** Where the current-user-side text came from. */
  userSource: EvidenceSource;
  userText: string;
  /** Concept recognised on each side (null = lexical similarity only). */
  candidateConcept: string | null;
  userConcept: string | null;
  similarity: number;
  /** Source-weighted strength used for scoring. */
  strength: number;
  willingness: Willingness;
  /** True when the evidence depends on an ask-first skill or an inferred interest. */
  tentative: boolean;
};

export type ReverseStatus =
  | { kind: 'confirmed'; basis: 'explicit_offer' | 'profile_skill'; score: number }
  | { kind: 'inferred'; basis: 'interest'; score: number }
  /** The candidate has stated needs, and none matches anything the user can offer. */
  | { kind: 'incompatible' }
  /** The candidate has not stated needs or interests we can evaluate. */
  | { kind: 'unknown' };

export type SecondaryFactors = {
  personalization: number;
  proximity: number;
  availability: number;
  reputation: number;
};

export type Recommendation = {
  candidateId: UserId;
  requestId: string;
  classification: MatchClassification;
  forward: number;
  reverse: ReverseStatus;
  /** Harmonic mean of F and R when both directional scores are known, otherwise null. */
  reciprocal: number | null;
  core: number;
  secondary: SecondaryFactors;
  score: number;
  rank: number;
  evidence: Evidence[];
  /** Profile skills of the current user that could be offered instead (never unavailable ones). */
  suggestedAlternativeOffers: { label: string; willingness: Willingness; forNeed: string }[];
  proximityLabel: string;
  availabilityLabel: string;
  explanations: string[];
};

export type ExcludedCandidate = {
  candidateId: UserId;
  reason:
    | 'self'
    | 'blocked'
    | 'dismissed'
    | 'not_discoverable'
    | 'format_incompatible'
    | 'cannot_meet_need'
    | 'skill_unavailable'
    | 'no_reciprocal_opportunity';
  detail: string;
  bestForward?: number;
};

export type RecommendationRun = {
  results: Recommendation[];
  excluded: ExcludedCandidate[];
};
