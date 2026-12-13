# Parked: the temple-full story

Switched off on 2026-12-13 at the owner's request; kept for later.

Everything is also on the git branch `temple-full-story` (commit 835693e), which is
that version exactly as it ran live.

| File | Goes back to |
| --- | --- |
| `scene-temple-full.js` | `src/scripts/scene.js` (delete the PARKED header) |
| `temple-full.glb` | `public/models/temple.glb` |
| `temple-4k.webp`, `temple-2k.webp` | `public/models/` |

Then un-comment the opening in `src/scripts/main.js` (import and the `playOpening`
block) and the `.opening` element in `src/pages/index.astro`. `src/scripts/opening.js`,
the `.opening` CSS and `site.intro.opening` were left in place.

Work in progress that is not in git: `.work/tf/build4.py` (the seam audit of the main
building: mirrored back, side architrave, floor, cella, clean podium/entablature
prisms and roof).
