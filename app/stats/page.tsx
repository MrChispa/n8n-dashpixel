"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";

interface DayStat {
  date: string;
  executions: number;
  successCount: number;
  errorCount: number;
  successRate: number;
  avgDurationMs: number;
}

interface StatsData {
  workflow: { id: string; name: string; active: boolean } | null;
  daily: DayStat[];
  totals: {
    executions: number;
    successCount: number;
    errorCount: number;
    successRate: number;
  };
}

type TimeRange = "daily" | "weekly" | "monthly";

function formatTokens(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "k";
  return String(n);
}

function formatMs(ms: number): string {
  if (!ms) return "-";
  if (ms < 1000) return ms + "ms";
  if (ms < 60000) return (ms / 1000).toFixed(1) + "s";
  return (ms / 60000).toFixed(1) + "m";
}

function BarChart({ data, bars, height = 220, noDataText }: {
  data: DayStat[];
  bars: { key: keyof DayStat; color: string; label: string }[];
  height?: number;
  noDataText: string;
}) {
  if (data.length === 0) return <div className="flex items-center justify-center h-40 text-[var(--text-muted)] text-sm">{noDataText}</div>;

  const padding = { top: 20, right: 20, bottom: 60, left: 60 };
  const width = Math.max(600, data.length * (bars.length * 24 + 16) + padding.left + padding.right);
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  let maxVal = 0;
  for (const d of data) for (const b of bars) { const v = d[b.key] as number; if (v > maxVal) maxVal = v; }
  if (maxVal === 0) maxVal = 1;

  const tickCount = 4;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => Math.round((maxVal / tickCount) * i));
  const groupWidth = chartW / data.length;
  const barWidth = Math.min(20, (groupWidth - 8) / bars.length);

  return (
    <div className="overflow-x-auto">
      <svg width={width} height={height} className="text-[var(--text-muted)]">
        {ticks.map((tick, i) => {
          const y = padding.top + chartH - (tick / maxVal) * chartH;
          return (
            <g key={i}>
              <line x1={padding.left} y1={y} x2={width - padding.right} y2={y} stroke="currentColor" opacity={0.15} />
              <text x={padding.left - 8} y={y + 4} textAnchor="end" fontSize={10} fill="currentColor">{formatTokens(tick)}</text>
            </g>
          );
        })}
        {data.map((d, i) => {
          const groupX = padding.left + i * groupWidth;
          return (
            <g key={d.date}>
              {bars.map((b, bi) => {
                const v = d[b.key] as number;
                const barH = (v / maxVal) * chartH;
                const x = groupX + (groupWidth - bars.length * barWidth) / 2 + bi * barWidth;
                const y = padding.top + chartH - barH;
                return (
                  <g key={b.key}>
                    <rect x={x} y={y} width={barWidth - 2} height={barH} fill={b.color} rx={2} opacity={0.85}>
                      <title>{`${b.label}: ${formatTokens(v)}`}</title>
                    </rect>
                  </g>
                );
              })}
              <text x={groupX + groupWidth / 2} y={height - padding.bottom + 16} textAnchor="middle" fontSize={10} fill="currentColor"
                transform={`rotate(-30, ${groupX + groupWidth / 2}, ${height - padding.bottom + 16})`}>{d.date}</text>
            </g>
          );
        })}
        <line x1={padding.left} y1={padding.top} x2={padding.left} y2={padding.top + chartH} stroke="currentColor" opacity={0.3} />
        <line x1={padding.left} y1={padding.top + chartH} x2={width - padding.right} y2={padding.top + chartH} stroke="currentColor" opacity={0.3} />
      </svg>
    </div>
  );
}

function ResponseTimeChart({ data, height = 220, noDataText }: { data: DayStat[]; height?: number; noDataText: string }) {
  const filtered = data.filter(d => d.avgDurationMs > 0);
  if (filtered.length === 0) return <div className="flex items-center justify-center h-40 text-[var(--text-muted)] text-sm">{noDataText}</div>;

  const padding = { top: 20, right: 20, bottom: 60, left: 60 };
  const width = Math.max(600, filtered.length * 40 + padding.left + padding.right);
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;
  const maxVal = Math.max(...filtered.map(d => d.avgDurationMs));
  const barWidth = Math.min(28, chartW / filtered.length - 8);
  const tickCount = 4;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => Math.round((maxVal / tickCount) * i));

  return (
    <div className="overflow-x-auto">
      <svg width={width} height={height} className="text-[var(--text-muted)]">
        {ticks.map((tick, i) => {
          const y = padding.top + chartH - (tick / maxVal) * chartH;
          return (
            <g key={i}>
              <line x1={padding.left} y1={y} x2={width - padding.right} y2={y} stroke="currentColor" opacity={0.15} />
              <text x={padding.left - 8} y={y + 4} textAnchor="end" fontSize={10} fill="currentColor">{formatMs(tick)}</text>
            </g>
          );
        })}
        {filtered.map((d, i) => {
          const groupW = chartW / filtered.length;
          const x = padding.left + i * groupW + (groupW - barWidth) / 2;
          const barH = (d.avgDurationMs / maxVal) * chartH;
          const y = padding.top + chartH - barH;
          return (
            <g key={d.date}>
              <rect x={x} y={y} width={barWidth} height={barH} fill="#f59e0b" rx={2} opacity={0.85}>
                <title>{`${d.date}: ${formatMs(d.avgDurationMs)}`}</title>
              </rect>
              <text x={padding.left + i * groupW + groupW / 2} y={height - padding.bottom + 16} textAnchor="middle" fontSize={10} fill="currentColor"
                transform={`rotate(-30, ${padding.left + i * groupW + groupW / 2}, ${height - padding.bottom + 16})`}>{d.date}</text>
            </g>
          );
        })}
        <line x1={padding.left} y1={padding.top} x2={padding.left} y2={padding.top + chartH} stroke="currentColor" opacity={0.3} />
        <line x1={padding.left} y1={padding.top + chartH} x2={width - padding.right} y2={padding.top + chartH} stroke="currentColor" opacity={0.3} />
      </svg>
    </div>
  );
}

function StatsPageInner() {
  const searchParams = useSearchParams();
  const workflowId = searchParams.get("workflow") || "";
  if (!workflowId) return <StatsWorkflowPicker />;
  return <StatsDetail workflowId={workflowId} />;
}

export default function StatsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><p className="text-[var(--text-muted)]">Loading...</p></div>}>
      <StatsPageInner />
    </Suspense>
  );
}

function StatsWorkflowPicker() {
  const [workflows, setWorkflows] = useState<any[]>([]);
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
          <h1 className="text-2xl font-bold">📊 {t("stats.title")}</h1>
          <p className="text-[var(--text-muted)] text-sm mt-1">{t("stats.selectWorkflow")}</p>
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
          <Link key={wf.id} href={`/stats?workflow=${wf.id}`}
            className="p-5 rounded-xl border border-[var(--border)] bg-[var(--card-glass)] backdrop-blur-[18px] card-hover transition-all duration-200 cursor-pointer block"
          >
            <div className="flex items-center gap-3 mb-3">
              <span className="text-3xl">{wf.emoji || "⚡"}</span>
              <div>
                <h3 className="text-lg font-semibold text-[var(--text)]">{wf.name}</h3>
                <span className={`text-xs ${wf.active ? "text-green-400" : "text-red-400"}`}>{wf.active ? "Active" : "Inactive"}</span>
              </div>
            </div>
            <div className="space-y-1 text-xs text-[var(--text-muted)]">
              <div className="flex justify-between"><span>{t("workflow.executions")}</span><span className="text-[var(--text)]">{wf.executionCount || 0}</span></div>
              <div className="flex justify-between"><span>{t("workflow.successRate")}</span><span className="text-[var(--text)]">{wf.successRate || 0}%</span></div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

function StatsDetail({ workflowId }: { workflowId: string }) {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<TimeRange>("daily");
  const { t } = useI18n();

  const getRangeLabel = (r: TimeRange): string => {
    const labels: Record<TimeRange, string> = { daily: t("range.daily"), weekly: t("range.weekly"), monthly: t("range.monthly") };
    return labels[r];
  };

  useEffect(() => {
    fetch(`/api/stats/${workflowId}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) setError(d.error);
        else setStats(d);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [workflowId]);

  if (loading) return <div className="min-h-screen flex items-center justify-center"><p className="text-[var(--text-muted)]">{t("common.loading")}</p></div>;
  if (error) return <div className="min-h-screen flex items-center justify-center"><p className="text-red-400">{t("common.loadError")}: {error}</p></div>;
  if (!stats) return null;

  const wfName = stats.workflow?.name || workflowId;
  const currentData = stats.daily;
  const totals = stats.totals;

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <div className="flex flex-col gap-3 mb-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold">📊 {wfName}</h1>
          <p className="text-[var(--text-muted)] text-sm mt-1">{t("stats.subtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="max-w-full overflow-x-auto rounded-lg border border-[var(--border)]">
            <div className="flex min-w-max">
              {(["daily", "weekly", "monthly"] as TimeRange[]).map((r) => (
                <button key={r} onClick={() => setRange(r)}
                  className={`px-3 py-2 text-xs md:text-sm transition ${range === r ? "bg-[var(--accent)] text-[var(--bg)] font-medium" : "bg-[var(--card)] text-[var(--text-muted)] hover:text-[var(--text)]"}`}
                >{getRangeLabel(r)}</button>
              ))}
            </div>
          </div>
          <a href={`/executions?workflow=${workflowId}`} className="px-4 py-2 rounded-lg bg-[var(--card)] border border-[var(--border)] text-sm hover:border-[var(--accent)] transition">📋 {t("execution.title")}</a>
          <Link href="/stats" className="px-4 py-2 rounded-lg bg-[var(--card)] border border-[var(--border)] text-sm hover:border-[var(--accent)] transition">{t("stats.backToWorkflows")}</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="p-4 rounded-xl glass">
          <div className="text-xs text-[var(--text-muted)] mb-1">{t("stats.totalExecutions")}</div>
          <div className="text-xl font-bold text-blue-400">{totals.executions}</div>
        </div>
        <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--card)]">
          <div className="text-xs text-[var(--text-muted)] mb-1">{t("stats.totalSuccess")}</div>
          <div className="text-xl font-bold text-emerald-400">{totals.successCount}</div>
        </div>
        <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--card)]">
          <div className="text-xs text-[var(--text-muted)] mb-1">{t("stats.totalErrors")}</div>
          <div className="text-xl font-bold text-red-400">{totals.errorCount}</div>
        </div>
        <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--card)]">
          <div className="text-xs text-[var(--text-muted)] mb-1">{t("stats.successRate")}</div>
          <div className="text-xl font-bold text-[var(--text)]">{totals.successRate}%</div>
        </div>
      </div>

      <div className="p-5 rounded-xl glass mb-6">
        <div className="flex flex-col gap-2 mb-4 md:flex-row md:items-center md:justify-between">
          <h2 className="text-sm font-semibold text-[var(--text)]">{t("stats.executionTrend")}</h2>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" /> Success</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-red-500 inline-block" /> Error</span>
          </div>
        </div>
        <BarChart data={currentData} bars={[
          { key: "successCount", color: "#10b981", label: "Success" },
          { key: "errorCount", color: "#ef4444", label: "Error" },
        ]} noDataText={t("common.noData")} />
      </div>

      {range === "daily" && (
        <div className="p-5 rounded-xl glass">
          <h2 className="text-sm font-semibold text-[var(--text)] mb-4">{t("stats.avgDuration")}</h2>
          <ResponseTimeChart data={currentData} noDataText={t("stats.noDurationData")} />
        </div>
      )}
    </div>
  );
}
