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

`temple-full.glb` was rebuilt after parking (from `.work/tf/build4.py`, not in git) with
every join audited: the back is the front portico mirrored, the side colonnades sit on
the stylobate and meet a side architrave, the flanks are one six-step crepidoma that
turns the front and back stair corners, the roof is one smooth section running up to
both pediments (the porticoes' torn roof faces removed), the pediment rakes are capped,
and the floor stops at the top step. `scene-temple-full.js` matches it (eight side
columns per flank at 0.0728 spacing; the built pieces use veined marble).
