# SkillSwap — Project Instructions

@AGENTS.md

SkillSwap is a hyper-local, one-to-one **direct barter matching** app (SI 669 final, investor-demo prototype).
"The system recommends. The people decide. Fairness is negotiated, not calculated."

Docs: `README.md` (setup + demo script), `docs/ALGORITHM.md` (recommendation engine), `docs/DESIGN_SYSTEM.md`.
The old time-credit product lives only on branch `legacy/time-credits`.

## Product rules (never violate)

1. No time credits, wallets, balances, currencies, prices, escrow, or economic valuation of services.
2. One-to-one swaps only (no circular/multi-party exchanges).
3. Recommendations must come from the real engine in `src/domain/recommend.ts`. Never hardcode cards or orders.
4. Explanations must come from the evidence. Never present an inferred or ask-first offer as confirmed.
5. Unavailable skills are never suggested. Learned preferences never change explicit willingness.
6. Personalization uses structured events only, never message content.
7. Approximate areas only. No GPS, addresses or user pins.
8. Label simulated counterpart behavior. Never claim embeddings/ML/backend/real multi-user features.

## Engineering

- Expo SDK 58, RN 0.88, TypeScript strict, Expo Router (`src/app/`), Zustand + AsyncStorage.
- `src/domain` is pure and tested. The store only orchestrates domain functions. Recommendations are derived, not stored.
- Tabs come from `expo-router/js-tabs`. Use theme tokens from `src/ui/theme`.
- Run `npx tsc --noEmit && npx expo lint && npx jest` before declaring work done.
- Do not push or touch sibling course projects without explicit authorization.
