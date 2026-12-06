/**
 * PHASE 1 DESIGN PREVIEW CONTENT — static, fictional, presentation-only.
 * Exists so the visual foundation can be reviewed before the domain model and seed exist.
 * Replaced by `src/data/seed` + the store in Phase 2/3. Do not build features on top of this file.
 */
import type { ExchangePref } from '@/features/posts/PostCard';

export type PreviewCommunity = { id: string; name: string; area: string; members: number; icon: 'book-open' | 'monitor' | 'home' | 'map' | 'feather' };

export const previewCommunities: PreviewCommunity[] = [
  { id: 'north-campus', name: 'North Campus Neighbors', area: 'North Campus · Plymouth Rd', members: 312, icon: 'map' },
  { id: 'umsi', name: 'UMSI Students', area: 'North Quad area', members: 486, icon: 'monitor' },
  { id: 'umich', name: 'University of Michigan', area: 'Central & North Campus', members: 1240, icon: 'book-open' },
  { id: 'maple-court', name: 'Maple Court Apartments', area: 'Off Plymouth Rd', members: 84, icon: 'home' },
  { id: 'allen-creek', name: 'Allen Creek Growers', area: 'West side', members: 57, icon: 'feather' },
];

export type PreviewPost = {
  id: string;
  kind: 'offer' | 'request';
  author: string;
  title: string;
  body: string;
  timeAgo: string;
  availability?: string;
  area: string;
  prefs: ExchangePref[];
  thanks: number;
};

export const previewPosts: PreviewPost[] = [
  {
    id: 'p1',
    kind: 'offer',
    author: 'Sarah Okafor',
    title: 'Extra banana bread 🍌',
    body: 'Made too much banana bread this afternoon. Anyone want a few slices? Still warm!',
    timeAgo: '25 min ago',
    availability: 'Today until 8 pm',
    area: 'Near Pierpont Commons',
    prefs: ['gift', 'swap'],
    thanks: 6,
  },
  {
    id: 'p2',
    kind: 'request',
    author: 'Wei Zhang',
    title: 'Practice spoken English over coffee?',
    body: 'Looking for someone to help me practice spoken English. Happy to teach some Mandarin in return!',
    timeAgo: '1 hr ago',
    availability: 'Weekday evenings',
    area: 'Duderstadt Center',
    prefs: ['swap', 'credits'],
    thanks: 2,
  },
  {
    id: 'p3',
    kind: 'offer',
    author: 'Diego Ramirez',
    title: 'Free this weekend for bike tune-ups',
    body: 'Free this weekend — can help with bike maintenance: brakes, gears, flat tires. Bring your bike by.',
    timeAgo: '3 hr ago',
    availability: 'Sat–Sun, 10 am–4 pm',
    area: 'Bursley Hall bike racks',
    prefs: ['credits', 'open'],
    thanks: 4,
  },
];
