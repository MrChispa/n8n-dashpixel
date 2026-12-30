# n8n DashPixel (dashn8n) — Agent Guide

## What this project is
Next.js dashboard for the BrainMatic n8n instance (`https://n8n.brainmatic.co`), deployed on Coolify Chispa as `n8n-dashpixel` (`https://dashn8n.brainmatic.co`, behind Cloudflare Access).

## Stack
- Next.js 16.5 (App Router), React 19, Tailwind CSS 4, TypeScript 7
- Package manager: **pnpm 12.31** (`packageManager` pinned in `package.json`)
- Runtime: Node 22
- Build on Coolify: **Railpack** (`railpack.json`), commands: `pnpm install --frozen-lockfile`, `pnpm build`, `pnpm start`
- Hosting: Coolify Chispa (app uuid `p7i9baus6e0w5aetytgpfpz6`), server 149.130.170.155

## Commands
```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm build
pnpm start
pnpm blood:build   # rebuilds the experimental Blood WASM module (needs blood + wasm-ld on PATH)
```

## Environment variables (configured in Coolify UI; never commit credentials)
- `N8N_API_URL=https://n8n.brainmatic.co` (buildtime + runtime)
- `NEXT_PUBLIC_N8N_URL=https://n8n.brainmatic.co` (buildtime + runtime; used for editor links)
- `N8N_API_KEY` (runtime only; n8n public API key, read scopes: `workflow:list`, `workflow:read`, `execution:list`, `credential:list`, `tag:list`)

Server routes read env at runtime (`next.config.mjs` does not inline env). Do not add credential fallbacks in code.

## Data & routes
- `lib/n8n-client.ts` is the single n8n API client (`/api/v1/workflows`, `/api/v1/executions`, `/api/v1/credentials`, `/api/v1/tags`, `/healthz`).
- App APIs live under `app/api/*` and are consumed by the client pages.
- Main visual module: `/pixel-office` (custom canvas engine in `lib/pixel-office/*` and `app/pixel-office/page.tsx`).
- Second visualizer: `/chispa-home` (portable cozy-house module in `components/visualizers/chispahome/`). Renderer is hybrid: it draws image assets from `public/visualizers/chispahome/` (`room.webp`, `guest-1..6.webp`, `star.webp`) and falls back to the procedural renderer when a file is missing. Those images come from Star-Office-UI (art assets non-commercial only, code MIT) and LimeZu's free *Animated Mini Characters 2* (attribution required); see `public/visualizers/chispahome/NOTICE.md` for origin, license, and the asset-by-asset replacement procedure.
- Visualizer architecture: `lib/visualizers/` holds the normalized data model (`types.ts`), the backend adapters (`adapters/n8n.ts`, `adapters/index.ts`), the shared polling hook (`useVisualizerData.ts`), the registry (`registry.ts`) and the `localStorage` mode preference (`preference.ts`). Visualizers receive normalized `agents`/`metrics` as props and never fetch; the n8n adapter is the only place that calls `/api/config`, `/api/alerts`, `/api/agent-activity`, `/api/stats-all` and `/api/gateway-health`. Data contract + Mastra (CRM) mapping: `docs/visualizers-data-contract.md`.
- The visualizer switcher (`app/components/visualizer-switcher.tsx`) is mounted in the sidebar shell for desktop, mobile drawer and a mobile bottom dock, and persists the selected mode in `localStorage` (`visualizer-mode`).
- Experimental lab: `/lab/blood` (Blood 0.0.26 -> WASM particle field; isolated from core app; linked under Experiments in the sidebar).

## Blood lab notes
- Source: `lab/blood/main.blood` + `package.blood`; compiled artifact committed at `public/lab/blood-poc.wasm`.
- Build requires Blood 0.0.26+ and `wasm-ld` (LLD 23). Use `--opt 1` with Clang 23.1.5 to avoid known loop-vectorization issues.
- Blood is pre-alpha; keep experiments isolated from production code.

## Deploy flow
1. Edit, run `pnpm build`.
2. Commit + push to `master` (`MrChispa/n8n-dashpixel`).
3. Redeploy in Coolify (`n8n-dashpixel`) or via Coolify MCP `deploy` for app `p7i9baus6e0w5aetytgpfpz6`.

## Visual modules research
See `docs/visual-modules.md` for style references (Star-Office-UI, Agent Office) and candidate directions (Mission Control, Cyber Terminal, ChispaHome, Jungle) before adding a new visualizer.
