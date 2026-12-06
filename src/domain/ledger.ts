/**
 * Community time-credit ledger. The ledger is the single source of truth: balances are always derived
 * from transactions, never stored. Every function here is pure or mutates only the given draft.
 *
 *   available = starter_grant + transfer_in + release − hold
 *   reserved  = hold − release − transfer_out
 *
 * Credits are only ever created by a one-time starter grant per (community, verified member). Ordinary
 * exchanges move existing credits between two members of the same community.
 */
import type { Draft } from 'immer';

import { fail, invariant } from './errors';
import { assertValidAmount, STARTER_GRANT } from './money';
import { isActiveMember, nextId } from './state';
import type { AppData, Id, Millis, Minor, WalletTx } from './types';

export type Balance = { available: Minor; reserved: Minor };

type LedgerLike = Pick<AppData, 'ledger'>;

export function getBalance(data: LedgerLike, communityId: Id, userId: Id): Balance {
  let available = 0;
  let reserved = 0;
  for (const tx of data.ledger) {
    if (tx.communityId !== communityId || tx.userId !== userId) continue;
    switch (tx.type) {
      case 'starter_grant':
      case 'transfer_in':
        available += tx.amount;
        break;
      case 'hold':
        available -= tx.amount;
        reserved += tx.amount;
        break;
      case 'release':
        available += tx.amount;
        reserved -= tx.amount;
        break;
      case 'transfer_out':
        reserved -= tx.amount;
        break;
    }
  }
  return { available, reserved };
}

export function walletHistory(data: LedgerLike, communityId: Id, userId: Id): WalletTx[] {
  return data.ledger
    .filter((tx) => tx.communityId === communityId && tx.userId === userId)
    .sort((a, b) => b.at - a.at);
}

export function hasStarterGrant(data: LedgerLike, communityId: Id, userId: Id): boolean {
  return data.ledger.some((tx) => tx.type === 'starter_grant' && tx.communityId === communityId && tx.userId === userId);
}

/** Total credits ever created in a community (= starter grants). Used by conservation checks. */
export function totalIssued(data: LedgerLike, communityId: Id): Minor {
  return data.ledger
    .filter((tx) => tx.communityId === communityId && tx.type === 'starter_grant')
    .reduce((s, tx) => s + tx.amount, 0);
}

function append(draft: Draft<AppData>, tx: Omit<WalletTx, 'id'>): Id {
  assertValidAmount(tx.amount);
  const id = nextId(draft, 'tx');
  draft.ledger.push({ ...tx, id });
  return id;
}

/** One-time starter credits for a verified, active member. Leaving and rejoining never grants again. */
export function grantStarterCredits(draft: Draft<AppData>, communityId: Id, userId: Id, now: Millis): Id {
  const user = draft.users[userId];
  invariant(user, 'NOT_FOUND', `User ${userId} not found.`);
  invariant(user.verification === 'demo', 'NOT_VERIFIED', `${user.name} is not verified in this demo.`);
  invariant(isActiveMember(draft, communityId, userId), 'NOT_A_MEMBER', `${user.name} is not an active member.`);
  invariant(!hasStarterGrant(draft, communityId, userId), 'ALREADY_GRANTED', 'Starter credits were already granted.');
  return append(draft, {
    communityId,
    userId,
    type: 'starter_grant',
    amount: STARTER_GRANT,
    at: now,
    memo: 'Welcome! Starter credits for joining',
  });
}

function findHold(data: LedgerLike, exchangeId: Id): WalletTx | undefined {
  return data.ledger.find((tx) => tx.type === 'hold' && tx.exchangeId === exchangeId);
}

function isResolved(data: LedgerLike, exchangeId: Id): boolean {
  return data.ledger.some(
    (tx) => tx.exchangeId === exchangeId && (tx.type === 'release' || tx.type === 'transfer_out'),
  );
}

/** Reserves credits from the payer's available balance when a credit-assisted exchange is accepted. */
export function holdCredits(
  draft: Draft<AppData>,
  args: { communityId: Id; payerId: Id; payeeId: Id; amount: Minor; exchangeId: Id; memo: string },
  now: Millis,
): Id {
  assertValidAmount(args.amount);
  invariant(args.payerId !== args.payeeId, 'FORBIDDEN', 'You cannot pay yourself.');
  invariant(isActiveMember(draft, args.communityId, args.payerId), 'NOT_A_MEMBER', 'Payer is not a member.');
  invariant(isActiveMember(draft, args.communityId, args.payeeId), 'CROSS_COMMUNITY', 'Payee is not in this community.');
  invariant(!findHold(draft, args.exchangeId), 'ALREADY_DONE', 'Credits are already reserved for this exchange.');
  const { available } = getBalance(draft, args.communityId, args.payerId);
  if (available < args.amount) {
    fail('INSUFFICIENT_CREDITS', `Not enough credits: ${available} available, ${args.amount} needed.`);
  }
  return append(draft, {
    communityId: args.communityId,
    userId: args.payerId,
    type: 'hold',
    amount: args.amount,
    exchangeId: args.exchangeId,
    counterpartyId: args.payeeId,
    at: now,
    memo: args.memo,
  });
}

/** Returns reserved credits to the payer (valid cancellation or dispute resolved as cancelled). */
export function releaseHold(draft: Draft<AppData>, exchangeId: Id, now: Millis): Id {
  const hold = findHold(draft, exchangeId);
  invariant(hold, 'NO_HOLD', 'No reserved credits for this exchange.');
  invariant(!isResolved(draft, exchangeId), 'ALREADY_SETTLED', 'These credits were already released or transferred.');
  return append(draft, {
    communityId: hold.communityId,
    userId: hold.userId,
    type: 'release',
    amount: hold.amount,
    exchangeId,
    counterpartyId: hold.counterpartyId,
    at: now,
    memo: 'Reserved credits returned',
  });
}

/** Moves reserved credits to the provider. Exactly once per exchange. */
export function settleHold(draft: Draft<AppData>, exchangeId: Id, now: Millis): void {
  const hold = findHold(draft, exchangeId);
  invariant(hold, 'NO_HOLD', 'No reserved credits for this exchange.');
  invariant(!isResolved(draft, exchangeId), 'ALREADY_SETTLED', 'This exchange has already been settled.');
  const payeeId = hold.counterpartyId;
  invariant(payeeId, 'NOT_FOUND', 'Hold has no recipient.');
  invariant(isActiveMember(draft, hold.communityId, payeeId), 'CROSS_COMMUNITY', 'Recipient is not in this community.');
  append(draft, {
    communityId: hold.communityId,
    userId: hold.userId,
    type: 'transfer_out',
    amount: hold.amount,
    exchangeId,
    counterpartyId: payeeId,
    at: now,
    memo: 'Credits sent after both confirmed',
  });
  append(draft, {
    communityId: hold.communityId,
    userId: payeeId,
    type: 'transfer_in',
    amount: hold.amount,
    exchangeId,
    counterpartyId: hold.userId,
    at: now,
    memo: 'Credits received after both confirmed',
  });
}
