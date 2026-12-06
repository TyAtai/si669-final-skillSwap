import { joinCommunity, leaveCommunity } from '../communities';
import { getBalance, grantStarterCredits, hasStarterGrant, holdCredits, releaseHold, settleHold, totalIssued } from '../ledger';
import { assertValidAmount, MAX_TRANSFER, referenceCreditsForMinutes, STARTER_GRANT } from '../money';
import type { Command } from '../state';
import type { AppData } from '../types';
import { ok, rejects, T0, world } from './helpers';

/** Wraps raw ledger helpers as commands so they run atomically like production code. */
const hold: Command<{ payerId: string; payeeId: string; amount: number; exchangeId: string; communityId?: string }, string> = (d, i, c) =>
  holdCredits(d, { communityId: i.communityId ?? 'c1', payerId: i.payerId, payeeId: i.payeeId, amount: i.amount, exchangeId: i.exchangeId, memo: 't' }, c.now);
const release: Command<{ exchangeId: string }, string> = (d, i, c) => releaseHold(d, i.exchangeId, c.now);
const settle: Command<{ exchangeId: string }> = (d, i, c) => settleHold(d, i.exchangeId, c.now);
const grant: Command<{ communityId: string; userId: string }, string> = (d, i, c) => grantStarterCredits(d, i.communityId, i.userId, c.now);

const sumWallets = (data: AppData, communityId: string) =>
  ['alice', 'bob', 'carol', 'dave', 'eve'].reduce((s, u) => {
    const b = getBalance(data, communityId, u);
    return s + b.available + b.reserved;
  }, 0);

describe('amount validation', () => {
  it.each([0, -100, 1.5, NaN, Infinity, -Infinity, MAX_TRANSFER + 1, Number.MAX_SAFE_INTEGER + 2, '100' as unknown as number])(
    'rejects %p',
    (amount) => expect(() => assertValidAmount(amount)).toThrow(expect.objectContaining({ code: 'INVALID_AMOUNT' })),
  );
  it('accepts positive integers within the cap', () => {
    expect(() => assertValidAmount(1)).not.toThrow();
    expect(() => assertValidAmount(MAX_TRANSFER)).not.toThrow();
  });
  it('rejects invalid hold amounts atomically', () => {
    const w = world();
    for (const amount of [0, -50, 12.5, NaN]) rejects(w, hold, { payerId: 'alice', payeeId: 'bob', amount, exchangeId: 'x' }, 'INVALID_AMOUNT');
  });
  it('reference credits are a suggestion rounded to half credits', () => {
    expect(referenceCreditsForMinutes(60)).toBe(100);
    expect(referenceCreditsForMinutes(45)).toBe(100);
    expect(referenceCreditsForMinutes(20)).toBe(50);
    expect(referenceCreditsForMinutes(5)).toBe(50);
  });
});

describe('starter credits', () => {
  it('grants 2 credits to each verified member once per community', () => {
    const w = world();
    expect(STARTER_GRANT).toBe(200);
    expect(getBalance(w, 'c1', 'alice')).toEqual({ available: 200, reserved: 0 });
    rejects(w, grant, { communityId: 'c1', userId: 'alice' }, 'ALREADY_GRANTED');
  });

  it('does not grant to unverified members or non-members', () => {
    const w = world();
    rejects(w, grant, { communityId: 'c1', userId: 'eve' }, 'NOT_VERIFIED');
    rejects(w, grant, { communityId: 'c2', userId: 'bob' }, 'NOT_A_MEMBER');
    expect(getBalance(w, 'c1', 'eve').available).toBe(0);
  });

  it('leaving and rejoining never grants duplicate starter credits', () => {
    let w = world();
    [w] = ok(w, leaveCommunity, { userId: 'bob', communityId: 'c1' });
    const [w2, res] = ok(w, joinCommunity, { userId: 'bob', communityId: 'c1' });
    expect(res.grantedStarter).toBe(false);
    expect(w2.ledger.filter((t) => t.type === 'starter_grant' && t.userId === 'bob')).toHaveLength(1);
    expect(getBalance(w2, 'c1', 'bob').available).toBe(200);
  });

  it('first join of a new community grants starter credits there only', () => {
    const [w, res] = ok(world(), joinCommunity, { userId: 'bob', communityId: 'c2' });
    expect(res.grantedStarter).toBe(true);
    expect(hasStarterGrant(w, 'c2', 'bob')).toBe(true);
    expect(getBalance(w, 'c2', 'bob').available).toBe(200);
    expect(getBalance(w, 'c1', 'bob').available).toBe(200);
  });
});

describe('reserve, release, settle', () => {
  it('reserves on hold, returns on release', () => {
    let w = world();
    [w] = ok(w, hold, { payerId: 'alice', payeeId: 'bob', amount: 150, exchangeId: 'x1' });
    expect(getBalance(w, 'c1', 'alice')).toEqual({ available: 50, reserved: 150 });
    expect(getBalance(w, 'c1', 'bob')).toEqual({ available: 200, reserved: 0 });
    [w] = ok(w, release, { exchangeId: 'x1' });
    expect(getBalance(w, 'c1', 'alice')).toEqual({ available: 200, reserved: 0 });
    rejects(w, release, { exchangeId: 'x1' }, 'ALREADY_SETTLED');
    rejects(w, settle, { exchangeId: 'x1' }, 'ALREADY_SETTLED');
  });

  it('settles exactly once and moves reserved credits to the payee', () => {
    let w = world();
    [w] = ok(w, hold, { payerId: 'alice', payeeId: 'bob', amount: 100, exchangeId: 'x1' });
    [w] = ok(w, settle, { exchangeId: 'x1' });
    expect(getBalance(w, 'c1', 'alice')).toEqual({ available: 100, reserved: 0 });
    expect(getBalance(w, 'c1', 'bob')).toEqual({ available: 300, reserved: 0 });
    rejects(w, settle, { exchangeId: 'x1' }, 'ALREADY_SETTLED');
    rejects(w, release, { exchangeId: 'x1' }, 'ALREADY_SETTLED');
    expect(w.ledger.filter((t) => t.exchangeId === 'x1' && t.type === 'transfer_in')).toHaveLength(1);
  });

  it('prevents overspending and double spending', () => {
    let w = world();
    rejects(w, hold, { payerId: 'alice', payeeId: 'bob', amount: 201, exchangeId: 'x1' }, 'INSUFFICIENT_CREDITS');
    [w] = ok(w, hold, { payerId: 'alice', payeeId: 'bob', amount: 150, exchangeId: 'x1' });
    rejects(w, hold, { payerId: 'alice', payeeId: 'carol', amount: 100, exchangeId: 'x2' }, 'INSUFFICIENT_CREDITS');
    rejects(w, hold, { payerId: 'alice', payeeId: 'bob', amount: 10, exchangeId: 'x1' }, 'ALREADY_DONE');
    rejects(w, hold, { payerId: 'alice', payeeId: 'alice', amount: 10, exchangeId: 'x3' }, 'FORBIDDEN');
  });

  it('settle and release without a hold fail', () => {
    rejects(world(), settle, { exchangeId: 'nope' }, 'NO_HOLD');
    rejects(world(), release, { exchangeId: 'nope' }, 'NO_HOLD');
  });

  it('isolates wallets per community and blocks cross-community transfers', () => {
    let w = world();
    rejects(w, hold, { payerId: 'alice', payeeId: 'dave', amount: 100, exchangeId: 'x1', communityId: 'c1' }, 'CROSS_COMMUNITY');
    rejects(w, hold, { payerId: 'bob', payeeId: 'dave', amount: 100, exchangeId: 'x1', communityId: 'c2' }, 'NOT_A_MEMBER');
    [w] = ok(w, hold, { payerId: 'alice', payeeId: 'dave', amount: 200, exchangeId: 'x2', communityId: 'c2' });
    [w] = ok(w, settle, { exchangeId: 'x2' });
    expect(getBalance(w, 'c2', 'alice').available).toBe(0);
    expect(getBalance(w, 'c1', 'alice').available).toBe(200);
    expect(getBalance(w, 'c2', 'dave').available).toBe(400);
  });

  it('conserves credits: exchanges never mint or burn, only starter grants issue', () => {
    let w = world();
    const issued = totalIssued(w, 'c1');
    [w] = ok(w, hold, { payerId: 'alice', payeeId: 'bob', amount: 100, exchangeId: 'a' });
    [w] = ok(w, hold, { payerId: 'bob', payeeId: 'carol', amount: 150, exchangeId: 'b' });
    expect(sumWallets(w, 'c1')).toBe(issued);
    [w] = ok(w, settle, { exchangeId: 'a' });
    [w] = ok(w, release, { exchangeId: 'b' });
    expect(sumWallets(w, 'c1')).toBe(issued);
    expect(totalIssued(w, 'c1')).toBe(issued);
  });

  it('balances are derived solely from ledger records', () => {
    let w = world();
    [w] = ok(w, hold, { payerId: 'alice', payeeId: 'bob', amount: 75, exchangeId: 'a' });
    const ledgerOnly = { ledger: w.ledger.map((t) => ({ ...t })) };
    expect(getBalance(ledgerOnly, 'c1', 'alice')).toEqual(getBalance(w, 'c1', 'alice'));
    expect(getBalance({ ledger: [] }, 'c1', 'alice')).toEqual({ available: 0, reserved: 0 });
    expect(w.ledger.every((t) => Number.isSafeInteger(t.amount) && t.amount > 0 && t.at === T0)).toBe(true);
  });
});
