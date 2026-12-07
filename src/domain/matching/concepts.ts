/**
 * Concept taxonomy for the Ann Arbor demonstration data.
 *
 * Each concept has natural-language aliases (matched after stemming, order-insensitive within a small
 * window), an optional set of related concepts with explicit relatedness weights, and context rules that
 * prevent false positives (e.g. "help moving my piano" is moving help, not piano lessons).
 */

export type CategoryId =
  | 'language'
  | 'music'
  | 'programming'
  | 'tech'
  | 'photography'
  | 'academic'
  | 'career'
  | 'cooking'
  | 'fitness'
  | 'design'
  | 'moving'
  | 'bike'
  | 'crafts'
  | 'pets'
  | 'transport';

export const CATEGORY_LABELS: Record<CategoryId, string> = {
  language: 'Languages',
  music: 'Music',
  programming: 'Programming',
  tech: 'Tech help',
  photography: 'Photography',
  academic: 'Academics',
  career: 'Career',
  cooking: 'Cooking',
  fitness: 'Fitness',
  design: 'Design',
  moving: 'Moving & errands',
  bike: 'Bikes',
  crafts: 'Crafts',
  pets: 'Pets',
  transport: 'Rides',
};

export type Concept = {
  id: string;
  label: string;
  /** Phrase used inside explanation sentences ("Emily offers English conversation practice"). */
  phrase?: string;
  category: CategoryId;
  aliases: string[];
  related?: Record<string, number>;
  /** Can reasonably happen over video. */
  remote: boolean;
  /** Drop this concept when any of these concepts is found in the same text. */
  excludeIf?: string[];
};

export const CONCEPTS: Concept[] = [
  // ---------------- Languages ----------------
  {
    id: 'english_conversation',
    phrase: 'English conversation practice',
    label: 'English conversation',
    category: 'language',
    remote: true,
    aliases: [
      'english conversation',
      'conversational english',
      'spoken english',
      'speaking english',
      'speak english',
      'english speaking',
      'english practice',
      'practice english',
      'practice my english',
      'english conversation partner',
      'english chat',
      'chat in english',
      'talk in english',
      'improve my english',
      'english fluency',
      'native english speaker',
    ],
    related: { english_tutoring: 0.8, english_writing: 0.3, spanish_conversation: 0.15, mandarin: 0.15, japanese: 0.15 },
  },
  {
    id: 'english_tutoring',
    phrase: 'English tutoring',
    label: 'English tutoring',
    category: 'language',
    remote: true,
    aliases: ['english tutoring', 'english tutor', 'english lessons', 'english lesson', 'esl', 'english as a second language', 'english grammar', 'ielts', 'toefl'],
    related: { english_writing: 0.5 },
  },
  {
    id: 'english_writing',
    phrase: 'writing feedback',
    label: 'English writing feedback',
    category: 'academic',
    remote: true,
    aliases: ['essay editing', 'essay proofreading', 'proofreading', 'proofread', 'writing feedback', 'academic writing', 'paper editing', 'essay feedback', 'english essay', 'edit my essay', 'cover letter editing'],
    related: { resume_review: 0.4 },
  },
  {
    id: 'spanish_conversation',
    phrase: 'Spanish conversation practice',
    label: 'Spanish conversation',
    category: 'language',
    remote: true,
    aliases: ['spanish conversation', 'conversational spanish', 'spanish practice', 'practice spanish', 'spanish tutoring', 'spanish lessons', 'learn spanish', 'spanish'],
    related: { mandarin: 0.15, japanese: 0.15 },
  },
  {
    id: 'mandarin',
    label: 'Mandarin',
    category: 'language',
    remote: true,
    aliases: ['mandarin', 'mandarin conversation', 'chinese lessons', 'learn chinese', 'chinese conversation', 'chinese'],
    related: { japanese: 0.15 },
  },
  {
    id: 'japanese',
    label: 'Japanese',
    category: 'language',
    remote: true,
    aliases: ['japanese', 'japanese conversation', 'learn japanese', 'japanese lessons'],
  },
  {
    id: 'arabic',
    label: 'Arabic',
    category: 'language',
    remote: true,
    aliases: ['arabic', 'arabic lessons', 'learn arabic'],
  },

  // ---------------- Music ----------------
  {
    id: 'piano',
    phrase: 'piano lessons',
    label: 'Piano lessons',
    category: 'music',
    remote: true,
    aliases: ['piano lessons', 'piano lesson', 'learn piano', 'piano teacher', 'beginner piano', 'piano', 'keyboard lessons', 'play piano', 'piano chords'],
    related: { music_theory: 0.55, guitar: 0.3 },
    excludeIf: ['moving_help'],
  },
  {
    id: 'guitar',
    phrase: 'guitar lessons',
    label: 'Guitar lessons',
    category: 'music',
    remote: true,
    aliases: ['guitar', 'guitar lessons', 'learn guitar', 'acoustic guitar', 'ukulele'],
    related: { music_theory: 0.45 },
  },
  {
    id: 'music_theory',
    label: 'Music theory',
    category: 'music',
    remote: true,
    aliases: ['music theory', 'ear training', 'sight reading', 'read sheet music', 'sheet music'],
  },

  // ---------------- Programming & tech ----------------
  {
    id: 'python',
    phrase: 'Python help',
    label: 'Python programming',
    category: 'programming',
    remote: true,
    aliases: ['python', 'python programming', 'python help', 'learn python', 'python script', 'python code', 'pandas', 'numpy', 'jupyter notebook', 'jupyter'],
    related: { data_analysis: 0.65, programming_general: 0.75, web_dev: 0.4 },
    excludeIf: ['pet_care'],
  },
  {
    id: 'programming_general',
    label: 'Programming',
    category: 'programming',
    remote: true,
    aliases: ['programming', 'coding', 'code review', 'debugging', 'debug my code', 'computer science homework', 'intro to programming', 'software'],
    related: { web_dev: 0.5, data_analysis: 0.5 },
  },
  {
    id: 'web_dev',
    label: 'Web development',
    category: 'programming',
    remote: true,
    aliases: ['web development', 'web dev', 'javascript', 'react', 'html', 'css', 'build a website', 'personal website', 'portfolio website', 'website'],
    related: { graphic_design: 0.25 },
  },
  {
    id: 'data_analysis',
    label: 'Data analysis',
    category: 'programming',
    remote: true,
    aliases: ['data analysis', 'data science', 'r programming', 'rstudio', 'excel', 'spreadsheet', 'statistics in r', 'data visualization', 'tableau'],
    related: { stats_math: 0.45 },
  },
  {
    id: 'computer_troubleshooting',
    phrase: 'computer troubleshooting',
    label: 'Computer troubleshooting',
    category: 'tech',
    remote: false,
    aliases: [
      'computer troubleshooting',
      'laptop troubleshooting',
      'troubleshoot',
      'computer help',
      'slow laptop',
      'laptop slow',
      'laptop is slow',
      'slow computer',
      'computer is slow',
      'fix my laptop',
      'fix my computer',
      'laptop repair',
      'computer repair',
      'tech support',
      'tech help',
      'computer problems',
      'laptop problems',
      'set up my new macbook',
      'macbook setup',
      'set up my laptop',
      'new laptop setup',
      'virus',
      'printer',
      'wifi problems',
    ],
    related: { programming_general: 0.2 },
  },

  // ---------------- Photography & design ----------------
  {
    id: 'photography',
    phrase: 'photography',
    label: 'Photography',
    category: 'photography',
    remote: false,
    aliases: ['photography', 'photo shoot', 'photoshoot', 'take photos', 'take pictures', 'photo lessons', 'learn photography', 'film photography', 'camera', 'dslr', 'lightroom', 'photo editing', 'product photos', 'product photography', 'photographer', 'photos'],
    related: { headshots: 0.85, graphic_design: 0.25 },
  },
  {
    id: 'headshots',
    label: 'Headshots',
    category: 'photography',
    remote: false,
    aliases: ['headshot', 'headshots', 'linkedin photo', 'profile photo', 'portrait'],
  },
  {
    id: 'graphic_design',
    label: 'Graphic design',
    category: 'design',
    remote: true,
    aliases: ['graphic design', 'logo', 'poster design', 'poster', 'figma', 'ui design', 'branding', 'illustration'],
  },

  // ---------------- Academics & career ----------------
  {
    id: 'stats_math',
    label: 'Math & statistics tutoring',
    category: 'academic',
    remote: true,
    aliases: ['calculus', 'math tutoring', 'math help', 'linear algebra', 'statistics homework', 'stats homework', 'math 115', 'stats 250', 'statistics'],
  },
  {
    id: 'resume_review',
    label: 'Resume & interview prep',
    category: 'career',
    remote: true,
    aliases: ['resume review', 'resume', 'cv', 'mock interview', 'interview prep', 'career advice', 'job search'],
  },

  // ---------------- Everyday ----------------
  {
    id: 'cooking',
    label: 'Cooking',
    category: 'cooking',
    remote: false,
    aliases: ['cooking lessons', 'cooking', 'cook', 'meal prep', 'home cooked', 'home-cooked', 'dinner', 'recipes', 'baking', 'bake'],
  },
  {
    id: 'yoga_fitness',
    label: 'Yoga & fitness',
    category: 'fitness',
    remote: true,
    aliases: ['yoga', 'yoga sessions', 'workout', 'gym partner', 'running buddy', 'personal training', 'climbing partner', 'bouldering'],
  },
  {
    id: 'moving_help',
    phrase: 'moving help',
    label: 'Moving help',
    category: 'moving',
    remote: false,
    aliases: ['moving help', 'help moving', 'piano moving', 'move a piano', 'move furniture', 'moving furniture', 'move a couch', 'carry boxes', 'moving boxes', 'heavy lifting'],
  },
  {
    id: 'bike_repair',
    phrase: 'bike repair',
    label: 'Bike repair',
    category: 'bike',
    remote: false,
    aliases: ['bike repair', 'fix my bike', 'bike tune up', 'bike tune-up', 'tune up', 'flat tire', 'bike gears', 'bicycle', 'bike'],
  },
  {
    id: 'sewing',
    label: 'Sewing & knitting',
    category: 'crafts',
    remote: false,
    aliases: ['sewing', 'hem', 'hemming', 'alterations', 'knitting', 'knit', 'mending'],
  },
  {
    id: 'pet_care',
    label: 'Pet care',
    category: 'pets',
    remote: false,
    aliases: ['pet sitting', 'dog walking', 'walk my dog', 'cat sitting', 'snake', 'ball python', 'pet care', 'feed my cat'],
  },
  {
    id: 'rides',
    phrase: 'a ride',
    label: 'Rides',
    category: 'transport',
    remote: false,
    aliases: ['ride to dtw', 'airport ride', 'ride to the airport', 'rides', 'car ride', 'ride to meijer', 'grocery run', 'carpool'],
  },
];

export const CONCEPTS_BY_ID: Record<string, Concept> = Object.fromEntries(CONCEPTS.map((c) => [c.id, c]));

/** Relatedness used when two concepts share a category but have no explicit relationship. */
export const SAME_CATEGORY_RELATEDNESS = 0.25;

/** Symmetric relatedness between two concepts (0–1). */
export function relatedness(a: string, b: string): number {
  if (a === b) return 1;
  const ca = CONCEPTS_BY_ID[a];
  const cb = CONCEPTS_BY_ID[b];
  if (!ca || !cb) return 0;
  const explicit = ca.related?.[b] ?? cb.related?.[a];
  if (explicit !== undefined) return explicit;
  return ca.category === cb.category ? SAME_CATEGORY_RELATEDNESS : 0;
}

const PROPER = /^(English|Spanish|Mandarin|Japanese|Arabic|Python|Korean|Italian|Indian|South|Chinese|DTW|Etsy|Math|CS|ESL|IELTS)\b/;

/** Phrase for a concept, falling back to the original text, lower-cased unless it starts with a proper noun. */
export function conceptPhrase(id: string | null, fallback: string): string {
  const c = id ? CONCEPTS_BY_ID[id] : undefined;
  const text = c ? c.phrase ?? c.label : fallback;
  return PROPER.test(text) ? text : text.charAt(0).toLowerCase() + text.slice(1);
}
