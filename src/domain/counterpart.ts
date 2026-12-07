/**
 * Scripted demo counterpart. The other participant's replies and actions are SIMULATED for the
 * prototype; every message produced here is flagged `simulated` and labelled in the UI.
 * The script never reads message content for personalization.
 */
import type { Profile } from './types';

export type CounterpartStep = 'first_message' | 'reply' | 'proposal' | 'completion';

export type CounterpartAction = { text: string; delayMs: number; action?: 'accept' | 'confirm_completion' };

const ALEX: Record<CounterpartStep, CounterpartAction[]> = {
  first_message: [
    {
      delayMs: 1600,
      text:
        "Hi Jordan! Thanks for reaching out. Honestly, piano isn't really my thing, but I saw Python on your profile. I'm stuck on my econometrics problem sets. Would you trade some Python help for English conversation practice?",
    },
  ],
  reply: [{ delayMs: 1400, text: 'Sounds good. Send over a proposal whenever you like and I’ll take a look.' }],
  proposal: [
    { delayMs: 1800, text: 'This looks fair to me. Accepted! Does Thursday evening at Shapiro Library work for the first session?', action: 'accept' },
  ],
  completion: [
    {
      delayMs: 1500,
      text: 'Confirmed on my end. Thanks so much, Jordan. My regression finally runs, and your English is already sounding great!',
      action: 'confirm_completion',
    },
  ],
};

function generic(partner: Profile): Record<CounterpartStep, CounterpartAction[]> {
  return {
    first_message: [
      { delayMs: 1600, text: `Hi Jordan, thanks for the message! I'm open to a swap. What did you have in mind?` },
    ],
    reply: [{ delayMs: 1400, text: 'That works for me. Feel free to send a proposal.' }],
    proposal: [{ delayMs: 1800, text: 'Looks fair to me. Accepted!', action: 'accept' }],
    completion: [{ delayMs: 1500, text: `Confirmed, thank you! Great swapping with you. — ${partner.firstName}`, action: 'confirm_completion' }],
  };
}

export function counterpartScript(partner: Profile, step: CounterpartStep): CounterpartAction[] {
  const script = partner.id === 'alex' ? ALEX : generic(partner);
  return script[step];
}

/** Simulated review the counterpart leaves after confirming completion. */
export function counterpartReview(partner: Profile): { rating: number; reliability: number; communication: number; comment: string } {
  if (partner.id === 'alex') {
    return {
      rating: 5,
      reliability: 5,
      communication: 5,
      comment: 'Jordan explained pandas better than my professor. Patient, prepared, and fun to talk with.',
    };
  }
  return { rating: 5, reliability: 5, communication: 4, comment: 'Friendly and reliable. Would swap again.' };
}
