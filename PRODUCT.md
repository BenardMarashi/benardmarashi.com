# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Primarily a creative showcase: visitors who arrive from a link (social, CV, email signature, Awwwards-style galleries) and should leave impressed by the craft. Recruiters and potential clients are secondary; contact is available but not the headline action.

## Product Purpose
Personal portfolio of Benard Marashi, a software developer in Vienna (ERP systems, integrations, web experiences; master's at FH Technikum Wien). The site itself is the main proof of skill. Success: a visitor remembers the marble bust and the name an hour later.

## Positioning
"Deconstruct to transform." A scroll-driven prologue takes a white marble Roman temple apart (the temple is the business, columns are systems, stones are processes), isolates one damaged stone (the hidden inefficiency), then hands over to a real 3D marble bust of Benard, generated from his photos. The bust stays pure white marble: no gold, no colour change.

## Capabilities and Constraints
- Astro static site, GSAP + ScrollTrigger + SplitText, Lenis, Three.js. Hosted free on GitHub Pages.
- The prologue is a pure function of scroll progress (`stage.p`), so it reverses exactly. The temple asset is `public/models/temple.glb`, assembled from the separable parts of `models-src/temple.glb` (local only). Section poses for the bust are driven from `main.js` through `stage.js`.
- Must stay fast (HTML-first, 3D lazy-loaded) and work well on mobile; `prefers-reduced-motion` and no-WebGL fallbacks must keep working.
- All copy lives in `src/data/site.js`.

## Brand Commitments
- Roman antiquity: deep burgundy, white/ivory marble, warm dramatic light, serif type, restrained gold only in typography and UI. No Greek letters, no robots, circuits or AI iconography.
- Content after the prologue: 01 Philosophy, 02 What I do, 03 Selected work, 04 Contact. Selected work stays an honest "in preparation" note until real case studies are cleared. No fact appears twice.
- Reference for craft level and structure: landonorris.com.

## Evidence on Hand
- Real projects: Odoo 19 ERP implementations (XML-RPC automation), a document OCR pipeline (Spring Boot, OCR worker, Docker), this site.
- Links: GitHub (BenardMarashi), dev@benardmarashi.com.
- The user permits rewritten copy; facts to be corrected by the user afterwards. No invented clients, metrics or awards.

## Product Principles
1. The prologue earns the bust: understand the structure, find the flaw, then the person.
2. The site is the portfolio piece: craft over quantity of content.
3. Fast first paint, graceful without WebGL.
