/**
 * Development-only demo driver: replays golden-path steps through the real store actions, then
 * navigates to the resulting screen. Used for screenshots and as a rehearsal fallback.
 * Usage: exp://…/--/dev/run?to=matches|alex|chat|agreed|completed|review|learned
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { useAppStore } from '@/store/appStore';
import { EmptyState } from '@/ui/components';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const ORDER = ['matches', 'alex', 'chat', 'agreed', 'completed', 'review', 'learned'] as const;

export default function DevRun() {
  const { to = 'matches' } = useLocalSearchParams<{ to?: string }>();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const s = useAppStore.getState;
      const target = ORDER.indexOf(to as (typeof ORDER)[number]);
      s().resetDemo();
      if (to === 'home') return go(() => router.dismissTo('/'));
      const requestId = s().createRequest({
        need: 'Conversational English practice',
        offers: ['Beginner piano lessons'],
        format: 'either',
        openToAlternatives: true,
      });
      if (target <= 0) return go(() => router.replace({ pathname: '/request/[id]', params: { id: requestId } }));
      if (target === 1) return go(() => router.replace({ pathname: '/match/[requestId]/[userId]', params: { requestId, userId: 'alex' } }));
      const conv = s().startConversation('alex', { requestId, classification: 'alternative', ctx: { offerCategory: 'programming', requestCategory: 'language' } });
      s().sendMessage(conv, 'Hi Alex! I saw you offer English tutoring. Would you be up for a swap?');
      await wait(2000);
      if (target === 2) return go(() => router.replace({ pathname: '/chat/[id]', params: { id: conv } }));
      const swapId = s().proposeSwap(conv, {
        userGives: 'Python help for your problem sets',
        partnerGives: 'Conversational English practice',
        format: 'in_person',
        location: 'Shapiro Library',
        timing: 'Thursday evenings',
      });
      await wait(2200);
      if (target === 3) return go(() => router.replace({ pathname: '/swap/[id]', params: { id: swapId } }));
      s().markComplete(swapId);
      await wait(1900);
      if (target === 4) return go(() => router.replace({ pathname: '/swap/[id]', params: { id: swapId } }));
      if (target === 5) return go(() => router.replace({ pathname: '/review/[swapId]', params: { swapId } }));
      s().submitReview(swapId, { rating: 5, reliability: 5, communication: 5, completedAsAgreed: true, comment: 'Patient and fun to talk with.' });
      go(() => router.dismissTo('/'));
    })();
    function go(fn: () => void) {
      if (!cancelled) fn();
    }
    return () => {
      cancelled = true;
    };
  }, [to]);

  return <EmptyState icon="play" title="Running demo steps…" />;
}
