import { useMemo } from 'react';

import type { Profile } from '@/domain/types';

import { useAppStore } from './appStore';
import { opportunities, recommendationsFor, reputations } from './derive';

export const useData = () => useAppStore((s) => s.data);

export function useMe(): Profile {
  return useAppStore((s) => s.data.profiles[s.data.currentUserId]!);
}

export function useProfile(id: string | undefined): Profile | undefined {
  return useAppStore((s) => (id ? s.data.profiles[id] : undefined));
}

export function useRecommendations(requestId: string | undefined) {
  const data = useData();
  return useMemo(() => (requestId ? recommendationsFor(data, requestId) : null), [data, requestId]);
}

export function useOpportunities() {
  const data = useData();
  return useMemo(() => opportunities(data), [data]);
}

export function useReputations() {
  const data = useData();
  return useMemo(() => reputations(data), [data]);
}

export function useMyRequests() {
  const data = useData();
  return useMemo(
    () =>
      Object.values(data.requests)
        .filter((r) => r.ownerId === data.currentUserId && r.status !== 'closed')
        .sort((a, b) => b.createdAt - a.createdAt),
    [data],
  );
}

export function useConversations() {
  const data = useData();
  return useMemo(() => {
    return Object.values(data.conversations)
      .map((c) => {
        const msgs = data.messages.filter((m) => m.conversationId === c.id);
        const last = msgs[msgs.length - 1];
        const unread = msgs.filter((m) => m.at > c.lastReadAt && m.from !== data.currentUserId).length;
        return { conversation: c, partner: data.profiles[c.partnerId]!, last, unread };
      })
      .sort((a, b) => (b.last?.at ?? b.conversation.updatedAt) - (a.last?.at ?? a.conversation.updatedAt));
  }, [data]);
}

export function useUnreadCount() {
  return useConversations().reduce((n, c) => n + c.unread, 0);
}

export function useSwaps() {
  const data = useData();
  return useMemo(() => Object.values(data.swaps).sort((a, b) => b.updatedAt - a.updatedAt), [data]);
}
