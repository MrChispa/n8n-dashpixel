import type { VisualizerAgent, VisualizerWorkerStatus } from "@/lib/visualizers/types";
import type { ChispaHomeLabels } from "./labels";
import { statusLabelKey } from "./labels";
import { defaultChispaHomePalette } from "./theme";

function formatRelative(epoch: number | null | undefined): string {
  if (!epoch || !Number.isFinite(epoch)) return "—";
  const seconds = Math.max(0, Math.round((Date.now() - epoch) / 1000));
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.round(hours / 24)}d`;
}

const WORKER_LABEL_KEY: Record<VisualizerWorkerStatus, keyof ChispaHomeLabels> = {
  running: "workerRunning",
  waiting: "workerWaiting",
  success: "workerSuccess",
  error: "workerError",
};

const WORKER_COLOR_KEY: Record<VisualizerWorkerStatus, keyof typeof defaultChispaHomePalette.status> = {
  running: "working",
  waiting: "waiting",
  success: "idle",
  error: "error",
};

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1">
      <dt className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">{label}</dt>
      <dd className="min-w-0 truncate text-right text-xs text-[var(--text)]" title={value}>{value}</dd>
    </div>
  );
}

export function AgentDetailPanel({
  agent,
  labels,
  href,
}: {
  agent: VisualizerAgent | null;
  labels: ChispaHomeLabels;
  href?: string;
}) {
  if (!agent) {
    return (
      <div className="rounded-xl border border-[var(--border)] bg-[var(--card)]/60 p-3">
        <div className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">{labels.detail}</div>
        <p className="mt-2 text-xs text-[var(--text-muted)]">{labels.noSelection}</p>
      </div>
    );
  }

  const tags = Array.isArray(agent.metadata?.tags) ? (agent.metadata?.tags as string[]) : [];
  const statusColor = defaultChispaHomePalette.status[agent.status];

  return (
    <section
      className="rounded-xl border border-[var(--border)] bg-[var(--card)]/70 p-3"
      aria-label={labels.detail}
    >
      <header className="flex items-start gap-2">
        <span aria-hidden="true" className="text-lg leading-none">{agent.emoji || "🤖"}</span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold text-[var(--text)]" title={agent.name}>
            {agent.name}
          </h3>
          <span
            className="mt-1 inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: statusColor, borderColor: `${statusColor}55`, background: `${statusColor}18` }}
          >
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: statusColor }} />
            {labels[statusLabelKey[agent.status]]}
          </span>
        </div>
      </header>

      <dl className="mt-2 divide-y divide-[var(--border)]/60">
        {agent.role && <Field label={labels.role} value={agent.role} />}
        {agent.currentTool && <Field label={labels.currentTool} value={agent.currentTool} />}
        {agent.message && <Field label={labels.message} value={agent.message} />}
        <Field
          label={labels.executions}
          value={agent.executionCount !== undefined ? String(agent.executionCount) : "—"}
        />
        <Field label={labels.errors} value={agent.errorCount !== undefined ? String(agent.errorCount) : "—"} />
        <Field label={labels.lastActive} value={formatRelative(agent.lastActive)} />
        {tags.length > 0 && <Field label={labels.tags} value={tags.join(", ")} />}
      </dl>

      {agent.workers && agent.workers.length > 0 && (
        <div className="mt-3 border-t border-[var(--border)]/60 pt-2">
          <div className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            {labels.workersTitle}
          </div>
          <ul className="mt-1 space-y-1">
            {agent.workers.map((worker, index) => (
              <li key={worker.id ?? `${worker.label}-${index}`} className="flex items-center gap-2 text-xs">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 flex-none rounded-full"
                  style={{ background: defaultChispaHomePalette.status[WORKER_COLOR_KEY[worker.status]] }}
                />
                <span className="min-w-0 flex-1 truncate text-[var(--text)]" title={worker.label}>
                  {worker.label}
                </span>
                <span className="flex-none text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  {labels[WORKER_LABEL_KEY[worker.status]]}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {href && (
        <a
          href={href}
          target="_blank"
          rel="noreferrer noopener"
          className="mt-3 inline-block w-full rounded-lg border border-[var(--accent)]/35 bg-[var(--accent)]/10 px-3 py-1.5 text-center text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent)]/16 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
        >
          {labels.openWorkflow}
        </a>
      )}
    </section>
  );
}
