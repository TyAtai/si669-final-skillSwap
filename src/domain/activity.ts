import type { Draft } from 'immer';

import { invariant } from './errors';
import { nextId, requireEntity, type Command } from './state';
import type { Actor, AppData, Conversation, Id, Millis, NotificationType } from './types';

export function notify(
  draft: Draft<AppData>,
  userId: Id,
  type: NotificationType,
  text: string,
  now: Millis,
  refId?: Id,
): Id {
  const id = nextId(draft, 'n');
  draft.notifications[id] = { id, userId, type, text, at: now, refId };
  return id;
}

/** Finds the conversation for this pair about this post, or creates it. */
export function ensureConversation(
  draft: Draft<AppData>,
  args: { communityId: Id; participantIds: [Id, Id]; postId?: Id },
  now: Millis,
): Conversation {
  const [a, b] = args.participantIds;
  const existing = Object.values(draft.conversations).find(
    (c) =>
      c.communityId === args.communityId &&
      c.postId === args.postId &&
      c.participantIds.length === 2 &&
      c.participantIds.includes(a) &&
      c.participantIds.includes(b),
  );
  if (existing) return existing;
  const id = nextId(draft, 'conv');
  draft.conversations[id] = {
    id,
    communityId: args.communityId,
    participantIds: [a, b],
    postId: args.postId,
    createdAt: now,
    updatedAt: now,
  };
  return draft.conversations[id]!;
}

export function postSystemMessage(draft: Draft<AppData>, conversationId: Id, body: string, now: Millis, simulated = false): Id {
  const id = nextId(draft, 'm');
  draft.messages[id] = { id, conversationId, authorId: null, simulated, body, at: now };
  const conv = draft.conversations[conversationId];
  if (conv) conv.updatedAt = now;
  return id;
}

export const sendMessage: Command<{ actor: Actor; conversationId: Id; body: string }, Id> = (draft, input, ctx) => {
  const conv = requireEntity(draft.conversations[input.conversationId], 'Conversation', input.conversationId);
  invariant(conv.participantIds.includes(input.actor.userId), 'NOT_A_PARTICIPANT', 'You are not in this conversation.');
  const body = input.body.trim();
  invariant(body.length > 0 && body.length <= 1000, 'INVALID_POST', 'Messages must be 1–1000 characters.');
  const id = nextId(draft, 'm');
  draft.messages[id] = {
    id,
    conversationId: conv.id,
    authorId: input.actor.userId,
    simulated: input.actor.simulated,
    body,
    at: ctx.now,
  };
  conv.updatedAt = ctx.now;
  const author = draft.users[input.actor.userId];
  for (const other of conv.participantIds) {
    if (other !== input.actor.userId) notify(draft, other, 'message', `${author?.name ?? 'A neighbor'}: ${body.slice(0, 80)}`, ctx.now, conv.id);
  }
  return id;
};

export const markNotificationsRead: Command<{ userId: Id }> = (draft, input, ctx) => {
  for (const n of Object.values(draft.notifications)) {
    if (n.userId === input.userId && n.readAt === undefined) n.readAt = ctx.now;
  }
};

export function unreadCount(data: AppData, userId: Id): number {
  return Object.values(data.notifications).filter((n) => n.userId === userId && n.readAt === undefined).length;
}
