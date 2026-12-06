import { notify } from './activity';
import { fail, invariant } from './errors';
import { grantStarterCredits, getBalance, hasStarterGrant } from './ledger';
import { getMembership, membershipId, requireEntity, type Command } from './state';
import type { AppData, Exchange, Id } from './types';

const ACTIVE_EXCHANGE: Exchange['status'][] = ['scheduled', 'in_progress', 'awaiting_confirmation', 'disputed'];

export function activeExchangesFor(data: AppData, communityId: Id, userId: Id): Exchange[] {
  return Object.values(data.exchanges).filter(
    (e) => e.communityId === communityId && e.participantIds.includes(userId) && ACTIVE_EXCHANGE.includes(e.status),
  );
}

/**
 * Join (or rejoin) a community. Verified members receive starter credits the first time only — the ledger,
 * not the membership record, decides whether a grant already happened.
 */
export const joinCommunity: Command<{ userId: Id; communityId: Id }, { grantedStarter: boolean }> = (draft, input, ctx) => {
  requireEntity(draft.communities[input.communityId], 'Community', input.communityId);
  const user = requireEntity(draft.users[input.userId], 'User', input.userId);
  const existing = getMembership(draft, input.communityId, input.userId);
  if (existing?.status === 'active') fail('ALREADY_DONE', 'Already a member.');
  if (existing) {
    existing.status = 'active';
    existing.leftAt = undefined;
  } else {
    const id = membershipId(input.communityId, input.userId);
    draft.memberships[id] = { id, communityId: input.communityId, userId: input.userId, role: 'member', status: 'active', joinedAt: ctx.now };
  }
  const community = draft.communities[input.communityId]!;
  notify(draft, input.userId, 'welcome', `Welcome to ${community.name}!`, ctx.now, input.communityId);
  if (user.verification === 'demo' && !hasStarterGrant(draft, input.communityId, input.userId)) {
    grantStarterCredits(draft, input.communityId, input.userId, ctx.now);
    notify(draft, input.userId, 'starter_credits', `You received 2 starter credits in ${community.name}.`, ctx.now, input.communityId);
    return { grantedStarter: true };
  }
  return { grantedStarter: false };
};

/** Leave a community. Not allowed while exchanges there are still open. Existing credits stay recorded. */
export const leaveCommunity: Command<{ userId: Id; communityId: Id }> = (draft, input, ctx) => {
  const m = getMembership(draft, input.communityId, input.userId);
  invariant(m && m.status === 'active', 'NOT_A_MEMBER', 'Not a member of this community.');
  invariant(
    activeExchangesFor(draft as AppData, input.communityId, input.userId).length === 0,
    'ACTIVE_EXCHANGES',
    'Finish or cancel your open exchanges before leaving.',
  );
  const { reserved } = getBalance(draft, input.communityId, input.userId);
  invariant(reserved === 0, 'ACTIVE_EXCHANGES', 'You still have reserved credits here.');
  m.status = 'left';
  m.leftAt = ctx.now;
  if (draft.activeCommunityId === input.communityId && draft.currentUserId === input.userId) {
    const fallback = Object.values(draft.memberships).find((x) => x.userId === input.userId && x.status === 'active');
    if (fallback) draft.activeCommunityId = fallback.communityId;
  }
};

export const setActiveCommunity: Command<{ communityId: Id }> = (draft, input) => {
  requireEntity(draft.communities[input.communityId], 'Community', input.communityId);
  const m = getMembership(draft, input.communityId, draft.currentUserId);
  invariant(m?.status === 'active', 'NOT_A_MEMBER', 'Join this community to make it active.');
  draft.activeCommunityId = input.communityId;
};

export function communitiesOf(data: AppData, userId: Id) {
  return Object.values(data.memberships)
    .filter((m) => m.userId === userId && m.status === 'active')
    .map((m) => data.communities[m.communityId]!)
    .filter(Boolean);
}

export function membersOf(data: AppData, communityId: Id) {
  return Object.values(data.memberships)
    .filter((m) => m.communityId === communityId && m.status === 'active')
    .map((m) => data.users[m.userId]!)
    .filter(Boolean);
}
