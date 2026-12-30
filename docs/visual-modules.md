# Visual module candidates (research notes)

The dashboard already has a working `/pixel-office` visualizer and shared n8n data APIs. New visualizers should be isolated routes/modules with lazy loading and a shared data layer, switched from the sidebar.

## References reviewed
- **Star-Office-UI** (`ringhyacinth/Star-Office-UI`): cozy fantasy pixel-art grove/office with cats, status bubbles, agents moving between work/break/error zones, multi-agent invites, desktop-pet mode. Stack: Python/Flask backend + vanilla JS/Canvas frontend. Code MIT, **art assets explicitly non-commercial** — use only as visual inspiration; do not copy assets.
- **Agent Office** (`alexpalyan/agent-office`): isometric office with agents, status/chat sidebar, PixiJS stage, room switcher, hook-based integration. Stack: Go backend + React/Vite/PixiJS frontend, MIT (Go port of W17ant/Claude-Office). Good reference for a clean isometric office + roster panel.
- **Jungle/monkeys reference**: link pending (user mentioned a third repo; not received yet).

## Proposed directions
1. **ChispaHome** — warm, cozy pixel-art home/workspace inspired by Star-Office-UI; original Chispa-branded assets; agents in rooms, status bubbles, day/night, multi-agent presence. Needs original art to avoid the Star assets license restriction.
2. **Cyber / Hacker SOC** — terminal-style module; dark CRT/HUD, live execution stream, agent matrix, alerts; references: SifreleNet/ui-kit (MIT), React Bits effects (MIT + Commons Clause), avoid AGPL Minerva code. Fast to build.
3. **Mission Control (space)** — 3D/2.5D mission dashboard with Three.js/R3F + HUD; workflows as missions/satellites, errors as red alerts; references: nasa/openmct (Apache-2.0), AstroDex, Starlink Viz, Aether.
4. **Jungle** — pending third reference; likely a playful animal/character visualizer.

## Architecture (implemented)
- `lib/visualizers/` — shared layer:
  - `types.ts`: normalized model (`VisualizerAgent`, `VisualizerMetrics`, `VisualizerSnapshot`, `VisualizerDataSource`).
  - `adapters/n8n.ts`: the only code that fetches (`/api/config`, `/api/alerts`, `/api/agent-activity`, `/api/stats-all`, `/api/gateway-health`); pure mapper `mapN8nToSnapshot` is exported.
  - `useVisualizerData.ts`: shared polling hook (abort, loading, error, manual refresh).
  - `registry.ts` + `preference.ts`: metadata (slug/name/icon/i18n keys/lazy loader) and `localStorage` mode preference.
- `components/visualizers/chispahome/` — data-driven, portable module (zones by status, canvas procedural art, roster + detail panel). Props: `agents`, `metrics`, optional `onSelectAgent`, `getAgentHref`, `labels`, `palette`. It never imports n8n code or URLs.
- Routes: `/pixel-office` (unchanged canvas office) and `/chispa-home` (lazy-loads the module with `next/dynamic`).
- Switcher: `app/components/visualizer-switcher.tsx` in the sidebar (desktop + mobile drawer) and a mobile bottom dock.
- Contract, Mastra mapping and how to mount the module elsewhere: `docs/visualizers-data-contract.md` and `components/visualizers/chispahome/README.md`.

## ChispaHome — implemented

![ChispaHome preview](./chispahome.webp)
- Data-driven cozy house: `desk` (working), `kitchen` (idle), `servers` (waiting), `errors` (error), `garden` (offline).
- Agents show only the flow name above the sprite (never the id), plus a status bubble and current tool pill.
- Click a sprite or use the keyboard roster to open the detail panel (state, counters, tool, message, tags, workflow link when the adapter provides `metadata.workflowUrl`).
- Day/night toggle follows the dashboard theme and can be switched manually; label toggle available.
- All art was procedural until the Star-Office-UI asset pass: the renderer is now hybrid and draws image assets from `public/visualizers/chispahome/` (`room.webp`, `guest-1..6.webp`, `star.webp`) with the procedural renderer as fallback. Those images come from Star-Office-UI (art assets non-commercial only) and LimeZu (free pack, attribution required); committed by owner decision, to be replaced asset by asset. Source, license and swap procedure: `public/visualizers/chispahome/NOTICE.md`.

## Remaining directions
1. **Cyber / Hacker SOC** — terminal-style module; dark CRT/HUD, live execution stream, agent matrix, alerts; references: SifreleNet/ui-kit (MIT), React Bits effects (MIT + Commons Clause), avoid AGPL Minerva code. Fast to build.
2. **Mission Control (space)** — 3D/2.5D mission dashboard with Three.js/R3F + HUD; workflows as missions/satellites, errors as red alerts; references: nasa/openmct (Apache-2.0), AstroDex, Starlink Viz, Aether.
3. **Jungle** — pending third reference; likely a playful animal/character visualizer.
4. **Mastra CRM clone** — reuse `components/visualizers/chispahome` with a `mastra` adapter (see the data contract doc); no backend Mastra work exists in this repo yet.

## Blood experiment
`/lab/blood` is the isolated Blood 0.0.26 WASM particle-field experiment; do not couple it to production data until Blood stabilizes.
