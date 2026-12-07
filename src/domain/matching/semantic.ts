/**
 * Semantic similarity behind a replaceable interface.
 *
 * Implemented provider: `ConceptLexicalProvider` — a deterministic hybrid of
 *   (1) structured concept matching (aliases → concepts → explicit relatedness), and
 *   (2) lexical overlap on stemmed content words.
 * It runs fully offline. It is NOT an embedding model; an embedding-backed provider could implement the
 * same interface later without touching the recommendation engine.
 */
import { CONCEPTS, CONCEPTS_BY_ID, relatedness, type Concept } from './concepts';
import { isStopword, lexicalSimilarity, tokenize } from './text';

export type SimilarityResult = {
  score: number;
  /** Concept on the first text that produced the best concept match (null if lexical only). */
  conceptA: string | null;
  conceptB: string | null;
  conceptScore: number;
  lexicalScore: number;
  method: 'concept' | 'lexical' | 'none';
};

export interface SimilarityProvider {
  readonly id: string;
  readonly description: string;
  similarity(a: string, b: string): SimilarityResult;
  concepts(text: string): string[];
}

type CompiledAlias = { conceptId: string; tokens: string[] };

function compileAliases(concepts: Concept[]): CompiledAlias[] {
  const out: CompiledAlias[] = [];
  for (const c of concepts) {
    for (const alias of c.aliases) {
      const tokens = tokenize(alias).filter((t) => !isStopword(t));
      if (tokens.length > 0) out.push({ conceptId: c.id, tokens });
    }
  }
  // Longest, most specific aliases claim tokens first.
  return out.sort((x, y) => y.tokens.length - x.tokens.length);
}

const ALIASES = compileAliases(CONCEPTS);

/**
 * Extract concept ids from free text. Alias tokens must all appear (any order) within a window of
 * `aliasLength + 1` unconsumed tokens; matched tokens are consumed so one phrase yields one concept.
 */
export function extractConcepts(text: string): string[] {
  const tokens = tokenize(text).filter((t) => !isStopword(t));
  const consumed = new Array<boolean>(tokens.length).fill(false);
  const found: string[] = [];

  for (const alias of ALIASES) {
    const window = alias.tokens.length + 1;
    for (let start = 0; start < tokens.length; start++) {
      if (consumed[start] || !alias.tokens.includes(tokens[start]!)) continue;
      const used: number[] = [];
      const need = [...alias.tokens];
      for (let i = start; i < Math.min(tokens.length, start + window) && need.length > 0; i++) {
        if (consumed[i]) continue;
        const k = need.indexOf(tokens[i]!);
        if (k >= 0) {
          need.splice(k, 1);
          used.push(i);
        }
      }
      if (need.length === 0) {
        used.forEach((i) => (consumed[i] = true));
        if (!found.includes(alias.conceptId)) found.push(alias.conceptId);
      }
    }
  }

  // Context rules: drop concepts excluded by another concept in the same text.
  return found.filter((id) => !(CONCEPTS_BY_ID[id]?.excludeIf ?? []).some((ex) => found.includes(ex)));
}

/** Weighting between concept and lexical evidence when both texts contain known concepts. */
export const CONCEPT_WEIGHT = 0.85;
/** Cap for lexical-only similarity when either text has no recognised concept. */
export const LEXICAL_ONLY_WEIGHT = 0.7;

export class ConceptLexicalProvider implements SimilarityProvider {
  readonly id = 'concept-lexical-v1';
  readonly description =
    'Hybrid concept taxonomy (aliases + explicit relatedness) with stemmed lexical overlap. Deterministic, offline. Not an embedding model.';

  private cache = new Map<string, string[]>();

  concepts(text: string): string[] {
    let hit = this.cache.get(text);
    if (!hit) {
      hit = extractConcepts(text);
      this.cache.set(text, hit);
    }
    return hit;
  }

  similarity(a: string, b: string): SimilarityResult {
    const ca = this.concepts(a);
    const cb = this.concepts(b);
    const lexicalScore = lexicalSimilarity(a, b);

    if (ca.length > 0 && cb.length > 0) {
      let best = { score: 0, a: null as string | null, b: null as string | null };
      for (const x of ca) {
        for (const y of cb) {
          const r = relatedness(x, y);
          if (r > best.score) best = { score: r, a: x, b: y };
        }
      }
      // Meaningful concepts were found on both sides: they decide. Word overlap can only refine,
      // never override (prevents "English essay" ≈ "English conversation").
      const score = CONCEPT_WEIGHT * best.score + (1 - CONCEPT_WEIGHT) * lexicalScore;
      return {
        score: round(score),
        conceptA: best.a,
        conceptB: best.b,
        conceptScore: best.score,
        lexicalScore,
        method: best.score > 0 ? 'concept' : 'none',
      };
    }

    const score = LEXICAL_ONLY_WEIGHT * lexicalScore;
    return {
      score: round(score),
      conceptA: null,
      conceptB: null,
      conceptScore: 0,
      lexicalScore,
      method: score > 0 ? 'lexical' : 'none',
    };
  }
}

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export const defaultProvider: SimilarityProvider = new ConceptLexicalProvider();
