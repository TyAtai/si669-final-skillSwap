# SkillSwap — Design System

## 1. Source and limits

Figma reference: file `iLnmNf3yx28erKyQDoUs8r` ("SI669"), page **UI Reference**, inspected via Figma MCP on
2026-12-06 (metadata, section screenshots, text-node context).

**Finding:** the file is a moodboard of **22 raster screenshots** of third-party iOS apps (curated via Mobbin:
Vinted, Headspace, Clubhouse, Open, Wolt, Rover, Lime, State Farm, AllTrails, Airbnb, DoorDash, Phantom), grouped
into sections: UI / Adding friend, Search, Credit exchange, User profile, Communications/dming, Scheduling service.
The only live layers are four type specimens: **Google Sans, Lato, Alan Sans, Inter**.

There are **no Figma variables, styles, components, or vector assets**. All tokens below are *derived* from visual
inspection of the screenshots and then normalized into an original SkillSwap system. We borrow principles, not
brands — no third-party logos, illustrations, or signature colors are copied.

## 2. Design language (observed → adopted)

| Observed in reference | SkillSwap adoption |
|---|---|
| Light iOS UI, generous white space, one primary action per screen | Same; warm off-white canvas |
| Warm off-white surfaces (Headspace) | `bg` = warm neutral, cards white |
| Single strong accent over quiet neutrals | One brand accent (community green) + semantic accents |
| Pill buttons & chips (Clubhouse, Rover, Phantom) | Primary/secondary buttons and chips are pills |
| Large rounded cards, minimal shadow, light fills | Cards r=16, hairline border or very soft shadow |
| Bold display numbers in stats (AllTrails, Airbnb) | Impact dashboard & wallet use display numerals |
| Avatar + name + subtitle + trailing action rows | `ListRow` / `MemberRow` |
| Bottom sheet with handle + ✕ (Wolt) | Community switcher, proposal composer, filters |
| Labeled form fields with trailing icons (Rover) | `TextField`, `SelectField`, `DateField` |
| Price/plan cards with pill tag (Lime) | Exchange-method cards with credit pill (never "price") |
| "You pay / you receive" stacked cards (Phantom) | "You give / You receive" proposal summary (light theme, no trading UI) |
| Info callout in warm tint (Rover) | `Callout` for credit explainers and safety tips |
| Thin outline icons | Feather/Ionicons outline via `@expo/vector-icons` |

## 3. Tokens (initial — `src/ui/theme/tokens.ts`)

### Color
| Token | Value | Use |
|---|---|---|
| `bg` | `#FAF8F5` | App background |
| `surface` | `#FFFFFF` | Cards, sheets |
| `surfaceMuted` | `#F2EFEA` | Chips, inputs, stat tiles |
| `border` | `#E7E2DA` | Hairlines, input borders |
| `text` | `#1A1A1A` | Primary text |
| `textSecondary` | `#5F5B55` | Supporting text (≥ 4.5:1 on bg) |
| `textTertiary` | `#8A847C` | Timestamps, large/non-essential only |
| `primary` | `#1F7A5A` | Community green — primary actions, active tab |
| `primarySoft` | `#E3F1EA` | Selected chips, match highlight |
| `onPrimary` | `#FFFFFF` | Text on primary |
| `offer` / `offerSoft` | `#8A5200` / `#FDF1DC` | "Offer" chip (warm amber) |
| `request` / `requestSoft` | `#2F5FD0` / `#E6EEFC` | "Request" chip (blue) |
| `gift` / `giftSoft` | `#B03A6F` / `#FBE7F0` | "Just sharing" |
| `credit` / `creditSoft` | `#5B47D6` / `#EEEAFF` | Time credits |
| `success` | `#18794A` | Completed, confirmations |
| `danger` | `#C62828` | Destructive, disputes |
| `warningSoft` | `#FFF6E5` | Callouts |
| `ink` | `#111111` | High-emphasis dark pill (e.g. Follow-style) |

Accent tints are always paired with their darker foreground for text (contrast-checked).

### Typography — Inter (via `@expo-google-fonts/inter`)
Inter chosen from the four specimens: open license, excellent screen/projector legibility, full weight range.
(Google Sans is not reliably licensed for bundling; Alan Sans/Lato remain alternatives.)

| Style | Size/Line | Weight |
|---|---|---|
| `display` | 34/40 | 700 |
| `title1` | 28/34 | 600 |
| `title2` | 22/28 | 600 |
| `title3` | 18/24 | 600 |
| `body` | 16/22 | 400 |
| `bodyStrong` | 16/22 | 600 |
| `callout` | 15/20 | 400 |
| `caption` | 13/18 | 500 |
| `eyebrow` | 12/16 | 600, uppercase, +0.6 tracking |
| `statNumber` | 40/44 | 700, tabular |

Projector rule: no essential information below 13pt.

### Spacing (4-pt base)
`xxs 4 · xs 8 · sm 12 · md 16 · lg 20 · xl 24 · xxl 32 · xxxl 40`. Screen gutter = 20. Card padding = 16.

### Radius
`sm 8 · md 12 · lg 16 · xl 24 · pill 999`. Inputs 12, cards 16, sheets 24 (top), buttons/chips pill.

### Elevation
- `card`: shadow `#000` @ 6%, y 2, blur 8 (Android elevation 1) — or hairline border only on muted bg.
- `raised`: @ 10%, y 6, blur 16 (center Create button, floating match card).
- `sheet`: @ 14%, y -4, blur 24.

### Touch & motion
Min target 44×44. Press feedback = opacity 0.7 / scale 0.98. Transitions 200–250 ms ease-out; no looping motion.
Haptics (expo-haptics) on: proposal sent, accepted, exchange completed.

## 4. Components (`src/ui/components`)

Primitives: `Text` (variant prop), `Screen` (safe area + scroll + keyboard), `Card`, `Button`
(primary/secondary/ghost/destructive, sizes md/lg), `IconButton`, `Chip` (filter/selectable/tag), `Badge`, `Avatar`
(image or initials + deterministic tint, optional verified dot), `AvatarStack`, `TextField`, `TextArea`,
`SelectField`, `SegmentedControl`, `ListRow`, `Divider`, `BottomSheet`, `Callout`, `EmptyState`, `Skeleton`,
`StatTile`, `BarBreakdown` (pure-View stacked/horizontal bars — no chart lib), `CreditAmount` (formats minor units),
`SimulatedTag`.

Feature composites (`src/features/*`): `PostCard`, `MatchCard`, `CommunitySwitcher`, `ExchangeMethodPicker`,
`ProposalSummary` (You give / You receive), `ExchangeTimeline`, `WalletSummary`, `LedgerRow`, `ImpactDashboard`,
`MemberRow`, `MessageBubble`, `DemoControls`.

## 5. Imagery & icons (approved 2026-12-06)

- Icons: `@expo/vector-icons` (Feather primary, Ionicons fallback), 1.5–2px outline look, 20/24 sizes.
- **Photos:** realistic, license-cleared photographs (Unsplash License / Pexels License) for fictional member
  avatars, community covers and relevant feed posts. Bundled locally (offline demo), optimized with
  `scripts/optimize-images.sh` (avatars ≤ 512px, covers/posts ≤ 1200px, JPEG q≈72), registered in
  `src/data/images.ts`, and recorded in `assets/images/ATTRIBUTIONS.md` before commit.
- **Fallbacks:** initials avatars on deterministic tints (`Avatar` shows initials if no image or load fails);
  tinted cover blocks for communities without a photo.
- No screenshots, illustrations or proprietary assets from the Figma moodboard brands.
- Status: pipeline in place; photo set pending a sourcing method (see IMPLEMENTATION_PLAN open items).

## 7. Approved visual identity

Community green `#1F7A5A`, warm neutral backgrounds, Inter, the semantic tones above. Friendly, modern, calm,
uncluttered. Not Michigan maize & blue (SkillSwap should fit communities beyond the university).
Custom components — no React Native Paper.

## 6. Voice

Warm, first-person, neighborly. "Offer to help", "I'm interested", "What would you like in return?", "Thanks
for sharing!". Never "price", "buy", "earn money", "hire".
