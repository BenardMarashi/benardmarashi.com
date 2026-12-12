---
name: Benard Marashi
description: A neoclassical sculpture gallery after hours; the visitor walks its painted rooms with a marble bust.
colors:
  wall-oxblood: "#4b1713"
  ink-oxblood: "#f1e9dc"
  wall-verdigris: "#16302a"
  ink-verdigris: "#ece7da"
  wall-prussian: "#14213a"
  ink-prussian: "#e9e6df"
  wall-ochre: "#a87c35"
  ink-ochre: "#1d160c"
  wall-limestone: "#e4ddd0"
  ink-limestone: "#1d1915"
  label-card: "#efe9dd"
  label-ink: "#1e1a16"
  label-soft: "#5d554b"
typography:
  display:
    fontFamily: "'GFS Didot', 'Didot', 'Bodoni 72', serif"
    fontSize: "clamp(4.2rem, 14vw, 18rem)"
    fontWeight: 400
    lineHeight: 0.8
    letterSpacing: "-0.005em"
  headline:
    fontFamily: "'GFS Didot', 'Didot', 'Bodoni 72', serif"
    fontSize: "clamp(2.5rem, 5.4vw, 5rem)"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "-0.012em"
  title:
    fontFamily: "'GFS Didot', 'Didot', 'Bodoni 72', serif"
    fontSize: "clamp(1.5rem, 2.2vw, 1.95rem)"
    fontWeight: 400
    lineHeight: 1.15
  body:
    fontFamily: "'Commissioner Variable', system-ui, sans-serif"
    fontSize: "clamp(1rem, 1.15vw, 1.12rem)"
    fontWeight: 380
    lineHeight: 1.65
  label-body:
    fontFamily: "'Commissioner Variable', system-ui, sans-serif"
    fontSize: "0.9rem"
    fontWeight: 380
    lineHeight: 1.45
  label:
    fontFamily: "'Commissioner Variable', system-ui, sans-serif"
    fontSize: "0.74rem"
    fontWeight: 380
    lineHeight: 1.25
    letterSpacing: "0.16em"
  inventory:
    fontFamily: "'Commissioner Variable', system-ui, sans-serif"
    fontSize: "0.68rem"
    fontWeight: 380
    letterSpacing: "0.1em"
    fontFeature: "'tnum', 'lnum'"
spacing:
  pad: "clamp(1.25rem, 4vw, 3.5rem)"
  exhibit-gap: "1.5rem"
  heading-gap: "2.25rem"
  edge-inset: "1.6rem"
components:
  placard:
    backgroundColor: "{colors.label-card}"
    textColor: "{colors.label-ink}"
    typography: "{typography.label-body}"
    padding: "1.05rem 1.2rem 0.95rem"
  placard-collection:
    backgroundColor: "{colors.label-card}"
    textColor: "{colors.label-ink}"
    typography: "{typography.label-body}"
    padding: "1.45rem 1.6rem 1.1rem"
  placard-exhibit:
    backgroundColor: "{colors.label-card}"
    textColor: "{colors.label-ink}"
    typography: "{typography.label-body}"
    padding: "1.6rem 1.7rem 1.3rem"
  nav-link:
    typography: "{typography.label}"
    padding: "0.35rem 0"
  desk-link:
    typography: "{typography.label}"
    padding: "0.4rem 0"
  skip-link:
    backgroundColor: "{colors.label-card}"
    textColor: "{colors.label-ink}"
    padding: "0.6rem 1rem"
---

# Design System: Benard Marashi

## Overview

**Creative North Star: "The Gallery After Hours"**

The site is a neoclassical sculpture gallery with the lights low and the visitors gone. Each section is a room with its own painted wall, and the marble bust walks through them with you. A soft pool of light on the wall follows the bust; everything else is wall, lettering and one kind of object: the museum label. The world rejects the portfolio default it replaced, a dark gradient with floating gold serif and glass cards.

Colour lives in the walls, not in accents. Walking from room to room repaints the whole page (wall and lettering tween together), so the palette is a sequence rather than a set: Pompeian oxblood, verdigris green, Prussian ink, Pompeian ochre, and pale limestone for the exit. Type is set the way a gallery paints titles on its walls: large Didot capitals, a humanist grotesque for the small print, Roman numerals and English room names for wayfinding.

Antiquity stays in material and ornament: marble and gold on the bust, the Greek key band, Roman numerals, the museum label with its inventory number. No Greek lettering anywhere (room names and the footer are English), no columns, no laurel clip art, no mythological storytelling.

**Key Characteristics:**
- One painted wall per room, tweened as the visitor scrolls; the wall is the page background.
- A single warm light pool on the wall that tracks the bust, plus a vignette and floor shadow.
- The museum label is the only component.
- Didot for anything painted on the wall, Commissioner for anything printed on a label or sign.
- Square corners, hairline rules, film grain at 7%.

## Colors

Painted gallery walls, each paired with exactly one lettering colour; the label card is the one constant across rooms.

### Room walls (primary)
- **Pompeian Oxblood** (#4b1713, ink #f1e9dc): the Entrance. The first viewport and the default `--wall`.
- **Verdigris** (#16302a, ink #ece7da): Room I, Education.
- **Prussian Ink** (#14213a, ink #e9e6df): Room II, Focus.
- **Pompeian Ochre** (#a87c35, ink #1d160c): Room III, Skills. The one dark-on-light painted room; the skills catalogue hangs on gold, and its wall text uses full ink (Ink Soft falls below 4.5:1 here).
- **Limestone** (#e4ddd0, ink #1d1915): Room IV, Contact. Daylight at the exit.

### Derived inks
- **Ink Soft** (`color-mix(in srgb, var(--ink) 78%, var(--wall))`): running text on dark walls, idle nav links.
- **Ink Faint** (`color-mix(in srgb, var(--ink) 30%, var(--wall))`): hairline underlines, link borders, the Greek key band. Never text.

### Label card (neutral)
- **Label Card** (#efe9dd): placard and skip-link ground.
- **Label Ink** (#1e1a16): placard text.
- **Label Soft** (#5d554b): medium, meta and inventory lines on the label.

### Named Rules
**The One Wall Rule.** A room is one wall colour and one ink. Do not add accent colours; hierarchy comes from size, the soft/faint ink mixes, and the label card.

**The Repaint Rule.** Every room colour lives in `site.rooms` as a `wall`/`ink` pair and reaches CSS only through `--wall` and `--ink`. Components read those variables and never hard-code a room colour, so they survive every repaint.

**The Light Wall Rule.** When a wall is light (limestone), the vignette drops from 0.38 to 0.1 so the room reads as daylight rather than a stained wall.

## Typography

**Display Font:** GFS Didot (fallback Didot, Bodoni 72, serif), weight 400 only. High-contrast neoclassical letterforms, used as if painted on the wall. Only the Latin subset is loaded.
**Body and Label Font:** Commissioner Variable (fallback system-ui), body at weight 380, label artist line at 640. A humanist grotesque with a printed-label plainness.

### Hierarchy
- **Display** (400, clamp(4.2rem, 14vw, 18rem), line-height 0.8, -0.005em, uppercase): the painted name in the Entrance, behind the bust. Once per page.
- **Headline** (400, clamp(2.5rem, 5.4vw, 5rem), line-height 1.02, -0.012em, balanced): room wall titles. Room titles above a list step down to clamp(2.2rem, 4vw, 3.6rem); the contact heading to clamp(2.4rem, 4.4vw, 4.4rem).
- **Title** (400 Didot, clamp(1.5rem, 2.2vw, 1.95rem), line-height 1.15): the work title on an exhibit label (1.2rem on the portrait label, clamp(1.4rem, 1.9vw, 1.7rem) on a collection label).
- **Body** (380, clamp(1rem, 1.15vw, 1.12rem), line-height 1.65, max 46ch): wall text in Ink Soft.
- **Label body** (380, 0.8 to 0.9rem, line-height 1.45, max 34 to 48ch): placard text.
- **Label** (380, 0.68 to 0.76rem, 0.16 to 0.22em tracking, uppercase): nav names, room-sign name, desk links, the Enter cue.
- **Inventory** (0.68rem, 0.1em, uppercase, tabular lining numerals): the "Inv. BM 00x" line under a label's hairline rule.

### Named Rules
**The Painted and Printed Rule.** Didot is paint on the wall (names, titles, numerals, email address); Commissioner is print on a card or sign. Never set running text in Didot or a wall title in Commissioner.

**The Numeral Rule.** Rooms are counted in Roman numerals set in Didot (nav, room sign) and named in English (Entrance, Education, Focus, Skills, Contact). Arabic numerals appear only on a label's inventory line (the inventory number and a collection's skill count).

**The No Greek Letters Rule.** No Greek script anywhere on the page: not in room names, signatures or ornament text. The antiquity reads through material, the Greek key band and Roman numerals.

## Layout

A single scroll of full-bleed rooms. The 3D stage is a fixed canvas behind the content; content sits above the bust (z 3), the painted name sits behind it (z -1).

- **Edge padding:** `--pad` clamp(1.25rem, 4vw, 3.5rem) on all horizontal edges; fixed elements sit 1.6rem (plus safe-area inset) from the bottom.
- **Rooms:** min-height 135svh with 22svh vertical padding on desktop; 125svh with 42svh top / 16svh bottom on phones, content dropped to the bottom so the bust owns the top of the viewport.
- **Composition:** the bust and the content trade sides. Education text sits left (max 36rem), Focus labels right (max 35rem), the Skills catalogue left (58vw, max 56rem) with the bust in profile on the right, the Contact desk right (52% width, max 46rem) and centred on phones. The bust alternates sides room by room: centre, right, left, right, left.
- **Rhythm:** 2.25rem under room titles, 1.5rem between exhibit labels, 2.2rem between desk elements, 16svh before the footer.
- **Breakpoint:** one, at 900px. Below it the nav drops room names to numerals only, the room sign and Enter cue hide, and the hero name moves to the top.
- **Fixed chrome:** nav top (with a wall-coloured fade beneath), room sign bottom right, portrait label bottom left in the Entrance.

## Elevation & Depth

Depth is light, not layered surfaces. The wall carries three stacked gradients: the spotlight pool (warm `rgb(255 238 212)` at 0.2 to 0.07, sized by `--sr`, placed at `--sx`/`--sy` from the bust's projected position), a floor shadow rising 16vh from the bottom, and an elliptical vignette at `--vig` opacity. Film grain sits over everything at 0.07.

**Shadow Vocabulary**
- **Label hang** (`0 1px 2px rgb(0 0 0 / .3), 0 18px 34px -20px rgb(0 0 0 / .75)`): the only box shadow; a museum label standing slightly off the wall, lit from above.

### Named Rules
**The Spotlight Rule.** There is one light source and it follows the bust. Do not add glows, gradients or highlights elsewhere on the wall.

## Shapes

Square corners everywhere: labels and the skip link. The only circles are the custom cursor ring and the no-WebGL marble orb. Lines are 1px hairlines: the label inventory rule (`rgb(30 26 22 / .16)`) and link underlines in Ink Faint. The footer carries a 12px Greek key band painted in Ink Faint via CSS mask.

## Components

### Museum Label (placard)
*The one component: a printed card hung on a painted wall.*
- **Anatomy, in order:** artist (Commissioner 640, 0.9rem) and meta line (Label Soft), title in Didot, medium (Label Soft), short text, then a hairline rule over the inventory number.
- **Portrait variant:** fixed width 17.5rem (15.5rem max on phones, note hidden), absolute bottom left in the Entrance; carries the reveal hint, which switches between pointer and touch wording.
- **Exhibit variant:** two-column grid, padding 1.6rem 1.7rem 1.3rem (1.3rem 1.25rem 1.1rem on phones), title at the Title size, text to 48ch. Stacked in an ordered list with 1.5rem gaps.
- **Colour:** Label Card ground, Label Ink text, regardless of room. Label hang shadow.
- **States:** static. Labels are read, not clicked.

### Navigation
*Wall lettering for wayfinding.* Monogram "BM" in Didot 1.5rem, the M at 0.55 opacity. Room links pair a Didot Roman numeral (1rem) with an uppercase Commissioner name (0.74rem, 0.16em) in Ink Soft. Hover and current room (`aria-current`): text goes to full Ink and a 1px underline wipes in from the left over 0.6s; leaving wipes it out to the right.

### Room Sign
*The gallery's fixed room number.* Bottom right: Didot numeral at 2.6rem beside the uppercase room name (0.7rem, 0.22em). Swaps with a 0.35s fade-down and 0.8s rise when the room changes. Hidden below 900px, where the nav numeral does the job.

### Museum Label (collection)
*The skills catalogue: one label per collection.* Room III holds all 36 skills from the LinkedIn profile, each in exactly one of six collections. The first three stand behind the three branches in Room II (AI and Data, Strategy and Delivery, Enterprise Systems); the last three support all of them (Software Engineering, Cloud and Security, Approach).
- **Anatomy, in order:** title in Didot, medium line in Label Soft (what the collection covers), a field list, then the hairline rule over the inventory line.
- **Field list:** a `<dl>`; each row puts the term (what kind of thing the skills are: Languages, Techniques, Back end, Database...) in Label Soft at 0.8rem in a 6.8rem column (5.9rem on phones), and the skills as a museum-label list in Label Ink: comma-separated, first item capitalised, proper nouns as written.
- **Inventory line:** inventory number left (Inv. BM 008 to 013, continuing the numbering from the portrait and exhibits), the skill count right.
- **Layout:** two stacked CSS columns once the catalogue is 41.5rem wide (container query), branch collections in the left column, supporting ones in the right; one column below that. Labels keep their natural height, 1.5rem apart.
- **Data:** `site.craft.collections` in `src/data/site.js`; a skill moves between collections there, never in markup.

### Visitor Desk (contact)
The email address set large in Didot (clamp(1.7rem, 3.5vw, 3.4rem)) with a 1px underline in Ink Faint at 0.16em offset; on hover the underline goes to full ink and drops to 0.22em. Secondary links are uppercase labels (0.76rem, 0.22em) with an Ink Faint bottom border that goes to full ink on hover.

### Focus and cursor
Focus is a 1.5px `currentColor` outline at 5px offset, so it repaints with the room. The custom cursor is a 30px ink ring at 70% opacity that grows to 58px with a 12% ink fill over links; hidden on coarse pointers. The skip link is a Label Card chip that slides in from above on focus.

## Do's and Don'ts

### Do:
- **Do** add a new section as a room: a `wall`/`ink` pair, a Roman numeral and an English name in `site.rooms`.
- **Do** read colour from `--wall`, `--ink`, `--ink-soft` and `--ink-faint` so every element repaints with the room.
- **Do** present any new work as a museum label: title, medium, short text, hairline rule, inventory number (Inv. BM 00x).
- **Do** set wall titles in GFS Didot at weight 400 and label text in Commissioner at 380.
- **Do** keep corners square and lines at 1px.
- **Do** keep the vignette at 0.38 on dark walls and 0.1 on light ones.

### Don't:
- **Don't** reintroduce the dark gradient, floating gold serif or glass cards this world replaced.
- **Don't** add accent colours, gold UI or gradients beyond the single spotlight pool.
- **Don't** invent a second card style; anything boxed is a museum label on Label Card (#efe9dd).
- **Don't** put a small tracked uppercase line above a heading; uppercase labels belong only to nav, signs, links and the inventory line beneath a label.
- **Don't** round corners or add shadows other than the label hang.
- **Don't** use Ink Faint for text; it is for hairlines and the Greek key only.
- **Don't** set Greek letters anywhere: room names, signatures and ornament stay in English and Roman numerals.
- **Don't** list skills as loose words; every skill sits in a collection under a field that says what it is.
