import { produce, type Draft } from 'immer';

import { DomainError, fail, type Result } from './errors';
import type { AppData, Id, Membership, Millis } from './types';

export type Ctx = { now: Millis };

/** A domain command mutates a draft and may throw `DomainError`. */
export type Command<I, O = void> = (draft: Draft<AppData>, input: I, ctx: Ctx) => O;

/**
 * Runs a command atomically. Either every change (ledger + state + activity) is committed, or — if the
 * command throws — none is, and the original state is returned untouched.
 */
export function runCommand<I, O>(
  state: AppData,
  command: Command<I, O>,
  input: I,
  ctx: Ctx,
): { state: AppData; result: Result<O> } {
  let output: O | undefined;
  try {
    const next = produce(state, (draft) => {
      output = command(draft, input, ctx);
    });
    return { state: next, result: { ok: true, value: output as O } };
  } catch (e) {
    if (e instanceof DomainError) return { state, result: { ok: false, error: e } };
    throw e;
  }
}

/** Deterministic id from the state's monotonic counter. */
export function nextId(draft: Draft<AppData>, prefix: string): Id {
  draft.seq += 1;
  return `${prefix}_${draft.seq}`;
}

export const membershipId = (communityId: Id, userId: Id): Id => `${communityId}:${userId}`;

export function getMembership(data: AppData | Draft<AppData>, communityId: Id, userId: Id): Membership | undefined {
  return data.memberships[membershipId(communityId, userId)];
}

export function isActiveMember(data: AppData | Draft<AppData>, communityId: Id, userId: Id): boolean {
  return getMembership(data, communityId, userId)?.status === 'active';
}

export function requireActiveMember(data: AppData | Draft<AppData>, communityId: Id, userId: Id): void {
  if (!isActiveMember(data, communityId, userId)) {
    fail('NOT_A_MEMBER', `User ${userId} is not an active member of ${communityId}.`);
  }
}

export function requireEntity<T>(entity: T | undefined, what: string, id: Id): T {
  if (entity === undefined) fail('NOT_FOUND', `${what} ${id} not found.`);
  return entity;
}
