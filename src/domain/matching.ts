/**
 * Rule-based, deterministic matching (not AI). Within one community, a directed edge A→B exists when A can
 * help B: A has an open offer in a category B needs, B has an open request in a category A can offer, or one of
 * A’s profile skills is one of B’s listed needs.
 *
 * - Reciprocal match: a 2-cycle (other→viewer and viewer→other) → suggest a direct swap.
 * - Credit match: other→viewer without a return edge → suggest using credits (if the viewer can afford it).
 * - Earn match: viewer→other only, via the other's open request → the viewer could help and earn credits.
 * Circular 3–4 member exchanges are a planned stretch feature.
 */
import { getBalance } from './ledger';
import { MINOR_PER_CREDIT } from './money';
import { feedFor } from './posts';
import { isActiveMember } from './state';
import type { AppData, Category, Id, Minor, Post } from './types';

export type Match =
  | { kind: 'reciprocal'; otherId: Id; theirPost: Post; yourContribution: { category: Category; post?: Post }; reason: string }
  | { kind: 'credit'; otherId: Id; theirPost: Post; suggested: Minor; affordable: boolean; reason: string }
  | { kind: 'earn'; otherId: Id; theirPost: Post; reason: string };

const LABEL: Record<Category, string> = {
  'tech-help': 'computer help',
  language: 'language practice',
  tutoring: 'tutoring',
  'bike-repair': 'bike repair',
  cooking: 'home-cooked food',
  baking: 'baked goods',
  gardening: 'gardening help',
  rides: 'a ride',
  tools: 'tools',
  photography: 'photography',
  'moving-help': 'moving help',
  music: 'music lessons',
  'pet-care': 'pet care',
  'home-repair': 'home repair',
  career: 'career advice',
};
export const categoryLabel = (c: Category) => LABEL[c];

/** What `giver` can provide to `receiver` in a community: categories + the posts that prove it. */
function canHelp(data: AppData, posts: Post[], giverId: Id, receiverId: Id): { category: Category; post?: Post }[] {
  const giver = data.users[giverId];
  const receiver = data.users[receiverId];
  if (!giver || !receiver) return [];
  const out: { category: Category; post?: Post }[] = [];
  for (const p of posts) {
    if (p.authorId === giverId && p.kind === 'offer' && receiver.needs.includes(p.category) && (p.quantity ?? 1) > 0) {
      out.push({ category: p.category, post: p });
    }
    if (p.authorId === receiverId && p.kind === 'request' && giver.skills.includes(p.category)) {
      out.push({ category: p.category, post: p });
    }
  }
  // Profile-level edge: a listed skill that the receiver lists as a need, even without a post.
  for (const c of giver.skills) {
    if (receiver.needs.includes(c) && !out.some((x) => x.category === c)) out.push({ category: c });
  }
  return out;
}

export function findMatches(data: AppData, viewerId: Id, communityId: Id): Match[] {
  if (!isActiveMember(data, communityId, viewerId)) return [];
  const viewer = data.users[viewerId];
  if (!viewer) return [];
  const posts = feedFor(data, communityId, viewerId);
  const blockedByOthers = (id: Id) => data.users[id]?.blockedUserIds.includes(viewerId) ?? false;
  const others = [...new Set(posts.map((p) => p.authorId))]
    .filter((id) => id !== viewerId && isActiveMember(data, communityId, id) && !blockedByOthers(id))
    .sort();
  const { available } = getBalance(data, communityId, viewerId);
  const matches: Match[] = [];

  for (const otherId of others) {
    const other = data.users[otherId]!;
    const first = other.name.split(' ')[0];
    const theyGive = canHelp(data, posts, otherId, viewerId).filter((x) => x.post?.authorId === otherId && x.post.kind === 'offer');
    const youGive = canHelp(data, posts, viewerId, otherId);

    for (const t of theyGive) {
      const theirPost = t.post!;
      if (youGive.length > 0) {
        const y = youGive[0]!;
        matches.push({
          kind: 'reciprocal',
          otherId,
          theirPost,
          yourContribution: y,
          reason: `${first} is offering ${LABEL[t.category]} and is looking for ${LABEL[y.category]} — which you offer. You could swap directly.`,
        });
      } else if (theirPost.prefs.credits.enabled || theirPost.prefs.open) {
        const suggested = theirPost.prefs.credits.suggested ?? MINOR_PER_CREDIT;
        const affordable = available >= suggested;
        const amount = suggested / MINOR_PER_CREDIT;
        matches.push({
          kind: 'credit',
          otherId,
          theirPost,
          suggested,
          affordable,
          reason: affordable
            ? `No direct swap available right now, but you can use ${amount} community credit${amount === 1 ? '' : 's'} for ${LABEL[t.category]}.`
            : `${first} offers ${LABEL[t.category]}. Help a neighbor first to earn the credits for this one.`,
        });
      }
    }
    if (theyGive.length === 0) {
      for (const y of youGive) {
        if (y.post?.kind === 'request' && y.post.authorId === otherId) {
          matches.push({
            kind: 'earn',
            otherId,
            theirPost: y.post,
            reason: `${first} needs ${LABEL[y.category]}, which you offer. Helping out can earn you community credits.`,
          });
        }
      }
    }
  }
  const rank = { reciprocal: 0, credit: 1, earn: 2 } as const;
  return matches.sort((a, b) => rank[a.kind] - rank[b.kind] || b.theirPost.createdAt - a.theirPost.createdAt);
}
