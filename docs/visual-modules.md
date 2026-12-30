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

## Architecture proposal
- Add `components/visualizers/<mode>` or route `/lab/<mode>` modules.
- Shared hook/service for n8n stats/executions; each module only handles rendering.
- A small mode switcher (sidebar or top bar) with `localStorage` persistence.
- Lazy-load heavy WebGL/WASM modules.
- Keep the existing `/pixel-office` untouched until a new module is proven.

## Blood experiment
`/lab/blood` is the isolated Blood 0.0.26 WASM particle-field experiment; do not couple it to production data until Blood stabilizes.
