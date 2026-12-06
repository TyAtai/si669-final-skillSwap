import { buildSeed, DEMO_COMMUNITY_ID, DEMO_USER_ID } from '@/data/seed';
import { isValidAppData } from '@/data/validate';
import { confirmCompletion } from '@/domain/exchanges';
import { deriveImpact, pairKey } from '@/domain/impact';
import { getBalance, totalIssued } from '@/domain/ledger';
import { findMatches } from '@/domain/matching';
import { isActiveMember, runCommand, type Command } from '@/domain/state';
import { acceptProposal, proposeExchange } from '@/domain/proposals';
import type { Actor, AppData } from '@/domain/types';

const NOW = Date.UTC(2026, 11, 6, 17, 0, 0);
const jordan: Actor = { userId: DEMO_USER_ID, simulated: false };
const sim = (userId: string): Actor => ({ userId, simulated: true });

function ok<I, O>(d: AppData, cmd: Command<I, O>, input: I, now = NOW): [AppData, O] {
  const { state, result } = runCommand(d, cmd, input, { now });
  if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`);
  return [state, result.value];
}

describe('seed integrity', () => {
  const seed = buildSeed(NOW);

  it('is deterministic for the same clock', () => {
    expect(buildSeed(NOW)).toEqual(seed);
    expect(Object.keys(buildSeed(NOW + 999).exchanges)).toEqual(Object.keys(seed.exchanges));
  });

  it('starts as Jordan in North Campus Neighbors and passes validation', () => {
    expect(seed.currentUserId).toBe('u_jordan');
    expect(seed.activeCommunityId).toBe('c_north');
    expect(seed.users[DEMO_USER_ID]!.name).toBe('Jordan Lee');
    expect(isValidAppData(seed)).toBe(true);
  });

  it('has consistent references', () => {
    for (const p of Object.values(seed.posts)) {
      expect(seed.users[p.authorId]).toBeDefined();
      expect(isActiveMember(seed, p.communityId, p.authorId)).toBe(true);
    }
    for (const e of Object.values(seed.exchanges)) {
      expect(seed.proposals[e.proposalId]?.exchangeId).toBe(e.id);
      expect(seed.conversations[e.conversationId]).toBeDefined();
      e.participantIds.forEach((u) => expect(isActiveMember(seed, e.communityId, u)).toBe(true));
    }
    for (const m of Object.values(seed.messages)) expect(seed.conversations[m.conversationId]).toBeDefined();
    for (const tx of seed.ledger) expect(isActiveMember(seed, tx.communityId, tx.userId)).toBe(true);
    for (const b of Object.values(seed.impactBaselines)) {
      for (const pair of b.connectionPairs) pair.split('|').forEach((u) => expect(seed.users[u]).toBeDefined());
    }
  });

  it('balances match the ledger, conserve credits, and nothing is left reserved', () => {
    expect(getBalance(seed, 'c_north', DEMO_USER_ID)).toEqual({ available: 300, reserved: 0 });
    expect(getBalance(seed, 'c_umsi', DEMO_USER_ID)).toEqual({ available: 150, reserved: 0 });
    expect(getBalance(seed, 'c_umich', DEMO_USER_ID)).toEqual({ available: 200, reserved: 0 });
    expect(getBalance(seed, 'c_north', 'u_tom')).toEqual({ available: 0, reserved: 0 }); // unverified: no grant
    for (const c of Object.keys(seed.communities)) {
      const wallets = new Set(seed.ledger.filter((t) => t.communityId === c).map((t) => t.userId));
      let sum = 0;
      for (const u of wallets) {
        const b = getBalance(seed, c, u);
        expect(b.available).toBeGreaterThanOrEqual(0);
        expect(b.reserved).toBe(0);
        sum += b.available;
      }
      expect(sum).toBe(totalIssued(seed, c));
    }
    expect(seed.ledger.filter((t) => t.type === 'starter_grant' && t.userId === DEMO_USER_ID)).toHaveLength(3);
  });

  it('includes an incoming request Jordan can accept to earn credits', () => {
    const incoming = Object.values(seed.proposals).filter((p) => p.awaitingUserId === DEMO_USER_ID && p.status === 'pending');
    expect(incoming).toHaveLength(1);
    expect(incoming[0]).toMatchObject({ fromUserId: 'u_priya', postId: 'post_jordan_photos' });
  });

  it('matching surfaces Sarah (direct swap) and Daniel (credits) for Jordan', () => {
    const m = findMatches(seed, DEMO_USER_ID, DEMO_COMMUNITY_ID);
    expect(m.find((x) => x.theirPost.id === 'post_sarah_bread')?.kind).toBe('reciprocal');
    expect(m.find((x) => x.theirPost.id === 'post_daniel_bikes')).toMatchObject({ kind: 'credit', suggested: 100, affordable: true });
  });
});

describe('golden path (domain level)', () => {
  it('swap with Sarah, credits with Daniel, impact updates', () => {
    let d = buildSeed(NOW);
    const impact0 = deriveImpact(d, 'c_north', NOW);
    const daniel0 = getBalance(d, 'c_north', 'u_daniel').available;
    expect(impact0.byMethod).toBeDefined();

    // A–B: Jordan proposes a direct swap: computer help for banana bread. Sarah (simulated) accepts.
    let prop: string;
    let ex: string;
    [d, prop] = ok(d, proposeExchange, {
      actor: jordan,
      postId: 'post_sarah_bread',
      terms: {
        method: 'swap',
        obligations: [
          { fromUserId: 'u_sarah', kind: 'goods', description: 'A few slices of banana bread', quantity: 1, postId: 'post_sarah_bread' },
          { fromUserId: DEMO_USER_ID, kind: 'service', description: 'Laptop speed-up session', durationMin: 45 },
        ],
        meeting: { when: 'Today, 6 pm', area: 'Pierpont Commons' },
      },
    });
    [d, ex] = ok(d, acceptProposal, { actor: sim('u_sarah'), proposalId: prop }, NOW + 60_000);
    [d] = ok(d, confirmCompletion, { actor: jordan, exchangeId: ex }, NOW + 120_000);
    [d] = ok(d, confirmCompletion, { actor: sim('u_sarah'), exchangeId: ex }, NOW + 180_000);
    expect(d.exchanges[ex]!.status).toBe('completed');
    expect(getBalance(d, 'c_north', DEMO_USER_ID).available).toBe(300); // swaps never touch balances
    expect(d.posts.post_sarah_bread!.quantity).toBe(3);

    // C–D: Daniel's tune-up — no reciprocal need, so Jordan uses 1 credit.
    [d, prop] = ok(d, proposeExchange, {
      actor: jordan,
      postId: 'post_daniel_bikes',
      terms: {
        method: 'credit',
        obligations: [
          { fromUserId: 'u_daniel', kind: 'service', description: 'Bike tune-up', durationMin: 60 },
          { fromUserId: DEMO_USER_ID, kind: 'credits', description: 'Community credits', amount: 100 },
        ],
        meeting: { when: 'Saturday, 11 am', area: 'Bursley Hall bike racks' },
      },
    });
    [d, ex] = ok(d, acceptProposal, { actor: sim('u_daniel'), proposalId: prop }, NOW + 240_000);
    expect(getBalance(d, 'c_north', DEMO_USER_ID)).toEqual({ available: 200, reserved: 100 });
    [d] = ok(d, confirmCompletion, { actor: sim('u_daniel'), exchangeId: ex }, NOW + 300_000);
    [d] = ok(d, confirmCompletion, { actor: jordan, exchangeId: ex }, NOW + 360_000);
    expect(getBalance(d, 'c_north', DEMO_USER_ID)).toEqual({ available: 200, reserved: 0 });
    expect(getBalance(d, 'c_north', 'u_daniel').available).toBe(daniel0 + 100);

    // E: dashboard reflects both exchanges, two new connections, 105 minutes, 1 surplus item.
    const impact1 = deriveImpact(d, 'c_north', NOW + 400_000);
    expect(impact1.completedExchanges).toBe(impact0.completedExchanges + 2);
    expect(impact1.minutesShared).toBe(impact0.minutesShared + 105);
    expect(impact1.surplusItems).toBe(impact0.surplusItems + 1);
    expect(impact1.byMethod.swap).toBe(impact0.byMethod.swap + 1);
    expect(impact1.byMethod.credit).toBe(impact0.byMethod.credit + 1);
    const newPairs = [pairKey(DEMO_USER_ID, 'u_sarah'), pairKey(DEMO_USER_ID, 'u_daniel')];
    expect(d.impactBaselines.c_north!.connectionPairs).not.toEqual(expect.arrayContaining(newPairs));
    expect(impact1.uniqueConnections).toBe(impact0.uniqueConnections + 2);
    expect(totalIssued(d, 'c_north')).toBe(totalIssued(buildSeed(NOW), 'c_north'));
  });
});
