# SkillSwap

**Hyper-local, one-to-one direct barter matching for the University of Michigan / Ann Arbor community.**
SI 669 final project, an investor-demo prototype.

> We are not reinventing money. We are reinventing how people find exchange partners.
> Traditional marketplaces match people to services. SkillSwap matches people to mutually beneficial exchanges.

There are no credits, wallets or prices. A reciprocal recommendation engine checks **both directions** of
every potential swap (can they meet my need, and can I meet theirs?), explains why each match was suggested,
and adapts gently to what you enjoy. People negotiate the actual terms in chat.

The previous time-credit implementation is preserved on the git branch `legacy/time-credits`.

## Run it

```bash
git clone https://github.com/TyAtai/si669-final-skillSwap.git && cd si669-final-skillSwap
npm install
npx expo start         # press i for the iOS simulator (Expo Go, SDK 58)
npm test               # 82 Jest tests (engine, lifecycle, golden path)
npx tsc --noEmit && npx expo lint
```

Everything runs offline with local seeded data persisted in AsyncStorage. There is no login, backend or API key.

## Golden-path demo (about 3 minutes)

Start from a clean state: **Profile → Demo & diagnostics → Reset to seeded state**.

1. **Home.** Jordan (North Campus) has piano and Python *available*, photography *ask first*, and computer troubleshooting *available*.
2. In the green “What do you need help with?” box, tap **Start a request**.
   Need: `Conversational English practice` · Offer: tap the **Piano** chip (fills “Beginner piano lessons”) ·
   keep **Open to other offers** on → **Find matches**.
3. Matches, computed live by the engine:
   - **Direct:** Emily (English conversation ⇄ wants piano), then Grace (new member, video).
   - **Alternative:** Alex (English tutoring; *needs Python*, which is on Jordan’s profile).
   - **Partial:** Sarah (English partner; *interested* in photography, Jordan’s ask-first skill).
   - **Exploratory:** Daniel (English practice, open to offers, wants nothing specific yet).
   - “N people nearby weren’t a fit” shows who was filtered out and why: Lucía (Spanish), Hana (essay proofreading),
     Marcus (4.9★ but moves pianos), Ethan (skill unavailable), Ben (needs a ride, not open to alternatives).
4. Open **Alex** to see the evidence-based reasons. Scroll down to **How this was calculated** for both directions, the exchange fit, the weighted ranking factors and the evidence.
5. **Message Alex.** Send any message; Alex’s *simulated* reply suggests Python help for English practice.
6. **Propose a swap.** The form is pre-filled with *Python help ⇄ Conversational English practice*. Pick Shapiro
   Library / Thursday evenings → **Send proposal**. Alex accepts automatically (simulated).
7. **Swaps tab → In progress → the swap → Mark as complete.** Alex confirms (simulated) and leaves a review of Jordan.
8. **Review Alex** (5★). The confirmation screen shows the learned preference weights and the ranking change:
   **Noah moves from #2 to #1** in “People who could use your skills” (recomputed, not scripted).
9. **Home** shows the update banner and the re-ranked list. **Profile → What SkillSwap has learned** shows the weights.

Before/after screenshots of the final UI pass are in `docs/screenshots/`.

Rehearsal shortcut (dev only): open `exp://127.0.0.1:8081/--/dev/run?to=home|matches|alex|chat|agreed|completed|review|learned`
in the simulator. It replays the steps through the real store actions.

## What’s real vs simulated

| Genuinely implemented | Simulated |
|---|---|
| Reciprocal engine, classifications, ranking, explanations | The other person’s chat replies, acceptance and completion confirmation (scripted, labelled in chat) |
| Concept + lexical semantic matcher (offline, deterministic) | The counterpart’s review of Jordan |
| Preference learning from structured events, and the re-ranking | Seeded community (22 fictional neighbors + Jordan) |
| Requests, conversations, messages, swaps, reviews persisted locally | No real second device or user |
| Versioned proposal acceptance, completion, review restrictions, Bayesian reputation | |

**Semantic matching:** a hybrid concept taxonomy with lexical similarity. It is **not** an embedding model or ML.
See [docs/ALGORITHM.md](docs/ALGORITHM.md) for the full technical summary.

## Project layout

```
src/app/        Expo Router screens (tabs: Home, Swaps, Messages, Profile; modals for request/proposal/review)
src/domain/     Pure logic: matching/ (concepts, semantic), recommend, discover, preferences, reputation, swaps, counterpart
src/data/       Seeded community (seed.ts) and bundled avatar registry
src/store/      Zustand store + AsyncStorage, derive.ts (recommendations recomputed from state), selectors
src/features/   Screen composites (MatchCard, SwapCard, ProfileView…)
src/ui/         Design tokens and primitives
```

## Known limitations

- The taxonomy covers the demo domain (27 concepts). Unfamiliar phrasing falls back to capped word overlap.
- Ranking weights are heuristics. The match scores are not calibrated probabilities, so the UI never shows percentages.
- Counterpart behavior is scripted and timer-based. A pending scripted reply is lost if the app is killed mid-wait.
- Reporting isn’t implemented. Blocking works from a member’s profile.
- Avatar photos come from Unsplash (Unsplash License; see `assets/images/ATTRIBUTIONS.md`) and depict fictional members.
