import type { VisualizerMetrics } from "@/lib/visualizers/types";
import type { ChispaHomeLabels } from "./labels";

function formatPercent(value: number | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  const percent = value <= 1 ? value * 100 : value;
  return `${percent.toFixed(percent >= 10 ? 0 : 1)}%`;
}

function MetricChip({ label, value, tone }: { label: string; value: string; tone?: "good" | "bad" | "muted" }) {
  const toneClass =
    tone === "bad"
      ? "text-[var(--red)]"
      : tone === "good"
        ? "text-[var(--green)]"
        : tone === "muted"
          ? "text-[var(--text-muted)]"
          : "text-[var(--text)]";
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--card)]/70 px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">{label}</div>
      <div className={`text-sm font-semibold tabular-nums ${toneClass}`}>{value}</div>
    </div>
  );
}

export function MetricsBar({
  metrics,
  labels,
  loading,
}: {
  metrics: VisualizerMetrics;
  labels: ChispaHomeLabels;
  loading?: boolean;
}) {
  const health = metrics.health;
  const healthOk = health ? health.ok : undefined;
  return (
    <div
      className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6"
      aria-busy={loading ? "true" : undefined}
    >
      <MetricChip
        label={labels.activeWorkflows}
        value={
          typeof metrics.activeWorkflows === "number" && typeof metrics.totalWorkflows === "number"
            ? `${metrics.activeWorkflows}/${metrics.totalWorkflows}`
            : metrics.activeWorkflows !== undefined
              ? String(metrics.activeWorkflows)
              : "—"
        }
      />
      <MetricChip
        label={labels.recentExecutions}
        value={metrics.recentExecutions !== undefined ? String(metrics.recentExecutions) : "—"}
      />
      <MetricChip
        label={labels.recentErrors}
        value={metrics.recentErrors !== undefined ? String(metrics.recentErrors) : "—"}
        tone={metrics.recentErrors ? "bad" : undefined}
      />
      <MetricChip label={labels.failureRate} value={formatPercent(metrics.failureRate)} />
      <MetricChip
        label={labels.totalWorkflows}
        value={metrics.totalWorkflows !== undefined ? String(metrics.totalWorkflows) : "—"}
      />
      <MetricChip
        label="n8n"
        value={healthOk === undefined ? "—" : health?.version || (healthOk ? labels.healthOk : labels.healthDown)}
        tone={healthOk === undefined ? "muted" : healthOk ? "good" : "bad"}
      />
    </div>
  );
}
