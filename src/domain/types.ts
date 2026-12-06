/**
 * SkillSwap domain model. Pure data — no React, no IO.
 * All credit amounts are integer minor units (100 = 1 credit). All timestamps are epoch milliseconds.
 */

export type Id = string;
export type Minor = number;
export type Millis = number;

/** Shared category vocabulary for skills, needs, and posts. */
export const CATEGORIES = [
  'tech-help',
  'language',
  'tutoring',
  'bike-repair',
  'cooking',
  'baking',
  'gardening',
  'rides',
  'tools',
  'photography',
  'moving-help',
  'music',
  'pet-care',
  'home-repair',
  'career',
] as const;
export type Category = (typeof CATEGORIES)[number];

export type Availability = 'weekday-mornings' | 'weekday-afternoons' | 'weekday-evenings' | 'weekends';

/** Who performed an action. `simulated` = a demo control acting on behalf of a fictional member. */
export type Actor = { userId: Id; simulated: boolean };

export type User = {
  id: Id;
  name: string;
  avatarKey?: string;
  intro: string;
  area: string;
  availability: Availability[];
  /** 'demo' = simulated community verification. Never represents real identity/background checks. */
  verification: 'demo' | 'none';
  /** Categories this member can offer. */
  skills: Category[];
  /** Categories this member is looking for. */
  needs: Category[];
  blockedUserIds: Id[];
  joinedAt: Millis;
};

export type Community = {
  id: Id;
  name: string;
  coverKey?: string;
  description: string;
  area: string;
  /** Total members including people not modeled in the demo (fictional, presentation only). */
  displayMemberCount: number;
  icon: 'book-open' | 'monitor' | 'home' | 'map' | 'feather';
};

export type Membership = {
  /** `${communityId}:${userId}` */
  id: Id;
  communityId: Id;
  userId: Id;
  role: 'member' | 'organizer';
  status: 'active' | 'left';
  joinedAt: Millis;
  leftAt?: Millis;
};

export type PostKind = 'offer' | 'request';
export type PostStatus = 'open' | 'closed' | 'withdrawn';

/** What the author would like (offer) or can give (request) in return. Friendly, never a price. */
export type ExchangePrefs = {
  gift: boolean;
  swap: { enabled: boolean; wants?: string };
  credits: { enabled: boolean; suggested?: Minor };
  open: boolean;
};

export type Post = {
  id: Id;
  kind: PostKind;
  authorId: Id;
  communityId: Id;
  title: string;
  body: string;
  category: Category;
  imageKey?: string;
  area: string;
  availability?: string;
  deadline?: Millis;
  /** Estimated duration for time-based services. */
  durationMin?: number;
  /** Remaining quantity for goods (e.g. slices of bread). Undefined = not a countable resource. */
  quantity?: number;
  prefs: ExchangePrefs;
  status: PostStatus;
  createdAt: Millis;
  updatedAt: Millis;
  savedBy: Id[];
  thanksBy: Id[];
};

export type ExchangeMethod = 'gift' | 'swap' | 'credit';

export type Obligation = {
  fromUserId: Id;
  kind: 'service' | 'goods' | 'credits';
  description: string;
  /** Service duration actually agreed — the only source for "hours shared". */
  durationMin?: number;
  quantity?: number;
  /** Goods obligations may draw down a post's quantity on completion. */
  postId?: Id;
  amount?: Minor;
};

export type Terms = {
  method: ExchangeMethod;
  obligations: Obligation[];
  meeting: { when: string; area: string };
  note?: string;
};

export type ProposalStatus = 'pending' | 'countered' | 'accepted' | 'declined' | 'withdrawn';

export type ProposalRevision = { terms: Terms; byUserId: Id; at: Millis; simulated: boolean };

export type Proposal = {
  id: Id;
  postId: Id;
  communityId: Id;
  fromUserId: Id;
  toUserId: Id;
  revisions: ProposalRevision[];
  status: ProposalStatus;
  /** The participant whose turn it is to accept, counter, or decline. */
  awaitingUserId: Id;
  exchangeId?: Id;
  conversationId: Id;
  createdAt: Millis;
  updatedAt: Millis;
};

export type ExchangeStatus =
  | 'scheduled'
  | 'in_progress'
  | 'awaiting_confirmation'
  | 'completed'
  | 'cancelled'
  | 'disputed';

export type ExchangeEventType =
  | 'accepted'
  | 'started'
  | 'confirmed'
  | 'completed'
  | 'cancelled'
  | 'disputed'
  | 'dispute_resolved';

export type ExchangeEvent = { type: ExchangeEventType; byUserId: Id; at: Millis; simulated: boolean; note?: string };

export type Exchange = {
  id: Id;
  proposalId: Id;
  postId: Id;
  communityId: Id;
  participantIds: [Id, Id];
  /** Immutable snapshot of the accepted terms. Later post/proposal edits never change it. */
  terms: Terms;
  status: ExchangeStatus;
  confirmations: Record<Id, Millis>;
  holdTxId?: Id;
  dispute?: { byUserId: Id; reason: string; at: Millis; reportId: Id };
  events: ExchangeEvent[];
  conversationId: Id;
  createdAt: Millis;
  completedAt?: Millis;
};

export type WalletTxType = 'starter_grant' | 'hold' | 'release' | 'transfer_out' | 'transfer_in';

export type WalletTx = {
  id: Id;
  communityId: Id;
  userId: Id;
  type: WalletTxType;
  /** Always a positive safe integer; direction is implied by `type`. */
  amount: Minor;
  exchangeId?: Id;
  counterpartyId?: Id;
  at: Millis;
  memo: string;
};

export type Conversation = {
  id: Id;
  communityId: Id;
  participantIds: Id[];
  postId?: Id;
  proposalId?: Id;
  exchangeId?: Id;
  createdAt: Millis;
  updatedAt: Millis;
};

export type Message = {
  id: Id;
  conversationId: Id;
  /** `null` author = system event message (e.g. "Proposal accepted"). */
  authorId: Id | null;
  simulated: boolean;
  body: string;
  at: Millis;
};

export type NotificationType =
  | 'proposal_received'
  | 'proposal_countered'
  | 'proposal_accepted'
  | 'proposal_declined'
  | 'exchange_started'
  | 'exchange_confirmed'
  | 'exchange_completed'
  | 'exchange_cancelled'
  | 'exchange_disputed'
  | 'message'
  | 'thanks'
  | 'welcome'
  | 'starter_credits';

export type Notification = {
  id: Id;
  userId: Id;
  type: NotificationType;
  refId?: Id;
  text: string;
  at: Millis;
  readAt?: Millis;
};

export type Review = { id: Id; exchangeId: Id; fromUserId: Id; toUserId: Id; note: string; at: Millis };

export type Report = {
  id: Id;
  reporterId: Id;
  target: { type: 'user' | 'post' | 'exchange'; id: Id };
  reason: string;
  at: Millis;
  status: 'open' | 'resolved';
};

/**
 * Fictional historical activity that predates the demo records. Combined with recorded exchanges by
 * `deriveImpact`. Labeled as illustrative in the UI.
 */
export type ImpactBaseline = {
  communityId: Id;
  exchanges: number;
  minutesShared: number;
  surplusItems: number;
  byMethod: Record<ExchangeMethod, number>;
  /** Historical pairs between modeled members ("a|b", sorted) — deduped against new exchanges. */
  connectionPairs: string[];
  /** Historical connections involving members not modeled in the demo (cannot collide). */
  anonymousConnections: number;
  /** Recently active members not modeled in the demo. */
  anonymousActiveParticipants: number;
};

export const SCHEMA_VERSION = 1;

/** The complete persisted application state. Normalized: one source of truth per entity. */
export type AppData = {
  schemaVersion: typeof SCHEMA_VERSION;
  /** Monotonic counter for deterministic runtime ids. */
  seq: number;
  seededAt: Millis;
  currentUserId: Id;
  activeCommunityId: Id;
  users: Record<Id, User>;
  communities: Record<Id, Community>;
  memberships: Record<Id, Membership>;
  posts: Record<Id, Post>;
  proposals: Record<Id, Proposal>;
  exchanges: Record<Id, Exchange>;
  ledger: WalletTx[];
  conversations: Record<Id, Conversation>;
  messages: Record<Id, Message>;
  notifications: Record<Id, Notification>;
  reviews: Record<Id, Review>;
  reports: Record<Id, Report>;
  impactBaselines: Record<Id, ImpactBaseline>;
};
