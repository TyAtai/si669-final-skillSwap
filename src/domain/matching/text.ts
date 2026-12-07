/** Text normalization shared by the concept matcher and the lexical similarity. */

const STOPWORDS = new Set(
  'a an and the of for to in on at with my me i im i\'m we our you your is are be am it its this that some any can could would will just really very so also or but if about from by into as have has had do does want wants need needs looking look someone somebody anyone person people who how get getting like love please up out over more few bit little lot new over again thing things something'.split(
    ' ',
  ),
);

/**
 * Words that describe the *form* of an exchange rather than its subject. They carry little meaning on
 * their own ("lessons", "practice"), so they are excluded from lexical overlap.
 */
const GENERIC = new Set(
  [
    'help',
    'lesson',
    'practic',
    'session',
    'tutor',
    'teach',
    'learn',
    'beginner',
    'basic',
    'class',
    'week',
    'weekly',
    'hour',
    'happy',
    'free',
    'time',
    'casual',
    'friendly',
    'offer',
    'swap',
    'exchange',
    'return',
    'together',
    'partner',
    'conversation',
    'conversational',
    'speak',
    'spoken',
    'chat',
    'talk',
  ],
);

/** Very small suffix stemmer: plural -s/-es, -ing, -ed, trailing -e, doubled final consonant. */
export function stem(word: string): string {
  let w = word.toLowerCase();
  if (w.length > 4 && w.endsWith('ies')) w = w.slice(0, -3) + 'y';
  else if (w.length > 4 && w.endsWith('sses')) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us')) w = w.slice(0, -1);
  if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3);
  else if (w.length > 4 && w.endsWith('ed')) w = w.slice(0, -2);
  if (w.length > 3 && w.endsWith('e')) w = w.slice(0, -1);
  if (w.length > 3 && w[w.length - 1] === w[w.length - 2] && !'aeiouls'.includes(w[w.length - 1]!)) w = w.slice(0, -1);
  return w;
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9+#]+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map(stem);
}

/** Tokens that carry subject meaning (no stopwords, no exchange-form words). */
const STEMMED_STOPWORDS = new Set([...STOPWORDS, ...[...STOPWORDS].map(stem)]);
const STEMMED_GENERIC = new Set([...GENERIC, ...[...GENERIC].map(stem)]);

export function contentTokens(text: string): string[] {
  return tokenize(text).filter((t) => !STEMMED_STOPWORDS.has(t) && !STEMMED_GENERIC.has(t) && t.length > 1);
}

export function isStopword(token: string): boolean {
  return STOPWORDS.has(token) || STEMMED_STOPWORDS.has(token);
}

/** Dice coefficient over content-token sets (0–1). */
export function lexicalSimilarity(a: string, b: string): number {
  const ta = new Set(contentTokens(a));
  const tb = new Set(contentTokens(b));
  if (ta.size === 0 || tb.size === 0) return 0;
  let shared = 0;
  for (const t of ta) if (tb.has(t)) shared++;
  return (2 * shared) / (ta.size + tb.size);
}
