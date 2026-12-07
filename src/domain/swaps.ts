/**
 * Swap agreement lifecycle (pure).
 *
 *   proposed ──(both accept the same version)──▶ active ──(both confirm completion)──▶ completed
 *      │  └─(terms edited: version+1, acceptances cleared)─┘
 *      ├──▶ declined
 *      └──▶ cancelled (either side, before completion)
 *
 * The original request is not an agreement; terms can differ from it. No values are compared:
 * there is no duration or price equivalence check.
 */
import type { Review, Swap, SwapTerms, UserId } from './types';

export class SwapError extends Error {}

export type Side = 'user' | 'partner';

export function createSwap(args: {
  id: string;
  conversationId: string;
  partnerId: UserId;
  requestId?: string;
  terms: SwapTerms;
  proposer: Side;
  now: number;
}): Swap {
  validateTerms(args.terms);
  return {
    id: args.id,
    conversationId: args.conversationId,
    partnerId: args.partnerId,
    requestId: args.requestId,
    version: 1,
    terms: { ...args.terms },
    // Proposing a version implies accepting it.
    acceptedVersion: { [args.proposer]: 1 },
    completionConfirmed: { user: false, partner: false },
    status: 'proposed',
    createdAt: args.now,
    updatedAt: args.now,
    history: [{ at: args.now, label: args.proposer === 'user' ? 'You proposed this swap' : 'Proposal received' }],
  };
}

export function validateTerms(terms: SwapTerms): void {
  if (!terms.userGives.trim()) throw new SwapError('Describe what you will provide.');
  if (!terms.partnerGives.trim()) throw new SwapError('Describe what your partner will provide.');
}

/** Change terms: bumps the version and clears every previous acceptance except the editor's. */
export function reviseSwap(swap: Swap, terms: SwapTerms, by: Side, now: number): Swap {
  if (swap.status !== 'proposed') throw new SwapError('Only a pending proposal can be revised.');
  validateTerms(terms);
  const version = swap.version + 1;
  return {
    ...swap,
    version,
    terms: { ...terms },
    acceptedVersion: { [by]: version },
    updatedAt: now,
    history: [...swap.history, { at: now, label: `Terms updated (version ${version})` }],
  };
}

/** Accept a specific version. Accepting a stale version is rejected. */
export function acceptSwap(swap: Swap, by: Side, version: number, now: number): Swap {
  if (swap.status !== 'proposed') throw new SwapError('This proposal is no longer pending.');
  if (version !== swap.version) throw new SwapError('The terms changed. Review the latest version before accepting.');
  const acceptedVersion = { ...swap.acceptedVersion, [by]: version };
  const agreed = acceptedVersion.user === swap.version && acceptedVersion.partner === swap.version;
  return {
    ...swap,
    acceptedVersion,
    status: agreed ? 'active' : 'proposed',
    acceptedAt: agreed ? now : swap.acceptedAt,
    updatedAt: now,
    history: [
      ...swap.history,
      { at: now, label: by === 'user' ? 'You accepted' : 'Partner accepted' },
      ...(agreed ? [{ at: now, label: 'Swap agreed — in progress' }] : []),
    ],
  };
}

export function declineSwap(swap: Swap, by: Side, now: number): Swap {
  if (swap.status !== 'proposed') throw new SwapError('Only a pending proposal can be declined.');
  return {
    ...swap,
    status: 'declined',
    updatedAt: now,
    history: [...swap.history, { at: now, label: by === 'user' ? 'You declined' : 'Partner declined' }],
  };
}

export function cancelSwap(swap: Swap, by: Side, now: number): Swap {
  if (swap.status !== 'proposed' && swap.status !== 'active') throw new SwapError('This swap can no longer be cancelled.');
  return {
    ...swap,
    status: 'cancelled',
    updatedAt: now,
    history: [...swap.history, { at: now, label: by === 'user' ? 'You cancelled' : 'Partner cancelled' }],
  };
}

/** Each side confirms completion; the swap completes only when both have confirmed. */
export function confirmCompletion(swap: Swap, by: Side, now: number): Swap {
  if (swap.status !== 'active') throw new SwapError('Only an agreed swap can be completed.');
  const completionConfirmed = { ...swap.completionConfirmed, [by]: true };
  const done = completionConfirmed.user && completionConfirmed.partner;
  return {
    ...swap,
    completionConfirmed,
    status: done ? 'completed' : 'active',
    completedAt: done ? now : undefined,
    updatedAt: now,
    history: [
      ...swap.history,
      { at: now, label: by === 'user' ? 'You marked it complete' : 'Partner confirmed completion' },
      ...(done ? [{ at: now, label: 'Swap completed' }] : []),
    ],
  };
}

/**
 * Review rules: only for completed swaps, only by a participant, only about the other participant,
 * once per author per swap.
 */
export function canReview(swap: Swap, authorId: UserId, subjectId: UserId, currentUserId: UserId, reviews: Review[]): string | null {
  if (swap.status !== 'completed') return 'You can leave a review once the swap is completed.';
  const participants = [currentUserId, swap.partnerId];
  if (!participants.includes(authorId)) return 'Only participants can review this swap.';
  if (!participants.includes(subjectId) || subjectId === authorId) return 'You can only review the other participant.';
  if (reviews.some((r) => r.swapId === swap.id && r.authorId === authorId)) return 'You already reviewed this swap.';
  return null;
}

export function validateReview(r: Pick<Review, 'rating' | 'reliability' | 'communication'>): void {
  for (const v of [r.rating, r.reliability, r.communication]) {
    if (!Number.isInteger(v) || v < 1 || v > 5) throw new SwapError('Ratings must be between 1 and 5.');
  }
}
