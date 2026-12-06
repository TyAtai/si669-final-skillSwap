# SkillSwap — Architecture

## 1. Stack

| Concern | Choice | Why |
|---|---|---|
| Runtime | **Expo SDK 58** (RN 0.88, React 19.3) | Current SDK; same as Week‑9/10 coursework |
| Language | TypeScript (strict) | Typed domain model, safer ledger logic |
| Navigation | **Expo Router** (`src/app/`) | File routes, tabs + stacks + modals; used in week‑9 |
| UI kit | **Custom components on our own tokens** (no React Native Paper) | Reference is iOS-flavored, pill/soft-card style; Paper's Material look would fight it and add a large dependency |
| Icons | `@expo/vector-icons` | Bundled with Expo, Expo Go-safe |
| Fonts | `@expo-google-fonts/inter` + `expo-font` | Licensed, projector-legible |
| State | **Zustand** (+ `persist` → AsyncStorage) — *approved* | Minimal boilerplate; store only orchestrates pure domain functions. Hydration is async: a gate renders a loading state until `hasHydrated`, and seed loading/migration happens once in `onRehydrateStorage`. |
| Persistence | `@react-native-async-storage/async-storage` | Single versioned JSON snapshot; small dataset; deterministic reset |
| Extras (Expo Go-safe) | `expo-image`, `expo-image-picker`, `expo-haptics`, `react-native-safe-area-context`, `react-native-screens` | Images, optional post photo, haptics |
| Tests | `jest-expo` + Jest; `@testing-library/react-native` for a few screens | Matches coursework |
| Lint | `eslint-config-expo` (flat) | `npx expo lint` |

No native modules outside Expo Go → runs in Expo Go and on the iOS simulator without a dev build.

**SDK 58 notes learned in Phase 1**
- Tabs: import `Tabs` from `expo-router/js-tabs` (root export deprecated). Custom `tabBar` receives
  `{ state, emitter, navigateToTab }` — not a `navigation` object.
- `react-native-reanimated` / `react-native-worklets` are pinned as direct deps at the Expo Go–bundled versions
  (4.7.1 / 0.13.0). expo-router otherwise pulls newer transitive versions → native/JS mismatch crash in Expo Go
  (expo-doctor does not catch it).
- `expo-asset` must be a direct dependency (expo-font requires it in Jest).
- Reanimated's babel plugin warns on any inline style reading a `.value` property — avoid naming plain data
  fields `value` when used inside styles.
- Animated values: create with `useState(() => new Animated.Value(x))`, not `useRef(...).current` (React
  Compiler lint rule `react-hooks/refs`).
No chart library: dashboard bars are plain Views (fewer deps, crisp on projector).

## 2. Layers

```
src/
  app/                 Expo Router routes ONLY (thin screens: read selectors, call store actions)
  features/            Screen composites (PostCard, CommunitySwitcher, postView mappers…)
  ui/                  theme/ (tokens) + components/ (design-system primitives)
  store/
    appStore.ts        Zustand + persist(AsyncStorage); actions wrap domain commands via runCommand
    selectors.ts       read hooks: select the single `data` snapshot, derive with useMemo
  domain/              PURE business logic — no React, no IO (immer drafts only)
    types.ts           entities, status unions, AppData, SCHEMA_VERSION
    errors.ts          DomainError + codes, Result, invariant/fail
    money.ts           minor units, STARTER_GRANT, MAX_TRANSFER, amount validation, 1 credit/hr reference
    state.ts           Command type, runCommand (atomic), nextId, membership guards
    ledger.ts          balance derivation, starter grant, hold/release/settle (only writer of WalletTx)
    terms.ts           per-method terms validation, frozen snapshots
    proposals.ts       propose/counter/accept/decline/withdraw
    exchanges.ts       exchange transition table: start/confirm/cancel/dispute/resolve, appreciation
    posts.ts           create/edit/close/withdraw/save/thank, community feed
    communities.ts     join/leave/active community
    activity.ts        conversations, system messages, notifications
    impact.ts          dashboard derivation (baseline ⊕ recorded exchanges)
    matching.ts        rule-based reciprocal / credit / earn matches with reason strings
  data/
    seed/              fixtures.ts (people, communities, posts, baselines) + index.ts buildSeed(now)
    validate.ts        isValidAppData: shape + invariants (no negative wallets) for persisted snapshots
    images.ts          bundled-photo registry (keys → require), initials fallback
  utils/               time (timeAgo, greeting), useNow, credit formatting, avatar tints
```

Rules: `app/` → `features/` → `ui/`; `store/` → `domain/` + `data/`; `domain/` imports nothing app-specific.

**Commands.** Every state change is a domain command:

```ts
type Ctx = { now: number };
type Command<I, O = void> = (draft: Draft<AppData>, input: I, ctx: Ctx) => O;
runCommand(state, command, input, ctx) // → { state, result: Result<O> }
```

`runCommand` runs the command inside immer `produce`. If any guard throws a `DomainError`, the draft is discarded
and the **original state object** is returned — ledger entries, exchange status, messages and notifications commit
together or not at all. IDs come from a persisted counter (`nextId(draft, 'ex')` → `ex_1042`), so the same command
sequence always yields the same IDs. The clock is injected (`ctx.now`); domain code never calls `Date.now()`.

## 3. Domain model

Authoritative definitions: `src/domain/types.ts`. Highlights:

- `AppData` = normalized `Record<Id, T>` maps (users, communities, memberships, posts, proposals, exchanges,
  conversations, messages, notifications, reviews, reports, impactBaselines) + `ledger: WalletTx[]` +
  `currentUserId` + `activeCommunityId` (the single source of truth for the active community) + `seq` +
  `schemaVersion`.
- `Membership.id = communityId:userId`; leaving sets `status: 'left'` (history kept). Starter-grant eligibility is
  determined from the **ledger**, not a membership flag, so rejoining can never re-grant.
- `Obligation { fromUserId, kind: service|goods|credits, description, durationMin?, quantity?, postId?, amount? }`.
- `Proposal.revisions[]` keeps every offer/counter (with `simulated`); `awaitingUserId` encodes whose turn it is.
- `Exchange.terms` is a deep-copied snapshot taken at acceptance; later post edits never change it.
- `Message.authorId: null` = system event; `simulated: true` marks demo-controlled counterpart actions.
- `ImpactBaseline` holds fictional pre-demo totals, plus `connectionPairs` (sorted `"a|b"`) for modeled members so
  new exchanges between the same people aren't double-counted, and anonymous counts for unmodeled members.

Wallet = `(communityId, userId)`; **balances are derived** from the ledger, never stored:
`available = Σ starter_grant + transfer_in + release − hold`, `reserved = Σ hold − release − transfer_out`.

## 4. Key rules

**Ledger** (`ledger.ts` is the only code that appends `WalletTx`)
- Amounts: safe positive integers ≤ `MAX_TRANSFER` (50 credits); zero, negative, fractional, NaN/∞ and
  non-numbers → `INVALID_AMOUNT`.
- `grantStarterCredits` — 200 minor; requires demo verification, active membership and no prior grant for that
  `(community, user)` in the ledger.
- `holdCredits` on accept — both parties must be active members of the exchange's community (`CROSS_COMMUNITY` /
  `NOT_A_MEMBER` otherwise); one hold per exchange; rejects if `available < amount`.
- `releaseHold` on cancel / dispute-cancel; `settleHold` on mutual completion / dispute-complete. Each checks that
  the hold is unresolved, so settlement/release happens **exactly once** (`ALREADY_SETTLED`).
- Gift and swap exchanges never touch the ledger. Only starter grants issue credits; nothing burns them.

**Exchange state machine** (`exchanges.ts`, `TRANSITIONS` table)
```
scheduled --start--> in_progress
scheduled|in_progress|awaiting_confirmation --confirm (1st)--> awaiting_confirmation
                                            --confirm (2nd distinct)--> completed  (+ settle)
scheduled|in_progress|awaiting_confirmation --cancel--> cancelled                 (+ release)
scheduled|in_progress|awaiting_confirmation --dispute--> disputed                 (credits stay reserved)
disputed --resolve(complete)--> completed (+ settle) | --resolve(cancel)--> cancelled (+ release)
```
Guards: participant-only (`NOT_A_PARTICIPANT`), each user confirms once (`ALREADY_CONFIRMED`), completed/cancelled
are terminal (`INVALID_TRANSITION`). Dispute resolution is a simulated community-moderator action in the prototype.
Completing goods tied to a post reduces its `quantity` and closes it at 0.

**Proposals** — terms validated per method (gift: one giver, no credits; swap: both give, no credits; credit: one
provider, exactly one credits line from the other side, payer gives nothing else). Turn-taking via
`awaitingUserId`: only the awaiting side counters/accepts/declines; only the other side withdraws. Blocked members,
non-members, closed posts and duplicate open proposals are rejected.

**Impact** — `deriveImpact(data, communityId, now) = baseline ⊕ f(completed exchanges)`:
minutes from service `durationMin` (never credits); surplus = goods quantity; connections = baseline pairs ∪
sorted participant pairs + anonymous baseline count; active participants = distinct users with a completion in
the last 30 days + anonymous baseline count; method breakdown summed. Pure, so it can't double-count and reset
is trivial.

**Matching** (minimal in Phase 2, rule-based — not AI) — per active community, edge `A→B` if A has an open offer
in a category B needs, B has an open request in a category A lists as a skill, or A's skill is one of B's needs.
2-cycle → "reciprocal" (direct swap); one-way toward the viewer on a credit-friendly post → "credit" with
`affordable` from the viewer's available balance; one-way from the viewer to a request → "earn". Each carries a
human-readable `reason`. 3–4 member cycles remain P2.

## 5. Persistence & demo

- `persist` middleware with `createJSONStorage(AsyncStorage)`, key `skillswap/app-data`, `version: SCHEMA_VERSION`,
  `partialize` → `{ data }` only.
- **Hydration**: `data` is `null` and `hydrated` false until storage is read; the root layout keeps the splash up
  until then, so no screen renders a placeholder balance. A custom `merge` captures the raw stored payload without
  merging it; `finishHydration` then uses it only if `isValidAppData` passes (shape, schema version, safe positive
  ledger amounts, no negative wallet). Empty → seed (`seeded`); invalid / unparsable / other version → fresh seed
  (`recovered`). Valid data is never overwritten by the seed.
- Store actions call `runCommand` with `now = clock()` and commit only on success; every committed `set`
  persists the whole snapshot.
- Seed (`buildSeed(now)`): base entities with fixed IDs; all history (starter grants, past exchanges, transfers,
  messages, a pending incoming proposal) is generated by running the **real domain commands** with past
  timestamps, so seeded balances always agree with the ledger. Times are relative to `now`.
- `resetDemo()` = replace `data` with `buildSeed(now)` — clears new posts, proposals, exchanges, reservations,
  confirmations, messages, and resets the active community. Exposed on `/demo` with an inline confirm step.
- Demo counterpart actions run the same commands with `actor.simulated = true`; events and system messages carry
  the flag for "Simulated" labels.

## 6. Navigation map (Expo Router)

```
src/app/
  _layout.tsx                    providers, fonts, hydration gate, root Stack
  (tabs)/_layout.tsx             Tabs: index · community · create · activity · profile
  (tabs)/index.tsx               Discover
  (tabs)/community.tsx           Active community + impact
  (tabs)/create.tsx              placeholder; tab press intercepted → router.push('/post/new')
  (tabs)/activity.tsx            Messages / Proposals / Exchanges / Notifications (segmented)
  (tabs)/profile.tsx             My profile, wallet entry, demo settings entry
  post/new.tsx                   modal: offer vs request → form
  post/[id].tsx                  post detail + CTAs + match explanation
  post/[id]/edit.tsx
  proposal/new.tsx               modal: method picker → obligations → credits → meeting → review
  proposal/[id].tsx              respond: accept / decline / counter (+ demo controls)
  exchange/[id].tsx              timeline, confirm, cancel, dispute (+ demo controls)
  wallet.tsx                     balances + ledger + explainer (active community)
  community/browse.tsx           discover/join communities
  community/[id].tsx             any community's detail
  community/[id]/members.tsx
  member/[id].tsx
  profile/edit.tsx
  chat/[id].tsx
  notifications.tsx
  demo.tsx                       reset demo, toggle demo controls
```

## 7. Firebase path (planned, not in P0)

`DataSource` gets a Firestore implementation for reads/writes of posts, profiles, messages. **Ledger and exchange
transitions would move to Cloud Functions** (callable, `runTransaction`, idempotency key = `exchangeId+op`) with
security rules denying client writes to `walletTx`. The same pure domain functions can be reused server-side. Until
then, README states that multi-user sync and server-side ledger enforcement are simulated.

## 8. Testing

- Domain (`src/domain/__tests__`): amount validation; starter grant once / not for unverified / no re-grant on
  rejoin; reserve, release, settle exactly once; insufficient balance and double-spend; wallet isolation and
  cross-community rejection; credit conservation; per-method terms validation; membership/blocking/duplicate
  proposals; counteroffer turn-taking and frozen terms; atomic failure (state object unchanged); full exchange
  lifecycle incl. disputes holding credits; swaps/gifts leaving balances untouched; post quantity draw-down;
  appreciation rules; simulated labels; posts/feed/community rules; impact baseline ⊕ recorded without double
  counting; matching (reciprocal, credit, earn, unaffordable).
- Seed (`src/data/__tests__`): determinism, referential integrity, balances = ledger, conservation, incoming
  request, golden-path matches, and a **domain-level golden-path run** (swap with Sarah → credits with Daniel →
  impact +2).
- Store (`src/store/__tests__`): first-launch seed, no data before hydration, restore without overwrite, recovery
  from malformed JSON / wrong shape / negative balance / other schema version, atomic actions persisted,
  deterministic reset.
- Component (light): PostCard copy/CTAs; theme contrast.
- Manual: golden path on iOS simulator each phase.

## 9. Dependency audit (2026-12-06)

`npm audit` reports 22 **moderate** advisories, all rooted in `minimatch` / `glob` (ReDoS and glob CLI issues)
pulled in by test tooling — `jest`, `jest-expo`, `babel-jest`, `babel-plugin-istanbul`, `test-exclude`,
`@jest/*`, `@react-native/jest-preset` — and by `@expo/fingerprint` (build-time project hashing, reached via
`expo`). None of these packages ship in the app bundle; exploitation would need attacker-controlled glob patterns
on the developer machine. The only automatic fix (`npm audit fix --force`) installs `expo@52` / `jest-expo@56`,
a breaking SDK downgrade, so it is **not applied**. Revisit when Expo publishes SDK-58-compatible patches.
Reanimated 4.7.1 / Worklets 0.13.0 stay pinned to the Expo Go native versions.
