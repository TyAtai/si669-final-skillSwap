# How SkillSwap recommends exchange partners

> The system recommends. The people decide. Fairness is negotiated, not calculated.

Code: `src/domain/` (pure TypeScript, no React). Tests: `src/domain/__tests__/`, `src/store/__tests__/goldenPath.test.ts`.

## 1. Pipeline (`recommend.ts`)

For a request *(need, offers[], format, openToAlternatives)* from the current user:

1. **Retrieval.** Every profile in the local community.
2. **Eligibility.** Exclude self, blocked, dismissed, people with no active request who haven’t opted in to
   invitations (`discoverable`), and incompatible formats (remote-only vs in-person-only).
3. **Concept matching.** Every comparison goes through a `SimilarityProvider` (see §2).
4. **Directional compatibility** (each in 0–1):
   - **F (forward).** Can the candidate meet my need? Best match of my need against their *active request
     offers* (×1.0) and profile skills: *available* ×0.92, *ask first* ×0.72. *Unavailable* skills are never used.
   - **R (reverse).** Can I meet the candidate’s needs? Their active needs vs my **explicit offers** (×1.0).
     If my request is open to alternatives, also vs my **other profile skills** (available ×0.92, ask first ×0.72).
     Their **interests** (not needs) count as weaker evidence (×0.6).
   - A candidate needs **F ≥ 0.5** or they’re dropped. High ratings or proximity can’t rescue an irrelevant offer.
5. **Classification.**
   | Class | Rule | Reverse status |
   |---|---|---|
   | Direct | their explicit offer meets my need, **and** my explicit offer meets their explicit need | confirmed (explicit offer) |
   | Alternative | F ok, and one of my *other* profile skills meets their explicit need | confirmed (profile skill) |
   | Partial | F ok, and my offer/skill matches one of their *interests* only | **inferred** |
   | Exploratory | F ok, no reciprocal evidence, **and** they opted in to alternative proposals | **unknown** (no stated needs) or **incompatible** (stated needs don’t match) |
   | Excluded | F ok, but no reciprocal evidence and not open to alternatives | — |
6. **Reciprocal score.** When F and R are both known, **C = 2·F·R / (F+R)** (harmonic mean; C = 0 if F+R = 0).
   The harmonic mean punishes lopsided exchanges: F=0.9, R=0.1 gives C=0.18, where a plain average gives 0.5.
   Exploratory matches have no R, so their core is `0.4·F`. Unknown demand is never treated as a fake R.
7. **Secondary factors** (all 0–1): personalization, proximity, availability overlap, Bayesian reputation.
   `score = 0.70·core + 0.10·personal + 0.08·proximity + 0.07·availability + 0.05·reputation`.
   These are heuristic starting weights, not validated ones.
8. **Classification-aware ranking.** Results sort by class first (direct → alternative → partial → exploratory),
   then by score within each class. Secondary factors only reorder comparable candidates.
9. **Explanations** are generated from the stored evidence objects. Example: “Alex needs Python help, which is
   listed on your profile.” A test checks that “You both offer…” appears only for direct matches.

Each `Recommendation` records the classification, F, the reverse status, C, core, all secondary factors, the
evidence (texts, sources, concepts, similarity, strength, willingness, tentative flag), suggested alternative
offers, and the explanations. Open **Match → “How this was calculated”**, or **Profile → Demo & diagnostics**, to see them in the app.

## 2. Semantic matching (`matching/`): what was actually built

**A deterministic hybrid concept + lexical matcher. Not an embedding model and not machine learning.**

- A taxonomy of 27 concepts (English conversation, English tutoring, Python, computer troubleshooting,
  photography, piano, moving help…), each with natural-language aliases, explicit relatedness weights
  (English conversation ↔ English tutoring 0.8, ↔ writing feedback 0.3, ↔ Spanish 0.15), and
  context rules (“help moving my piano” → moving help, *not* piano lessons; “ball python” → pet care).
- Text is tokenized and stemmed. An alias matches when all of its tokens appear, in any order, within a small
  window, so “practice speaking English”, “spoken English” and “conversational English” all map to the same concept.
- `similarity = 0.85·conceptRelatedness + 0.15·lexicalOverlap` when both texts contain known concepts.
  The concepts decide; shared words can only refine the score (“English essay proofreading” ≠ “English
  conversation”). With no known concept: `0.7·lexicalOverlap` (capped).
- Why not embeddings: the demo has to work offline in Expo Go. There’s no reliable on-device embedding model
  for this SDK without native code, and we didn’t want an API key in the app. The provider sits behind
  `SimilarityProvider`, so an embedding provider could replace it without touching the engine.

## 3. Adaptive personalization (`preferences.ts`)

- Interpretable weights in [−1, 1], all starting at 0: categories the user likes to **offer**, categories they
  **request**, format (in-person/remote), and closeness.
- Bounded update `w ← w + s·(1−w)` (positive events) or `w ← w + s·(1+w)` (negative events). Event strengths:
  view 0.03 · save 0.12 · contact 0.20 · proposal accepted 0.30 · completed 0.45 · positive review 0.15 · dismiss −0.15.
- The inputs are structured events only (the categories come from recommendation evidence and swap terms).
  Message text is never read. Skill availability is never changed automatically.
- Personalization is 10% of the score and applies *within* a classification tier, so explicit current needs and
  offers always dominate.
- **Demo:** before any events, *Priya* (slow laptop → your computer troubleshooting) ranks above *Noah* (pandas
  script → your Python) in “People who could use your skills”, because her core match and reputation are slightly
  stronger. After the Alex swap (contact → accepted → completed → 5★ review), *Sharing programming* ≈ +0.74, and
  Noah moves to #1. That order comes from the ranking code, not from a hardcoded list (see `goldenPath.test.ts`).

## 4. Other rules

- **Location:** approximate areas only (North Campus, Kerrytown…) with a hand-built relation matrix:
  same area 1.0 · nearby 0.7 · a short trip 0.4 · farther 0.15. Remote-capable exchanges get 0.9 and the label “Remote available”.
- **Reputation:** Bayesian mean with prior 4.0 (weight 3). New members score a neutral 0.75 and are shown as
  “New member”, never as low-rated.
- **Swaps** (`swaps.ts`): proposed → active (both sides accepted the *same* version) → completed (both
  confirmed). Editing terms bumps the version and clears earlier acceptance. Only participants of a completed
  swap can review each other, once each. There are no value or duration equivalence checks.
