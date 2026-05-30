"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";

interface WorkflowInfo {
  id: string;
  name: string;
  active: boolean;
}

interface Execution {
  key: string;
  type: string;
  sessionId: string;
  updatedAt: number;
  status: string;
  duration: number | null;
  data: number;
}

interface ExecutionsData {
  sessions: Execution[];
  workflow: WorkflowInfo | null;
}

const STATUS_COLORS: Record<string, string> = {
  success: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  error: "bg-red-500/20 text-red-400 border-red-500/30",
  running: "bg-sky-500/20 text-sky-400 border-sky-500/30 animate-pulse",
  waiting: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  crashed: "bg-red-500/20 text-red-400 border-red-500/30",
  unknown: "bg-gray-500/20 text-gray-400 border-gray-500/30",
};

const MODE_EMOJI: Record<string, string> = {
  trigger: "⚡",
  manual: "👆",
  test: "🧪",
  webhook: "🔗",
  cli: "💻",
};

function formatMs(ms: number): string {
  if (!ms) return "-";
  if (ms < 1000) return ms + "ms";
  if (ms < 60000) return (ms / 1000).toFixed(1) + "s";
  return (ms / 60000).toFixed(1) + "m";
}

function ExecutionsPageInner() {
  const searchParams = useSearchParams();
  const workflowId = searchParams.get("workflow") || "";
  const { t } = useI18n();

  if (!workflowId) return <WorkflowPicker />;
  return <WorkflowExecutions workflowId={workflowId} />;
}

export default function ExecutionsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><p className="text-[var(--text-muted)]">Loading...</p></div>}>
      <ExecutionsPageInner />
    </Suspense>
  );
}

function WorkflowPicker() {
  const [workflows, setWorkflows] = useState<WorkflowInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wfFilter, setWfFilter] = useState<"all" | "active" | "inactive">("active");
  const { t } = useI18n();

  useEffect(() => {
    fetch("/api/config")
      .then(r => r.json())
      .then(data => {
        if (data.error) setError(data.error);
        else setWorkflows(data.workflows || []);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="min-h-screen flex items-center justify-center"><p className="text-[var(--text-muted)]">{t("common.loading")}</p></div>;
  if (error) return <div className="min-h-screen flex items-center justify-center"><p className="text-red-400">{t("common.loadError")}: {error}</p></div>;

  const filtered = workflows
    .filter((wf: any) => wfFilter === "all" ? true : wfFilter === "active" ? wf.active : !wf.active)
    .sort((a: any, b: any) => (a.active === b.active ? 0 : a.active ? -1 : 1));

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">📋 {t("execution.title")}</h1>
          <p className="text-[var(--text-muted)] text-sm mt-1">{t("execution.selectWorkflow")}</p>
        </div>
        <Link href="/" className="px-4 py-2 rounded-lg bg-[var(--card)] border border-[var(--border)] text-sm hover:border-[var(--accent)] transition">{t("common.backHome")}</Link>
      </div>
      <div className="flex items-center gap-2 mb-4">
        {(["active","inactive","all"] as const).map(f => (
          <span key={f} onClick={() => setWfFilter(f)}
            className={`px-3 py-1 text-xs rounded-lg border cursor-pointer transition orange-tab ${wfFilter === f ? "orange-tab-active" : "orange-tab-inactive"}`}>
            {f.charAt(0).toUpperCase() + f.slice(1)} ({f === "all" ? workflows.length : workflows.filter((w: any) => f === "active" ? w.active : !w.active).length})
          </span>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((wf: any) => (
          <Link key={wf.id} href={`/executions?workflow=${wf.id}`}
            className="p-5 rounded-xl border border-[var(--border)] bg-[var(--card-glass)] backdrop-blur-[18px] card-hover transition-all duration-200 cursor-pointer block"
          >
            <div className="flex items-center gap-3 mb-3">
              <span className="text-3xl">{wf.emoji || "⚡"}</span>
              <div>
                <h3 className="text-lg font-semibold text-[var(--text)]">{wf.name}</h3>
                <span className={`text-xs inline-flex items-center gap-1 ${wf.active ? "text-green-400" : "text-red-400"}`}>
                  <span className={`w-2 h-2 rounded-full ${wf.active ? "bg-green-400" : "bg-red-400"}`} />
                  {wf.active ? t("workflow.active") : t("workflow.inactive")}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

function WorkflowExecutions({ workflowId }: { workflowId: string }) {
  const [data, setData] = useState<ExecutionsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { t } = useI18n();

  useEffect(() => {
    fetch(`/api/sessions/${workflowId}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) setError(d.error);
        else setData(d);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [workflowId]);

  if (loading) return <div className="min-h-screen flex items-center justify-center"><p className="text-[var(--text-muted)]">{t("common.loading")}</p></div>;
  if (error) return <div className="min-h-screen flex items-center justify-center"><p className="text-red-400">{t("common.loadError")}: {error}</p></div>;
  if (!data) return null;

  const wfName = data.workflow?.name || workflowId;
  const statsUrl = `/stats?workflow=${workflowId}`;

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <div className="flex flex-col gap-3 mb-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold">📋 {wfName}</h1>
          <p className="text-[var(--text-muted)] text-sm mt-1">
            {data.sessions.length} {t("execution.count")}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <a href={statsUrl} className="px-4 py-2 rounded-lg bg-[var(--card)] border border-[var(--border)] text-sm hover:border-[var(--accent)] transition">📊 {t("workflow.stats")}</a>
          <Link href="/executions" className="px-4 py-2 rounded-lg bg-[var(--card)] border border-[var(--border)] text-sm hover:border-[var(--accent)] transition">{t("execution.backToWorkflows")}</Link>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--card-glass)] backdrop-blur-[18px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[var(--bg)] border-b border-[var(--border)]">
                <th className="px-4 py-3 text-left text-xs text-[var(--text-muted)] font-medium uppercase tracking-wider">{t("execution.status")}</th>
                <th className="px-4 py-3 text-left text-xs text-[var(--text-muted)] font-medium uppercase tracking-wider">{t("execution.mode")}</th>
                <th className="px-4 py-3 text-left text-xs text-[var(--text-muted)] font-medium uppercase tracking-wider">{t("execution.started")}</th>
                <th className="px-4 py-3 text-left text-xs text-[var(--text-muted)] font-medium uppercase tracking-wider">{t("execution.duration")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {data.sessions.map(exec => (
                <tr key={exec.key} className="hover:bg-[var(--bg)]/50 transition">
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${STATUS_COLORS[exec.status] || STATUS_COLORS.unknown}`}>
                      {exec.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[var(--text)]">
                    {MODE_EMOJI[exec.type] || "❓"} {exec.type}
                  </td>
                  <td className="px-4 py-3 text-[var(--text-muted)] text-xs">
                    {exec.updatedAt ? new Date(exec.updatedAt).toLocaleString() : "-"}
                  </td>
                  <td className="px-4 py-3 text-[var(--text)] text-xs">
                    {formatMs(exec.duration || 0)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
