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
A museum installation after hours. It opens on one line in gold on a darker red: "Locate your weakness.", which burns away. A long white marble Roman temple stands alone on the burgundy wall under one warm key light. Scrolling draws one column out of its colonnade, burns the rest of the building away in gold, divides the column and breaks its capital in close-up. Then the marble bust of Benard rises out of the same air, and the name is painted on the wall behind it.

## The prologue (scroll-scrubbed, reversible)
All motion is a pure function of `stage.p` (0..1) over a 1300lvh section (1100lvh on phones); the canvas is fixed, captions live in a sticky layer.

Before it, the opening frame (time-based, about 4.7 s, skipped by any scroll, key or tap; scroll is held until it ends): "Locate your weakness." in gold Didot on #240907, revealed by a sheen, then burned away from both ends with a white-gold front and rising embers while the darker red lifts. Reduced motion: a short fade.

| p | Scene |
|---|---|
| 0 – 0.07 | I. The whole temple (peripteral, colonnades all round, cella inside), slow camera drift. No text on screen. |
| 0.08 – 0.22 | II. The hero column (front row, second right) is drawn straight out of the colonnade, seen side-on. |
| 0.165 – 0.40 | The royal vanish: the building burns away back to front with a gold edge and gold motes, drifting back into the dark. |
| 0.30 – 0.42 | III. The column alone. |
| 0.42 – 0.50 | IV. It divides: capital up, three drums, base down; the rest falls away. |
| 0.52 – 0.66 | V. Close-up of the capital (full-resolution kit capital, fractured into shards); it trembles and breaks apart. |
| 0.64 – 0.80 | VI. The broken capital burns away in gold; the bust fades up out of the wall. |
| 0.78 – 1 | VII. I detect. / I optimize. / I transform. / Deconstruct to transform. / BENARD MARASHI, AI Engineering & Digital Transformation, Vienna · Austria. |

## Material and light
- Temple: MeshStandardMaterial with the source model's carved-stone texture; surfaces the source left red (roof, sides, back, the lengthened bays) and the cella get procedural veined marble; key light warm white from upper left with real shadows, burgundy-bounced hemisphere, cool rim; exponential fog in the wall colour, scaled by framing distance; sparse warm dust.
- Bust: the matcap marble shader, pure white. No gold, no colour change, ever.

## Colour
The wall is burgundy in every section (slightly darker per section). Ink is warm ivory. Gold (#c9a45f) only in type, UI and the burn edges of the vanish: section numbers, kickers, the motto, the identity line, the Greek key band, the loading hairline and scroll cue. Placards are ivory cards with dark ink.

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
