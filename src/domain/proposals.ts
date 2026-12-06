/**
 * Proposal negotiation: propose → (counter ⇄ counter) → accept | decline | withdraw.
 * `awaitingUserId` is whose turn it is. Accepting creates an Exchange with a frozen copy of the terms and,
 * for credit-assisted exchanges, reserves the payer's credits — all in one atomic command.
 */
import type { Draft } from 'immer';

import { ensureConversation, notify, postSystemMessage } from './activity';
import { fail, invariant } from './errors';
import { holdCredits } from './ledger';
import { formatMinor } from './format';
import { nextId, requireActiveMember, requireEntity, type Command } from './state';
import { creditObligation, snapshotTerms, validateTerms } from './terms';
import type { Actor, AppData, Id, Proposal, Terms } from './types';

const OPEN: Proposal['status'][] = ['pending', 'countered'];

function nameOf(data: Pick<AppData, 'users'>, id: Id): string {
  return data.users[id]?.name.split(' ')[0] ?? 'A neighbor';
}

export const proposeExchange: Command<{ actor: Actor; postId: Id; toUserId?: Id; terms: Terms }, Id> = (draft, input, ctx) => {
  const post = requireEntity(draft.posts[input.postId], 'Post', input.postId);
  invariant(post.status === 'open', 'POST_NOT_OPEN', 'This post is no longer open.');
  const from = input.actor.userId;
  const to = input.toUserId ?? post.authorId;
  invariant(from !== to, 'FORBIDDEN', 'You cannot propose an exchange with yourself.');
  invariant(post.authorId === from || post.authorId === to, 'FORBIDDEN', 'Proposals involve the post author.');
  requireActiveMember(draft, post.communityId, from);
  requireActiveMember(draft, post.communityId, to);
  const fromUser = requireEntity(draft.users[from], 'User', from);
  const toUser = requireEntity(draft.users[to], 'User', to);
  invariant(!fromUser.blockedUserIds.includes(to) && !toUser.blockedUserIds.includes(from), 'BLOCKED', 'This member is unavailable.');
  validateTerms(input.terms, [from, to]);
  const duplicate = Object.values(draft.proposals).some(
    (p) => p.postId === post.id && p.fromUserId === from && p.toUserId === to && OPEN.includes(p.status),
  );
  invariant(!duplicate, 'ALREADY_DONE', 'You already have an open proposal for this post.');

  const conv = ensureConversation(draft, { communityId: post.communityId, participantIds: [from, to], postId: post.id }, ctx.now);
  const id = nextId(draft, 'prop');
  conv.proposalId = id;
  draft.proposals[id] = {
    id,
    postId: post.id,
    communityId: post.communityId,
    fromUserId: from,
    toUserId: to,
    revisions: [{ terms: snapshotTerms(input.terms), byUserId: from, at: ctx.now, simulated: input.actor.simulated }],
    status: 'pending',
    awaitingUserId: to,
    conversationId: conv.id,
    createdAt: ctx.now,
    updatedAt: ctx.now,
  };
  postSystemMessage(draft, conv.id, `${nameOf(draft, from)} proposed ${describeMethod(input.terms)} for "${post.title}".`, ctx.now, input.actor.simulated);
  notify(draft, to, 'proposal_received', `${nameOf(draft, from)} sent you a proposal for "${post.title}"`, ctx.now, id);
  return id;
};

function openProposalForTurn(data: AppData | Draft<AppData>, proposalId: Id, actor: Actor): Proposal {
  const p = requireEntity(data.proposals[proposalId], 'Proposal', proposalId) as Proposal;
  invariant(OPEN.includes(p.status), 'INVALID_TRANSITION', `This proposal is already ${p.status}.`);
  invariant(actor.userId === p.fromUserId || actor.userId === p.toUserId, 'NOT_A_PARTICIPANT', 'You are not part of this proposal.');
  return p;
}

export function latestTerms(p: Pick<Proposal, 'revisions'>): Terms {
  const last = p.revisions[p.revisions.length - 1];
  if (!last) fail('INVALID_TERMS', 'Proposal has no terms.');
  return last.terms;
}

export const counterProposal: Command<{ actor: Actor; proposalId: Id; terms: Terms }> = (draft, input, ctx) => {
  const p = openProposalForTurn(draft, input.proposalId, input.actor) as Draft<Proposal>;
  invariant(p.awaitingUserId === input.actor.userId, 'NOT_YOUR_TURN', 'Waiting for the other neighbor to respond.');
  validateTerms(input.terms, [p.fromUserId, p.toUserId]);
  p.revisions.push({ terms: snapshotTerms(input.terms), byUserId: input.actor.userId, at: ctx.now, simulated: input.actor.simulated });
  const other = input.actor.userId === p.fromUserId ? p.toUserId : p.fromUserId;
  p.awaitingUserId = other;
  p.status = 'countered';
  p.updatedAt = ctx.now;
  postSystemMessage(draft, p.conversationId, `${nameOf(draft, input.actor.userId)} suggested new terms: ${describeMethod(input.terms)}.`, ctx.now, input.actor.simulated);
  notify(draft, other, 'proposal_countered', `${nameOf(draft, input.actor.userId)} suggested a counteroffer`, ctx.now, p.id);
};

export const declineProposal: Command<{ actor: Actor; proposalId: Id }> = (draft, input, ctx) => {
  const p = openProposalForTurn(draft, input.proposalId, input.actor) as Draft<Proposal>;
  invariant(p.awaitingUserId === input.actor.userId, 'NOT_YOUR_TURN', 'Only the neighbor being asked can decline.');
  p.status = 'declined';
  p.updatedAt = ctx.now;
  const other = input.actor.userId === p.fromUserId ? p.toUserId : p.fromUserId;
  postSystemMessage(draft, p.conversationId, `${nameOf(draft, input.actor.userId)} declined. No hard feelings!`, ctx.now, input.actor.simulated);
  notify(draft, other, 'proposal_declined', `${nameOf(draft, input.actor.userId)} declined your proposal`, ctx.now, p.id);
};

export const withdrawProposal: Command<{ actor: Actor; proposalId: Id }> = (draft, input, ctx) => {
  const p = openProposalForTurn(draft, input.proposalId, input.actor) as Draft<Proposal>;
  invariant(p.awaitingUserId !== input.actor.userId, 'NOT_YOUR_TURN', 'Respond to the latest terms instead of withdrawing.');
  p.status = 'withdrawn';
  p.updatedAt = ctx.now;
  postSystemMessage(draft, p.conversationId, `${nameOf(draft, input.actor.userId)} withdrew the proposal.`, ctx.now, input.actor.simulated);
};

/** Accepts the latest terms: freezes them into a new Exchange and reserves credits if needed. */
export const acceptProposal: Command<{ actor: Actor; proposalId: Id }, Id> = (draft, input, ctx) => {
  const p = openProposalForTurn(draft, input.proposalId, input.actor) as Draft<Proposal>;
  invariant(p.awaitingUserId === input.actor.userId, 'NOT_YOUR_TURN', 'Only the neighbor being asked can accept.');
  requireActiveMember(draft, p.communityId, p.fromUserId);
  requireActiveMember(draft, p.communityId, p.toUserId);
  const terms = snapshotTerms(validateTerms(latestTerms(p as Proposal), [p.fromUserId, p.toUserId]));
  const exchangeId = nextId(draft, 'ex');
  const credit = creditObligation(terms);
  let holdTxId: Id | undefined;
  if (credit) {
    const payeeId = credit.fromUserId === p.fromUserId ? p.toUserId : p.fromUserId;
    holdTxId = holdCredits(
      draft,
      {
        communityId: p.communityId,
        payerId: credit.fromUserId,
        payeeId,
        amount: credit.amount,
        exchangeId,
        memo: `Reserved for "${draft.posts[p.postId]?.title ?? 'exchange'}"`,
      },
      ctx.now,
    );
  }
  draft.exchanges[exchangeId] = {
    id: exchangeId,
    proposalId: p.id,
    postId: p.postId,
    communityId: p.communityId,
    participantIds: [p.fromUserId, p.toUserId],
    terms,
    status: 'scheduled',
    confirmations: {},
    holdTxId,
    events: [{ type: 'accepted', byUserId: input.actor.userId, at: ctx.now, simulated: input.actor.simulated }],
    conversationId: p.conversationId,
    createdAt: ctx.now,
  };
  p.status = 'accepted';
  p.exchangeId = exchangeId;
  p.updatedAt = ctx.now;
  const conv = draft.conversations[p.conversationId];
  if (conv) conv.exchangeId = exchangeId;
  const other = input.actor.userId === p.fromUserId ? p.toUserId : p.fromUserId;
  const reserved = credit ? ` ${formatMinor(credit.amount)} reserved until you both confirm.` : '';
  postSystemMessage(draft, p.conversationId, `${nameOf(draft, input.actor.userId)} accepted! Agreement locked in.${reserved}`, ctx.now, input.actor.simulated);
  notify(draft, other, 'proposal_accepted', `${nameOf(draft, input.actor.userId)} accepted your proposal`, ctx.now, exchangeId);
  return exchangeId;
};

export function describeMethod(terms: Terms): string {
  if (terms.method === 'gift') return 'a gift';
  if (terms.method === 'swap') return 'a direct swap';
  const c = creditObligation(terms);
  return c ? `${formatMinor(c.amount)} for help` : 'a credit exchange';
}
