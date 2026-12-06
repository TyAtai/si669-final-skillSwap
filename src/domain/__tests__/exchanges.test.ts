import {
  cancelExchange,
  confirmCompletion,
  disputeExchange,
  leaveAppreciation,
  resolveDispute,
  startExchange,
} from '../exchanges';
import { getBalance, totalIssued } from '../ledger';
import { acceptProposal, counterProposal, declineProposal, latestTerms, proposeExchange, withdrawProposal } from '../proposals';
import { editPost } from '../posts';
import { produce } from 'immer';
import type { AppData } from '../types';
import { goods, me, ok, pay, rejects, svc, T0, terms, withPost, world } from './helpers';

/** carol offers a bike tune-up (post p_bike); alice wants to pay 1 credit. */
function creditDeal(amount = 100): { w: AppData; exId: string; propId: string } {
  let w = withPost(world(), { id: 'p_bike', authorId: 'carol', category: 'bike-repair', durationMin: 60 });
  let propId: string;
  [w, propId] = ok(w, proposeExchange, { actor: me('alice'), postId: 'p_bike', terms: terms('credit', [svc('carol'), pay('alice', amount)]) });
  let exId: string;
  [w, exId] = ok(w, acceptProposal, { actor: me('carol'), proposalId: propId }, T0 + 1);
  return { w, exId, propId };
}

describe('proposals', () => {
  it('rejects invalid terms for each method', () => {
    const w = withPost(world(), { id: 'p', authorId: 'bob' });
    const bad = [
      terms('gift', [svc('bob'), svc('alice')]), // gift with return
      terms('gift', [pay('alice', 100)]), // gift with credits
      terms('swap', [svc('bob')]), // one-sided swap
      terms('swap', [svc('bob'), pay('alice', 100)]), // swap with credits
      terms('credit', [svc('bob')]), // no credits
      terms('credit', [svc('bob'), pay('alice', 100), pay('alice', 50)]), // two credit lines
      terms('credit', [svc('bob'), pay('alice', 100), svc('alice')]), // payer also gives service
      terms('credit', [pay('alice', 100)]), // nothing provided
      terms('swap', [svc('bob'), svc('carol')]), // outsider obligation
    ];
    for (const t of bad) rejects(w, proposeExchange, { actor: me('alice'), postId: 'p', terms: t }, 'INVALID_TERMS');
    rejects(w, proposeExchange, { actor: me('alice'), postId: 'p', terms: terms('credit', [svc('bob'), pay('alice', 0)]) }, 'INVALID_AMOUNT');
  });

  it('enforces membership, self-dealing, blocking, and duplicates', () => {
    let w = withPost(world(), { id: 'p', authorId: 'bob' });
    const t = terms('gift', [svc('bob')]);
    rejects(w, proposeExchange, { actor: me('dave'), postId: 'p', terms: terms('gift', [svc('bob')]) }, 'NOT_A_MEMBER');
    rejects(w, proposeExchange, { actor: me('bob'), postId: 'p', terms: t }, 'FORBIDDEN');
    rejects(w, proposeExchange, { actor: me('alice'), postId: 'p', toUserId: 'carol', terms: terms('gift', [svc('carol')]) }, 'FORBIDDEN');
    const blocked = produce(w, (d) => void d.users.bob!.blockedUserIds.push('alice'));
    rejects(blocked, proposeExchange, { actor: me('alice'), postId: 'p', terms: t }, 'BLOCKED');
    [w] = ok(w, proposeExchange, { actor: me('alice'), postId: 'p', terms: t });
    rejects(w, proposeExchange, { actor: me('alice'), postId: 'p', terms: t }, 'ALREADY_DONE');
    const closed = produce(w, (d) => void (d.posts.p!.status = 'closed'));
    rejects(closed, proposeExchange, { actor: me('carol'), postId: 'p', terms: terms('gift', [svc('bob')]) }, 'POST_NOT_OPEN');
  });

  it('alternates turns through counteroffers; only the awaiting side may accept or decline', () => {
    let w = withPost(world(), { id: 'p', authorId: 'bob', category: 'baking', quantity: 3 });
    let id: string;
    [w, id] = ok(w, proposeExchange, { actor: me('alice'), postId: 'p', terms: terms('credit', [goods('bob', 2, 'p'), pay('alice', 150)]) });
    rejects(w, acceptProposal, { actor: me('alice'), proposalId: id }, 'NOT_YOUR_TURN');
    rejects(w, counterProposal, { actor: me('alice'), proposalId: id, terms: terms('gift', [goods('bob')]) }, 'NOT_YOUR_TURN');
    rejects(w, acceptProposal, { actor: me('carol'), proposalId: id }, 'NOT_A_PARTICIPANT');
    [w] = ok(w, counterProposal, { actor: me('bob'), proposalId: id, terms: terms('swap', [goods('bob', 2, 'p'), svc('alice', 30)]) });
    expect(w.proposals[id]!.status).toBe('countered');
    expect(w.proposals[id]!.awaitingUserId).toBe('alice');
    expect(w.proposals[id]!.revisions).toHaveLength(2);
    rejects(w, declineProposal, { actor: me('bob'), proposalId: id }, 'NOT_YOUR_TURN');
    rejects(w, withdrawProposal, { actor: me('alice'), proposalId: id }, 'NOT_YOUR_TURN');
    let exId: string;
    [w, exId] = ok(w, acceptProposal, { actor: me('alice'), proposalId: id });
    expect(w.exchanges[exId]!.terms.method).toBe('swap');
    rejects(w, acceptProposal, { actor: me('alice'), proposalId: id }, 'INVALID_TRANSITION');
  });

  it('decline and withdraw close proposals without touching balances', () => {
    let w = withPost(world(), { id: 'p', authorId: 'bob' });
    let id: string;
    [w, id] = ok(w, proposeExchange, { actor: me('alice'), postId: 'p', terms: terms('credit', [svc('bob'), pay('alice', 100)]) });
    expect(getBalance(w, 'c1', 'alice')).toEqual({ available: 200, reserved: 0 });
    const [declined] = ok(w, declineProposal, { actor: me('bob'), proposalId: id });
    expect(declined.proposals[id]!.status).toBe('declined');
    const [withdrawn] = ok(w, withdrawProposal, { actor: me('alice'), proposalId: id });
    expect(withdrawn.proposals[id]!.status).toBe('withdrawn');
    expect(withdrawn.ledger).toEqual(w.ledger);
  });

  it('accepting fails atomically when the payer cannot cover the credits', () => {
    let w = withPost(world(), { id: 'p', authorId: 'bob' });
    let id: string;
    [w, id] = ok(w, proposeExchange, { actor: me('alice'), postId: 'p', terms: terms('credit', [svc('bob'), pay('alice', 300)]) });
    rejects(w, acceptProposal, { actor: me('bob'), proposalId: id }, 'INSUFFICIENT_CREDITS');
    expect(Object.keys(w.exchanges)).toHaveLength(0);
  });
});

describe('exchange lifecycle', () => {
  it('reserves credits on accept and freezes terms against later edits', () => {
    const { w: w0, exId, propId } = creditDeal();
    expect(getBalance(w0, 'c1', 'alice')).toEqual({ available: 100, reserved: 100 });
    expect(w0.exchanges[exId]!.status).toBe('scheduled');
    const [w] = ok(w0, editPost, { actor: me('carol'), postId: 'p_bike', changes: { title: 'Changed title', durationMin: 15 } });
    expect(w.exchanges[exId]!.terms).toEqual(latestTerms(w.proposals[propId]!));
    expect(w.exchanges[exId]!.terms.obligations[0]).toMatchObject({ durationMin: 60 });
  });

  it('settles exactly once after both confirmations', () => {
    let { w, exId } = creditDeal();
    rejects(w, startExchange, { actor: me('bob'), exchangeId: exId }, 'NOT_A_PARTICIPANT');
    [w] = ok(w, startExchange, { actor: me('carol'), exchangeId: exId });
    rejects(w, startExchange, { actor: me('alice'), exchangeId: exId }, 'INVALID_TRANSITION');
    let status: string;
    [w, status] = ok(w, confirmCompletion, { actor: me('alice'), exchangeId: exId });
    expect(status).toBe('awaiting_confirmation');
    expect(getBalance(w, 'c1', 'carol').available).toBe(200);
    rejects(w, confirmCompletion, { actor: me('alice'), exchangeId: exId }, 'ALREADY_CONFIRMED');
    [w, status] = ok(w, confirmCompletion, { actor: me('carol'), exchangeId: exId });
    expect(status).toBe('completed');
    expect(getBalance(w, 'c1', 'alice')).toEqual({ available: 100, reserved: 0 });
    expect(getBalance(w, 'c1', 'carol')).toEqual({ available: 300, reserved: 0 });
    rejects(w, confirmCompletion, { actor: me('carol'), exchangeId: exId }, 'INVALID_TRANSITION');
    rejects(w, cancelExchange, { actor: me('alice'), exchangeId: exId }, 'INVALID_TRANSITION');
    expect(w.ledger.filter((t) => t.exchangeId === exId && t.type === 'transfer_in')).toHaveLength(1);
    expect(totalIssued(w, 'c1')).toBe(600);
  });

  it('can confirm straight from scheduled', () => {
    let { w, exId } = creditDeal();
    [w] = ok(w, confirmCompletion, { actor: me('carol'), exchangeId: exId });
    [w] = ok(w, confirmCompletion, { actor: me('alice'), exchangeId: exId });
    expect(w.exchanges[exId]!.status).toBe('completed');
  });

  it('cancel releases reserved credits, even after one confirmation', () => {
    let { w, exId } = creditDeal(150);
    [w] = ok(w, confirmCompletion, { actor: me('carol'), exchangeId: exId });
    [w] = ok(w, cancelExchange, { actor: me('alice'), exchangeId: exId, reason: 'Rain' });
    expect(w.exchanges[exId]!.status).toBe('cancelled');
    expect(getBalance(w, 'c1', 'alice')).toEqual({ available: 200, reserved: 0 });
    expect(getBalance(w, 'c1', 'carol')).toEqual({ available: 200, reserved: 0 });
    rejects(w, confirmCompletion, { actor: me('alice'), exchangeId: exId }, 'INVALID_TRANSITION');
  });

  it('disputes keep credits reserved until resolution', () => {
    let { w, exId } = creditDeal();
    rejects(w, disputeExchange, { actor: me('alice'), exchangeId: exId, reason: '' }, 'INVALID_TERMS');
    let reportId: string;
    [w, reportId] = ok(w, disputeExchange, { actor: me('alice'), exchangeId: exId, reason: 'Never showed up' });
    expect(w.exchanges[exId]!.status).toBe('disputed');
    expect(w.reports[reportId]).toMatchObject({ status: 'open', target: { type: 'exchange', id: exId } });
    expect(getBalance(w, 'c1', 'alice').reserved).toBe(100);
    rejects(w, confirmCompletion, { actor: me('carol'), exchangeId: exId }, 'INVALID_TRANSITION');
    rejects(w, cancelExchange, { actor: me('carol'), exchangeId: exId }, 'INVALID_TRANSITION');

    const mod = { userId: 'moderator', simulated: true };
    const [refunded] = ok(w, resolveDispute, { actor: mod, exchangeId: exId, outcome: 'cancel', note: 'Refunded' });
    expect(refunded.exchanges[exId]!.status).toBe('cancelled');
    expect(getBalance(refunded, 'c1', 'alice')).toEqual({ available: 200, reserved: 0 });
    expect(refunded.reports[reportId]!.status).toBe('resolved');

    const [settled] = ok(w, resolveDispute, { actor: mod, exchangeId: exId, outcome: 'complete', note: 'Work was done' });
    expect(settled.exchanges[exId]!.status).toBe('completed');
    expect(getBalance(settled, 'c1', 'carol').available).toBe(300);
    expect(settled.exchanges[exId]!.events.at(-2)).toMatchObject({ type: 'dispute_resolved', simulated: true });
    rejects(settled, resolveDispute, { actor: mod, exchangeId: exId, outcome: 'complete', note: 'again' }, 'INVALID_TRANSITION');
  });

  it('swaps and gifts never change balances; goods draw down post quantity', () => {
    let w = withPost(world(), { id: 'p', authorId: 'bob', category: 'baking', quantity: 2 });
    const before = w.ledger;
    let id: string;
    let exId: string;
    [w, id] = ok(w, proposeExchange, { actor: me('alice'), postId: 'p', terms: terms('swap', [goods('bob', 1, 'p'), svc('alice', 30)]) });
    [w, exId] = ok(w, acceptProposal, { actor: me('bob'), proposalId: id });
    [w] = ok(w, confirmCompletion, { actor: me('alice'), exchangeId: exId });
    [w] = ok(w, confirmCompletion, { actor: me('bob'), exchangeId: exId });
    expect(w.posts.p!.quantity).toBe(1);
    expect(w.posts.p!.status).toBe('open');
    [w, id] = ok(w, proposeExchange, { actor: me('carol'), postId: 'p', terms: terms('gift', [goods('bob', 1, 'p')]) });
    [w, exId] = ok(w, acceptProposal, { actor: me('bob'), proposalId: id });
    [w] = ok(w, confirmCompletion, { actor: me('carol'), exchangeId: exId });
    [w] = ok(w, confirmCompletion, { actor: me('bob'), exchangeId: exId });
    expect(w.posts.p!.quantity).toBe(0);
    expect(w.posts.p!.status).toBe('closed');
    expect(w.ledger).toBe(before);
  });

  it('appreciation only after completion, once per participant', () => {
    let { w, exId } = creditDeal();
    rejects(w, leaveAppreciation, { actor: me('alice'), exchangeId: exId, note: 'Thanks!' }, 'INVALID_TRANSITION');
    [w] = ok(w, confirmCompletion, { actor: me('alice'), exchangeId: exId });
    [w] = ok(w, confirmCompletion, { actor: me('carol'), exchangeId: exId });
    [w] = ok(w, leaveAppreciation, { actor: me('alice'), exchangeId: exId, note: 'Thanks!' });
    rejects(w, leaveAppreciation, { actor: me('alice'), exchangeId: exId, note: 'Again' }, 'ALREADY_DONE');
    rejects(w, leaveAppreciation, { actor: me('bob'), exchangeId: exId, note: 'Hi' }, 'NOT_A_PARTICIPANT');
  });

  it('labels simulated counterpart actions in events and messages', () => {
    let { w, exId } = creditDeal();
    [w] = ok(w, startExchange, { actor: { userId: 'carol', simulated: true }, exchangeId: exId });
    expect(w.exchanges[exId]!.events.at(-1)).toMatchObject({ type: 'started', simulated: true });
    const msgs = Object.values(w.messages).filter((m) => m.conversationId === w.exchanges[exId]!.conversationId);
    expect(msgs.at(-1)).toMatchObject({ authorId: null, simulated: true });
  });
});
