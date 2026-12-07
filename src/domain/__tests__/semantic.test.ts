import { relatedness } from '@/domain/matching/concepts';
import { defaultProvider, extractConcepts } from '@/domain/matching/semantic';
import { lexicalSimilarity, stem } from '@/domain/matching/text';

const sim = (a: string, b: string) => defaultProvider.similarity(a, b).score;

describe('text normalization', () => {
  it('stems common suffixes consistently', () => {
    expect(stem('lessons')).toBe('lesson');
    expect(stem('moving')).toBe(stem('move'));
    expect(stem('programming')).toBe(stem('program'));
    expect(stem('tutoring')).toBe('tutor');
  });

  it('ignores exchange-form words in lexical overlap', () => {
    expect(lexicalSimilarity('piano lessons', 'guitar lessons')).toBe(0);
  });
});

describe('concept extraction', () => {
  it.each([
    ['Spoken English practice', 'english_conversation'],
    ['Conversational English', 'english_conversation'],
    ['English conversation partner', 'english_conversation'],
    ['I want to practice speaking English', 'english_conversation'],
    ['ESL tutoring', 'english_tutoring'],
    ['My laptop is slow', 'computer_troubleshooting'],
    ['Slow laptop', 'computer_troubleshooting'],
    ['Computer help', 'computer_troubleshooting'],
    ['The pandas script for my thesis keeps crashing', 'python'],
  ])('"%s" → %s', (text, concept) => {
    expect(extractConcepts(text)).toContain(concept);
  });

  it('uses context to avoid false positives (moving a piano is not piano lessons)', () => {
    const c = extractConcepts('Help moving furniture — even pianos');
    expect(c).toContain('moving_help');
    expect(c).not.toContain('piano');
  });

  it('does not treat a pet snake as Python programming', () => {
    expect(extractConcepts('Someone to feed my ball python')).not.toContain('python');
  });
});

describe('hybrid similarity', () => {
  it('matches differently worded but compatible descriptions', () => {
    expect(sim('English conversation partner', 'Conversational English practice')).toBeGreaterThanOrEqual(0.85);
    expect(sim('Slow laptop', 'Computer troubleshooting')).toBeGreaterThanOrEqual(0.85);
    expect(sim('Spoken English tutoring', 'English conversation')).toBeGreaterThanOrEqual(0.68);
  });

  it('respects language differences', () => {
    expect(sim('Spanish conversation practice', 'Conversational English practice')).toBeLessThan(0.3);
  });

  it('does not let a shared word override different meanings', () => {
    // "English" appears in both, but writing feedback is not conversation practice.
    expect(sim('English essay proofreading', 'Conversational English practice')).toBeLessThan(0.5);
    expect(sim('Help moving furniture — even pianos', 'Beginner piano lessons')).toBeLessThan(0.2);
  });

  it('relatedness is symmetric and 1 for identical concepts', () => {
    expect(relatedness('english_conversation', 'english_tutoring')).toBe(relatedness('english_tutoring', 'english_conversation'));
    expect(relatedness('piano', 'piano')).toBe(1);
    expect(relatedness('piano', 'python')).toBe(0);
  });

  it('falls back to capped lexical similarity when no concept is known', () => {
    const r = defaultProvider.similarity('Sourdough starter sharing', 'Sourdough starter');
    expect(r.method).toBe('lexical');
    expect(r.score).toBeLessThanOrEqual(0.7);
    expect(r.score).toBeGreaterThan(0.5);
  });
});
