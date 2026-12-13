---
name: Benard Marashi
description: Deconstruct to transform. A marble Roman temple taken apart in a burgundy gallery, then the marble bust.
colors:
  wall-prologue: "#4a1512"
  wall-philosophy: "#3f120f"
  wall-services: "#36100e"
  wall-work: "#2d0e0c"
  wall-contact: "#4a1512"
  ink: "#f1e9dc"
  gold: "#c9a45f"
  label-card: "#efe9dd"
  label-ink: "#1e1a16"
  label-soft: "#5d554b"
typography:
  display:
    fontFamily: "'GFS Didot', 'Didot', 'Bodoni 72', serif"
  body:
    fontFamily: "'Commissioner Variable', system-ui, sans-serif"
---

# Design

## World
**Current state (2026-12-13): the temple is switched off.** The page opens on room I (Philosophy) with the marble bust; the rooms are numbered I–IV in Roman numerals. The prologue below is kept in the code, commented out, and the second temple story is in `parked/`.

A museum installation after hours. A white marble Roman temple stands alone on a deep burgundy wall under one warm key light. Scrolling takes it apart in a controlled order, the way a conservator would, until one damaged stone is left in the light. Then the marble bust of Benard rises out of the same air, and the name is painted on the wall behind it.

## The prologue (scroll-scrubbed, reversible)
A second version (an opening line, "Locate your weakness.", a longer temple burned away in gold, a single column divided and its capital broken) is parked in `parked/` and on the branch `temple-full-story`; it is not live.

All motion is a pure function of `stage.p` (0..1) over a 1300lvh section (1100lvh on phones); the canvas is fixed, captions live in a sticky layer.

| p | Scene |
|---|---|
| 0 – 0.05 | I. The whole temple, slow camera drift. No text on screen (nav and room sign hidden). |
| 0.05 – 0.32 | II. Deconstruction top-down: roof with pediment, cornice, entablature, front and back columns, cella wall slabs, podium with stairs. |
| 0.30 – 0.46 | III. Camera to the hero column: capital and acanthus, fluting, base. |
| 0.44 – 0.52 | IV. The column separates: capital, three shaft drums, base. |
| 0.52 – 0.66 | V. The damaged stone (a real broken slab from the source model, in the cella wall from frame one) is drawn out; everything else recedes. Hold. |
| 0.64 – 0.80 | VI. The temple withdraws into the burgundy air (fog + light falloff); the bust emerges from it. |
| 0.78 – 1 | VII. I detect. / I optimize. / I transform. / Deconstruct to transform. / BENARD MARASHI, AI Engineering & Digital Transformation, Vienna · Austria. |

## Material and light
- Temple: MeshStandardMaterial ivory marble (#f4efe7) with procedural veins, flat facets on boxy pieces; key light warm white from upper left with real shadows, burgundy-bounced hemisphere, cool rim; exponential fog in the wall colour, scaled by framing distance; sparse warm dust.
- Bust: the matcap marble shader, pure white. No gold, no colour change, ever.

## Colour
The wall is burgundy in every section (slightly darker per section). Ink is warm ivory. Gold (#c9a45f) only in type and UI: section numbers, kickers, the motto, the identity line, the Greek key band, the loading hairline and scroll cue. Placards are ivory cards with dark ink.

## Type
Didot capitals for display (statements, name, headings), Commissioner for text and small caps labels. One type scale for all sections.

## Sections
01 Philosophy (heading, essay, Detect/Optimize/Transform method, Foundations: education placards), 02 What I do (four discipline placards), 03 Selected work (one "In preparation" placard linking GitHub), 04 Contact (email, links; the bust can be turned by hand here). The bust trades sides with the text.

## Fallbacks
- Reduced motion or no WebGL: the prologue becomes a still (rendered temple image, statements, motto), then the name with the bust; no temple download.
- Lost GL context: stills.
- Phones: separate framing (camera fits by the narrower field of view), smaller shadow map, statements beneath the bust.

## Don'ts
- No robots, circuits, AI icons, glass cards or gold on the bust.
- No invented clients, case studies or results.
- No Greek letters.
