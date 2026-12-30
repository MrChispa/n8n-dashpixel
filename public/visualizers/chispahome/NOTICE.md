# ChispaHome art assets — source and license

These files are the swappable art layer of the ChispaHome visualizer
(`components/visualizers/chispahome`). The code loads them at runtime and falls
back to the procedural renderer when any file is missing or fails to load, so
each asset can be replaced **one by one** by our own art: drop the new file at
the same path (same name and, for spritesheets, the same frame geometry) and it
takes over immediately.

## Current files

| file | what it is | origin |
| --- | --- | --- |
| `room.webp` | 1280x720 composite room background (library nook, desk studio, breakroom, server/error corner, bed room) | composed here from Star-Office-UI `assets/room-reference.png` + `frontend/desk-v3.webp`, `frontend/sofa-idle-v3.png`, `frontend/coffee-machine-v3-grid.webp` (frame 0), `frontend/plants-spritesheet.webp`, `frontend/posters-spritesheet.webp`, `frontend/cats-spritesheet.webp` |
| `guest-1.webp` … `guest-6.webp` | 128x64 character spritesheets, 4x2 frames of 32x32 | Star-Office-UI `frontend/guest_anim_1..6.webp` (LimeZu "Animated Mini Characters 2 (Platformer) [FREE]") |
| `star.webp` | 256px idle character (optional) | Star-Office-UI `frontend/star-idle-v5.png`, downscaled |

## Upstream project and license

Upstream: **Star-Office-UI** — https://github.com/ringhyacinth/Star-Office-UI
(co-created by Ring Hyacinth and Simon Lee).

- **Code / logic: MIT.** Not copied into this repository — only art files listed above.
- **Art assets: NON-COMMERCIAL ONLY.** From the upstream `LICENSE`:
  > "All art assets … are **non-commercial only**. They are for learning,
  > demonstration, and idea sharing only. You may NOT use any art assets from
  > this repository for commercial purposes. If you want to use this project
  > commercially, you **must replace all art assets with your own original work**."
- **Guest characters:** LimeZu free asset pack *Animated Mini Characters 2
  (Platformer) [FREE]* — https://limezu.itch.io/animated-mini-characters-2-platform-free
  (attribution must be kept; follow the original author's terms when
  redistributing or demonstrating).

## Status of this repository

`dashn8n` is a **public MIT repository** and the app is deployed for BrainMatic
(`dashn8n.brainmatic.co`). These assets were committed by explicit decision of
the repository owner (personal use), accepting that this contradicts the
upstream non-commercial terms and the MIT license of the rest of the repo.

**Suspend / remove them** at any time by deleting the files listed above (or
replacing them with original art): the visualizer keeps working with its
procedural fallback renderer. Do not reuse them commercially; the plan of record
is to replace them asset by asset with original work.

## Replacing an asset

1. Produce the new file with the same dimensions and frame geometry:
   - `room.webp`: 1280x720, opaque.
   - `guest-N.webp`: 128x64, 4 columns x 2 rows of 32x32 frames (row 0 = idle /
     facing camera cycle, row 1 = secondary/error animation).
   - `star.webp`: square-ish transparent PNG/WebP.
2. Overwrite the file at the same path. No code change is needed.
3. Update this table with the new origin/license.
