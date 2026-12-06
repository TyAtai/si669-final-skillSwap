# SkillSwap — Product Specification

> Status legend: **[P0]** must ship for demo · **[P1]** after P0 is stable · **[P2]** stretch.
> "Simulated" = behaves realistically in local demo mode but is not backed by a real service.

## 1. Vision

A hyper-local barter economy where neighbors, students, and community members trade **micro-services** (tech
help, tutoring, bike repair, cooking…) and occasionally surplus goods, using **direct swaps, gifts, or community
time credits** — never cash.

**Slogan:** "Share what you have. Find what you need."

SkillSwap turns under-used resources (spare time, easy-to-share skills, surplus food, idle tools, hobbies, spare
seats) into shared value. It should feel like a **digital neighborhood**, not a gig marketplace. Micro-services and
skill exchanges are primary; goods/resource sharing complements them.

## 2. Principles (authoritative)

1. Community first. 2. Discover opportunities, not just search. 3. Direct exchanges preferred. 4. Credits facilitate
when direct swaps aren't possible. 5. Voluntary participation. 6. Value set by mutual agreement. 7. No dollar
conversion. 8. Shared value, trust, connection > accumulation. 9. Everyone can give and receive. 10. Engagement
matters as much as completed transactions.

**Explicitly out of scope:** cash payments, market-value pricing, credit purchase, cash-out, surge pricing,
competitive wealth leaderboards, identity-document collection, real background checks.

## 3. Users & communities

Target: university students and local residential communities. Prototype uses fictional Ann Arbor–inspired
communities:

| Community | Type | Area (approx.) |
|---|---|---|
| University of Michigan | Campus-wide | Central & North Campus |
| UMSI Students | Program | North Quad area |
| North Campus Neighbors | Neighborhood | North Campus / Plymouth Rd |
| Maple Court Apartments (fictional) | Residential | Off Plymouth Rd |
| Allen Creek Growers (fictional) | Interest — gardening | West side |

Each community: name, cover image, description, approximate location, member count, my membership status, feed,
member directory, impact dashboard, community-specific offers/requests, **community-scoped credit wallet**.
Users belong to several communities and switch the **active community** (global, shown in headers).

Credits earned in a community circulate only within it — the UI says so wherever balances appear
("Credits stay in North Campus Neighbors").

## 4. Navigation

Bottom tabs (5): **Discover · Community · Create (center action) · Activity · Profile**.

- Create is a raised center button that opens a full-screen modal flow (offer vs. request).
- Wallet is reached from Profile and from exchange flows — not a tab.
- Stack screens: post detail, edit post, member profile, community detail/browse, member directory, conversation,
  proposal composer, exchange detail, wallet & history, notifications, edit profile, demo settings.

## 5. Features

### 5.1 Discover — the digital neighborhood [P0]
- Greeting ("Good afternoon, Jordan"), active-community switcher (bottom sheet), notifications bell with badge.
- Lightweight activity summary strip ("12 exchanges this week · 3 neighbors new").
- Search field; filter chips **For You · Offers · Requests · Nearby** (+ category filter [P1]).
- Feed of neighbor posts (warm, first-person copy). Each card: author avatar/name, community, post type chip, title,
  description excerpt, optional image, time posted, availability/deadline, approximate area, exchange-preference
  chips, save + "Thank" engagement.
- **Smart match cards** interleaved near the top with an explicit reason line [P1, golden path needs one].
- Per-type CTA: Offer → "I'm interested" / "Propose a swap"; Request → "Offer to help"; always "Message".

### 5.2 Posts [P0]
Unified post model: `kind: 'offer' | 'request'`.
Fields: title, description, category, community, optional image, availability or deadline, approximate area,
estimated duration (minutes, when time-based), quantity (for goods), exchange preferences.

Offer exchange preferences (multi-select, friendly copy — "What would you like in return?"):
- **Just sharing** — nothing needed in return (gift)
- **Direct swap** — optional "I'd love…" free text / categories
- **Time credits** — optional suggested amount (default hint: 1 credit ≈ 1 hour, editable, not mandatory)
- **Open to offers**

Owner actions: edit, close (fulfilled), withdraw. Closed/withdrawn posts leave the feed but remain in history.

### 5.3 Exchanges [P0]
Three methods:
- **Gift** — one side provides, no credits move.
- **Direct swap** — both sides list obligations; no credits move.
- **Credit-assisted** — provider gives a service/good; recipient pays an agreed credit amount.

**Proposal** specifies: participants, related post, method, each participant's obligations, credits (if any),
meeting/completion details (time window + approximate place), status.
Actions: accept, decline, counter (creates a new revision; the other party responds), withdraw.

On accept → an **Exchange** is created with an immutable **terms snapshot**. For credit-assisted, the payer's credits
are **reserved** at that moment (fails clearly if insufficient available balance).

Lifecycle:
```
Proposal: pending ⇄ countered → accepted | declined | withdrawn
Exchange: scheduled → in_progress → awaiting_confirmation → completed
                 ↘ cancelled (reserved credits released)
          any active state → disputed (credits stay reserved; demo shows resolution note)
```
- Either participant may mark "started" and "done"; **both** must confirm completion.
- Settlement happens exactly once on the second confirmation.
- Cancellation before completion releases reserved credits. Dispute = basic report with reason.

### 5.4 Time-credit economy [P0]
- Optional reference: 1 credit ≈ 1 hour for time-based services. Never a mandatory rate.
- New (simulated-)verified member gets **2 starter credits once per community**; cannot be re-claimed.
- Credits cannot be bought or converted to cash. Credits only move between members.
- Gifts and direct swaps never change balances. Completing a service never mints credits.
- Cannot spend beyond available balance. Reserve on accept → release on cancel → transfer on confirmed completion.
- Every balance change has a ledger transaction. Integer minor units (100 = 1 credit); UI steps of 0.5 credits.

**Wallet screen:** active community, available, reserved, starter grant entry, earned, spent, full history,
"How credits work" explainer.

### 5.5 Community [P0 dashboard, P1 directory]
- Cover, name, member count, description, membership state, recent activity.
- **Impact dashboard:** completed exchanges; hours of service shared (from recorded duration — never credit value);
  surplus items redistributed; unique member-to-member connections (unordered pairs, deduped); active participants;
  breakdown of swap vs. credit vs. gift; recent positive moments.
- Seeded history is labeled "Illustrative demo data"; new completions update metrics live, without double counting.
- Member directory [P1], discover/join/leave other communities [P1].

### 5.6 Smart matching — innovation [P1, minimum needed for golden path]
Rule-based, deterministic, explainable (not labeled "AI").
- Build a directed graph inside the active community: edge A→B when A has an open offer/skill matching an
  open need/interest of B (category + tag compatibility, post open, availability overlap, quantity > 0).
- **Direct reciprocal match** = 2-cycle (A→B and B→A).
- **Credit suggestion** = one-way edge with no return edge and viewer has enough credits.
- **Circular exchange** [P2] = 3- or 4-cycle via bounded DFS with canonical ordering (dedupe rotations).
- Every suggestion carries a human-readable reason, e.g. *"Sarah has extra banana bread and needs computer help —
  which you offer."* / *"No direct swap available — you could use 1 community credit."*

### 5.7 Activity & messaging [P1; exchange threads needed for P0 flows]
Sections: Messages · Proposals (incoming/outgoing) · Ongoing · Completed · Notifications.
Conversations tied to a post or proposal; send/view history; jump to exchange detail. System events (proposal sent,
accepted, completed) appear inline in threads.

### 5.8 Profiles & trust [P1]
Display name, avatar, intro, approximate area, communities, offered skills/resources, interests/needs, completed
exchange history, appreciation notes (reviews), availability, verification badge = "Community member (demo
verified)" — never "ID verified". Edit own profile. Report and block members/posts (local).

## 6. Demo mode

- Launches straight into Discover as seeded user **Jordan Lee** (UMSI student, North Campus Neighbors active).
  No login, no permission prompts, no network.
- **Demo controls** on proposal/exchange screens let the presenter act as the counterpart ("Simulate Sarah
  accepting"). These actions are visibly tagged **Simulated** in the timeline and thread.
- **Demo settings** screen (from Profile): reset to deterministic seed, toggle demo-controls visibility.

### Golden path (see `DEMO_SCRIPT.md`)
1. Discover: Sarah (North Campus Neighbors) offers extra banana bread.
2. Smart match: Sarah also needs computer help, which Jordan offers → reciprocal swap suggested.
3. Jordan proposes a direct swap (banana bread ⇄ 45 min laptop help).
4. Simulated accept → start → both confirm → completed. Wallet unchanged.
5. Discover: Daniel offers bike tune-ups.
6. No reciprocal edge (Daniel wants gardening help; Jordan doesn't offer it) → "use credits" suggestion.
7. Jordan proposes 1 credit for a 1-hour tune-up.
8. Accept → wallet shows **1.0 reserved**, available reduced.
9. Both confirm → reserved transfers to Daniel; history shows settlement.
10. Community dashboard: +2 exchanges, +1.75 hours, +1 surplus item, +2 new connections, swap/credit breakdown updated.

## 7. Non-functional

Polished, cohesive, projector-readable (body ≥ 16pt, high contrast), native patterns, safe areas, keyboard
handling, empty/loading/error states, touch targets ≥ 44pt, restrained animation, optional haptics. Every visible
control works or explicitly says it's unavailable in the prototype.

## 8. Honesty constraints

Clearly separate implemented / simulated / planned in README. No claims of real verification, real AI, real
multi-user sync, or real-world impact.
