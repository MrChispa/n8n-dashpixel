import type {
  VisualizerAgent,
  VisualizerDataSource,
  VisualizerHealth,
  VisualizerMetrics,
  VisualizerSnapshot,
  VisualizerStatus,
  VisualizerWorker,
  VisualizerWorkerStatus,
} from "../types";

/**
 * n8n adapter.
 *
 * Reads the dashboard's own read-only API routes (`/api/config`, `/api/alerts`,
 * `/api/agent-activity`, `/api/stats-all`, `/api/gateway-health`) and maps them
 * onto the normalized `VisualizerAgent` model. All network access for n8n lives
 * here — visualizer components never fetch.
 */

interface N8nConfigWorkflow {
  id?: string;
  name?: string;
  emoji?: string;
  active?: boolean;
  tags?: string[];
  triggerTypes?: string[];
  executionCount?: number;
  successCount?: number;
  errorCount?: number;
  lastExecution?: {
    id?: string;
    status?: string;
    startedAt?: string;
    mode?: string;
    duration?: number | null;
  } | null;
}

interface N8nConfigResponse {
  workflows?: N8nConfigWorkflow[];
  totalWorkflows?: number;
  activeWorkflows?: number;
  n8nUrl?: string | null;
  error?: string;
}

interface N8nActivitySubagent {
  toolId?: string;
  label?: string;
  status?: string;
  mode?: string;
  startedAt?: string | number | null;
  activityEvents?: { key?: string; text?: string; at?: number }[];
}

interface N8nAgentActivityItem {
  agentId?: string;
  name?: string;
  emoji?: string;
  state?: string;
  lastActive?: number;
  subagents?: N8nActivitySubagent[];
}

interface N8nAgentActivityResponse {
  agents?: N8nAgentActivityItem[];
  error?: string;
}

interface N8nTriggeredAlert {
  workflowId?: string;
  workflowName?: string;
  status?: string;
  startedAt?: string;
}

interface N8nAlertsResponse {
  triggeredAlerts?: N8nTriggeredAlert[];
  totalExecutions?: number;
  failedExecutions?: number;
  failureRate?: number;
  error?: string;
}

interface N8nStatsResponse {
  totals?: {
    executions?: number;
    errorCount?: number;
    successRate?: number;
  };
  error?: string;
}

interface N8nHealthResponse {
  ok?: boolean;
  status?: string;
  n8nVersion?: string;
  workflowCount?: number;
  error?: string | null;
}

export interface N8nAdapterRawData {
  config?: N8nConfigResponse | null;
  activity?: N8nAgentActivityResponse | null;
  alerts?: N8nAlertsResponse | null;
  stats?: N8nStatsResponse | null;
  health?: N8nHealthResponse | null;
}

const FAILURE_EXECUTION_STATUSES = new Set(["error", "crashed", "failed", "timedOut"]);

/** Human labels for n8n execution modes (shown next to the flow name). */
const MODE_LABELS: Record<string, string> = {
  webhook: "Webhook",
  schedule: "Programado",
  manual: "Manual",
  trigger: "Disparador",
  test: "Prueba",
  cli: "CLI",
  internal: "Interno",
};

const WORKER_STATUSES: Record<string, VisualizerWorkerStatus> = {
  running: "running",
  waiting: "waiting",
  success: "success",
  error: "error",
  crashed: "error",
  failed: "error",
  timedOut: "error",
};

const WORKER_STATUS_LABELS: Record<VisualizerWorkerStatus, string> = {
  running: "en curso",
  waiting: "en espera",
  success: "ok",
  error: "con error",
};

function mapWorkers(subagents?: N8nActivitySubagent[]): VisualizerWorker[] {
  return (subagents ?? []).map((sub, index) => {
    const mode = typeof sub.mode === "string" && sub.mode.length > 0 ? sub.mode : undefined;
    const label = (mode ? MODE_LABELS[mode] ?? mode : undefined) ?? sub.label?.trim() ?? sub.toolId ?? "Worker";
    const status = WORKER_STATUSES[String(sub.status ?? "")] ?? "running";
    return {
      id: sub.toolId ?? `worker-${index}`,
      label,
      status,
      mode,
      startedAt: typeof sub.startedAt === "number" ? sub.startedAt : parseEpoch(sub.startedAt ?? null),
      message: firstActivityMessage(sub),
    };
  });
}

function firstActivityMessage(subagent?: N8nActivitySubagent): string | null {
  const events = subagent?.activityEvents ?? [];
  if (events.length === 0) return null;
  const latest = events[events.length - 1];
  return latest?.text ?? latest?.key ?? null;
}

function parseEpoch(value?: string | number | null): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.length > 0) {
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function resolveStatus(input: {
  active: boolean;
  activityState?: string;
  lastExecutionStatus?: string;
}): VisualizerStatus {
  // Inactive flows are offline. Live activity wins; then queueing; then a failed
  // LATEST execution. Old failures never keep a healthy flow in error — the
  // alerts feed only the global metrics.
  if (!input.active) return "offline";
  if (input.activityState === "working" || input.lastExecutionStatus === "running") return "working";
  if (input.activityState === "waiting" || input.lastExecutionStatus === "waiting") return "waiting";
  if (input.lastExecutionStatus && FAILURE_EXECUTION_STATUSES.has(input.lastExecutionStatus)) return "error";
  return "idle";
}

/**
 * Pure mapping from raw route payloads to a normalized snapshot.
 * Exported so the transformation can be checked without network access.
 */
export function mapN8nToSnapshot(raw: N8nAdapterRawData, now: number = Date.now()): VisualizerSnapshot {
  const workflows = raw.config?.workflows ?? [];
  const activityById = new Map<string, N8nAgentActivityItem>();
  for (const item of raw.activity?.agents ?? []) {
    if (item.agentId) activityById.set(item.agentId, item);
  }
  const triggeredByWorkflow = new Map<string, N8nTriggeredAlert>();
  for (const alert of raw.alerts?.triggeredAlerts ?? []) {
    if (alert.workflowId && !triggeredByWorkflow.has(alert.workflowId)) {
      triggeredByWorkflow.set(alert.workflowId, alert);
    }
  }

  const n8nUrl = typeof raw.config?.n8nUrl === "string" ? raw.config.n8nUrl.replace(/\/$/, "") : "";

  const agents: VisualizerAgent[] = workflows.map((workflow, index) => {
    const id = workflow.id ?? `workflow-${index}`;
    const activity = activityById.get(id);
    const triggeredAlert = triggeredByWorkflow.get(id);
    const active = Boolean(workflow.active);
    const lastExecutionStatus = workflow.lastExecution?.status;
    const status = resolveStatus({
      active,
      activityState: activity?.state,
      lastExecutionStatus,
    });
    const name = (workflow.name ?? "").trim() || activity?.name?.trim() || "Untitled workflow";
    const triggerTypes = workflow.triggerTypes ?? [];
    const workers = mapWorkers(activity?.subagents);
    const leadWorker = workers[0];

    return {
      id,
      name,
      status,
      role: triggerTypes.length > 0 ? triggerTypes.join(", ") : "workflow",
      emoji: workflow.emoji || activity?.emoji || "🤖",
      currentTool: leadWorker?.label ?? null,
      message: leadWorker
        ? `${leadWorker.label} ${WORKER_STATUS_LABELS[leadWorker.status]}`
        : status === "error"
          ? "La última ejecución falló"
          : null,
      workers,
      executionCount: typeof workflow.executionCount === "number" ? workflow.executionCount : undefined,
      errorCount: typeof workflow.errorCount === "number" ? workflow.errorCount : undefined,
      lastActive: activity?.lastActive ?? parseEpoch(workflow.lastExecution?.startedAt),
      metadata: {
        workflowId: id,
        active,
        tags: workflow.tags ?? [],
        triggerTypes,
        successCount: workflow.successCount,
        lastExecutionStatus: lastExecutionStatus ?? null,
        lastExecutionId: workflow.lastExecution?.id ?? null,
        failureCount: triggeredAlert ? 1 : 0,
        workflowUrl: n8nUrl ? `${n8nUrl}/workflow/${id}` : undefined,
      },
    };
  });

  const totalWorkflows = raw.config?.totalWorkflows ?? workflows.length;
  const activeWorkflows =
    raw.config?.activeWorkflows ?? workflows.filter((workflow) => Boolean(workflow.active)).length;

  const health: VisualizerHealth | null = raw.health
    ? {
        ok: Boolean(raw.health.ok),
        label: raw.health.status || (raw.health.ok ? "n8n" : "n8n unreachable"),
        version: raw.health.n8nVersion || null,
        detail: raw.health.error ?? null,
      }
    : null;

  const metrics: VisualizerMetrics = {
    totalWorkflows,
    activeWorkflows,
    recentExecutions: raw.alerts?.totalExecutions ?? raw.stats?.totals?.executions,
    recentErrors: raw.alerts?.failedExecutions ?? raw.stats?.totals?.errorCount,
    failureRate: typeof raw.alerts?.failureRate === "number" ? raw.alerts.failureRate : undefined,
    health,
    updatedAt: now,
  };

  const error = raw.config?.error ?? raw.activity?.error ?? raw.alerts?.error ?? null;

  return { agents, metrics, sourceId: "n8n", error };
}

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T | null> {
  try {
    const response = await fetch(url, { cache: "no-store", signal });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export interface N8nAdapterOptions {
  /**
   * Base URL of the dashboard API routes. Empty string (default) means
   * same-origin, i.e. the current dashboard deployment.
   */
  baseUrl?: string;
}

export function createN8nDataSource(options: N8nAdapterOptions = {}): VisualizerDataSource {
  const base = options.baseUrl ?? "";
  return {
    id: "n8n",
    label: "n8n",
    async load({ signal } = {}) {
      const [config, activity, alerts, stats, health] = await Promise.all([
        fetchJson<N8nConfigResponse>(`${base}/api/config`, signal),
        fetchJson<N8nAgentActivityResponse>(`${base}/api/agent-activity`, signal),
        fetchJson<N8nAlertsResponse>(`${base}/api/alerts`, signal),
        fetchJson<N8nStatsResponse>(`${base}/api/stats-all`, signal),
        fetchJson<N8nHealthResponse>(`${base}/api/gateway-health`, signal),
      ]);

      const snapshot = mapN8nToSnapshot({ config, activity, alerts, stats, health });
      if (!config && !activity && !alerts && !stats && !health) {
        snapshot.error = "All visualizer data endpoints failed";
      }
      return snapshot;
    },
  };
}

/** Shared same-origin n8n data source for dashboard consumers. */
export const n8nDataSource = createN8nDataSource();
