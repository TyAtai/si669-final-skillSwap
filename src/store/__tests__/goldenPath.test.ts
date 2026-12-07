/**
 * End-to-end golden path through the real store and domain logic (scripted counterpart included).
 */
import { useAppStore } from '@/store/appStore';
import { opportunities, recommendationsFor, reputations } from '@/store/derive';

jest.useFakeTimers();

const s = () => useAppStore.getState();

beforeEach(() => s().resetDemo());

it('runs request → recommendation → conversation → proposal → completion → review → re-ranking', () => {
  const before = opportunities(s().data).map((o) => o.candidateId);
  expect(before.indexOf('priya')).toBeLessThan(before.indexOf('noah'));

  const requestId = s().createRequest({
    need: 'Conversational English practice',
    offers: ['Beginner piano lessons'],
    format: 'either',
    openToAlternatives: true,
  });
  const run = recommendationsFor(s().data, requestId)!;
  const alex = run.results.find((r) => r.candidateId === 'alex')!;
  expect(alex.classification).toBe('alternative');
  expect(run.results[0]!.candidateId).toBe('emily');

  const convId = s().startConversation('alex', {
    requestId,
    classification: alex.classification,
    ctx: { offerCategory: 'programming', requestCategory: 'language' },
  });
  s().sendMessage(convId, 'Hi Alex! Would you be up for English practice?');
  jest.runAllTimers();
  const thread = s().data.messages.filter((m) => m.conversationId === convId);
  expect(thread.some((m) => m.from === 'alex' && m.simulated)).toBe(true);

  const swapId = s().proposeSwap(convId, {
    userGives: 'Python help for your econometrics problem sets',
    partnerGives: 'English conversation practice',
    format: 'in_person',
    location: 'Shapiro Library',
    timing: 'Thursday evenings',
  });
  expect(s().data.swaps[swapId]!.status).toBe('proposed');
  jest.runAllTimers();
  expect(s().data.swaps[swapId]!.status).toBe('active');

  const alexRepBefore = reputations(s().data).alex!;
  s().markComplete(swapId);
  expect(s().data.swaps[swapId]!.status).toBe('active'); // waiting for Alex
  jest.runAllTimers();
  expect(s().data.swaps[swapId]!.status).toBe('completed');

  const learning = s().submitReview(swapId, { rating: 5, reliability: 5, communication: 5, completedAsAgreed: true, comment: 'Great!' });
  const alexRepAfter = reputations(s().data).alex!;
  expect(alexRepAfter.ratingCount).toBe(alexRepBefore.ratingCount + 1);
  expect(alexRepAfter.completedSwaps).toBe(alexRepBefore.completedSwaps + 1);
  expect(reputations(s().data).jordan!.ratingCount).toBeGreaterThan(4); // Alex's simulated review of Jordan

  expect(s().data.preferences.offerCategory.programming!).toBeGreaterThan(0.5);
  expect(s().data.preferences.requestCategory.language!).toBeGreaterThan(0.5);
  expect(learning.preferenceChanges.map((c) => c.label)).toContain('Sharing Programming');

  // Comparable opportunities re-ranked by the learned preference (not hardcoded).
  const after = opportunities(s().data).map((o) => o.candidateId);
  expect(after.indexOf('noah')).toBeLessThan(after.indexOf('priya'));
  expect(learning.rankChanges.find((c) => c.candidateId === 'noah')).toMatchObject({ after: 1 });

  // Reviewing twice is rejected.
  expect(() => s().submitReview(swapId, { rating: 5, reliability: 5, communication: 5, completedAsAgreed: true })).toThrow();
});

it('editing a request recalculates recommendations', () => {
  const id = s().createRequest({ need: 'Conversational English practice', offers: ['Beginner piano lessons'], format: 'either', openToAlternatives: true });
  expect(recommendationsFor(s().data, id)!.results.some((r) => r.candidateId === 'grace')).toBe(true);
  s().updateRequest(id, { format: 'in_person' });
  expect(recommendationsFor(s().data, id)!.results.some((r) => r.candidateId === 'grace')).toBe(false);
});

it('reset restores the seeded state', () => {
  s().createRequest({ need: 'x', offers: ['y'], format: 'either', openToAlternatives: false });
  s().resetDemo();
  expect(Object.keys(s().data.requests)).not.toContain('req_101');
  expect(s().data.preferences.eventCount).toBe(0);
});
