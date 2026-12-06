import { produce } from 'immer';

import { leaveCommunity, setActiveCommunity } from '../communities';
import { confirmCompletion } from '../exchanges';
import { deriveImpact, pairKey } from '../impact';
import { findMatches } from '../matching';
import { closePost, createPost, feedFor, thankPost, toggleSavePost, type PostInput } from '../posts';
import { acceptProposal, proposeExchange } from '../proposals';
import type { AppData, Terms } from '../types';
import { goods, me, ok, pay, rejects, svc, T0, terms, withPost, world } from './helpers';

const input = (over: Partial<PostInput> = {}): PostInput => ({
  kind: 'offer',
  communityId: 'c1',
  title: 'Bike tune-ups',
  body: 'Brakes and gears',
  category: 'bike-repair',
  area: 'Library',
  prefs: { gift: false, swap: { enabled: true }, credits: { enabled: false }, open: false },
  ...over,
});

describe('posts', () => {
  it('creates valid posts and rejects invalid ones atomically', () => {
    const [w, id] = ok(world(), createPost, { actor: me('alice'), post: input() });
    expect(w.posts[id]).toMatchObject({ authorId: 'alice', status: 'open' });
    const none = { gift: false, swap: { enabled: false }, credits: { enabled: false }, open: false };
    rejects(world(), createPost, { actor: me('alice'), post: input({ prefs: none }) }, 'INVALID_POST');
    rejects(world(), createPost, { actor: me('alice'), post: input({ title: 'x' }) }, 'INVALID_POST');
    rejects(world(), createPost, { actor: me('alice'), post: input({ area: '' }) }, 'INVALID_POST');
    rejects(world(), createPost, { actor: me('alice'), post: input({ durationMin: 0 }) }, 'INVALID_POST');
    rejects(world(), createPost, { actor: me('alice'), post: input({ deadline: T0 - 1 }) }, 'INVALID_POST');
    rejects(world(), createPost, { actor: me('alice'), post: input({ prefs: { ...none, credits: { enabled: true, suggested: -5 } } }) }, 'INVALID_AMOUNT');
    rejects(world(), createPost, { actor: me('bob'), post: input({ communityId: 'c2' }) }, 'NOT_A_MEMBER');
  });

  it('save toggles, thanks once, only authors close', () => {
    let w = withPost(world(), { id: 'p', authorId: 'bob' });
    let saved: boolean;
    [w, saved] = ok(w, toggleSavePost, { userId: 'alice', postId: 'p' });
    expect(saved).toBe(true);
    [w, saved] = ok(w, toggleSavePost, { userId: 'alice', postId: 'p' });
    expect(saved).toBe(false);
    [w] = ok(w, thankPost, { userId: 'alice', postId: 'p' });
    rejects(w, thankPost, { userId: 'alice', postId: 'p' }, 'ALREADY_DONE');
    rejects(w, thankPost, { userId: 'bob', postId: 'p' }, 'FORBIDDEN');
    rejects(w, closePost, { actor: me('alice'), postId: 'p' }, 'FORBIDDEN');
    [w] = ok(w, closePost, { actor: me('bob'), postId: 'p' });
    expect(feedFor(w, 'c1', 'alice')).toHaveLength(0);
  });

  it('feed is scoped to community, open posts, and hides blocked members', () => {
    let w = withPost(world(), { id: 'p1', authorId: 'bob', createdAt: T0 });
    w = withPost(w, { id: 'p2', authorId: 'carol', createdAt: T0 + 10 });
    w = withPost(w, { id: 'p3', authorId: 'dave', communityId: 'c2' });
    expect(feedFor(w, 'c1', 'alice').map((p) => p.id)).toEqual(['p2', 'p1']);
    const blocked = produce(w, (d) => void d.users.alice!.blockedUserIds.push('carol'));
    expect(feedFor(blocked, 'c1', 'alice').map((p) => p.id)).toEqual(['p1']);
  });
});

describe('communities', () => {
  it('one authoritative active community; must be a member', () => {
    const [w] = ok(world(), setActiveCommunity, { communityId: 'c2' });
    expect(w.activeCommunityId).toBe('c2');
    const [w2] = ok(world(), leaveCommunity, { userId: 'alice', communityId: 'c1' });
    expect(w2.activeCommunityId).toBe('c2');
    rejects(w2, setActiveCommunity, { communityId: 'c1' }, 'NOT_A_MEMBER');
  });

  it('cannot leave with an active exchange', () => {
    let w = withPost(world(), { id: 'p', authorId: 'bob' });
    let id: string;
    [w, id] = ok(w, proposeExchange, { actor: me('alice'), postId: 'p', terms: terms('credit', [svc('bob'), pay('alice', 100)]) });
    [w] = ok(w, acceptProposal, { actor: me('bob'), proposalId: id });
    rejects(w, leaveCommunity, { userId: 'alice', communityId: 'c1' }, 'ACTIVE_EXCHANGES');
  });
});

function complete(w: AppData, postId: string, from: string, t: Terms, at = T0): AppData {
  let id: string;
  let ex: string;
  const author = w.posts[postId]!.authorId;
  [w, id] = ok(w, proposeExchange, { actor: me(from), postId, terms: t }, at);
  [w, ex] = ok(w, acceptProposal, { actor: me(author), proposalId: id }, at);
  [w] = ok(w, confirmCompletion, { actor: me(from), exchangeId: ex }, at);
  [w] = ok(w, confirmCompletion, { actor: me(author), exchangeId: ex }, at);
  return w;
}

describe('impact', () => {
  const baseline = (w: AppData) =>
    produce(w, (d) => {
      d.impactBaselines.c1 = {
        communityId: 'c1',
        exchanges: 10,
        minutesShared: 600,
        surplusItems: 4,
        byMethod: { gift: 2, swap: 5, credit: 3 },
        connectionPairs: [pairKey('alice', 'bob')],
        anonymousConnections: 7,
        anonymousActiveParticipants: 3,
      };
    });

  it('combines baseline with recorded exchanges without double counting', () => {
    let w = baseline(withPost(world(), { id: 'p', authorId: 'bob', quantity: 5, category: 'baking' }));
    const before = deriveImpact(w, 'c1', T0);
    expect(before).toMatchObject({ completedExchanges: 10, minutesShared: 600, surplusItems: 4, uniqueConnections: 8, activeParticipants: 3 });

    // credit exchange: hours come from service duration (45), NOT from the 200-minor credit amount
    w = complete(w, 'p', 'alice', terms('credit', [svc('bob', 45), pay('alice', 200)]));
    // repeat neighbors (alice|bob already in baseline) → no new connection
    w = complete(w, 'p', 'alice', terms('swap', [goods('bob', 2, 'p'), svc('alice', 15)]));
    // new pair carol|bob
    w = complete(w, 'p', 'carol', terms('gift', [goods('bob', 1, 'p')]));

    const after = deriveImpact(w, 'c1', T0);
    expect(after.completedExchanges).toBe(13);
    expect(after.minutesShared).toBe(600 + 45 + 15);
    expect(after.surplusItems).toBe(4 + 2 + 1);
    expect(after.uniqueConnections).toBe(2 + 7);
    expect(after.activeParticipants).toBe(3 + 3);
    expect(after.byMethod).toEqual({ gift: 3, swap: 6, credit: 4 });
    expect(after.recorded.completedExchanges).toBe(3);
    // derivation is pure: running it twice yields the same numbers
    expect(deriveImpact(w, 'c1', T0)).toEqual(after);
  });

  it('ignores cancelled/pending exchanges, other communities, and stale activity', () => {
    let w = baseline(withPost(world(), { id: 'p', authorId: 'bob' }));
    w = complete(w, 'p', 'alice', terms('gift', [svc('bob', 30)]), T0);
    const later = T0 + 31 * 24 * 60 * 60 * 1000;
    expect(deriveImpact(w, 'c1', later).activeParticipants).toBe(3);
    expect(deriveImpact(w, 'c2', T0).completedExchanges).toBe(0);
    const [pending] = ok(w, proposeExchange, { actor: me('carol'), postId: 'p', terms: terms('gift', [svc('bob', 30)]) });
    expect(deriveImpact(pending, 'c1', T0).completedExchanges).toBe(11);
  });
});

describe('matching', () => {
  it('finds reciprocal swaps, credit fallbacks, and earning opportunities', () => {
    // bob offers baking and needs tech-help (alice's skill) → reciprocal
    // carol offers bike-repair but needs gardening (alice can't) → credit
    let w = withPost(world(), { id: 'bread', authorId: 'bob', category: 'baking', createdAt: T0 });
    w = withPost(w, { id: 'bike', authorId: 'carol', category: 'bike-repair', prefs: { gift: false, swap: { enabled: false }, credits: { enabled: true, suggested: 100 }, open: false } });
    w = withPost(w, { id: 'laptop', authorId: 'eve', kind: 'request', category: 'tech-help' });
    const m = findMatches(w, 'alice', 'c1');
    expect(m.map((x) => [x.kind, x.theirPost.id])).toEqual([
      ['reciprocal', 'bread'],
      ['credit', 'bike'],
      ['earn', 'laptop'],
    ]);
    expect(m[1]).toMatchObject({ suggested: 100, affordable: true });
    expect(m[0]!.reason).toMatch(/swap directly/);
  });

  it('marks credit matches unaffordable when the wallet is short', () => {
    let w = withPost(world(), { id: 'bike', authorId: 'carol', category: 'bike-repair', prefs: { gift: false, swap: { enabled: false }, credits: { enabled: true, suggested: 300 }, open: false } });
    w = produce(w, (d) => void (d.users.alice!.needs = ['bike-repair']));
    expect(findMatches(w, 'alice', 'c1')[0]).toMatchObject({ kind: 'credit', affordable: false });
    expect(findMatches(w, 'dave', 'c1')).toEqual([]);
  });
});
