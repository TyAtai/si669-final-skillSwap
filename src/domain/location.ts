/**
 * Approximate, user-selected areas. No GPS, no addresses, no per-user pins.
 * Proximity comes from a hand-built matrix of area relationships.
 */
import type { AreaId, ExchangeFormat } from './types';

export const AREAS: Record<AreaId, { label: string; short: string }> = {
  north: { label: 'North Campus', short: 'North Campus' },
  central: { label: 'Central Campus', short: 'Central Campus' },
  south: { label: 'South Campus', short: 'South Campus' },
  downtown: { label: 'Downtown Ann Arbor', short: 'Downtown' },
  kerrytown: { label: 'Kerrytown', short: 'Kerrytown' },
  burns_park: { label: 'Burns Park', short: 'Burns Park' },
  ypsilanti: { label: 'Ypsilanti', short: 'Ypsilanti' },
};

export const AREA_IDS = Object.keys(AREAS) as AreaId[];

type Relation = 'same' | 'nearby' | 'short_trip' | 'far';

const NEARBY: [AreaId, AreaId][] = [
  ['north', 'kerrytown'],
  ['north', 'central'],
  ['central', 'downtown'],
  ['central', 'south'],
  ['central', 'kerrytown'],
  ['downtown', 'kerrytown'],
  ['south', 'burns_park'],
  ['downtown', 'burns_park'],
];
const FAR: [AreaId, AreaId][] = [
  ['north', 'ypsilanti'],
  ['kerrytown', 'ypsilanti'],
];

export function areaRelation(a: AreaId, b: AreaId): Relation {
  if (a === b) return 'same';
  const has = (list: [AreaId, AreaId][]) => list.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  if (has(NEARBY)) return 'nearby';
  if (has(FAR)) return 'far';
  return 'short_trip';
}

const RELATION_SCORE: Record<Relation, number> = { same: 1, nearby: 0.7, short_trip: 0.4, far: 0.15 };
const RELATION_LABEL: Record<Relation, string> = {
  same: 'Same area',
  nearby: 'Nearby',
  short_trip: 'A short trip away',
  far: 'Farther away',
};

/** Remote exchanges do not depend on distance; this is their proximity score. */
export const REMOTE_PROXIMITY = 0.9;

export function formatsCompatible(a: ExchangeFormat, b: ExchangeFormat): boolean {
  if (a === 'either' || b === 'either') return true;
  return a === b;
}

export function canBeRemote(a: ExchangeFormat, b: ExchangeFormat): boolean {
  return a !== 'in_person' && b !== 'in_person';
}

/**
 * Proximity in 0–1 plus a human label. When the exchange can happen remotely, distance matters less
 * (but an in-person option nearby is still slightly preferred).
 */
export function proximity(
  userArea: AreaId,
  candidateArea: AreaId,
  opts: { remotePossible: boolean },
): { score: number; label: string; relation: Relation } {
  const relation = areaRelation(userArea, candidateArea);
  const physical = RELATION_SCORE[relation];
  if (opts.remotePossible && physical < REMOTE_PROXIMITY) {
    return { score: REMOTE_PROXIMITY, label: 'Remote available', relation };
  }
  return { score: physical, label: RELATION_LABEL[relation], relation };
}

export function relationLabel(a: AreaId, b: AreaId): string {
  return RELATION_LABEL[areaRelation(a, b)];
}
