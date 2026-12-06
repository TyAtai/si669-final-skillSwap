# SkillSwap — Implementation Plan

Each phase ends with: `npx tsc --noEmit`, `npx expo lint`, `npx jest`, `npx expo-doctor`, and a manual iOS
simulator check (results recorded honestly in the phase summary). One local commit per phase (no push without
approval).

## Phase 0 — Discovery & planning ✅ (this phase)
- [x] Inspect project folder, sibling coursework, toolchain
- [x] Inspect Figma via MCP; derive design language
- [x] CLAUDE.md, PRODUCT_SPEC, DESIGN_SYSTEM, ARCHITECTURE, this plan
- [x] User approval of plan (2026-12-06): photos, green identity, Zustand, custom components

## Phase 1 — Scaffold & design system (P0) ✅ 2026-12-06
- [x] Expo SDK 58 (58.1.1) blank-typescript scaffold copied in; README/.git preserved
- [x] Deps via `npx expo install`; ESLint (expo flat), Jest (`jest-expo`), strict tsconfig + `@/` alias
- [x] `app.json`: SkillSwap, scheme `skillswap`, portrait, light, bundle ids, splash on warm bg
- [x] Tokens (`src/ui/theme`), Inter via `@expo-google-fonts/inter`, primitives: Text, Screen, Card, Button,
      IconButton, FilterChip/Tag, Avatar/AvatarStack, TextField/SearchField, ListRow/Divider, BottomSheet,
      SegmentedControl, Callout, EmptyState, SectionHeader, SimulatedTag, StatTile, BarBreakdown, CreditAmount,
      Skeleton, Toast
- [x] Expo Router shell: 5-slot custom tab bar with raised Create → `/post/new` modal; Discover, Community,
      Activity, Profile foundation screens; design-system gallery (Profile → Design system)
- [x] Composites: `PostCard`, `CommunitySwitcher` (sheet) — fed by clearly labeled preview content
- [x] Image pipeline: `assets/images/ATTRIBUTIONS.md`, `scripts/optimize-images.sh`, `src/data/images.ts`
- [x] Tests: credit formatting, initials/tints, greeting, WCAG contrast of all tones, PostCard copy/CTAs
- [x] Checks: tsc ✓, lint ✓, jest 29/29 ✓, expo-doctor 20/20 ✓; booted iPhone 18 Pro (iOS 27) via Expo Go,
      screenshots reviewed and fixes applied
- [ ] **Open:** licensed photo set — sourcing method needs approval (Unsplash/Pexels API key, or manual download)

## Phase 2 — Domain core, seed, store (P0)
- [ ] `models.ts`, `errors.ts`, `ledger.ts`, `exchanges.ts`, `posts.ts`, `impact.ts` (+ tests listed in ARCHITECTURE §8)
- [ ] Seed: 5 communities, ~14 members, ~20 posts, past exchanges, consistent ledger, 4–5 threads
- [ ] Zustand store + AsyncStorage persistence + hydration gate + `resetDemo()`
- [ ] Seed consistency test (derived balances match intended; no negative balances)
- Exit: all domain tests pass; seed loads; reset works

## Phase 3 — Discover, posts, community switching (P0)
- [ ] Discover: greeting, switcher sheet, bell, summary strip, search, filter chips, feed, save/thank
- [ ] Post detail with type-specific CTAs
- [ ] Create flow (offer/request, prefs "What would you like in return?", image picker optional) and edit/close/withdraw
- [ ] Minimal `matching.ts` (2-cycle + credit fallback) for golden-path match cards (+ tests)
- Exit: browse, filter, create, edit, switch community all persist across reload

## Phase 4 — Proposals, exchanges, wallet (P0)
- [ ] Proposal composer (method → obligations → credits → meeting → review), counter/accept/decline/withdraw
- [ ] Exchange detail: timeline, start/done/confirm, cancel, dispute; haptics
- [ ] Demo controls acting as counterpart (Simulated tags in timeline and thread)
- [ ] Wallet: available/reserved, history, explainer; insufficient-credit UX
- Exit: golden path steps 1–9 work end to end

## Phase 5 — Community & impact (P0 dashboard / P1 rest)
- [ ] Community tab: cover, description, members, recent activity, impact dashboard with bars + "Illustrative demo data" label
- [ ] Browse/join/leave communities (starter grant on first join, once)
- [ ] Member directory + member profiles (P1)
- Exit: golden path step 10 shows live-updated metrics

## Phase 6 — Activity, messaging, trust (P1)
- [ ] Activity tab segments; conversations with system events; notifications screen + badge
- [ ] Reviews/appreciation after completion; profile edit; report & block
- [ ] Demo settings screen; `DEMO_SCRIPT.md`; README (implemented / simulated / planned)
- Exit: full scripted rehearsal on simulator

## Phase 7 — Polish & stretch (P1/P2)
- [ ] Empty/loading/error states audit, accessibility labels, projector-contrast pass, transitions
- [ ] Circular 3–4 member exchange discovery (P2) with explanation UI
- [ ] Optional: Firebase DataSource prototype for posts/messages (only with your approval and your own config)

## Risks & mitigations
| Risk | Mitigation |
|---|---|
| Expo SDK 58 / RN 0.88 are recent; some libs lag | Only Expo-maintained or widely used pure-JS libs; `expo install`; `expo-doctor` each phase |
| Training data vs. SDK 58 API changes | Check versioned Expo docs before using any API |
| `create-expo-app` refuses non-empty dir | Scaffold in scratchpad, copy in, keep README/.git |
| Ledger bugs undermine demo credibility | Pure domain + invariant tests; derived balances |
| Demo drift / stale state on stage | Deterministic seed with relative times, one-tap reset |
| Figma is raster/third-party | Derived original tokens; no brand assets copied |
| Image licensing for avatars/covers | Initials avatars by default; only license-clear bundled images |
| Scope creep vs. golden path | Phases 1–5 before any stretch work |
| Expo Go limits | No custom native modules; dev build only if you approve |
