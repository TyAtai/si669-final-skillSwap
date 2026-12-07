/**
 * Application state (Zustand + AsyncStorage persistence).
 * The store orchestrates pure domain functions; it holds no business rules of its own.
 * Recommendations are never stored: they are recalculated from state by selectors.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { buildSeed, type SeedData } from '@/data/seed';
import { counterpartReview, counterpartScript, type CounterpartStep } from '@/domain/counterpart';
import { areaRelation } from '@/domain/location';
import { CATEGORY_LABELS, CONCEPTS_BY_ID, type CategoryId } from '@/domain/matching/concepts';
import { defaultProvider } from '@/domain/matching/semantic';
import { applyEvent, type BehaviorEvent, type BehaviorEventType, type PreferenceModel } from '@/domain/preferences';
import * as swapsDomain from '@/domain/swaps';
import { discoveryRanks } from './derive';
import type { ExchangeRequest, MatchClassification, Message, Profile, Review, SwapTerms } from '@/domain/types';

export const SCHEMA_VERSION = 3;

export type LearningSummary = {
  at: number;
  partnerId: string;
  preferenceChanges: { label: string; before: number; after: number }[];
  rankChanges: { candidateId: string; before: number; after: number }[];
};

export type AppData = SeedData & { lastLearning: LearningSummary | null };

type EventContext = { offerCategory?: CategoryId | null; requestCategory?: CategoryId | null; format?: SwapTerms['format']; near?: boolean };

type Actions = {
  createRequest: (input: Omit<ExchangeRequest, 'id' | 'ownerId' | 'createdAt' | 'updatedAt' | 'status'>) => string;
  updateRequest: (id: string, input: Partial<Omit<ExchangeRequest, 'id' | 'ownerId'>>) => void;
  closeRequest: (id: string) => void;
  logEvent: (type: BehaviorEventType, candidateId: string, ctx?: EventContext) => void;
  toggleSave: (candidateId: string) => void;
  dismiss: (requestId: string, candidateId: string, ctx?: EventContext) => void;
  startConversation: (partnerId: string, opts?: { requestId?: string; classification?: MatchClassification; ctx?: EventContext }) => string;
  sendMessage: (conversationId: string, text: string) => void;
  markRead: (conversationId: string) => void;
  proposeSwap: (conversationId: string, terms: SwapTerms) => string;
  reviseSwap: (swapId: string, terms: SwapTerms) => void;
  acceptSwap: (swapId: string) => void;
  declineSwap: (swapId: string) => void;
  cancelSwap: (swapId: string) => void;
  markComplete: (swapId: string) => void;
  submitReview: (swapId: string, review: Pick<Review, 'rating' | 'reliability' | 'communication' | 'completedAsAgreed' | 'comment'>) => LearningSummary;
  updateProfile: (patch: Partial<Profile>) => void;
  setBlocked: (userId: string, blocked: boolean) => void;
  clearLearning: () => void;
  resetDemo: () => void;
};

export type AppState = { data: AppData; hydrated: boolean } & Actions;

const freshData = (): AppData => ({ ...buildSeed(Date.now()), lastLearning: null });

const timers = new Set<ReturnType<typeof setTimeout>>();
function later(ms: number, fn: () => void) {
  const t = setTimeout(() => {
    timers.delete(t);
    fn();
  }, ms);
  timers.add(t);
}

function categoryOfText(text: string): CategoryId | null {
  const id = defaultProvider.concepts(text)[0];
  return id ? CONCEPTS_BY_ID[id]?.category ?? null : null;
}

/** Preference-relevant context for an agreed swap, derived from its structured terms (not messages). */
function swapContext(data: AppData, swapId: string): EventContext {
  const swap = data.swaps[swapId]!;
  const me = data.profiles[data.currentUserId]!;
  const partner = data.profiles[swap.partnerId]!;
  const rel = areaRelation(me.area, partner.area);
  return {
    offerCategory: categoryOfText(swap.terms.userGives),
    requestCategory: categoryOfText(swap.terms.partnerGives),
    format: swap.terms.format,
    near: swap.terms.format === 'remote' ? undefined : rel === 'same' || rel === 'nearby',
  };
}

function preferenceRows(p: PreferenceModel): Record<string, number> {
  const rows: Record<string, number> = {};
  for (const [k, v] of Object.entries(p.offerCategory)) rows[`Sharing ${CATEGORY_LABELS[k as CategoryId].toLowerCase()}`] = v ?? 0;
  for (const [k, v] of Object.entries(p.requestCategory)) rows[`Learning ${CATEGORY_LABELS[k as CategoryId].toLowerCase()}`] = v ?? 0;
  rows['In-person swaps'] = p.format.in_person;
  rows['Remote swaps'] = p.format.remote;
  rows['Partners close by'] = p.closeness;
  return rows;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => {
      const now = () => Date.now();
      const nextId = (prefix: string) => {
        const seq = get().data.seq + 1;
        set((s) => ({ data: { ...s.data, seq } }));
        return `${prefix}_${seq}`;
      };
      const patch = (fn: (d: AppData) => Partial<AppData>) => set((s) => ({ data: { ...s.data, ...fn(s.data) } }));

      const addMessage = (m: Omit<Message, 'id' | 'at'> & { at?: number }) => {
        const id = nextId('msg');
        const at = m.at ?? now();
        patch((d) => ({
          messages: [...d.messages, { ...m, id, at }],
          conversations: {
            ...d.conversations,
            [m.conversationId]: { ...d.conversations[m.conversationId]!, updatedAt: at },
          },
        }));
      };

      const recordEvent = (type: BehaviorEventType, candidateId: string, ctx: EventContext = {}) => {
        const event: BehaviorEvent = {
          type,
          at: now(),
          candidateId,
          offerCategory: ctx.offerCategory ?? undefined,
          requestCategory: ctx.requestCategory ?? undefined,
          format: ctx.format,
          near: ctx.near,
        };
        patch((d) => ({ events: [...d.events, event], preferences: applyEvent(d.preferences, event) }));
      };

      const runCounterpart = (conversationId: string, step: CounterpartStep, swapId?: string) => {
        const conv = get().data.conversations[conversationId];
        const partner = conv && get().data.profiles[conv.partnerId];
        if (!conv || !partner) return;
        let delay = 0;
        for (const a of counterpartScript(partner, step)) {
          delay += a.delayMs;
          later(delay, () => {
            const data = get().data;
            if (!data.conversations[conversationId]) return; // reset happened
            if (a.action === 'accept' && swapId) {
              const swap = data.swaps[swapId];
              if (!swap || swap.status !== 'proposed') return;
              const next = swapsDomain.acceptSwap(swap, 'partner', swap.version, now());
              patch((d) => ({ swaps: { ...d.swaps, [swapId]: next } }));
              if (next.status === 'active') recordEvent('proposal_accepted', partner.id, swapContext(get().data, swapId));
            }
            if (a.action === 'confirm_completion' && swapId) {
              const swap = data.swaps[swapId];
              if (!swap || swap.status !== 'active') return;
              const next = swapsDomain.confirmCompletion(swap, 'partner', now());
              patch((d) => ({ swaps: { ...d.swaps, [swapId]: next } }));
              if (next.status === 'completed') {
                recordEvent('completed', partner.id, swapContext(get().data, swapId));
                const r = counterpartReview(partner);
                patch((d) => ({
                  reviews: [
                    ...d.reviews,
                    {
                      id: `rev_${swapId}_${partner.id}`,
                      swapId,
                      authorId: partner.id,
                      subjectId: d.currentUserId,
                      completedAsAgreed: true,
                      at: now(),
                      ...r,
                    },
                  ],
                }));
              }
            }
            addMessage({ conversationId, from: partner.id, text: a.text, simulated: true, swapId: a.action ? swapId : undefined });
          });
        }
      };

      return {
        data: freshData(),
        hydrated: false,

        createRequest: (input) => {
          const id = nextId('req');
          const t = now();
          patch((d) => ({
            requests: {
              ...d.requests,
              [id]: { ...input, id, ownerId: d.currentUserId, status: 'active', createdAt: t, updatedAt: t },
            },
          }));
          return id;
        },

        updateRequest: (id, input) =>
          patch((d) => ({ requests: { ...d.requests, [id]: { ...d.requests[id]!, ...input, updatedAt: now() } } })),

        closeRequest: (id) =>
          patch((d) => ({ requests: { ...d.requests, [id]: { ...d.requests[id]!, status: 'closed', updatedAt: now() } } })),

        logEvent: (type, candidateId, ctx) => recordEvent(type, candidateId, ctx),

        toggleSave: (candidateId) => {
          const saved = get().data.saved.includes(candidateId);
          patch((d) => ({ saved: saved ? d.saved.filter((x) => x !== candidateId) : [...d.saved, candidateId] }));
          if (!saved) recordEvent('save', candidateId);
        },

        dismiss: (requestId, candidateId, ctx) => {
          patch((d) => ({
            dismissed: { ...d.dismissed, [requestId]: [...(d.dismissed[requestId] ?? []), candidateId] },
          }));
          recordEvent('dismiss', candidateId, ctx);
        },

        startConversation: (partnerId, opts = {}) => {
          const existing = Object.values(get().data.conversations).find((c) => c.partnerId === partnerId);
          if (existing) return existing.id;
          const id = nextId('conv');
          const t = now();
          patch((d) => ({
            conversations: {
              ...d.conversations,
              [id]: {
                id,
                partnerId,
                requestId: opts.requestId,
                origin: opts.requestId && opts.classification ? { requestId: opts.requestId, classification: opts.classification } : undefined,
                createdAt: t,
                updatedAt: t,
                lastReadAt: t,
              },
            },
          }));
          recordEvent('contact', partnerId, opts.ctx);
          return id;
        },

        sendMessage: (conversationId, text) => {
          const trimmed = text.trim();
          if (!trimmed) return;
          const before = get().data.messages.filter((m) => m.conversationId === conversationId);
          const isFirst = !before.some((m) => m.from === get().data.currentUserId);
          const partnerHasSpoken = before.some((m) => m.from !== get().data.currentUserId && m.from !== 'system');
          addMessage({ conversationId, from: get().data.currentUserId, text: trimmed });
          get().markRead(conversationId);
          runCounterpart(conversationId, isFirst && !partnerHasSpoken ? 'first_message' : 'reply');
        },

        markRead: (conversationId) =>
          patch((d) => ({
            conversations: {
              ...d.conversations,
              [conversationId]: { ...d.conversations[conversationId]!, lastReadAt: now() + 1 },
            },
          })),

        proposeSwap: (conversationId, terms) => {
          const conv = get().data.conversations[conversationId]!;
          const id = nextId('swap');
          const swap = swapsDomain.createSwap({
            id,
            conversationId,
            partnerId: conv.partnerId,
            requestId: conv.requestId,
            terms,
            proposer: 'user',
            now: now(),
          });
          patch((d) => ({ swaps: { ...d.swaps, [id]: swap } }));
          addMessage({ conversationId, from: get().data.currentUserId, text: 'Sent a swap proposal', swapId: id });
          runCounterpart(conversationId, 'proposal', id);
          return id;
        },

        reviseSwap: (swapId, terms) => {
          const swap = get().data.swaps[swapId]!;
          const next = swapsDomain.reviseSwap(swap, terms, 'user', now());
          patch((d) => ({ swaps: { ...d.swaps, [swapId]: next } }));
          addMessage({ conversationId: swap.conversationId, from: get().data.currentUserId, text: `Updated the proposal (version ${next.version})`, swapId });
          runCounterpart(swap.conversationId, 'proposal', swapId);
        },

        acceptSwap: (swapId) => {
          const swap = get().data.swaps[swapId]!;
          const next = swapsDomain.acceptSwap(swap, 'user', swap.version, now());
          patch((d) => ({ swaps: { ...d.swaps, [swapId]: next } }));
          if (next.status === 'active') recordEvent('proposal_accepted', swap.partnerId, swapContext(get().data, swapId));
        },

        declineSwap: (swapId) => {
          const swap = get().data.swaps[swapId]!;
          patch((d) => ({ swaps: { ...d.swaps, [swapId]: swapsDomain.declineSwap(swap, 'user', now()) } }));
        },

        cancelSwap: (swapId) => {
          const swap = get().data.swaps[swapId]!;
          patch((d) => ({ swaps: { ...d.swaps, [swapId]: swapsDomain.cancelSwap(swap, 'user', now()) } }));
          addMessage({ conversationId: swap.conversationId, from: 'system', text: 'You cancelled this swap.' });
        },

        markComplete: (swapId) => {
          const swap = get().data.swaps[swapId]!;
          const next = swapsDomain.confirmCompletion(swap, 'user', now());
          patch((d) => ({ swaps: { ...d.swaps, [swapId]: next } }));
          addMessage({ conversationId: swap.conversationId, from: 'system', text: 'You marked the swap as complete.' });
          runCounterpart(swap.conversationId, 'completion', swapId);
        },

        submitReview: (swapId, input) => {
          const data = get().data;
          const swap = data.swaps[swapId]!;
          const problem = swapsDomain.canReview(swap, data.currentUserId, swap.partnerId, data.currentUserId, data.reviews);
          if (problem) throw new swapsDomain.SwapError(problem);
          swapsDomain.validateReview(input);

          patch((d) => ({
            reviews: [
              ...d.reviews,
              { ...input, id: nextId('rev'), swapId, authorId: d.currentUserId, subjectId: swap.partnerId, at: now() },
            ],
          }));
          recordEvent(input.rating >= 4 ? 'review_positive' : 'review_negative', swap.partnerId, swapContext(get().data, swapId));

          const after = get().data;
          const afterPrefs = preferenceRows(after.preferences);
          const afterRanks = discoveryRanks(after);
          const startRanks = discoveryRanks(after, true);
          // Compared with the neutral starting point: every learned weight begins at 0.
          const learning: LearningSummary = {
            at: now(),
            partnerId: swap.partnerId,
            preferenceChanges: Object.entries(afterPrefs)
              .map(([label, v]) => ({ label, before: 0, after: v }))
              .filter((r) => Math.abs(r.after - r.before) >= 0.01)
              .sort((a, b) => Math.abs(b.after - b.before) - Math.abs(a.after - a.before)),
            rankChanges: Object.entries(afterRanks)
              .map(([candidateId, rank]) => ({ candidateId, before: startRanks[candidateId] ?? rank, after: rank }))
              .filter((r) => r.before !== r.after),
          };
          patch(() => ({ lastLearning: learning }));
          return learning;
        },

        updateProfile: (p) =>
          patch((d) => ({ profiles: { ...d.profiles, [d.currentUserId]: { ...d.profiles[d.currentUserId]!, ...p } } })),

        setBlocked: (userId, blocked) =>
          patch((d) => ({ blocked: blocked ? [...new Set([...d.blocked, userId])] : d.blocked.filter((x) => x !== userId) })),

        clearLearning: () => patch(() => ({ lastLearning: null })),

        resetDemo: () => {
          timers.forEach(clearTimeout);
          timers.clear();
          set({ data: freshData() });
        },
      };
    },
    {
      name: 'skillswap-v2',
      version: SCHEMA_VERSION,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ data: s.data }),
      migrate: () => ({ data: freshData() }) as unknown as AppState,
      onRehydrateStorage: () => (state) => {
        if (state && (!state.data || !state.data.profiles)) state.data = freshData();
        useAppStore.setState({ hydrated: true });
      },
    },
  ),
);
