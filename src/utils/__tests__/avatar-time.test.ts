import { AVATAR_TINTS, getInitials, pickTint } from '../avatar';
import { getGreeting } from '../time';

describe('getInitials', () => {
  it('handles full, single, padded, and empty names', () => {
    expect(getInitials('Sarah Okafor')).toBe('SO');
    expect(getInitials('Maria del Carmen Ruiz')).toBe('MR');
    expect(getInitials('wei')).toBe('W');
    expect(getInitials('  Jordan   Lee ')).toBe('JL');
    expect(getInitials('')).toBe('?');
  });
});

describe('pickTint', () => {
  it('is deterministic and always returns a palette entry', () => {
    expect(pickTint('Diego Ramirez')).toBe(pickTint('Diego Ramirez'));
    expect(AVATAR_TINTS).toContain(pickTint('anyone'));
  });
});

describe('getGreeting', () => {
  it.each([
    [6, 'Good morning'],
    [11, 'Good morning'],
    [12, 'Good afternoon'],
    [16, 'Good afternoon'],
    [17, 'Good evening'],
    [2, 'Good evening'],
  ])('hour %i → %s', (h, g) => expect(getGreeting(h)).toBe(g));
});
