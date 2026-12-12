# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Primarily a creative showcase: visitors who arrive from a link (social, CV, email signature, Awwwards-style galleries) and should leave impressed by the craft. Recruiters and potential clients are secondary; contact is available but not the headline action.

## Product Purpose
Personal portfolio of Benard Marashi, a software developer in Vienna (ERP systems, integrations, web experiences; master's at FH Technikum Wien). The site itself is the main proof of skill. Success: a visitor remembers the marble bust and the name an hour later.

## Positioning
A real 3D marble bust of Benard himself, generated from his photos, rendered in WebGL with a cursor-driven gold reveal and choreographed by scroll. Same idea as landonorris.com (one strong hero object, cinematic scroll, bold type), translated to Greek antiquity instead of motorsport.

## Capabilities and Constraints
- Astro static site, GSAP + ScrollTrigger + SplitText, Lenis, Three.js. Hosted free on GitHub Pages.
- The 3D bust model and its shader stay; `scene.js` only changes for sizing and pose fixes. Section poses are driven from `main.js` through `stage.js`.
- Must stay fast (HTML-first, 3D lazy-loaded) and work well on mobile; `prefers-reduced-motion` and no-WebGL fallbacks must keep working.
- All copy lives in `src/data/site.js`.

## Brand Commitments
- Greek antiquity theme is binding in material and ornament: marble, gold, the Greek key, Roman numerals, classical references. No Greek letters on the page (removed at the user's request, December 2026). Copy stays professional, not a full mythological narrative.
- Content is structured in three branches (AI Engineering, Digital Transformation, Business Informatics) with a short curated skill list each. No fact appears twice on the page.
- Reference for craft level and structure: landonorris.com.

## Evidence on Hand
- Real projects: Odoo 19 ERP implementations (XML-RPC automation), a document OCR pipeline (Spring Boot, OCR worker, Docker), this site.
- Links: GitHub (BenardMarashi), dev@benardmarashi.com.
- The user permits rewritten copy; facts to be corrected by the user afterwards. No invented clients, metrics or awards.

## Product Principles
1. The bust is the hero; everything else frames it.
2. The site is the portfolio piece: craft over quantity of content.
3. Fast first paint, graceful without WebGL.
