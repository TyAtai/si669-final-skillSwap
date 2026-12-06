# SkillSwap

**Share what you have. Find what you need.**

A community-first, hyper-local exchange app where neighbors and students trade micro-services and surplus
resources through direct swaps, gifts, or community time credits — never cash. SI 669 final project
(investor-demo prototype).

## Status

Phase 1 of 7 complete: project setup, design system, navigation foundation.
See `docs/IMPLEMENTATION_PLAN.md`. Feed content shown today is labeled **design preview** data; the domain
model, ledger, and seeded demo arrive in Phase 2.

## Run it

```bash
npm install
npx expo start        # press i for the iOS simulator (Expo Go)
npm run verify        # typecheck + lint + tests
```

Requires Node 20+ and Xcode with an iOS simulator (or Expo Go on a device). No accounts, keys, or network
services are needed.

## Docs

- `docs/PRODUCT_SPEC.md` — product requirements (source of truth)
- `docs/ARCHITECTURE.md` — stack, layers, data model
- `docs/DESIGN_SYSTEM.md` — Figma-derived visual language & tokens
- `docs/IMPLEMENTATION_PLAN.md` — milestones & checklist

## Implemented · Simulated · Planned

| | Status |
|---|---|
| Design system, navigation shell, design-system gallery | Implemented |
| Feed / community / profile content | Preview placeholders (Phase 2–5) |
| Counterpart actions, verification, impact data | Will be simulated & labeled |
| Firebase sync, server-side ledger | Planned (optional) |
