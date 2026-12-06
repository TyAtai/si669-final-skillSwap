import { invariant } from './errors';
import { assertValidAmount } from './money';
import { nextId, requireActiveMember, requireEntity, type Command } from './state';
import { CATEGORIES, type Actor, type AppData, type Category, type ExchangePrefs, type Id, type Millis, type Post, type PostKind } from './types';

export type PostInput = {
  kind: PostKind;
  communityId: Id;
  title: string;
  body: string;
  category: Category;
  area: string;
  prefs: ExchangePrefs;
  availability?: string;
  deadline?: Millis;
  durationMin?: number;
  quantity?: number;
  imageKey?: string;
};

export const POST_LIMITS = { titleMin: 3, titleMax: 80, bodyMax: 600, areaMax: 60, maxDurationMin: 8 * 60, maxQuantity: 99 };

/** Validates and normalizes post fields. Throws `INVALID_POST` with a friendly message. */
export function validatePostInput(input: PostInput, now: Millis): PostInput {
  const title = input.title.trim();
  const body = input.body.trim();
  const area = input.area.trim();
  invariant(
    title.length >= POST_LIMITS.titleMin && title.length <= POST_LIMITS.titleMax,
    'INVALID_POST',
    `Give your post a title (${POST_LIMITS.titleMin}–${POST_LIMITS.titleMax} characters).`,
  );
  invariant(body.length <= POST_LIMITS.bodyMax, 'INVALID_POST', `Keep the description under ${POST_LIMITS.bodyMax} characters.`);
  invariant(area.length > 0 && area.length <= POST_LIMITS.areaMax, 'INVALID_POST', 'Add an approximate meeting area (not a home address).');
  invariant((CATEGORIES as readonly string[]).includes(input.category), 'INVALID_POST', 'Choose a category.');
  if (input.durationMin !== undefined) {
    invariant(
      Number.isInteger(input.durationMin) && input.durationMin > 0 && input.durationMin <= POST_LIMITS.maxDurationMin,
      'INVALID_POST',
      'Estimated time should be between 1 minute and 8 hours.',
    );
  }
  if (input.quantity !== undefined) {
    invariant(
      Number.isInteger(input.quantity) && input.quantity > 0 && input.quantity <= POST_LIMITS.maxQuantity,
      'INVALID_POST',
      'Quantity should be a whole number between 1 and 99.',
    );
  }
  if (input.deadline !== undefined) invariant(input.deadline > now, 'INVALID_POST', 'The deadline should be in the future.');
  const p = input.prefs;
  invariant(p.gift || p.swap.enabled || p.credits.enabled || p.open, 'INVALID_POST', 'Pick at least one way to exchange.');
  if (p.credits.enabled && p.credits.suggested !== undefined) assertValidAmount(p.credits.suggested);
  return { ...input, title, body, area };
}

export const createPost: Command<{ actor: Actor; post: PostInput }, Id> = (draft, input, ctx) => {
  requireActiveMember(draft, input.post.communityId, input.actor.userId);
  const v = validatePostInput(input.post, ctx.now);
  const id = nextId(draft, 'post');
  draft.posts[id] = {
    id,
    authorId: input.actor.userId,
    status: 'open',
    createdAt: ctx.now,
    updatedAt: ctx.now,
    savedBy: [],
    thanksBy: [],
    ...v,
  };
  return id;
};

/** Edits never touch existing agreements: exchanges keep their own frozen terms snapshot. */
export const editPost: Command<{ actor: Actor; postId: Id; changes: Partial<Omit<PostInput, 'communityId' | 'kind'>> }> = (draft, input, ctx) => {
  const post = requireEntity(draft.posts[input.postId], 'Post', input.postId);
  invariant(post.authorId === input.actor.userId, 'FORBIDDEN', 'Only the author can edit this post.');
  invariant(post.status === 'open', 'POST_NOT_OPEN', 'Closed or withdrawn posts cannot be edited.');
  const merged = validatePostInput({ ...(post as Post), ...input.changes, kind: post.kind, communityId: post.communityId }, ctx.now);
  Object.assign(post, merged, { updatedAt: ctx.now });
};

function setStatus(status: 'closed' | 'withdrawn'): Command<{ actor: Actor; postId: Id }> {
  return (draft, input, ctx) => {
    const post = requireEntity(draft.posts[input.postId], 'Post', input.postId);
    invariant(post.authorId === input.actor.userId, 'FORBIDDEN', 'Only the author can change this post.');
    invariant(post.status === 'open', 'POST_NOT_OPEN', 'This post is no longer open.');
    post.status = status;
    post.updatedAt = ctx.now;
  };
}
/** Fulfilled — stays in history. */
export const closePost = setStatus('closed');
/** Taken down by the author — stays in history. */
export const withdrawPost = setStatus('withdrawn');

export const toggleSavePost: Command<{ userId: Id; postId: Id }, boolean> = (draft, input) => {
  const post = requireEntity(draft.posts[input.postId], 'Post', input.postId);
  const i = post.savedBy.indexOf(input.userId);
  if (i >= 0) {
    post.savedBy.splice(i, 1);
    return false;
  }
  post.savedBy.push(input.userId);
  return true;
};

/** Lightweight appreciation; one thanks per member per post. */
export const thankPost: Command<{ userId: Id; postId: Id }> = (draft, input) => {
  const post = requireEntity(draft.posts[input.postId], 'Post', input.postId);
  invariant(post.authorId !== input.userId, 'FORBIDDEN', 'You cannot thank your own post.');
  invariant(!post.thanksBy.includes(input.userId), 'ALREADY_DONE', 'You already thanked this neighbor.');
  post.thanksBy.push(input.userId);
};

/** Open posts in a community, newest first, excluding posts by members the viewer blocked. */
export function feedFor(data: AppData, communityId: Id, viewerId: Id): Post[] {
  const blocked = new Set(data.users[viewerId]?.blockedUserIds ?? []);
  return Object.values(data.posts)
    .filter((p) => p.communityId === communityId && p.status === 'open' && !blocked.has(p.authorId))
    .sort((a, b) => b.createdAt - a.createdAt);
}
