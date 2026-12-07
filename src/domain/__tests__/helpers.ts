import { buildSeed } from '@/data/seed';
import { neutralPreferences, type PreferenceModel } from '@/domain/preferences';
import { recommend } from '@/domain/recommend';
import { reputationMap } from '@/domain/reputation';
import type { ExchangeRequest, Profile } from '@/domain/types';

export const NOW = Date.UTC(2026, 11, 7, 14);

export function seed() {
  return buildSeed(NOW);
}

export function englishRequest(overrides: Partial<ExchangeRequest> = {}): ExchangeRequest {
  return {
    id: 'req_test',
    ownerId: 'jordan',
    need: 'Conversational English practice',
    offers: ['Beginner piano lessons'],
    format: 'either',
    openToAlternatives: true,
    status: 'active',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

export function profile(overrides: Partial<Profile> & { id: string }): Profile {
  return {
    name: overrides.id,
    firstName: overrides.id,
    tagline: '',
    bio: '',
    area: 'central',
    availability: ['weekends'],
    preferredFormat: 'either',
    openToAlternatives: false,
    discoverable: true,
    skills: [],
    resources: [],
    interests: [],
    joinedAt: NOW,
    ...overrides,
  };
}

export function run(
  request: ExchangeRequest = englishRequest(),
  opts: { blocked?: string[]; dismissed?: string[]; preferences?: PreferenceModel; extraProfiles?: Profile[]; extraRequests?: ExchangeRequest[]; data?: ReturnType<typeof seed> } = {},
) {
  const data = opts.data ?? seed();
  const profiles = [...Object.values(data.profiles), ...(opts.extraProfiles ?? [])];
  return recommend({
    user: data.profiles.jordan!,
    request,
    profiles,
    requests: [...Object.values(data.requests), ...(opts.extraRequests ?? [])],
    reputation: reputationMap(profiles, data.reviews),
    preferences: opts.preferences ?? neutralPreferences(),
    blocked: opts.blocked,
    dismissed: opts.dismissed,
  });
}

export function byId(r: ReturnType<typeof run>, id: string) {
  return r.results.find((x) => x.candidateId === id);
}

export function exclusion(r: ReturnType<typeof run>, id: string) {
  return r.excluded.find((x) => x.candidateId === id);
}
