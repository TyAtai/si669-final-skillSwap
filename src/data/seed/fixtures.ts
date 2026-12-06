/**
 * Fictional demo community. Names, people, and stories are invented; meeting areas are public campus
 * landmarks used only as approximate locations. Images are referenced by key (see assets/images).
 */
import type { Availability, Category, Community, ExchangePrefs, ImpactBaseline, PostKind, User } from '@/domain/types';

export const DEMO_USER_ID = 'u_jordan';
export const DEMO_COMMUNITY_ID = 'c_north';

export const COMMUNITIES: Community[] = [
  {
    id: 'c_north',
    name: 'North Campus Neighbors',
    coverKey: 'north',
    description: 'Neighbors around North Campus sharing rides, meals, skills, and a helping hand.',
    area: 'North Campus · Plymouth Rd',
    displayMemberCount: 312,
    icon: 'map',
  },
  {
    id: 'c_umsi',
    name: 'UMSI Students',
    coverKey: 'umsi',
    description: 'School of Information students trading study help, portfolio reviews, and late-night snacks.',
    area: 'North Quad area',
    displayMemberCount: 486,
    icon: 'monitor',
  },
  {
    id: 'c_umich',
    name: 'University of Michigan',
    coverKey: 'umich',
    description: 'The campus-wide circle: lessons, rides, and skills from every corner of the university.',
    area: 'Central & North Campus',
    displayMemberCount: 1240,
    icon: 'book-open',
  },
  {
    id: 'c_maple',
    name: 'Maple Court Apartments',
    coverKey: 'maple',
    description: 'Residents helping residents — pet sitting, borrowed tools, and shared dinners.',
    area: 'Off Plymouth Rd',
    displayMemberCount: 84,
    icon: 'home',
  },
  {
    id: 'c_garden',
    name: 'Allen Creek Growers',
    coverKey: 'garden',
    description: 'A community garden collective swapping seedlings, harvests, and know-how.',
    area: 'West side',
    displayMemberCount: 57,
    icon: 'feather',
  },
];

type UserSeed = Omit<User, 'blockedUserIds' | 'joinedAt'> & { communities: string[] };

const u = (
  id: string,
  name: string,
  intro: string,
  area: string,
  skills: Category[],
  needs: Category[],
  availability: Availability[],
  communities: string[],
  verification: User['verification'] = 'demo',
): UserSeed => ({ id, name, avatarKey: id.slice(2), intro, area, skills, needs, availability, communities, verification });

export const USERS: UserSeed[] = [
  u('u_jordan', 'Jordan Lee', 'UMSI master’s student. Happy to fix laptops and take portraits. Learning to bake and to keep a bike alive.', 'North Campus', ['tech-help', 'photography'], ['bike-repair', 'baking', 'music'], ['weekday-evenings', 'weekends'], ['c_north', 'c_umsi', 'c_umich']),
  u('u_sarah', 'Sarah Okafor', 'Nurse and weekend baker. My oven makes more than I can eat.', 'Near Pierpont Commons', ['baking', 'gardening'], ['tech-help'], ['weekday-afternoons', 'weekends'], ['c_north', 'c_maple']),
  u('u_daniel', 'Daniel Ortiz', 'Mechanical engineering PhD. I fix bikes to procrastinate.', 'Bursley Hall area', ['bike-repair', 'home-repair'], ['moving-help', 'gardening'], ['weekends'], ['c_north', 'c_umich']),
  u('u_priya', 'Priya Nair', 'Applying to grad school. I cook a mean dal and love sharing it.', 'Northwood', ['cooking'], ['photography', 'career'], ['weekday-evenings'], ['c_north', 'c_umsi']),
  u('u_wei', 'Wei Zhang', 'Visiting scholar from Shanghai. Mandarin tutor, English learner.', 'Duderstadt Center', ['language'], ['language'], ['weekday-evenings'], ['c_north', 'c_umsi']),
  u('u_amara', 'Amara Lewis', 'I drive to Meijer every Sunday — there’s usually an empty seat.', 'Northwood', ['rides'], ['baking', 'tutoring'], ['weekends'], ['c_north']),
  u('u_marcus', 'Marcus Johnson', 'Strong arms, borrowed truck. Will help you move.', 'Plymouth Rd', ['moving-help'], ['tech-help', 'tutoring'], ['weekends', 'weekday-evenings'], ['c_north']),
  u('u_tom', 'Tom Becker', 'Just moved in! Building IKEA furniture with the wrong tools.', 'Northwood', ['music'], ['tools', 'home-repair'], ['weekday-evenings'], ['c_north'], 'none'),
  u('u_elena', 'Elena Rossi', 'UX researcher. Italian lessons in exchange for résumé feedback?', 'North Quad', ['language', 'career'], ['career'], ['weekday-afternoons'], ['c_umsi']),
  u('u_grace', 'Grace Liu', 'Product designer. I review portfolios with honest, kind feedback.', 'North Quad', ['career', 'photography'], ['cooking'], ['weekday-evenings'], ['c_umsi', 'c_umich']),
  u('u_kofi', 'Kofi Mensah', 'Music school senior. Guitar lessons for beginners.', 'Central Campus', ['music'], ['bike-repair'], ['weekday-afternoons'], ['c_umich']),
  u('u_hannah', 'Hannah Schultz', 'Dog person. I walk pups around Maple Court every morning.', 'Maple Court', ['pet-care'], ['tech-help'], ['weekday-mornings'], ['c_maple']),
  u('u_rohan', 'Rohan Mehta', 'Home cook and balcony gardener.', 'Maple Court', ['cooking', 'gardening'], ['pet-care'], ['weekends'], ['c_maple', 'c_garden']),
  u('u_lena', 'Lena Park', 'Garden plot #14. Too many tomato seedlings, every single spring.', 'Allen Creek garden', ['gardening'], ['tools'], ['weekends'], ['c_garden']),
];

export type PostSeed = {
  id: string;
  kind: PostKind;
  authorId: string;
  communityId: string;
  title: string;
  body: string;
  category: Category;
  area: string;
  availability?: string;
  durationMin?: number;
  quantity?: number;
  imageKey?: string;
  prefs: ExchangePrefs;
  minutesAgo: number;
  thanksBy?: string[];
};

const prefs = (p: Partial<{ gift: boolean; swap: string | true; credits: number | true; open: boolean }>): ExchangePrefs => ({
  gift: p.gift ?? false,
  swap: p.swap ? { enabled: true, wants: typeof p.swap === 'string' ? p.swap : undefined } : { enabled: false },
  credits: p.credits ? { enabled: true, suggested: typeof p.credits === 'number' ? p.credits : undefined } : { enabled: false },
  open: p.open ?? false,
});

/** Open posts visible in the demo. Golden-path posts have stable ids. */
export const OPEN_POSTS: PostSeed[] = [
  {
    id: 'post_sarah_bread', kind: 'offer', authorId: 'u_sarah', communityId: 'c_north',
    title: 'Extra banana bread 🍌',
    body: 'Made too much banana bread this afternoon from bananas that were about to go. Anyone want a few slices? Still warm!',
    category: 'baking', area: 'Near Pierpont Commons', availability: 'Today until 8 pm', quantity: 4, imageKey: 'banana-bread',
    prefs: prefs({ gift: true, swap: 'Honestly, help with my slow laptop would be amazing' }), minutesAgo: 25, thanksBy: ['u_amara', 'u_wei', 'u_marcus'],
  },
  {
    id: 'post_sarah_laptop', kind: 'request', authorId: 'u_sarah', communityId: 'c_north',
    title: 'Laptop is crawling — anyone good with computers?',
    body: 'My laptop takes forever to start and the fan is always loud. Would love someone to take a look for half an hour or so.',
    category: 'tech-help', area: 'Near Pierpont Commons', availability: 'This week, evenings', durationMin: 45,
    prefs: prefs({ swap: 'Baked goods, always', credits: true }), minutesAgo: 90,
  },
  {
    id: 'post_daniel_bikes', kind: 'offer', authorId: 'u_daniel', communityId: 'c_north',
    title: 'Free this weekend for bike tune-ups',
    body: 'Free this weekend — can help with bike maintenance: brakes, gears, flats, chain cleaning. Bring your bike by the racks.',
    category: 'bike-repair', area: 'Bursley Hall bike racks', availability: 'Sat–Sun, 10 am–4 pm', durationMin: 60, imageKey: 'bike-repair',
    prefs: prefs({ credits: 100, open: true }), minutesAgo: 180, thanksBy: ['u_wei'],
  },
  {
    id: 'post_daniel_couch', kind: 'request', authorId: 'u_daniel', communityId: 'c_north',
    title: 'Help moving a couch on Saturday?',
    body: 'Need one more pair of hands to carry a couch up two flights. 20 minutes, tops. Pizza included.',
    category: 'moving-help', area: 'Bursley Hall area', availability: 'Saturday morning', durationMin: 30,
    prefs: prefs({ swap: 'Bike tune-up', credits: true }), minutesAgo: 240,
  },
  {
    id: 'post_priya_portraits', kind: 'request', authorId: 'u_priya', communityId: 'c_north',
    title: 'Portrait photos for my grad school application',
    body: 'Looking for someone with a decent camera to take a few headshots outdoors. Golden hour would be lovely!',
    category: 'photography', area: 'North Campus Diag', availability: 'Weekday evenings', durationMin: 60,
    prefs: prefs({ credits: 100, open: true }), minutesAgo: 300,
  },
  {
    id: 'post_wei_english', kind: 'request', authorId: 'u_wei', communityId: 'c_north',
    title: 'Practice spoken English over coffee?',
    body: 'Looking for someone to help me practice spoken English. Happy to teach some Mandarin in return!',
    category: 'language', area: 'Duderstadt Center', availability: 'Weekday evenings', durationMin: 60,
    prefs: prefs({ swap: 'Mandarin conversation practice', credits: true }), minutesAgo: 60,
  },
  {
    id: 'post_amara_ride', kind: 'offer', authorId: 'u_amara', communityId: 'c_north',
    title: 'Room for one on my Meijer run',
    body: 'I’m heading to the grocery store later and have room for one more person. Leaving from Northwood around 5.',
    category: 'rides', area: 'Northwood Community Center', availability: 'Today, 5 pm',
    prefs: prefs({ gift: true }), minutesAgo: 45,
  },
  {
    id: 'post_tom_screwdriver', kind: 'request', authorId: 'u_tom', communityId: 'c_north',
    title: 'Borrow a screwdriver for an hour?',
    body: 'Does anyone have a Phillips screwdriver I could borrow for an hour? My bookshelf is half-built.',
    category: 'tools', area: 'Northwood', availability: 'Tonight',
    prefs: prefs({ open: true }), minutesAgo: 15,
  },
  {
    id: 'post_jordan_techhelp', kind: 'offer', authorId: 'u_jordan', communityId: 'c_north',
    title: 'Free after class: basic computer help',
    body: 'I have some free time after class most days. Happy to help with slow laptops, printers, Wi-Fi, or backups.',
    category: 'tech-help', area: 'Pierpont Commons', availability: 'Weekdays after 4 pm', durationMin: 45,
    prefs: prefs({ swap: true, credits: true, open: true }), minutesAgo: 1440,
  },
  {
    id: 'post_jordan_photos', kind: 'offer', authorId: 'u_jordan', communityId: 'c_north',
    title: 'Portrait photos for LinkedIn or applications',
    body: 'I have a camera and love golden-hour portraits. 45–60 minutes outdoors, edited photos within a few days.',
    category: 'photography', area: 'North Campus Diag', availability: 'Weekday evenings', durationMin: 60,
    prefs: prefs({ swap: true, credits: 100 }), minutesAgo: 2880,
  },
  {
    id: 'post_grace_portfolio', kind: 'offer', authorId: 'u_grace', communityId: 'c_umsi',
    title: 'Portfolio reviews before career fair',
    body: 'Thirty minutes of honest, kind feedback on your UX portfolio. Bring a laptop.',
    category: 'career', area: 'North Quad lounge', availability: 'Thursdays', durationMin: 30,
    prefs: prefs({ swap: 'Home-cooked food!', credits: 50 }), minutesAgo: 600,
  },
  {
    id: 'post_elena_italian', kind: 'offer', authorId: 'u_elena', communityId: 'c_umsi',
    title: 'Italian conversation hour',
    body: 'Beginner-friendly Italian practice over espresso. Would love résumé feedback in return.',
    category: 'language', area: 'North Quad café', availability: 'Tue/Thu afternoons', durationMin: 60,
    prefs: prefs({ swap: 'Résumé feedback' }), minutesAgo: 1200,
  },
  {
    id: 'post_kofi_guitar', kind: 'offer', authorId: 'u_kofi', communityId: 'c_umich',
    title: 'Beginner guitar lessons',
    body: 'Never played? Perfect. I’ll get you through your first three chords.',
    category: 'music', area: 'Earl V. Moore Building lobby', availability: 'Weekday afternoons', durationMin: 45,
    prefs: prefs({ swap: 'Bike help', credits: true }), minutesAgo: 900,
  },
  {
    id: 'post_hannah_walks', kind: 'offer', authorId: 'u_hannah', communityId: 'c_maple',
    title: 'Morning dog walks',
    body: 'Already out with my beagle every morning — happy to bring your pup along.',
    category: 'pet-care', area: 'Maple Court courtyard', availability: 'Weekday mornings', durationMin: 30,
    prefs: prefs({ swap: 'Laptop help', credits: true }), minutesAgo: 500,
  },
  {
    id: 'post_lena_seedlings', kind: 'offer', authorId: 'u_lena', communityId: 'c_garden',
    title: 'Tomato seedlings looking for homes',
    body: 'Too many seedlings again! Cherry and heirloom varieties. Take a few.',
    category: 'gardening', area: 'Allen Creek garden gate', availability: 'Weekends', quantity: 12,
    prefs: prefs({ gift: true }), minutesAgo: 700,
  },
];

const H = 60;
/** Fictional pre-demo history per community. Pairs reference modeled members and are deduped with new exchanges. */
export const BASELINES: ImpactBaseline[] = [
  {
    communityId: 'c_north', exchanges: 136, minutesShared: 186 * H, surplusItems: 58,
    byMethod: { swap: 64, credit: 45, gift: 27 },
    connectionPairs: ['u_amara|u_sarah', 'u_daniel|u_marcus', 'u_priya|u_wei', 'u_amara|u_priya'],
    anonymousConnections: 81, anonymousActiveParticipants: 38,
  },
  {
    communityId: 'c_umsi', exchanges: 204, minutesShared: 251 * H, surplusItems: 31,
    byMethod: { swap: 102, credit: 71, gift: 31 },
    connectionPairs: ['u_elena|u_grace'], anonymousConnections: 133, anonymousActiveParticipants: 64,
  },
  {
    communityId: 'c_umich', exchanges: 512, minutesShared: 640 * H, surplusItems: 120,
    byMethod: { swap: 240, credit: 181, gift: 91 },
    connectionPairs: [], anonymousConnections: 377, anonymousActiveParticipants: 152,
  },
  {
    communityId: 'c_maple', exchanges: 41, minutesShared: 38 * H, surplusItems: 29,
    byMethod: { swap: 17, credit: 9, gift: 15 },
    connectionPairs: ['u_hannah|u_sarah'], anonymousConnections: 26, anonymousActiveParticipants: 12,
  },
  {
    communityId: 'c_garden', exchanges: 33, minutesShared: 41 * H, surplusItems: 86,
    byMethod: { swap: 9, credit: 4, gift: 20 },
    connectionPairs: [], anonymousConnections: 21, anonymousActiveParticipants: 15,
  },
];
