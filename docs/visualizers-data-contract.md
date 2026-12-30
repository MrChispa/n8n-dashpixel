# Visualizer data contract

All visualizers in this repository are dumb renderers. They receive a normalized snapshot and
never fetch, import `lib/n8n-client.ts` or know about n8n, Mastra or any other backend.

```
lib/visualizers/
  types.ts               # VisualizerAgent, VisualizerMetrics, VisualizerSnapshot, VisualizerDataSource
  adapters/n8n.ts        # n8n → normalized model (only place that fetches)
  adapters/index.ts      # adapter registry
  useVisualizerData.ts   # shared client hook (polling, abort, loading, error)
  registry.ts            # visualizer registry (slug, name, icon, i18n keys, lazy component)
  preference.ts          # localStorage persistence of the selected visualizer
```

## Normalized model

```ts
type VisualizerStatus = "working" | "idle" | "waiting" | "error" | "offline";

interface VisualizerAgent {
  id?: string;                  // external id: links/debug only, never rendered above the agent
  name: string;                 // the ONLY text rendered above the sprite
  status: VisualizerStatus;
  role?: string;
  emoji?: string;
  currentTool?: string | null;
  message?: string | null;
  executionCount?: number;
  errorCount?: number;
  lastActive?: number | null;   // epoch ms
  workers?: VisualizerWorker[]; // helpers running right now (in-flight runs only)
  metadata?: Record<string, unknown>;
}

interface VisualizerWorker {
  id?: string;                  // execution id: debug/links only, never rendered
  label: string;                // human role, e.g. "Webhook", "Programado"
  status: "running" | "waiting" | "success" | "error";
  mode?: string;                // raw backend mode
  startedAt?: number | null;
  message?: string | null;
}

interface VisualizerMetrics {
  totalWorkflows?: number;
  activeWorkflows?: number;
  recentExecutions?: number;
  recentErrors?: number;
  failureRate?: number;         // 0..1
  health?: { ok: boolean; label?: string; version?: string | null; detail?: string | null } | null;
  updatedAt?: number;
}

interface VisualizerSnapshot { agents: VisualizerAgent[]; metrics: VisualizerMetrics; sourceId?: string; error?: string | null; }

interface VisualizerDataSource {
  id: string;
  label: string;
  load(options?: { signal?: AbortSignal }): Promise<VisualizerSnapshot>;
}
```

## n8n adapter mapping

`lib/visualizers/adapters/n8n.ts` reads the existing dashboard routes (same-origin by default,
`baseUrl` option for another deployment) and tolerates partial failures:

| route | contributes |
| --- | --- |
| `/api/config` | agents (workflows), `totalWorkflows`, `activeWorkflows`, `n8nUrl` (workflow links) |
| `/api/agent-activity` | live `state`, `lastActive`, `currentTool` (subagent label/tool), `message` (latest event) |
| `/api/alerts` | triggered failure alerts, `totalExecutions`, `failedExecutions`, `failureRate` |
| `/api/stats-all` | fallback execution/error totals |
| `/api/gateway-health` | `metrics.health` (`ok`, `status`, `n8nVersion`) |

Status resolution (documented in `resolveStatus`):
- `offline`: only when the workflow is inactive (`!active`). An active flow that has not run for a
  while is `idle`, never offline.
- `working`: a run in flight, or the last run finished within the last 60s
  (`WORKING_WINDOW_MS` in `/api/agent-activity`), because fast n8n flows are rarely caught as
  `running`.
- `waiting`: the latest execution is queued (`waiting`).
- `error`: only when the **latest** execution failed. Old failures never keep a healthy flow in
  error; `/api/alerts` feeds only the global metrics.
- `idle`: everything else (active, quiet).

Pixel Office consumes the same `/api/agent-activity` states, so both visualizers agree:
`offline` removes the character, `working`/`waiting` animate it, `error` is the last run.

Workers: only executions that are in flight (`running`, `waiting`) become workers —
both in `/api/agent-activity` (which only emits in-flight `subagents`, with real
`status`, `mode` and `startedAt`) and in the adapter. Finished runs are history: they
stay in the detail panel/counters, never as characters in the scene. Both visualizers
consume the same `workers` array: ChispaHome draws them as small helpers beside the
parent flow and Pixel Office labels its worker characters `<flujo> · <modo>`.

Per-workflow metadata exposed to visualizers: `workflowId`, `active`, `tags`, `triggerTypes`,
`successCount`, `lastExecutionStatus`, `lastExecutionId`, `failureCount`, `workflowUrl`.

## Future `mastra` adapter (CRM) — contract only

Not implemented here. A Mastra-backed CRM only has to implement `VisualizerDataSource` and
pass the snapshot to the same visualizer component.

| VisualizerAgent | Mastra source |
| --- | --- |
| `id` | thread / session id (link + debug only) |
| `name` | contact name, or agent name when the thread has no contact |
| `status` | `waiting` if waiting for a human, `error` if the last turn failed, `working` if a tool is running, `offline` if closed, otherwise `idle` |
| `role` | Mastra agent name (e.g. `support-agent`) |
| `emoji` | `💬` or per-agent icon |
| `currentTool` | tool/step currently executing |
| `message` | last chat message preview |
| `executionCount` | messages or turns in the thread |
| `errorCount` | failed turns |
| `lastActive` | `updatedAt` as epoch ms |
| `metadata` | `{ tags, url }` — the host builds links through `getAgentHref` |

`VisualizerMetrics` maps to `totalWorkflows = threads`, `activeWorkflows = threads with a running
tool`, `recentExecutions = messages in the window`, `recentErrors = failed turns`,
`health = { ok, label: "Mastra" }`.

The adapter must live outside the visualizer module (`lib/visualizers/adapters/mastra.ts` in the
target project) and must never be imported by `components/visualizers/chispahome`.

## Adding a visualizer

1. Create `components/visualizers/<slug>/` with a default-exported component taking
   `VisualizerComponentProps` (`agents`, `metrics`, `onSelectAgent`).
2. Register it in `lib/visualizers/registry.ts` (slug, name, href, icon, i18n keys, lazy loader).
3. Add its route under `app/<slug>/page.tsx`, wiring `useVisualizerData(<source>)` → props.
4. Render names only (never `agent.id`) above agents; keep all network access in the adapter.
