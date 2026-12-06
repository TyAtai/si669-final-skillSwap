/**
 * Community impact = fictional baseline ⊕ metrics derived from recorded, completed exchanges.
 * Derived (never incremented) so the same exchange or member pair can never be counted twice.
 */
import type { AppData, Exchange, ExchangeMethod, Id, Millis } from './types';

export const ACTIVE_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export type Impact = {
  completedExchanges: number;
  minutesShared: number;
  surplusItems: number;
  uniqueConnections: number;
  activeParticipants: number;
  byMethod: Record<ExchangeMethod, number>;
  recent: Exchange[];
  /** Portion of the totals that comes from recorded exchanges (vs. illustrative baseline). */
  recorded: { completedExchanges: number; minutesShared: number; surplusItems: number };
};

export const pairKey = (a: Id, b: Id): string => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** Service minutes in an exchange — from agreed obligation durations only, never from credit amounts. */
export function serviceMinutes(ex: Pick<Exchange, 'terms'>): number {
  return ex.terms.obligations.reduce((s, o) => s + (o.kind === 'service' ? (o.durationMin ?? 0) : 0), 0);
}

export function surplusCount(ex: Pick<Exchange, 'terms'>): number {
  return ex.terms.obligations.reduce((s, o) => s + (o.kind === 'goods' ? (o.quantity ?? 1) : 0), 0);
}

export function deriveImpact(data: AppData, communityId: Id, now: Millis): Impact {
  const base = data.impactBaselines[communityId];
  const completed = Object.values(data.exchanges)
    .filter((e) => e.communityId === communityId && e.status === 'completed')
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));

  const byMethod: Record<ExchangeMethod, number> = { gift: 0, swap: 0, credit: 0, ...(base?.byMethod ?? {}) };
  const pairs = new Set(base?.connectionPairs ?? []);
  const active = new Set<Id>();
  let minutes = 0;
  let surplus = 0;

  for (const ex of completed) {
    byMethod[ex.terms.method] += 1;
    minutes += serviceMinutes(ex);
    surplus += surplusCount(ex);
    pairs.add(pairKey(ex.participantIds[0], ex.participantIds[1]));
    if (ex.completedAt !== undefined && now - ex.completedAt <= ACTIVE_WINDOW_MS) {
      ex.participantIds.forEach((u) => active.add(u));
    }
  }

  return {
    completedExchanges: (base?.exchanges ?? 0) + completed.length,
    minutesShared: (base?.minutesShared ?? 0) + minutes,
    surplusItems: (base?.surplusItems ?? 0) + surplus,
    uniqueConnections: pairs.size + (base?.anonymousConnections ?? 0),
    activeParticipants: active.size + (base?.anonymousActiveParticipants ?? 0),
    byMethod,
    recent: completed.slice(0, 5),
    recorded: { completedExchanges: completed.length, minutesShared: minutes, surplusItems: surplus },
  };
}
