---
version: 1
slug: "src-renderer-index-html"
primary_target: "src/renderer/index.html"
related_targets: []
---

## Scope

Whole renderer of Lobby (library + new game detail view). Visitor mode: Operate. Audience: the owner and friends, young PC gamers; job: find a game and play it, browse their collection, check real progress.

## Direction contract

THESIS: The library is an item shop vitrine: every game is an owned item whose rarity is earned from real playtime (Steam hours, otherwise times opened from Lobby). Refuses the category default of a flat Steam-like dark grid with a purple accent and an off-center banner.

OWN-WORLD: Deep ink ground (#0a0d1c family), cards as item frames with a rarity rail and inner glow (común gray, poco común green, raro blue, épico purple, legendario gold), a slow holographic sheen sweep on hover, diagonal-stripe texture only inside rarity rails. Condensed heavy display face for names, compact sans for UI, tabular numerals. Strict symmetry: one centered max-width stage, equal gutters, every cover at the same 2:3 scale and ground.

STORY: You open Lobby, see your most-played item glowing at the top, understand rarity at a glance, click a card and it opens like a case reveal into a full-screen detail page with real hours, achievements and info, then press Jugar.

FIRST VIEWPORT: Top bar (logo left, search centered, actions right) on one axis. Below, a featured item stage: full-bleed hero art, game logo bottom-left, rarity badge, real stats strip, giant Jugar button; on the right, a symmetric column of three "Seguí jugando" tiles of equal height. Below the fold, the vitrine grid with rarity filter chips and store chips carrying real store logos.

FORM: Item-shop rarity vitrine, position 3 on the ordered list, seed key 2cfc5acb. Raises: symmetry law (Partitura de danza), uniform plate scale (Láminas botánicas), name plate + one real fact (Catálogo de personajes), cascading number flips (Cartel de estación). Signature interaction: case-opening reveal from card to detail view (shared-element zoom, rarity light burst, achievements ticking in). Motion grammar: springy scale for items, staggered reveals, number cascades; reduced-motion respected.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
