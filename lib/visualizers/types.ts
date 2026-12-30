/**
 * Normalized visualizer data model.
 *
 * This layer is deliberately independent from n8n (or any other backend).
 * Visualizer components only receive these structures through props/context, so
 * the same rendering module can be mounted in another app (for example a Mastra
 * CRM) by writing a different adapter. See `docs/visualizers-data-contract.md`.
 */

export type VisualizerStatus = "working" | "idle" | "waiting" | "error" | "offline";

export const VISUALIZER_STATUSES: readonly VisualizerStatus[] = [
  "working",
  "idle",
  "waiting",
  "error",
  "offline",
];

export type VisualizerWorkerStatus = "running" | "waiting" | "success" | "error";

/**
 * A helper currently working for an agent: an in-flight backend execution
 * (n8n run, Mastra tool call...). Finished runs belong in the detail panel
 * history, not in the scene.
 */
export interface VisualizerWorker {
  /** External id (execution id...). Debug/links only — never rendered. */
  id?: string;
  /** Short human role of the worker, e.g. "Webhook" or "Programado". */
  label: string;
  status: VisualizerWorkerStatus;
  /** Raw backend mode (webhook, schedule, manual...). */
  mode?: string;
  startedAt?: number | null;
  message?: string | null;
}

export interface VisualizerAgent {
  /**
   * External identifier (n8n workflow id, Mastra thread/session id...).
   * Only for links and debugging — renderers must never print it above the agent.
   */
  id?: string;
  /** Display name. Renderers show only this above the agent. */
  name: string;
  status: VisualizerStatus;
  /** Short human role, e.g. "webhook, schedule". */
  role?: string;
  emoji?: string;
  /** Tool/step the agent is running right now, when the backend reports it. */
  currentTool?: string | null;
  /** Latest activity message, when the backend reports it. */
  message?: string | null;
  /** Helpers running right now for this agent (in-flight executions). */
  workers?: VisualizerWorker[];
  executionCount?: number;
  errorCount?: number;
  /** Epoch milliseconds of the last observed activity. */
  lastActive?: number | null;
  /** Adapter-specific extras (tags, workflow url, failure counts...). */
  metadata?: Record<string, unknown>;
}

export interface VisualizerHealth {
  ok: boolean;
  label?: string;
  version?: string | null;
  detail?: string | null;
}

export interface VisualizerMetrics {
  totalWorkflows?: number;
  activeWorkflows?: number;
  recentExecutions?: number;
  recentErrors?: number;
  /** 0..1 */
  failureRate?: number;
  health?: VisualizerHealth | null;
  /** Epoch milliseconds of the snapshot build. */
  updatedAt?: number;
}

export interface VisualizerSnapshot {
  agents: VisualizerAgent[];
  metrics: VisualizerMetrics;
  sourceId?: string;
  error?: string | null;
}

export interface VisualizerDataSource {
  id: string;
  label: string;
  /**
   * Fetches backend data and returns a normalized snapshot.
   * Adapters own all network access; visualizer components never fetch.
   */
  load(options?: { signal?: AbortSignal }): Promise<VisualizerSnapshot>;
}

export function emptySnapshot(sourceId?: string): VisualizerSnapshot {
  return { agents: [], metrics: {}, sourceId };
}

/** Narrowing helper: accepts any string and falls back to the provided status. */
export function toVisualizerStatus(value: unknown, fallback: VisualizerStatus = "idle"): VisualizerStatus {
  return (VISUALIZER_STATUSES as readonly string[]).includes(String(value))
    ? (value as VisualizerStatus)
    : fallback;
}
