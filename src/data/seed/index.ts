/**
 * Deterministic demo seed. `buildSeed(now)` always yields the same ids and the same relative timeline.
 *
 * Base entities (users, communities, memberships, open posts) are constructed directly with stable ids.
 * All historical activity — starter grants, past exchanges, credit movements, messages — is produced by
 * running the real domain commands with past timestamps, so seeded balances always agree with the ledger.
 */
import { produce } from 'immer';

import { sendMessage } from '@/domain/activity';
import { grantStarterCredits } from '@/domain/ledger';
import { acceptProposal, proposeExchange } from '@/domain/proposals';
import { cancelExchange, confirmCompletion, leaveAppreciation } from '@/domain/exchanges';
import { closePost } from '@/domain/posts';
import { membershipId, runCommand, type Command } from '@/domain/state';
import { SCHEMA_VERSION, type Actor, type AppData, type Category, type Id, type Millis, type Obligation, type Post, type Terms } from '@/domain/types';

import { BASELINES, COMMUNITIES, DEMO_COMMUNITY_ID, DEMO_USER_ID, OPEN_POSTS, USERS } from './fixtures';

const MIN = 60_000;
const DAY = 24 * 60 * MIN;

function run<I, O>(data: AppData, cmd: Command<I, O>, input: I, at: Millis): { data: AppData; value: O } {
  const { state, result } = runCommand(data, cmd, input, { now: at });
  if (!result.ok) throw new Error(`Seed command failed: ${result.error.code} ${result.error.message}`);
  return { data: state, value: result.value };
}

const actor = (userId: Id): Actor => ({ userId, simulated: false });

function baseData(now: Millis): AppData {
  const data: AppData = {
    schemaVersion: SCHEMA_VERSION,
    seq: 1000,
    seededAt: now,
    currentUserId: DEMO_USER_ID,
    activeCommunityId: DEMO_COMMUNITY_ID,
    users: {},
    communities: {},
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
  for (const c of COMMUNITIES) data.communities[c.id] = c;
  for (const b of BASELINES) data.impactBaselines[b.communityId] = b;
  USERS.forEach(({ communities, ...user }, i) => {
    const joinedAt = now - (120 - i * 5) * DAY;
    data.users[user.id] = { ...user, blockedUserIds: [], joinedAt };
    for (const communityId of communities) {
      const id = membershipId(communityId, user.id);
      data.memberships[id] = {
        id,
        communityId,
        userId: user.id,
        role: user.id === 'u_amara' && communityId === 'c_north' ? 'organizer' : 'member',
        status: 'active',
        joinedAt,
      };
    }
  });
  return data;
}

function grantAllStarters(data: AppData): AppData {
  return produce(data, (draft) => {
    const memberships = Object.values(draft.memberships).sort((a, b) => a.id.localeCompare(b.id));
    for (const m of memberships) {
      if (draft.users[m.userId]?.verification === 'demo') grantStarterCredits(draft, m.communityId, m.userId, m.joinedAt);
    }
  });
}

function addPost(data: AppData, p: Omit<Post, 'status' | 'updatedAt' | 'savedBy' | 'thanksBy'> & { thanksBy?: Id[] }): AppData {
  return produce(data, (draft) => {
    draft.posts[p.id] = { savedBy: [], ...p, thanksBy: p.thanksBy ?? [], status: 'open', updatedAt: p.createdAt };
  });
}

const svc = (fromUserId: Id, description: string, durationMin: number): Obligation => ({ fromUserId, kind: 'service', description, durationMin });
const goods = (fromUserId: Id, description: string, quantity: number, postId?: Id): Obligation => ({ fromUserId, kind: 'goods', description, quantity, postId });
const pay = (fromUserId: Id, amount: number): Obligation => ({ fromUserId, kind: 'credits', description: 'Community credits', amount });
const terms = (method: Terms['method'], obligations: Obligation[], area: string, when = 'Agreed in chat'): Terms => ({ method, obligations, meeting: { when, area } });

type History = {
  post: { id: Id; kind: Post['kind']; authorId: Id; communityId: Id; title: string; category: Category; area: string; durationMin?: number; quantity?: number };
  proposer: Id;
  terms: Terms;
  daysAgo: number;
  outcome: 'completed' | 'cancelled';
  thanks?: { from: Id; note: string };
};

/** Past exchanges. Times are relative to `now`; ids are allocated deterministically in this order. */
const HISTORY: History[] = [
  {
    post: { id: 'post_hist_marcus_printer', kind: 'request', authorId: 'u_marcus', communityId: 'c_north', title: 'Printer won’t talk to my laptop', category: 'tech-help', area: 'Plymouth Rd', durationMin: 60 },
    proposer: 'u_jordan', daysAgo: 20, outcome: 'completed',
    terms: terms('credit', [svc('u_jordan', 'Get the printer working over Wi-Fi', 60), pay('u_marcus', 100)], 'Marcus’s building lobby'),
    thanks: { from: 'u_marcus', note: 'Jordan had my printer working in twenty minutes and showed me how to fix it myself. Legend.' },
  },
  {
    post: { id: 'post_hist_daniel_wei_bike', kind: 'offer', authorId: 'u_daniel', communityId: 'c_north', title: 'Flat tire fixes', category: 'bike-repair', area: 'Bursley Hall bike racks', durationMin: 45 },
    proposer: 'u_wei', daysAgo: 12, outcome: 'completed',
    terms: terms('credit', [svc('u_daniel', 'Fix rear flat and adjust brakes', 45), pay('u_wei', 100)], 'Bursley Hall bike racks'),
  },
  {
    post: { id: 'post_hist_amara_ride', kind: 'offer', authorId: 'u_amara', communityId: 'c_north', title: 'Ride to IKEA Canton', category: 'rides', area: 'Northwood' },
    proposer: 'u_tom', daysAgo: 10, outcome: 'completed',
    terms: terms('gift', [svc('u_amara', 'Ride to IKEA and back', 90)], 'Northwood Community Center'),
  },
  {
    post: { id: 'post_hist_sarah_muffins', kind: 'offer', authorId: 'u_sarah', communityId: 'c_north', title: 'Blueberry muffins for a ride?', category: 'baking', area: 'Near Pierpont Commons', quantity: 6 },
    proposer: 'u_amara', daysAgo: 6, outcome: 'completed',
    terms: terms('swap', [goods('u_sarah', 'Half a dozen blueberry muffins', 6, 'post_hist_sarah_muffins'), svc('u_amara', 'Ride to the farmers market', 30)], 'Pierpont Commons'),
  },
  {
    post: { id: 'post_hist_marcus_move', kind: 'offer', authorId: 'u_marcus', communityId: 'c_north', title: 'Truck + muscles for small moves', category: 'moving-help', area: 'Plymouth Rd', durationMin: 60 },
    proposer: 'u_wei', daysAgo: 9, outcome: 'cancelled',
    terms: terms('credit', [svc('u_marcus', 'Move a desk across campus', 60), pay('u_wei', 50)], 'Northwood'),
  },
  {
    post: { id: 'post_hist_grace_review', kind: 'offer', authorId: 'u_grace', communityId: 'c_umsi', title: 'Portfolio feedback sessions', category: 'career', area: 'North Quad lounge', durationMin: 30 },
    proposer: 'u_jordan', daysAgo: 15, outcome: 'completed',
    terms: terms('credit', [svc('u_grace', 'Portfolio review before career fair', 30), pay('u_jordan', 50)], 'North Quad lounge'),
  },
  {
    post: { id: 'post_hist_elena_italian', kind: 'offer', authorId: 'u_elena', communityId: 'c_umsi', title: 'Italian for Mandarin?', category: 'language', area: 'North Quad café', durationMin: 60 },
    proposer: 'u_wei', daysAgo: 25, outcome: 'completed',
    terms: terms('swap', [svc('u_elena', 'Italian conversation hour', 60), svc('u_wei', 'Mandarin conversation hour', 60)], 'North Quad café'),
  },
  {
    post: { id: 'post_hist_kofi_recital', kind: 'request', authorId: 'u_kofi', communityId: 'c_umich', title: 'Photos of my senior recital', category: 'photography', area: 'Hill Auditorium', durationMin: 90 },
    proposer: 'u_jordan', daysAgo: 40, outcome: 'completed',
    terms: terms('swap', [svc('u_jordan', 'Recital photos', 90), svc('u_kofi', 'Two beginner guitar lessons', 90)], 'Hill Auditorium'),
  },
  {
    post: { id: 'post_hist_hannah_walks', kind: 'offer', authorId: 'u_hannah', communityId: 'c_maple', title: 'Dog walking while you travel', category: 'pet-care', area: 'Maple Court courtyard', durationMin: 120 },
    proposer: 'u_rohan', daysAgo: 8, outcome: 'completed',
    terms: terms('credit', [svc('u_hannah', 'Four morning walks for Biscuit', 120), pay('u_rohan', 150)], 'Maple Court courtyard'),
  },
  {
    post: { id: 'post_hist_lena_seedlings', kind: 'offer', authorId: 'u_lena', communityId: 'c_garden', title: 'Pepper seedlings', category: 'gardening', area: 'Allen Creek garden gate', quantity: 10 },
    proposer: 'u_rohan', daysAgo: 18, outcome: 'completed',
    terms: terms('gift', [goods('u_lena', 'Three pepper seedlings', 3, 'post_hist_lena_seedlings')], 'Allen Creek garden gate'),
  },
];

function playHistory(data: AppData, now: Millis): AppData {
  let d = data;
  const ordered = [...HISTORY].sort((a, b) => b.daysAgo - a.daysAgo);
  for (const h of ordered) {
    const t0 = now - h.daysAgo * DAY;
    d = addPost(d, { ...h.post, body: h.post.title, prefs: { gift: h.terms.method === 'gift', swap: { enabled: h.terms.method === 'swap' }, credits: { enabled: h.terms.method === 'credit' }, open: false }, createdAt: t0 - DAY });
    const counterpart = h.post.authorId === h.proposer ? undefined : h.post.authorId;
    const prop = run(d, proposeExchange, { actor: actor(h.proposer), postId: h.post.id, toUserId: counterpart, terms: h.terms }, t0);
    d = prop.data;
    const ex = run(d, acceptProposal, { actor: actor(h.post.authorId), proposalId: prop.value }, t0 + 2 * 60 * MIN);
    d = ex.data;
    if (h.outcome === 'completed') {
      const [a, b] = d.exchanges[ex.value]!.participantIds;
      d = run(d, confirmCompletion, { actor: actor(a), exchangeId: ex.value }, t0 + DAY).data;
      d = run(d, confirmCompletion, { actor: actor(b), exchangeId: ex.value }, t0 + DAY + 30 * MIN).data;
      if (h.thanks) d = run(d, leaveAppreciation, { actor: actor(h.thanks.from), exchangeId: ex.value, note: h.thanks.note }, t0 + DAY + 60 * MIN).data;
    } else {
      d = run(d, cancelExchange, { actor: actor(h.proposer), exchangeId: ex.value, reason: 'Plans changed' }, t0 + 3 * 60 * MIN).data;
    }
    if (d.posts[h.post.id]?.status === 'open') d = run(d, closePost, { actor: actor(h.post.authorId), postId: h.post.id }, t0 + DAY + 2 * 60 * MIN).data;
  }
  return d;
}

export function buildSeed(now: Millis): AppData {
  let d = grantAllStarters(baseData(now));
  d = playHistory(d, now);

  // A friendly follow-up message in Jordan's past conversation with Marcus.
  const marcusConv = Object.values(d.conversations).find((c) => c.postId === 'post_hist_marcus_printer');
  if (marcusConv) d = run(d, sendMessage, { actor: actor('u_marcus'), conversationId: marcusConv.id, body: 'Printer still working perfectly. Thanks again, neighbor!' }, now - 18 * DAY).data;

  // Everything historical has been seen.
  d = produce(d, (draft) => {
    for (const n of Object.values(draft.notifications)) n.readAt = n.at;
  });

  for (const p of OPEN_POSTS) {
    const { minutesAgo, ...rest } = p;
    d = addPost(d, { ...rest, createdAt: now - minutesAgo * MIN });
  }

  // Incoming proposal Jordan can accept to earn a credit (Priya asks for portraits on Jordan's offer).
  d = run(
    d,
    proposeExchange,
    {
      actor: actor('u_priya'),
      postId: 'post_jordan_photos',
      terms: terms('credit', [svc('u_jordan', 'Outdoor headshots for grad applications', 60), pay('u_priya', 100)], 'North Campus Diag', 'Thursday around 6 pm'),
    },
    now - 40 * MIN,
  ).data;
  return d;
}

export { DEMO_COMMUNITY_ID, DEMO_USER_ID };
