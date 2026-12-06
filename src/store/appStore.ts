/**
 * Central app store. Screens call these actions; actions delegate every business rule to pure domain
 * commands via `runCommand`, which commits all-or-nothing. The store only persists `data`.
 *
 * Hydration contract:
 * - `data` is `null` and `hydrated` is `false` until AsyncStorage has been read. The UI gate shows nothing
 *   balance-related until then.
 * - If storage holds valid data for the current schema, it is used as-is — the seed never overwrites it.
 * - If storage is empty, malformed, or from another schema version, a fresh deterministic seed is created.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { buildSeed } from '@/data/seed';
import { isValidAppData } from '@/data/validate';
import * as D from '@/domain';
import type { Actor, AppData, Id, Terms } from '@/domain/types';

export const STORAGE_KEY = 'skillswap/app-data';

export type HydrationNote = 'restored' | 'seeded' | 'recovered';

export type AppStore = {
  data: AppData | null;
  hydrated: boolean;
  hydrationNote: HydrationNote | null;
  /** Injectable clock — tests pin it; the app uses Date.now. */
  clock: () => number;
  actions: Actions;
};

type R<T = void> = D.Result<T>;

export type Actions = {
  finishHydration: (stored: unknown) => void;
  resetDemo: () => void;
  setActiveCommunity: (communityId: Id) => R;
  joinCommunity: (communityId: Id) => R<{ grantedStarter: boolean }>;
  leaveCommunity: (communityId: Id) => R;
  createPost: (post: D.PostInput) => R<Id>;
  editPost: (postId: Id, changes: Parameters<typeof D.editPost>[1]['changes']) => R;
  closePost: (postId: Id) => R;
  withdrawPost: (postId: Id) => R;
  toggleSave: (postId: Id) => R<boolean>;
  thankPost: (postId: Id) => R;
  propose: (postId: Id, terms: Terms, toUserId?: Id) => R<Id>;
  counter: (proposalId: Id, terms: Terms, as?: Actor) => R;
  accept: (proposalId: Id, as?: Actor) => R<Id>;
  decline: (proposalId: Id, as?: Actor) => R;
  withdrawProposal: (proposalId: Id, as?: Actor) => R;
  startExchange: (exchangeId: Id, as?: Actor) => R;
  confirmCompletion: (exchangeId: Id, as?: Actor) => R<D.ExchangeStatus>;
  cancelExchange: (exchangeId: Id, reason?: string, as?: Actor) => R;
  disputeExchange: (exchangeId: Id, reason: string, as?: Actor) => R<Id>;
  resolveDispute: (exchangeId: Id, outcome: 'complete' | 'cancel', note: string) => R;
  leaveAppreciation: (exchangeId: Id, note: string, as?: Actor) => R<Id>;
  sendMessage: (conversationId: Id, body: string, as?: Actor) => R<Id>;
  markNotificationsRead: () => R;
};

const NOT_READY = new D.DomainError('NOT_FOUND', 'App data is still loading.');
const INCOMPATIBLE = { incompatible: true } as const;
const CORRUPT = { corrupt: true } as const;
/** Raw persisted `data` captured during hydration, before validation. */
let storedPayload: unknown = null;

/** Demo control: act as a fictional member. Always flagged `simulated` so the UI can label it. */
export const simulatedActor = (userId: Id): Actor => ({ userId, simulated: true });

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => {
      /** Runs a domain command against current data; commits only on success. */
      function exec<I, O>(cmd: D.Command<I, O>, input: (me: Actor) => I, as?: Actor): R<O> {
        const data = get().data;
        if (!data) return { ok: false, error: NOT_READY };
        const me: Actor = as ?? { userId: data.currentUserId, simulated: false };
        const { state, result } = D.runCommand(data, cmd, input(me), { now: get().clock() });
        if (result.ok) set({ data: state });
        return result;
      }

      return {
        data: null,
        hydrated: false,
        hydrationNote: null,
        clock: () => Date.now(),
        actions: {
          finishHydration: (stored) => {
            if (get().hydrated) return;
            if (stored != null && isValidAppData(stored)) {
              set({ data: stored, hydrated: true, hydrationNote: 'restored' });
            } else {
              set({ data: buildSeed(get().clock()), hydrated: true, hydrationNote: stored == null ? 'seeded' : 'recovered' });
            }
          },
          resetDemo: () => set({ data: buildSeed(get().clock()), hydrated: true, hydrationNote: 'seeded' }),
          setActiveCommunity: (communityId) => exec(D.setActiveCommunity, () => ({ communityId })),
          joinCommunity: (communityId) => exec(D.joinCommunity, (me) => ({ userId: me.userId, communityId })),
          leaveCommunity: (communityId) => exec(D.leaveCommunity, (me) => ({ userId: me.userId, communityId })),
          createPost: (post) => exec(D.createPost, (actor) => ({ actor, post })),
          editPost: (postId, changes) => exec(D.editPost, (actor) => ({ actor, postId, changes })),
          closePost: (postId) => exec(D.closePost, (actor) => ({ actor, postId })),
          withdrawPost: (postId) => exec(D.withdrawPost, (actor) => ({ actor, postId })),
          toggleSave: (postId) => exec(D.toggleSavePost, (me) => ({ userId: me.userId, postId })),
          thankPost: (postId) => exec(D.thankPost, (me) => ({ userId: me.userId, postId })),
          propose: (postId, terms, toUserId) => exec(D.proposeExchange, (actor) => ({ actor, postId, terms, toUserId })),
          counter: (proposalId, terms, as) => exec(D.counterProposal, (actor) => ({ actor, proposalId, terms }), as),
          accept: (proposalId, as) => exec(D.acceptProposal, (actor) => ({ actor, proposalId }), as),
          decline: (proposalId, as) => exec(D.declineProposal, (actor) => ({ actor, proposalId }), as),
          withdrawProposal: (proposalId, as) => exec(D.withdrawProposal, (actor) => ({ actor, proposalId }), as),
          startExchange: (exchangeId, as) => exec(D.startExchange, (actor) => ({ actor, exchangeId }), as),
          confirmCompletion: (exchangeId, as) => exec(D.confirmCompletion, (actor) => ({ actor, exchangeId }), as),
          cancelExchange: (exchangeId, reason, as) => exec(D.cancelExchange, (actor) => ({ actor, exchangeId, reason }), as),
          disputeExchange: (exchangeId, reason, as) => exec(D.disputeExchange, (actor) => ({ actor, exchangeId, reason }), as),
          resolveDispute: (exchangeId, outcome, note) =>
            exec(D.resolveDispute, (actor) => ({ actor, exchangeId, outcome, note }), simulatedActor('moderator')),
          leaveAppreciation: (exchangeId, note, as) => exec(D.leaveAppreciation, (actor) => ({ actor, exchangeId, note }), as),
          sendMessage: (conversationId, body, as) => exec(D.sendMessage, (actor) => ({ actor, conversationId, body }), as),
          markNotificationsRead: () => exec(D.markNotificationsRead, (me) => ({ userId: me.userId })),
        },
      };
    },
    {
      name: STORAGE_KEY,
      version: D.SCHEMA_VERSION,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ data: s.data }),
      // Never auto-merge untrusted data: capture the stored payload and let `finishHydration` validate it.
      merge: (persisted, current) => {
        storedPayload = (persisted as { data?: unknown } | undefined)?.data ?? null;
        return current;
      },
      // Older/newer schema versions are not migrated in the prototype: they are replaced by a fresh seed.
      migrate: () => ({ data: INCOMPATIBLE }),
      onRehydrateStorage: () => (_state, error) => {
        useAppStore.getState().actions.finishHydration(error ? CORRUPT : storedPayload);
        storedPayload = null;
      },
    },
  ),
);

export const useActions = () => useAppStore((s) => s.actions);
