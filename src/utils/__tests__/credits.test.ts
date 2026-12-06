import { formatCredits, MINOR_PER_CREDIT, toMinor } from '../credits';

describe('credits formatting', () => {
  it('uses 100 minor units per credit', () => {
    expect(MINOR_PER_CREDIT).toBe(100);
    expect(toMinor(1)).toBe(100);
    expect(toMinor(1.5)).toBe(150);
    expect(toMinor(0.1 + 0.2)).toBe(30); // no float drift
  });

  it('formats singular, plural, and fractional amounts', () => {
    expect(formatCredits(100)).toBe('1 credit');
    expect(formatCredits(200)).toBe('2 credits');
    expect(formatCredits(0)).toBe('0 credits');
    expect(formatCredits(150)).toBe('1.5 credits');
    expect(formatCredits(25)).toBe('0.25 credits');
    expect(formatCredits(5)).toBe('0.05 credits');
    expect(formatCredits(-100)).toBe('−1 credit');
  });

  it('rejects non-integer minor units', () => {
    expect(() => formatCredits(1.5)).toThrow(RangeError);
  });
});
