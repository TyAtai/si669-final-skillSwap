import * as S from '@/domain/swaps';
import type { Review, SwapTerms } from '@/domain/types';

const terms: SwapTerms = {
  userGives: 'Python help for econometrics problem sets',
  partnerGives: 'English conversation practice',
  format: 'in_person',
  location: 'Shapiro Library',
  timing: 'Thursday evenings',
};

const base = () => S.createSwap({ id: 'sw1', conversationId: 'c1', partnerId: 'alex', terms, proposer: 'user', now: 1 });

describe('swap lifecycle', () => {
  it('a proposal is pending until both sides accept the same version', () => {
    const s = base();
    expect(s.status).toBe('proposed');
    expect(s.acceptedVersion).toEqual({ user: 1 });
    const agreed = S.acceptSwap(s, 'partner', 1, 2);
    expect(agreed.status).toBe('active');
    expect(agreed.acceptedAt).toBe(2);
  });

  it('changing terms clears the previous acceptance', () => {
    const s = S.reviseSwap(base(), { ...terms, timing: 'Saturday mornings' }, 'user', 2);
    expect(s.version).toBe(2);
    expect(s.acceptedVersion).toEqual({ user: 2 });
    expect(() => S.acceptSwap(s, 'partner', 1, 3)).toThrow(/terms changed/);
    expect(S.acceptSwap(s, 'partner', 2, 3).status).toBe('active');
  });

  it('does not require equal value or duration', () => {
    expect(() =>
      S.createSwap({
        id: 'x',
        conversationId: 'c',
        partnerId: 'p',
        proposer: 'user',
        now: 1,
        terms: { ...terms, userGives: 'One hour of Python', partnerGives: 'Three coffee chats' },
      }),
    ).not.toThrow();
    expect(() =>
      S.createSwap({ id: 'x', conversationId: 'c', partnerId: 'p', proposer: 'user', now: 1, terms: { ...terms, partnerGives: ' ' } }),
    ).toThrow();
  });

  it('completes only when both participants confirm', () => {
    const active = S.acceptSwap(base(), 'partner', 1, 2);
    const half = S.confirmCompletion(active, 'user', 3);
    expect(half.status).toBe('active');
    const done = S.confirmCompletion(half, 'partner', 4);
    expect(done.status).toBe('completed');
    expect(done.completedAt).toBe(4);
    expect(() => S.confirmCompletion(base(), 'user', 2)).toThrow();
  });

  it('declined and cancelled swaps cannot be accepted', () => {
    expect(() => S.acceptSwap(S.declineSwap(base(), 'partner', 2), 'partner', 1, 3)).toThrow();
    expect(() => S.acceptSwap(S.cancelSwap(base(), 'user', 2), 'partner', 1, 3)).toThrow();
  });
});

describe('review restrictions', () => {
  const completed = S.confirmCompletion(S.confirmCompletion(S.acceptSwap(base(), 'partner', 1, 2), 'user', 3), 'partner', 4);

  it('only allows reviews after completion', () => {
    expect(S.canReview(base(), 'jordan', 'alex', 'jordan', [])).toMatch(/completed/);
    expect(S.canReview(completed, 'jordan', 'alex', 'jordan', [])).toBeNull();
  });

  it('only participants can review, only the other participant, once', () => {
    expect(S.canReview(completed, 'emily', 'alex', 'jordan', [])).toMatch(/participants/);
    expect(S.canReview(completed, 'jordan', 'jordan', 'jordan', [])).toMatch(/other participant/);
    const existing: Review = {
      id: 'r',
      swapId: 'sw1',
      authorId: 'jordan',
      subjectId: 'alex',
      rating: 5,
      reliability: 5,
      communication: 5,
      completedAsAgreed: true,
      at: 5,
    };
    expect(S.canReview(completed, 'jordan', 'alex', 'jordan', [existing])).toMatch(/already/);
  });

  it('validates rating ranges', () => {
    expect(() => S.validateReview({ rating: 6, reliability: 5, communication: 5 })).toThrow();
    expect(() => S.validateReview({ rating: 4, reliability: 3, communication: 5 })).not.toThrow();
  });
});
