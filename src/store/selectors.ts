/**
 * Read-side hooks. Each selects the single `data` snapshot and derives with `useMemo`, so selectors never
 * return fresh objects to Zustand (which would re-render forever) and every view reads the same source of truth.
 */
import { useMemo } from 'react';

import { communitiesOf, membersOf } from '@/domain/communities';
import { deriveImpact } from '@/domain/impact';
import { getBalance } from '@/domain/ledger';
import { feedFor } from '@/domain/posts';
import { unreadCount } from '@/domain/activity';
import type { AppData, Id } from '@/domain/types';
import { useNow } from '@/utils/useNow';

import { useAppStore } from './appStore';

/** Current app data. Only call below the hydration gate in the root layout, where it is never null. */
export function useAppData(): AppData {
  const data = useAppStore((s) => s.data);
  if (!data) throw new Error('useAppData used before hydration finished');
  return data;
}

export function useSession() {
  const data = useAppData();
  return useMemo(() => {
    const me = data.users[data.currentUserId]!;
    const community = data.communities[data.activeCommunityId]!;
    return { me, community, myCommunities: communitiesOf(data, me.id) };
  }, [data]);
}

export function useWallet(communityId?: Id) {
  const data = useAppData();
  const id = communityId ?? data.activeCommunityId;
  return useMemo(() => getBalance(data, id, data.currentUserId), [data, id]);
}

export function useFeed() {
  const data = useAppData();
  return useMemo(() => feedFor(data, data.activeCommunityId, data.currentUserId), [data]);
}

export function useImpact(communityId?: Id) {
  const data = useAppData();
  const id = communityId ?? data.activeCommunityId;
  const now = useNow();
  return useMemo(() => deriveImpact(data, id, now), [data, id, now]);
}

export function useMembers(communityId?: Id) {
  const data = useAppData();
  const id = communityId ?? data.activeCommunityId;
  return useMemo(() => membersOf(data, id), [data, id]);
}

export function useUnreadCount() {
  const data = useAppData();
  return useMemo(() => unreadCount(data, data.currentUserId), [data]);
}
