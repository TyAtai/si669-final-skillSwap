/**
 * Exchange lifecycle (explicit transition table):
 *
 *   scheduled ──start──▶ in_progress ──confirm(1st)──▶ awaiting_confirmation ──confirm(2nd)──▶ completed
 *       │  └──────────────confirm(1st)───────────────▶ ┘
 *       ├──cancel──▶ cancelled            (from scheduled | in_progress | awaiting_confirmation; releases credits)
 *       └──dispute─▶ disputed ──resolve──▶ completed (settles) | cancelled (releases)
 *
 * Credits stay reserved while disputed. Settlement happens exactly once, on the second distinct confirmation.
 */
import type { Draft } from 'immer';

import { notify, postSystemMessage } from './activity';
import { invariant } from './errors';
import { releaseHold, settleHold } from './ledger';
import { nextId, requireEntity, type Command } from './state';
import type { Actor, AppData, Exchange, ExchangeStatus, Id, Millis } from './types';

type Action = 'start' | 'confirm' | 'cancel' | 'dispute' | 'resolve';

export const TRANSITIONS: Record<Action, ExchangeStatus[]> = {
  start: ['scheduled'],
  confirm: ['scheduled', 'in_progress', 'awaiting_confirmation'],
  cancel: ['scheduled', 'in_progress', 'awaiting_confirmation'],
  dispute: ['scheduled', 'in_progress', 'awaiting_confirmation'],
  resolve: ['disputed'],
};

export function canTransition(status: ExchangeStatus, action: Action): boolean {
  return TRANSITIONS[action].includes(status);
}

function load(draft: Draft<AppData>, exchangeId: Id, actor: Actor, action: Action): Draft<Exchange> {
  const ex = requireEntity(draft.exchanges[exchangeId], 'Exchange', exchangeId);
  if (action !== 'resolve') {
    invariant(ex.participantIds.includes(actor.userId), 'NOT_A_PARTICIPANT', 'Only the two neighbors in this exchange can do that.');
  }
  invariant(canTransition(ex.status, action), 'INVALID_TRANSITION', `Can't ${action} an exchange that is ${ex.status.replace('_', ' ')}.`);
  return ex;
}

const firstName = (d: Draft<AppData>, id: Id) => d.users[id]?.name.split(' ')[0] ?? 'A neighbor';
const otherOf = (ex: Draft<Exchange>, id: Id) => (ex.participantIds[0] === id ? ex.participantIds[1] : ex.participantIds[0]);

export const startExchange: Command<{ actor: Actor; exchangeId: Id }> = (draft, input, ctx) => {
  const ex = load(draft, input.exchangeId, input.actor, 'start');
  ex.status = 'in_progress';
  ex.events.push({ type: 'started', byUserId: input.actor.userId, at: ctx.now, simulated: input.actor.simulated });
  postSystemMessage(draft, ex.conversationId, `${firstName(draft, input.actor.userId)} marked the exchange as started.`, ctx.now, input.actor.simulated);
  notify(draft, otherOf(ex, input.actor.userId), 'exchange_started', `${firstName(draft, input.actor.userId)} started your exchange`, ctx.now, ex.id);
};

function complete(draft: Draft<AppData>, ex: Draft<Exchange>, byUserId: Id, now: Millis, simulated: boolean) {
  if (ex.holdTxId) settleHold(draft, ex.id, now);
  ex.status = 'completed';
  ex.completedAt = now;
  ex.events.push({ type: 'completed', byUserId, at: now, simulated });
  // Goods tied to a post draw down its remaining quantity; a post with nothing left closes itself.
  for (const o of ex.terms.obligations) {
    if (o.kind !== 'goods' || !o.postId) continue;
    const post = draft.posts[o.postId];
    if (!post || post.quantity === undefined) continue;
    post.quantity = Math.max(0, post.quantity - (o.quantity ?? 1));
    if (post.quantity === 0 && post.status === 'open') post.status = 'closed';
  }
  postSystemMessage(draft, ex.conversationId, 'Exchange completed — thank you for helping each other! 🎉', now, simulated);
  for (const u of ex.participantIds) notify(draft, u, 'exchange_completed', 'Exchange completed. Nice work, neighbor!', now, ex.id);
}

/** Records one participant's confirmation. The second distinct confirmation completes and settles. */
export const confirmCompletion: Command<{ actor: Actor; exchangeId: Id }, ExchangeStatus> = (draft, input, ctx) => {
  const ex = load(draft, input.exchangeId, input.actor, 'confirm');
  const me = input.actor.userId;
  invariant(ex.confirmations[me] === undefined, 'ALREADY_CONFIRMED', 'You already confirmed this exchange.');
  ex.confirmations[me] = ctx.now;
  ex.events.push({ type: 'confirmed', byUserId: me, at: ctx.now, simulated: input.actor.simulated });
  const bothConfirmed = ex.participantIds.every((u) => ex.confirmations[u] !== undefined);
  if (bothConfirmed) {
    complete(draft, ex, me, ctx.now, input.actor.simulated);
  } else {
    ex.status = 'awaiting_confirmation';
    postSystemMessage(draft, ex.conversationId, `${firstName(draft, me)} confirmed it's done. Waiting for the other confirmation.`, ctx.now, input.actor.simulated);
    notify(draft, otherOf(ex, me), 'exchange_confirmed', `${firstName(draft, me)} confirmed — please confirm too`, ctx.now, ex.id);
  }
  return ex.status;
};

export const cancelExchange: Command<{ actor: Actor; exchangeId: Id; reason?: string }> = (draft, input, ctx) => {
  const ex = load(draft, input.exchangeId, input.actor, 'cancel');
  if (ex.holdTxId) releaseHold(draft, ex.id, ctx.now);
  ex.status = 'cancelled';
  ex.events.push({ type: 'cancelled', byUserId: input.actor.userId, at: ctx.now, simulated: input.actor.simulated, note: input.reason });
  const released = ex.holdTxId ? ' Reserved credits were returned.' : '';
  postSystemMessage(draft, ex.conversationId, `${firstName(draft, input.actor.userId)} cancelled the exchange.${released}`, ctx.now, input.actor.simulated);
  notify(draft, otherOf(ex, input.actor.userId), 'exchange_cancelled', `${firstName(draft, input.actor.userId)} cancelled your exchange`, ctx.now, ex.id);
};

/** Flags a problem. Credits remain reserved until a (demo) moderator resolves it. */
export const disputeExchange: Command<{ actor: Actor; exchangeId: Id; reason: string }, Id> = (draft, input, ctx) => {
  const ex = load(draft, input.exchangeId, input.actor, 'dispute');
  const reason = input.reason.trim();
  invariant(reason.length >= 3, 'INVALID_TERMS', 'Please describe what went wrong.');
  const reportId = nextId(draft, 'rep');
  draft.reports[reportId] = { id: reportId, reporterId: input.actor.userId, target: { type: 'exchange', id: ex.id }, reason, at: ctx.now, status: 'open' };
  ex.status = 'disputed';
  ex.dispute = { byUserId: input.actor.userId, reason, at: ctx.now, reportId };
  ex.events.push({ type: 'disputed', byUserId: input.actor.userId, at: ctx.now, simulated: input.actor.simulated, note: reason });
  postSystemMessage(draft, ex.conversationId, 'A problem was reported. Any reserved credits stay on hold until it is resolved.', ctx.now, input.actor.simulated);
  notify(draft, otherOf(ex, input.actor.userId), 'exchange_disputed', `${firstName(draft, input.actor.userId)} reported a problem with your exchange`, ctx.now, ex.id);
  return reportId;
};

/**
 * Resolves a dispute. In the prototype this is a simulated community-moderator action (`actor.simulated`).
 * 'complete' settles reserved credits to the provider; 'cancel' returns them to the payer.
 */
export const resolveDispute: Command<{ actor: Actor; exchangeId: Id; outcome: 'complete' | 'cancel'; note: string }> = (draft, input, ctx) => {
  const ex = load(draft, input.exchangeId, input.actor, 'resolve');
  const report = ex.dispute ? draft.reports[ex.dispute.reportId] : undefined;
  if (report) report.status = 'resolved';
  ex.events.push({ type: 'dispute_resolved', byUserId: input.actor.userId, at: ctx.now, simulated: input.actor.simulated, note: input.note });
  if (input.outcome === 'complete') {
    complete(draft, ex, input.actor.userId, ctx.now, input.actor.simulated);
  } else {
    if (ex.holdTxId) releaseHold(draft, ex.id, ctx.now);
    ex.status = 'cancelled';
    postSystemMessage(draft, ex.conversationId, 'Resolved: exchange cancelled. Reserved credits were returned.', ctx.now, input.actor.simulated);
  }
};

/** Optional appreciation note after completion; one per participant per exchange. */
export const leaveAppreciation: Command<{ actor: Actor; exchangeId: Id; note: string }, Id> = (draft, input, ctx) => {
  const ex = requireEntity(draft.exchanges[input.exchangeId], 'Exchange', input.exchangeId);
  invariant(ex.participantIds.includes(input.actor.userId), 'NOT_A_PARTICIPANT', 'Only participants can leave appreciation.');
  invariant(ex.status === 'completed', 'INVALID_TRANSITION', 'Appreciation can be shared after completion.');
  const note = input.note.trim();
  invariant(note.length >= 2 && note.length <= 280, 'INVALID_TERMS', 'Keep it between 2 and 280 characters.');
  const dup = Object.values(draft.reviews).some((r) => r.exchangeId === ex.id && r.fromUserId === input.actor.userId);
  invariant(!dup, 'ALREADY_DONE', 'You already shared appreciation for this exchange.');
  const toUserId = otherOf(ex, input.actor.userId);
  const id = nextId(draft, 'rev');
  draft.reviews[id] = { id, exchangeId: ex.id, fromUserId: input.actor.userId, toUserId, note, at: ctx.now };
  notify(draft, toUserId, 'thanks', `${firstName(draft, input.actor.userId)} left you a thank-you note`, ctx.now, id);
  return id;
};

export function exchangesFor(data: AppData, userId: Id): Exchange[] {
  return Object.values(data.exchanges)
    .filter((e) => e.participantIds.includes(userId))
    .sort((a, b) => b.createdAt - a.createdAt);
}
