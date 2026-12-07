/**
 * Lightweight adaptive preference model.
 *
 * Every weight lives in [-1, 1] and starts at 0 (neutral). Behavioral events nudge weights with a
 * bounded update: positive signals move a weight a fraction `s` of the remaining distance toward +1,
 * negative signals toward -1. Stronger events (completing a swap) use larger fractions than weak ones
 * (viewing a profile). Private message content is never used.
 */
import type { CategoryId } from './matching/concepts';
import type { ExchangeFormat } from './types';

export type PreferenceModel = {
  /** Categories the user tends to offer (provide). */
  offerCategory: Partial<Record<CategoryId, number>>;
  /** Categories the user tends to request. */
  requestCategory: Partial<Record<CategoryId, number>>;
  /** Preference for in-person vs remote exchanges. */
  format: { in_person: number; remote: number };
  /** Positive = prefers partners close by; negative = happy to travel. */
  closeness: number;
  /** Number of events applied (for display only). */
  eventCount: number;
};

export const neutralPreferences = (): PreferenceModel => ({
  offerCategory: {},
  requestCategory: {},
  format: { in_person: 0, remote: 0 },
  closeness: 0,
  eventCount: 0,
});

export type BehaviorEventType =
  | 'view'
  | 'save'
  | 'dismiss'
  | 'contact'
  | 'proposal_accepted'
  | 'completed'
  | 'review_positive'
  | 'review_negative';

/** Signal strength per event (fraction of the remaining distance moved). */
export const EVENT_STRENGTH: Record<BehaviorEventType, number> = {
  view: 0.03,
  save: 0.12,
  dismiss: -0.15,
  contact: 0.2,
  proposal_accepted: 0.3,
  completed: 0.45,
  review_positive: 0.15,
  review_negative: -0.25,
};

export type BehaviorEvent = {
  type: BehaviorEventType;
  at: number;
  candidateId: string;
  /** Category the user would provide in this exchange (if known). */
  offerCategory?: CategoryId;
  /** Category the user would receive (if known). */
  requestCategory?: CategoryId;
  format?: ExchangeFormat;
  /** Whether the partner was in the same/nearby area (true) or farther away (false). */
  near?: boolean;
};

export function nudge(weight: number, strength: number): number {
  const next = strength >= 0 ? weight + strength * (1 - weight) : weight + strength * (1 + weight);
  return Math.max(-1, Math.min(1, Math.round(next * 1000) / 1000));
}

export function applyEvent(model: PreferenceModel, event: BehaviorEvent): PreferenceModel {
  const s = EVENT_STRENGTH[event.type];
  const next: PreferenceModel = {
    offerCategory: { ...model.offerCategory },
    requestCategory: { ...model.requestCategory },
    format: { ...model.format },
    closeness: model.closeness,
    eventCount: model.eventCount + 1,
  };
  if (event.offerCategory) {
    next.offerCategory[event.offerCategory] = nudge(next.offerCategory[event.offerCategory] ?? 0, s);
  }
  if (event.requestCategory) {
    next.requestCategory[event.requestCategory] = nudge(next.requestCategory[event.requestCategory] ?? 0, s);
  }
  // Format and distance only learn from commitment-level signals, not from browsing.
  const committed = event.type === 'proposal_accepted' || event.type === 'completed';
  if (committed && event.format && event.format !== 'either') {
    next.format[event.format] = nudge(next.format[event.format], s * 0.5);
  }
  if (committed && event.near !== undefined) {
    next.closeness = nudge(next.closeness, event.near ? s * 0.4 : -s * 0.4);
  }
  return next;
}

export function applyEvents(model: PreferenceModel, events: BehaviorEvent[]): PreferenceModel {
  return events.reduce(applyEvent, model);
}

/**
 * Personalization score in [0, 1] for a candidate exchange (0.5 = neutral).
 * Averages only the weights that are relevant to this exchange.
 */
export function personalizationScore(
  model: PreferenceModel,
  ctx: {
    offerCategory?: CategoryId | null;
    requestCategory?: CategoryId | null;
    remote?: boolean;
    near?: boolean;
  },
): number {
  const parts: number[] = [];
  if (ctx.offerCategory) parts.push(model.offerCategory[ctx.offerCategory] ?? 0);
  if (ctx.requestCategory) parts.push(model.requestCategory[ctx.requestCategory] ?? 0);
  if (ctx.remote !== undefined) parts.push(ctx.remote ? model.format.remote : model.format.in_person);
  if (ctx.near !== undefined) parts.push(ctx.near ? model.closeness : -model.closeness);
  if (parts.length === 0) return 0.5;
  const mean = parts.reduce((a, b) => a + b, 0) / parts.length;
  return Math.round((0.5 + 0.5 * mean) * 1000) / 1000;
}
