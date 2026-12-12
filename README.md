# benardmarashi.com

Personal site: a marble bust rendered in WebGL, choreographed by scroll.

## Stack
- **Astro**: static HTML, zero JS by default
- **Three.js**: the bust (custom shader: procedural marble, gold reveal, intro dissolve)
- **GSAP + ScrollTrigger + SplitText**: text and scroll choreography
- **Lenis**: smooth scrolling
- Self-hosted fonts (GFS Didot, Commissioner), no external requests

## Commands
| Command | What it does |
|---|---|
| `npm install` | install dependencies |
| `npm run dev` | dev server at http://localhost:4321 |
| `npm run build` | production build into `dist/` |
| `npm run preview` | serve the production build |
| `npm run optimize:model` | compress `models-src/head.glb` → `public/models/head.glb` |

## Where things live
- `src/data/site.js`: **all text content** (about, projects, skills, links)
- `src/pages/index.astro`: page structure
- `src/styles/global.css`: design (colours, type, layout)
- `src/scripts/main.js`: smooth scroll, text animations, bust poses per section (`POSES`)
- `src/scripts/scene.js`: WebGL scene and marble/gold shader
- `src/scripts/matcaps.js`: procedurally painted marble and gold materials

## Swapping in your own bust
1. Scan your head (Polycam / RealityScan) or generate one (Meshy, Tripo, Hunyuan3D).
2. In Blender: clean up, crop to a bust, decimate to ~30–60k triangles, export `.glb`.
3. Export it as `models-src/bust_benard.glb` and run `npm run optimize:model`.

## Performance
- First paint is pure HTML/CSS + ~55 KB gz JS.
- The 3D bundle (~160 KB gz) and model (~80 KB) load after first paint, during idle time.
- Mobile: pixel ratio capped at 1.5, adaptive resolution drop on slow devices.
- No WebGL → marble orb fallback. `prefers-reduced-motion` → no smooth scroll or intro animations.

## Deploy (GitHub Pages, free)
1. Push this folder to a GitHub repo (branch `main`).
2. Repo → Settings → Pages → Source: **GitHub Actions**. The workflow in `.github/workflows/deploy.yml` builds and deploys.
3. `public/CNAME` already contains `benardmarashi.com`. Set the same custom domain in Settings → Pages.
4. In Route 53, add A records for the apex (`185.199.108.153`, `.109.153`, `.110.153`, `.111.153`) and a `www` CNAME to `<username>.github.io`. **Do not touch the Zoho MX/TXT records.**

Bust: generated from photos of Benard, cleaned up in Blender (`models-src/bust_work.blend`).
