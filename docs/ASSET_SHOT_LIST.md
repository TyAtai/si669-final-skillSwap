# Asset shot list (manual collection)

Photos are optional: every slot already falls back to initials avatars or tinted icon covers. Collect only
**Unsplash License** or **Pexels License** images (no Unsplash+ / premium / editorial-only), log each one in
`assets/images/ATTRIBUTIONS.md` *before* committing, then run `scripts/optimize-images.sh assets/images`.

After adding a file, register it in `src/data/images.ts`, e.g.
`avatarImages.sarah = require('../../assets/images/avatars/sarah.jpg')`. Keys below match the seed exactly.

## Avatars — `assets/images/avatars/<key>.jpg`, square, ≥ 512×512 (script downsizes to 512)

Natural, friendly head-and-shoulders portraits; face centered (they render in circles 32–84 pt); soft daylight;
varied, everyday settings. These depict fictional people, so avoid recognizable public figures.

| Key / file | Fictional member | Direction |
|---|---|---|
| `jordan.jpg` | Jordan Lee — UMSI master's student (current user) | Early-20s student, casual, maybe with a camera strap |
| `sarah.jpg` | Sarah Okafor — nurse, weekend baker | Warm smile, kitchen or home background |
| `daniel.jpg` | Daniel Ortiz — engineering PhD, fixes bikes | Outdoors, near bikes or workshop |
| `priya.jpg` | Priya Nair — grad-school applicant, cooks | Bright, approachable, indoor light |
| `wei.jpg` | Wei Zhang — visiting scholar, Mandarin tutor | Library or café setting |
| `amara.jpg` | Amara Lewis — Sunday driver, organizer | Confident, outdoors |
| `marcus.jpg` | Marcus Johnson — moving help | Casual, strong, friendly |
| `tom.jpg` | Tom Becker — just moved in (unverified) | Relaxed, apartment setting |
| `elena.jpg` | Elena Rossi — UX researcher | Professional-casual |
| `grace.jpg` | Grace Liu — product designer | Studio or desk background |
| `kofi.jpg` | Kofi Mensah — music senior | With or near a guitar |
| `hannah.jpg` | Hannah Schultz — dog person | Outdoors, dog optional |
| `rohan.jpg` | Rohan Mehta — home cook, balcony gardener | Plants or kitchen |
| `lena.jpg` | Lena Park — community gardener | Garden, gloves or seedlings |

## Community covers — `assets/images/communities/<key>.jpg`, landscape ≈ 2:1, ≥ 1200×600

Rendered 160 pt tall, full width (≈ 2.2:1). No identifiable signage, logos, or university marks.

| Key / file | Community | Direction |
|---|---|---|
| `north.jpg` | North Campus Neighbors | Leafy residential/campus walkway, people in distance |
| `umsi.jpg` | UMSI Students | Students studying together, laptops, modern interior |
| `umich.jpg` | University of Michigan | Generic campus lawn / autumn trees (no logos) |
| `maple.jpg` | Maple Court Apartments | Low-rise apartment courtyard |
| `garden.jpg` | Allen Creek Growers | Community garden beds |

## Post images — `assets/images/posts/<key>.jpg`, landscape ≈ 2:1, ≥ 1200×600

Rendered 180 pt tall in the feed card.

| Key / file | Post (id) | Direction |
|---|---|---|
| `banana-bread.jpg` | Sarah — "Extra banana bread 🍌" (`post_sarah_bread`) | Sliced homemade banana bread on a board |
| `bike-repair.jpg` | Daniel — "Free this weekend for bike tune-ups" (`post_daniel_bikes`) | Hands adjusting a bike chain/brake |

Optional extras (would need an `imageKey` added in `src/data/seed/fixtures.ts`): `seedlings.jpg` (Lena's tomato
seedlings), `guitar.jpg` (Kofi's lessons), `dog-walk.jpg` (Hannah's walks).
