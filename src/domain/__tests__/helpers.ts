import { produce } from 'immer';

import type { DomainErrorCode } from '../errors';
import { grantStarterCredits } from '../ledger';
import { membershipId, runCommand, type Command } from '../state';
import { SCHEMA_VERSION, type Actor, type AppData, type Id, type Obligation, type Post, type Terms, type User } from '../types';

export const T0 = Date.UTC(2026, 11, 1, 12, 0, 0);

export const me = (userId: Id): Actor => ({ userId, simulated: false });

function user(id: string, overrides: Partial<User> = {}): User {
  return {
    id,
    name: `${id[0]!.toUpperCase()}${id.slice(1)} Test`,
    intro: '',
    area: 'Somewhere',
    availability: ['weekends'],
    verification: 'demo',
    skills: [],
    needs: [],
    blockedUserIds: [],
    joinedAt: T0,
    ...overrides,
  };
}

/**
 * Small world: alice, bob, carol in community `c1`; alice and dave in `c2`. Everyone verified with starter
 * credits except `eve` (unverified, c1).
 */
export function world(): AppData {
  const base: AppData = {
    schemaVersion: SCHEMA_VERSION,
    seq: 0,
    seededAt: T0,
    currentUserId: 'alice',
    activeCommunityId: 'c1',
    users: {
      alice: user('alice', { skills: ['tech-help'], needs: ['baking', 'bike-repair'] }),
      bob: user('bob', { skills: ['baking'], needs: ['tech-help'] }),
      carol: user('carol', { skills: ['bike-repair'], needs: ['gardening'] }),
      dave: user('dave'),
      eve: user('eve', { verification: 'none' }),
    },
    communities: {
      c1: { id: 'c1', name: 'One', description: '', area: '', displayMemberCount: 10, icon: 'map' },
      c2: { id: 'c2', name: 'Two', description: '', area: '', displayMemberCount: 10, icon: 'home' },
    },
    memberships: {},
    posts: {},
    proposals: {},
    exchanges: {},
    ledger: [],
    conversations: {},
    messages: {},
    notifications: {},
    reviews: {},
    reports: {},
    impactBaselines: {},
  };
  const add = (c: Id, u: Id) => {
    base.memberships[membershipId(c, u)] = { id: membershipId(c, u), communityId: c, userId: u, role: 'member', status: 'active', joinedAt: T0 };
  };
  ['alice', 'bob', 'carol', 'eve'].forEach((u) => add('c1', u));
  ['alice', 'dave'].forEach((u) => add('c2', u));
  return produce(base, (d) => {
    for (const [c, u] of [['c1', 'alice'], ['c1', 'bob'], ['c1', 'carol'], ['c2', 'alice'], ['c2', 'dave']] as const) {
      grantStarterCredits(d, c, u, T0);
    }
  });
}

export function withPost(data: AppData, p: Partial<Post> & Pick<Post, 'id' | 'authorId'>): AppData {
  return produce(data, (d) => {
    d.posts[p.id] = {
      kind: 'offer',
      communityId: 'c1',
      title: 'A post',
      body: '',
      category: 'tech-help',
      area: 'Library',
      prefs: { gift: true, swap: { enabled: true }, credits: { enabled: true }, open: true },
      status: 'open',
      createdAt: T0,
      updatedAt: T0,
      savedBy: [],
      thanksBy: [],
      ...p,
    };
  });
}

/** Runs a command that must succeed; returns new state + value. */
export function ok<I, O>(data: AppData, cmd: Command<I, O>, input: I, now = T0): [AppData, O] {
  const { state, result } = runCommand(data, cmd, input, { now });
  if (!result.ok) throw new Error(`Expected success, got ${result.error.code}: ${result.error.message}`);
  return [state, result.value];
}

/** Runs a command that must fail with `code`; asserts state is untouched (atomicity). */
export function rejects<I, O>(data: AppData, cmd: Command<I, O>, input: I, code: DomainErrorCode, now = T0): void {
  const { state, result } = runCommand(data, cmd, input, { now });
  if (result.ok) throw new Error(`Expected ${code}, but command succeeded`);
  expect(result.error.code).toBe(code);
  expect(state).toBe(data);
}

export const svc = (fromUserId: Id, durationMin = 60, description = 'Help'): Obligation => ({ fromUserId, kind: 'service', description, durationMin });
export const goods = (fromUserId: Id, quantity = 1, postId?: Id): Obligation => ({ fromUserId, kind: 'goods', description: 'Goods', quantity, postId });
export const pay = (fromUserId: Id, amount: number): Obligation => ({ fromUserId, kind: 'credits', description: 'Credits', amount });
export const terms = (method: Terms['method'], obligations: Obligation[]): Terms => ({ method, obligations, meeting: { when: 'Soon', area: 'Library' } });
