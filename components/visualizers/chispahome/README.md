# ChispaHome visualizer

Self-contained, data-driven cozy pixel-art house where every agent lives in the room that
matches its normalized status. The module has **no dependency on n8n, dashn8n APIs or the
dashboard theme**: it renders whatever `VisualizerAgent[]` + `VisualizerMetrics` you pass in.

- Zones: `desk` (working), `kitchen` (idle), `servers` (waiting), `errors` (error),
  `garden` (offline).
- Each agent shows **only its display name** above the sprite (never the external id),
  a status bubble and, when reported, the current tool.
- Click a sprite (or use the keyboard-accessible roster) to open the detail panel.
- Filters: `Active` (default, hides `offline`) / `All` / `Inactive` chips plus quick
  status chips (`Error`, `Waiting`, `Working`, `Idle`). The filter applies to both the
  scene and the roster, persists in `localStorage` (`chispahome-filter`) and the roster
  is ordered by severity (`error → working → waiting → idle → offline`, then by name).
  Metrics stay global and the header shows `Showing N of M`. Above 24 visible agents only
  the hovered/selected agent keeps its name label so the rooms stay readable.
- Workers: `agents[].workers` (in-flight runs) are drawn as small helper sprites next to
  their flow inside the same room, with a status dot; clicking them selects the parent
  flow, and the detail panel lists them (`Ejecuciones en curso`). Nothing is drawn for
  finished executions.
- UI copy ships in Spanish by default (`labels.ts`); every string can be overridden with
  the `labels` prop for another language or host app.
- All art is procedural (canvas rects/paths generated at runtime). No third-party assets,
  so no external art license applies — see "Licensing" below.

## Data contract

```ts
import type { VisualizerAgent, VisualizerMetrics } from "@/lib/visualizers/types";

interface ChispaHomeProps {
  agents: VisualizerAgent[];
  metrics?: VisualizerMetrics;
  onSelectAgent?: (agent: VisualizerAgent | null) => void; // optional
  getAgentHref?: (agent: VisualizerAgent) => string | undefined; // optional "open" link
  labels?: Partial<ChispaHomeLabels>;   // i18n overrides
  palette?: Partial<ChispaHomePalette>; // theme tokens
  initialTimeOfDay?: "day" | "night";
  loading?: boolean;
}
```

`VisualizerAgent`:

| field | meaning |
| --- | --- |
| `id?` | external id, only for links/debug — never rendered above the sprite |
| `name` | display name rendered above the sprite |
| `status` | `working \| idle \| waiting \| error \| offline` (drives the room) |
| `role?` | short human role shown in the detail panel |
| `emoji?` | sprite/roster glyph |
| `currentTool?` | tool/step in progress; rendered as a pill under the name |
| `message?` | latest activity message, detail panel only |
| `executionCount?`, `errorCount?` | counters in the detail panel |
| `lastActive?` | epoch ms of last activity |
| `metadata?` | adapter extras (tags, urls...); `metadata.tags` renders as tags |

Theme tokens: pass `palette` to override `day`/`night` scene colors, `status` colors and
`agentColors`. Defaults live in `theme.ts`.

## Mounting in another React / Next project

1. Copy this folder and `lib/visualizers/types.ts` (only the types are needed).
2. Import and render:

```tsx
import { ChispaHome } from "@/components/visualizers/chispahome";

<ChispaHome
  agents={agents}                // VisualizerAgent[]
  metrics={{ activeWorkflows: 3, health: { ok: true, label: "gateway" } }}
  getAgentHref={(agent) => agent.metadata?.url as string | undefined}
  onSelectAgent={(agent) => console.log(agent?.name)}
/>;
```

In Next.js, lazy-load it from a route or wrapper so the canvas renderer stays out of the
initial bundle:

```tsx
const ChispaHome = dynamic(() => import("@/components/visualizers/chispahome").then((m) => m.ChispaHome), { ssr: false });
```

## Conceptual Mastra (CRM) adapter

Mastra agents and chat sessions map onto the same model; the visualizer does not change.

```ts
// Conceptual only — not implemented in dashn8n.
const mastraDataSource: VisualizerDataSource = {
  id: "mastra",
  label: "Mastra CRM",
  async load() {
    const threads = await fetch("/api/mastra/threads").then((r) => r.json());
    return {
      agents: threads.map((thread) => ({
        id: thread.id,                       // link/debug only
        name: thread.contactName ?? thread.agentName,
        status: thread.waitingForHuman
          ? "waiting"
          : thread.errored
            ? "error"
            : thread.activeTool
              ? "working"
              : thread.closed
                ? "offline"
                : "idle",
        role: thread.agentName,
        emoji: "💬",
        currentTool: thread.activeTool ?? null,
        message: thread.lastMessage ?? null,
        executionCount: thread.messageCount,
        errorCount: thread.errorCount,
        lastActive: Date.parse(thread.updatedAt),
        metadata: { tags: thread.labels, url: `/crm/threads/${thread.id}` },
      })),
      metrics: {
        totalWorkflows: threads.length,
        activeWorkflows: threads.filter((t) => t.activeTool).length,
        recentExecutions: threads.reduce((sum, t) => sum + t.messageCount, 0),
        recentErrors: threads.filter((t) => t.errored).length,
        health: { ok: true, label: "Mastra" },
      },
      sourceId: "mastra",
    };
  },
};
```

## Accessibility and performance

- The canvas is focusable; `ArrowLeft`/`ArrowRight` cycle agents.
- The roster is a real list of buttons, so selection works with keyboard and screen readers.
- Static house art is painted once into an offscreen canvas; each frame blits it and draws
  only agents. `prefers-reduced-motion` switches to a static single-frame render.

## Art assets and licensing

The renderer is **hybrid**: it draws baked image assets when they load and falls
back to the procedural renderer (original code-drawn art) when a file is missing.
All image files live in `public/visualizers/chispahome/` and are described in
`public/visualizers/chispahome/NOTICE.md`:

- `room.webp`: 1280x720 composite room background (library nook, desk studio,
  breakroom with sofa + coffee corner, server/error corner, bed room).
- `guest-1.webp` … `guest-6.webp`: 128x64 character spritesheets (4x2 frames of 32x32).
- `star.webp`: optional idle character.

The manifest in `assets.ts` is the single place listing those files, so each
asset can be replaced one by one with original art: same path, same frame
geometry, no code change.

License status: the code in this folder is original to this repository (MIT).
The current image files come from **Star-Office-UI** (code MIT, art assets
**non-commercial only**) and LimeZu's free *Animated Mini Characters 2*
(attribution required). They were committed by explicit owner decision for
personal use in a public MIT repo + BrainMatic deployment, which contradicts
the upstream terms; the plan of record is to replace them asset by asset.
Removing them reverts the visualizer to fully original procedural art.
`public/visualizers/chispahome/NOTICE.md` has the full attribution and the
replacement procedure.
