# SkillSwap — Project Instructions

@AGENTS.md

SkillSwap is a community-first, hyper-local exchange app for SI 669 (final project, investor-demo prototype).
Slogan: **"Share what you have. Find what you need."**

The authoritative product source of truth is `docs/PRODUCT_SPEC.md`. Architecture: `docs/ARCHITECTURE.md`.
Visual language: `docs/DESIGN_SYSTEM.md`. Milestones: `docs/IMPLEMENTATION_PLAN.md`. Demo: `docs/DEMO_SCRIPT.md`.

## Product principles (never violate)

1. Community first — a digital neighborhood, not a gig marketplace.
2. Discover opportunities; don't just search a catalog.
3. Prefer direct swaps; time credits only facilitate when a direct swap isn't possible. Gifting is first-class.
4. Participation is voluntary; exchange value is set by mutual agreement.
5. Credits have **no** dollar conversion. Never add cash payments, credit purchase, withdrawals, market pricing,
   surge pricing, or wealth/ranking leaderboards.
6. Use friendly language ("What would you like in return?"), never "Set your price".
7. Never claim real identity/background/credential verification, real AI, or real backend connectivity
   when it is simulated. Label simulated counterpart actions as simulated.
8. Approximate meeting areas only — never home addresses.

## Figma

The Figma file (`iLnmNf3yx28erKyQDoUs8r`, page "UI Reference") is a moodboard of third-party app screenshots
(raster images, no tokens/components). Use it for **visual language only**. Never reproduce its screens, flows,
navigation, brand marks, or illustrations. Never modify the Figma file.

## Engineering rules

- Expo SDK 58, React Native 0.88, TypeScript strict, Expo Router (routes in `src/app/`, non-route code outside it).
- Install packages with `npx expo install <pkg>`. Stay within Expo Go–compatible modules unless a dev build is
  explicitly approved. Expo changes every SDK: check versioned docs (https://docs.expo.dev/versions/v58.0.0/) rather
  than memory.
- Layering: `ui/` (presentational) → `features/` (screen composites) → `store/` (app state) → `domain/`
  (pure business logic, no React/IO) → `data/` (repository + persistence + seed). Domain functions are pure and
  deterministic: inject `now` and ID generation.
- All credit math in integer **minor units** (100 = 1 credit). Every balance change must come from a ledger
  transaction created in `src/domain/ledger.ts`. No component may mutate balances.
- Impact metrics are **derived** from recorded exchanges plus an explicit seeded baseline — never incremented ad hoc.
- Use theme tokens from `src/ui/theme` and primitives from `src/ui/components`; no hardcoded colors/sizes in screens.
- SDK 58 pitfalls (js-tabs import, pinned reanimated/worklets, Animated values via useState) are listed in
  `docs/ARCHITECTURE.md` §1 — read before touching navigation or animation.
- Photos: only license-cleared (Unsplash/Pexels License), bundled locally, logged in `assets/images/ATTRIBUTIONS.md`.
- No secrets in the repo. Firebase is optional/planned; demo mode is local-first and works offline.
- Do not push, deploy, or touch sibling course projects without explicit user authorization.

## Commands

```bash
npx expo start          # dev server (press i for iOS simulator)
npx tsc --noEmit        # typecheck
npx expo lint           # lint
npx jest                # unit tests (domain logic)
npx expo-doctor         # dependency/config health
```

Run typecheck, lint, and tests before declaring any phase complete. Do not claim simulator/device testing that
was not actually performed.
