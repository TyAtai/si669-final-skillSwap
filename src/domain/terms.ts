import { invariant } from './errors';
import { assertValidAmount } from './money';
import type { Id, Minor, Obligation, Terms } from './types';

/** Maximum single-service duration (8 hours). */
const MAX_SERVICE_MIN = 8 * 60;

/**
 * Validates proposed exchange terms between two participants.
 * - gift:   exactly one side provides a service/goods; nothing in return; no credits.
 * - swap:   both sides provide at least one service/goods; no credits.
 * - credit: one side provides service/goods; the other provides exactly one credits obligation.
 */
export function validateTerms(terms: Terms, participants: [Id, Id]): Terms {
  const [a, b] = participants;
  invariant(a !== b, 'INVALID_TERMS', 'An exchange needs two different neighbors.');
  invariant(terms.obligations.length > 0, 'INVALID_TERMS', 'Describe what each of you will share.');
  for (const o of terms.obligations) {
    invariant(o.fromUserId === a || o.fromUserId === b, 'INVALID_TERMS', 'Obligations must come from the two participants.');
    if (o.kind === 'credits') {
      assertValidAmount(o.amount);
    } else {
      invariant(o.description.trim().length >= 2, 'INVALID_TERMS', 'Describe what will be shared.');
      invariant(o.amount === undefined, 'INVALID_TERMS', 'Only credit obligations carry a credit amount.');
      if (o.durationMin !== undefined) {
        invariant(
          Number.isInteger(o.durationMin) && o.durationMin > 0 && o.durationMin <= MAX_SERVICE_MIN,
          'INVALID_TERMS',
          'Service time should be between 1 minute and 8 hours.',
        );
      }
      if (o.quantity !== undefined) {
        invariant(Number.isInteger(o.quantity) && o.quantity > 0, 'INVALID_TERMS', 'Quantity must be a positive whole number.');
      }
    }
  }
  invariant(terms.meeting.area.trim().length > 0, 'INVALID_TERMS', 'Add an approximate meeting area.');
  invariant(terms.meeting.when.trim().length > 0, 'INVALID_TERMS', 'Add when you plan to meet.');

  const giving = (u: Id) => terms.obligations.filter((o) => o.fromUserId === u && o.kind !== 'credits');
  const paying = (u: Id) => terms.obligations.filter((o) => o.fromUserId === u && o.kind === 'credits');
  const credits = terms.obligations.filter((o) => o.kind === 'credits');

  switch (terms.method) {
    case 'gift': {
      invariant(credits.length === 0, 'INVALID_TERMS', 'Gifts never involve credits.');
      const givers = [a, b].filter((u) => giving(u).length > 0);
      invariant(givers.length === 1, 'INVALID_TERMS', 'A gift comes from one neighbor, with nothing required in return.');
      break;
    }
    case 'swap':
      invariant(credits.length === 0, 'INVALID_TERMS', 'Direct swaps never involve credits.');
      invariant(giving(a).length > 0 && giving(b).length > 0, 'INVALID_TERMS', 'In a swap, each of you shares something.');
      break;
    case 'credit': {
      invariant(credits.length === 1, 'INVALID_TERMS', 'A credit-assisted exchange has exactly one credit amount.');
      const payer = credits[0]!.fromUserId;
      const provider = payer === a ? b : a;
      invariant(giving(payer).length === 0, 'INVALID_TERMS', 'The neighbor sending credits does not also owe a service.');
      invariant(giving(provider).length > 0, 'INVALID_TERMS', 'Describe the help or item being provided.');
      invariant(paying(provider).length === 0, 'INVALID_TERMS', 'Only one side sends credits.');
      break;
    }
  }
  return terms;
}

export function creditObligation(terms: Terms): (Obligation & { amount: Minor }) | undefined {
  const o = terms.obligations.find((x) => x.kind === 'credits');
  return o && o.amount !== undefined ? (o as Obligation & { amount: Minor }) : undefined;
}

/** Deep copy used to freeze accepted terms independently of proposal/post objects. */
export function snapshotTerms(terms: Terms): Terms {
  return {
    method: terms.method,
    meeting: { ...terms.meeting },
    note: terms.note,
    obligations: terms.obligations.map((o) => ({ ...o })),
  };
}
