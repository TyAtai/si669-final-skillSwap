import AsyncStorage from '@react-native-async-storage/async-storage';

import { buildSeed } from '@/data/seed';
import { getBalance } from '@/domain/ledger';
import { SCHEMA_VERSION } from '@/domain/types';
import { STORAGE_KEY, simulatedActor, useAppStore } from '@/store/appStore';

const NOW = Date.UTC(2026, 11, 6, 17, 0, 0);
const flush = () => new Promise((r) => setTimeout(r, 0));

/** Resets in-memory state (which also writes `data: null`), then optionally plants a stored value, then hydrates. */
async function hydrateWith(stored?: string) {
  useAppStore.setState({ data: null, hydrated: false, hydrationNote: null, clock: () => NOW });
  await flush();
  await AsyncStorage.clear();
  if (stored !== undefined) await AsyncStorage.setItem(STORAGE_KEY, stored);
  await useAppStore.persist.rehydrate();
  await flush();
}

const envelope = (data: unknown, version = SCHEMA_VERSION) => JSON.stringify({ state: { data }, version });
const stored = async () => JSON.parse((await AsyncStorage.getItem(STORAGE_KEY))!) as { state: { data: unknown } };

describe('app store persistence', () => {
  it('seeds on first launch and persists the seed', async () => {
    await hydrateWith();
    const s = useAppStore.getState();
    expect(s.hydrated).toBe(true);
    expect(s.hydrationNote).toBe('seeded');
    expect(s.data).toEqual(buildSeed(NOW));
    expect((await stored()).state.data).toEqual(s.data);
  });

  it('exposes no data (and therefore no balance) before hydration', () => {
    useAppStore.setState({ data: null, hydrated: false });
    const r = useAppStore.getState().actions.toggleSave('post_sarah_bread');
    expect(r.ok).toBe(false);
    expect(useAppStore.getState().data).toBeNull();
  });

  it('restores valid persisted data instead of overwriting it with the seed', async () => {
    const custom = JSON.parse(JSON.stringify(buildSeed(NOW - 1000))) as ReturnType<typeof buildSeed>;
    custom.posts.post_sarah_bread!.title = 'Persisted title';
    await hydrateWith(envelope(custom));
    const s = useAppStore.getState();
    expect(s.hydrationNote).toBe('restored');
    expect(s.data!.posts.post_sarah_bread!.title).toBe('Persisted title');
  });

  it.each([
    ['malformed JSON', '{not json'],
    ['wrong shape', envelope({ hello: 'world' })],
    ['negative balance', envelope({ ...buildSeed(NOW), ledger: [{ id: 't', communityId: 'c_north', userId: 'u_jordan', type: 'hold', amount: 999, at: 0, memo: '' }] })],
    ['old schema version', envelope(buildSeed(NOW), SCHEMA_VERSION + 1)],
  ])('recovers from %s with a fresh seed', async (_label, raw) => {
    await hydrateWith(raw);
    const s = useAppStore.getState();
    expect(s.hydrated).toBe(true);
    expect(s.hydrationNote).toBe('recovered');
    expect(s.data).toEqual(buildSeed(NOW));
  });

  it('actions go through domain commands and persist atomically', async () => {
    await hydrateWith();
    const { actions } = useAppStore.getState();
    const before = useAppStore.getState().data!;

    const bad = actions.propose('post_daniel_bikes', {
      method: 'credit',
      obligations: [
        { fromUserId: 'u_daniel', kind: 'service', description: 'Tune-up', durationMin: 60 },
        { fromUserId: 'u_jordan', kind: 'credits', description: 'Credits', amount: 99999 },
      ],
      meeting: { when: 'Sat', area: 'Bursley' },
    });
    expect(bad.ok).toBe(false);
    expect(useAppStore.getState().data).toBe(before);

    const prop = actions.propose('post_daniel_bikes', {
      method: 'credit',
      obligations: [
        { fromUserId: 'u_daniel', kind: 'service', description: 'Tune-up', durationMin: 60 },
        { fromUserId: 'u_jordan', kind: 'credits', description: 'Credits', amount: 100 },
      ],
      meeting: { when: 'Sat', area: 'Bursley' },
    });
    if (!prop.ok) throw prop.error;
    const ex = actions.accept(prop.value, simulatedActor('u_daniel'));
    if (!ex.ok) throw ex.error;
    expect(getBalance(useAppStore.getState().data!, 'c_north', 'u_jordan')).toEqual({ available: 200, reserved: 100 });
    await flush();
    const persisted = (await stored()).state.data as typeof before;
    expect(getBalance(persisted, 'c_north', 'u_jordan')).toEqual({ available: 200, reserved: 100 });
  });

  it('resetDemo deterministically clears reservations, confirmations, and new records', async () => {
    await hydrateWith();
    const { actions } = useAppStore.getState();
    const prop = actions.propose('post_daniel_bikes', {
      method: 'credit',
      obligations: [
        { fromUserId: 'u_daniel', kind: 'service', description: 'Tune-up', durationMin: 60 },
        { fromUserId: 'u_jordan', kind: 'credits', description: 'Credits', amount: 100 },
      ],
      meeting: { when: 'Sat', area: 'Bursley' },
    });
    if (!prop.ok) throw prop.error;
    const ex = actions.accept(prop.value, simulatedActor('u_daniel'));
    if (!ex.ok) throw ex.error;
    actions.confirmCompletion(ex.value);
    actions.setActiveCommunity('c_umsi');

    actions.resetDemo();
    const s = useAppStore.getState();
    expect(s.data).toEqual(buildSeed(NOW));
    expect(s.data!.activeCommunityId).toBe('c_north');
    expect(getBalance(s.data!, 'c_north', 'u_jordan')).toEqual({ available: 300, reserved: 0 });
    await flush();
    expect((await stored()).state.data).toEqual(buildSeed(NOW));
  });
});
