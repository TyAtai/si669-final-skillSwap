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
  app/                 Expo Router routes ONLY (thin screens: read store, render features)
  features/            Screen composites (PostCard, ProposalSummary, ImpactDashboard, DemoControls…)
  ui/                  theme/ (tokens) + components/ (design-system primitives)
  store/               Zustand store: state shape, commands that call domain fns, persistence, selectors
  domain/              PURE business logic — no React, no IO
    models.ts          entity types & status unions
    ledger.ts          wallets, starter grant, reserve/release/settle, balance derivation
    exchanges.ts       proposal & exchange state machines (transition table + guards)
    posts.ts           create/edit/close/withdraw rules
    matching.ts        compatibility graph, 2-cycles, credit suggestions, (P2) 3–4 cycles
    impact.ts          dashboard metric derivation (baseline + derived)
    errors.ts          typed DomainError codes
  data/
    repository.ts      DataSource interface (load/save snapshot; future: per-entity ops)
    localDataSource.ts AsyncStorage implementation (schemaVersion + migrate)
    seed/              deterministic fixtures: users, communities, posts, ledger, threads, history
  utils/               time formatting, credit formatting, id generator, clock
```

Rules: `app/` → `features/` → `ui/`; `store/` → `domain/` + `data/`; `domain/` imports nothing app-specific.
Every domain command has the shape:

```ts
type Ctx = { now: number; newId: (prefix: string) => string };
function acceptProposal(state: AppData, proposalId: Id, actor: Actor, ctx: Ctx): Result<AppData, DomainError>;
```

Pure functions return a new `AppData` or a typed error, which makes ledger/state-machine rules unit-testable and
deterministic (tests inject a fixed clock and sequential ids).

## 3. Domain model (refined)

```ts
type Id = string; type Minor = number;          // 100 minor = 1 credit
type Actor = { userId: Id; simulated: boolean }; // simulated = demo control acting as counterpart

User            { id, name, avatar?, intro, area, availability: AvailabilitySlot[], verified: 'demo' | 'none',
                  skills: Tag[], interests: Tag[], blockedUserIds: Id[] }
Community       { id, name, cover, description, area, seededMemberCount }
Membership      { userId, communityId, role: 'member'|'organizer', status: 'active'|'left', joinedAt,
                  starterGrantedAt?: number }
Post            { id, kind: 'offer'|'request', authorId, communityId, title, body, category, tags: Tag[],
                  image?, area, availability?: string, deadline?: number, durationMin?, quantity?,
                  prefs: { gift: boolean; swap: { enabled: boolean; wants?: string };
                           credits: { enabled: boolean; suggested?: Minor }; open: boolean },
                  status: 'open'|'closed'|'withdrawn', createdAt, savedBy: Id[], thanksBy: Id[] }
Obligation      { userId, kind: 'service'|'goods'|'credits', description, durationMin?, quantity?, credits?: Minor }
Terms           { method: 'gift'|'swap'|'credit', obligations: Obligation[], meeting: { when: string; area: string } }
Proposal        { id, postId, communityId, fromUserId, toUserId, revisions: { terms: Terms; by: Actor; at }[],
                  status: 'pending'|'countered'|'accepted'|'declined'|'withdrawn', awaitingUserId, exchangeId? }
Exchange        { id, proposalId, communityId, participantIds: [Id, Id], terms: Terms /* frozen snapshot */,
                  status: 'scheduled'|'in_progress'|'awaiting_confirmation'|'completed'|'cancelled'|'disputed',
                  confirmations: Record<Id, number>, holdTxId?, settledAt?, events: ExchangeEvent[] }
WalletTx        { id, communityId, userId, type: 'starter_grant'|'hold'|'release'|'transfer_out'|'transfer_in',
                  amount: Minor, exchangeId?, counterpartyId?, at, memo }
Conversation    { id, communityId, participantIds, postId?, proposalId?, exchangeId? }
Message         { id, conversationId, author: Actor | 'system', body, at }
Review          { id, exchangeId, fromUserId, toUserId, note, tags: ('kind'|'on-time'|'helpful'…)[], at }
Notification    { id, userId, type, refId, at, readAt? }
Report          { id, reporterId, target: { type: 'user'|'post'|'exchange'; id }, reason, at }
ImpactBaseline  { communityId, exchanges, minutesShared, surplusItems, connections: [Id,Id][], byMethod, … }
```

`AppData` = normalized `Record<Id, T>` maps + `ledger: WalletTx[]` + `currentUserId` + `activeCommunityId` +
`schemaVersion` + `idCounter`.

Wallet = `(communityId, userId)`; **balances are derived** from the ledger:
`available = Σ grant + transfer_in + release − hold`, `reserved = Σ hold − release − transfer_out`.
Invariant tests assert balances never go negative and community totals are conserved (except starter grants).

## 4. Key rules

**Ledger**
- `grantStarter(user, community)` — only if membership active, verified, and no prior `starter_grant` for that pair.
- `hold(payer, amount, exchangeId)` on accept — rejects if `available < amount` (`INSUFFICIENT_CREDITS`).
- `release(exchangeId)` on cancel — only if a hold exists and not already released/settled.
- `settle(exchangeId)` on 2nd confirmation — writes `transfer_out` (payer reserved) + `transfer_in` (provider);
  idempotent: a second call finds existing transfer for `exchangeId` and returns `ALREADY_SETTLED`.
- Gift/swap exchanges never touch the ledger.

**Exchange state machine** — explicit transition table, e.g.
`scheduled --start--> in_progress --markDone--> awaiting_confirmation --confirm(both)--> completed`;
`scheduled|in_progress|awaiting_confirmation --cancel--> cancelled`; `* active --dispute--> disputed`.
Guards: actor must be a participant; each user confirms once; completed/cancelled are terminal.

**Impact** — `deriveImpact(communityId) = baseline ⊕ f(completed exchanges)`:
hours from obligation `durationMin` (never credits); surplus = goods obligations' quantity; connections = set of
sorted participant pairs ∪ baseline pairs; active participants = distinct users with an exchange in the last
30 days. Derived, so it can't double-count and reset is trivial.

**Matching** — per active community: nodes = members (excluding blocked); edge `A→B` if an open offer by A (or
A's listed skill) is tag/category-compatible with an open request by B (or B's interest) and availability overlaps.
2-cycles → "Direct swap" cards; one-way edge toward viewer with sufficient balance → "Use credits" card;
P2: DFS up to depth 4 from viewer, canonical rotation to dedupe. Output includes a `reason` string built from
the matched posts. Fully deterministic (sorted iteration).

## 5. Persistence & demo

- Store hydrates from AsyncStorage on launch; if empty or `schemaVersion` mismatch → load seed.
- Seed timestamps are **relative to reset time** (e.g. "posted 2h ago") so the demo always looks fresh; IDs are
  fixed strings so the golden path is deterministic.
- Persist on every committed command (debounced 300 ms).
- `resetDemo()` = replace state with `buildSeed(now)`; covered by tests.
- Demo counterpart actions run the **same domain commands** with `actor.simulated = true`; the timeline and
  thread render a "Simulated" tag.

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

- Unit (domain, required): starter grant once; insufficient balance; reserve; settle; duplicate settle; cancel →
  release; swap & gift leave balances unchanged; wallet isolation across communities; state-machine illegal
  transitions; duplicate confirmation; matching (2-cycle, credit fallback, blocked/closed exclusions, P2 cycles);
  impact derivation & no double count; reset determinism; seed ledger consistency.
- Component (light): PostCard renders prefs; Wallet shows reserved.
- Manual: golden path on iOS simulator each phase.
