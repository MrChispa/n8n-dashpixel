"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useI18n } from "@/lib/i18n";
import { N8nStatus } from "./n8n-status";
import { WorkflowCard, type WorkflowCardData } from "./components/workflow-card";

interface ConfigData {
  workflows: WorkflowCardData[];
  user: { name: string; email: string } | null;
  totalWorkflows: number;
  activeWorkflows: number;
  credentials: Array<{ id: string; name: string; type: string }>;
}

interface DayStat {
  date: string;
  executions: number;
  successCount: number;
  errorCount: number;
  successRate: number;
  avgDurationMs: number;
}

interface AllStats {
  daily: DayStat[];
  totals: {
    executions: number;
    successCount: number;
    errorCount: number;
    successRate: number;
    workflowCount: number;
    activeCount: number;
  };
}

type TimeRange = "daily" | "weekly" | "monthly";

interface AgentActivityData {
  agentId: string;
  name: string;
  emoji: string;
  state: "working" | "idle" | "offline";
  lastActive: number;
  subagents?: Array<{ toolId: string; label: string; activityEvents?: Array<{ key: string; text: string; at: number }> }>;
}

type TFunc = (key: string) => string;

let cachedHomeData: ConfigData | null = null;
let cachedHomeError: string | null = null;
let cachedHomeAllStats: AllStats | null = null;
let cachedHomeLastUpdated = "";
let cachedHomeRefreshInterval = 0;
let cachedHomeAgentStates: Record<string, string> = {};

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

function formatDuration(ms: number): string {
  if (!ms) return "-";
  if (ms < 1000) return ms + "ms";
  if (ms < 60000) return (ms / 1000).toFixed(1) + "s";
  return (ms / 60000).toFixed(1) + "m";
}

function formatTimeAgo(ts: string): string {
  const diff = Date.now() - new Date(ts).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function TrendChart({ data, lines, height = 180, t }: { data: DayStat[]; lines: { key: keyof DayStat; color: string; label: string }[]; height?: number; t: TFunc }) {
  if (data.length === 0) return <div className="flex items-center justify-center h-32 text-[var(--text-muted)] text-sm">{t("common.noData")}</div>;

  const pad = { top: 16, right: 16, bottom: 50, left: 56 };
  const width = Math.max(500, data.length * 56 + pad.left + pad.right);
  const chartW = width - pad.left - pad.right;
  const chartH = height - pad.top - pad.bottom;

  let maxVal = 0;
  for (const d of data) for (const l of lines) { const v = d[l.key] as number; if (v > maxVal) maxVal = v; }
  if (maxVal === 0) maxVal = 1;

  const ticks = Array.from({ length: 5 }, (_, i) => Math.round((maxVal / 4) * i));

  function toX(i: number) { return pad.left + (i / (data.length - 1 || 1)) * chartW; }
  function toY(v: number) { return pad.top + chartH - (v / maxVal) * chartH; }

  return (
    <div className="overflow-x-auto">
      <svg width={width} height={height} className="text-[var(--text-muted)]">
        {ticks.map((tick, i) => (
          <g key={i}>
            <line x1={pad.left} y1={toY(tick)} x2={width - pad.right} y2={toY(tick)} stroke="currentColor" opacity={0.12} />
            <text x={pad.left - 8} y={toY(tick) + 4} textAnchor="end" fontSize={10} fill="currentColor">{formatTokens(tick)}</text>
          </g>
        ))}
        {lines.map((l) => {
          const points = data.map((d, i) => `${toX(i)},${toY(d[l.key] as number)}`).join(" ");
          return <polyline key={l.key} points={points} fill="none" stroke={l.color} strokeWidth={2} opacity={0.85} />;
        })}
        {lines.map((l) => data.map((d, i) => (
          <circle key={`${l.key}-${i}`} cx={toX(i)} cy={toY(d[l.key] as number)} r={3} fill={l.color} opacity={0.9}>
            <title>{`${d.date} ${l.label}: ${d[l.key]}`}</title>
          </circle>
        )))}
        {data.map((d, i) => (
          <text key={i} x={toX(i)} y={height - pad.bottom + 16} textAnchor="middle" fontSize={9} fill="currentColor"
            transform={`rotate(-30, ${toX(i)}, ${height - pad.bottom + 16})`}>{d.date.slice(5)}</text>
        ))}
        <line x1={pad.left} y1={pad.top} x2={pad.left} y2={pad.top + chartH} stroke="currentColor" opacity={0.25} />
        <line x1={pad.left} y1={pad.top + chartH} x2={width - pad.right} y2={pad.top + chartH} stroke="currentColor" opacity={0.25} />
      </svg>
    </div>
  );
}

function DurationTrendChart({ data, height = 180, t }: { data: DayStat[]; height?: number; t: TFunc }) {
  const filtered = data.filter(d => d.avgDurationMs > 0);
  if (filtered.length === 0) return <div className="flex items-center justify-center h-32 text-[var(--text-muted)] text-sm">{t("home.noDurationData")}</div>;

  const pad = { top: 16, right: 16, bottom: 50, left: 56 };
  const width = Math.max(500, filtered.length * 56 + pad.left + pad.right);
  const chartW = width - pad.left - pad.right;
  const chartH = height - pad.top - pad.bottom;
  const maxVal = Math.max(...filtered.map(d => d.avgDurationMs));

  const ticks = Array.from({ length: 5 }, (_, i) => Math.round((maxVal / 4) * i));
  function toX(i: number) { return pad.left + (i / (filtered.length - 1 || 1)) * chartW; }
  function toY(v: number) { return pad.top + chartH - (v / maxVal) * chartH; }

  const points = filtered.map((d, i) => `${toX(i)},${toY(d.avgDurationMs)}`).join(" ");

  return (
    <div className="overflow-x-auto">
      <svg width={width} height={height} className="text-[var(--text-muted)]">
        {ticks.map((tick, i) => (
          <g key={i}>
            <line x1={pad.left} y1={toY(tick)} x2={width - pad.right} y2={toY(tick)} stroke="currentColor" opacity={0.12} />
            <text x={pad.left - 8} y={toY(tick) + 4} textAnchor="end" fontSize={10} fill="currentColor">{formatDuration(tick)}</text>
          </g>
        ))}
        <polyline points={points} fill="none" stroke="#f59e0b" strokeWidth={2} opacity={0.85} />
        {filtered.map((d, i) => (
          <circle key={i} cx={toX(i)} cy={toY(d.avgDurationMs)} r={3} fill="#f59e0b" opacity={0.9}>
            <title>{`${d.date}: ${formatDuration(d.avgDurationMs)}`}</title>
          </circle>
        ))}
        {filtered.map((d, i) => (
          <text key={`l-${i}`} x={toX(i)} y={height - pad.bottom + 16} textAnchor="middle" fontSize={9} fill="currentColor"
            transform={`rotate(-30, ${toX(i)}, ${height - pad.bottom + 16})`}>{d.date.slice(5)}</text>
        ))}
        <line x1={pad.left} y1={pad.top} x2={pad.left} y2={pad.top + chartH} stroke="currentColor" opacity={0.25} />
        <line x1={pad.left} y1={pad.top + chartH} x2={width - pad.right} y2={pad.top + chartH} stroke="currentColor" opacity={0.25} />
      </svg>
    </div>
  );
}

export default function Home() {
  const { t } = useI18n();
  const [data, setData] = useState<ConfigData | null>(cachedHomeData);
  const [error, setError] = useState<string | null>(cachedHomeError);
  const [refreshInterval, setRefreshInterval] = useState(cachedHomeRefreshInterval);
  const [lastUpdated, setLastUpdated] = useState<string>(cachedHomeLastUpdated);
  const [loading, setLoading] = useState(false);
  const [allStats, setAllStats] = useState<AllStats | null>(cachedHomeAllStats);
  const [statsRange, setStatsRange] = useState<TimeRange>("daily");
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const [agentStates, setAgentStates] = useState<Record<string, string>>(cachedHomeAgentStates);
  const [workflowFilter, setWorkflowFilter] = useState<"all" | "active" | "inactive">("active");

  const RANGE_LABELS: Record<TimeRange, string> = { daily: t("range.daily"), weekly: t("range.weekly"), monthly: t("range.monthly") };

  const REFRESH_OPTIONS = [
    { label: `🔄 ${t("refresh.manual")}`, value: 0 },
    { label: `⏱️ ${t("refresh.10s")}`, value: 10 },
    { label: `⏱️ ${t("refresh.30s")}`, value: 30 },
    { label: `⏱️ ${t("refresh.1m")}`, value: 60 },
    { label: `⏱️ ${t("refresh.5m")}`, value: 300 },
    { label: `⏱️ ${t("refresh.10m")}`, value: 600 },
  ];

  const fetchData = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    Promise.all([
      fetch("/api/config").then((r) => r.json()),
      fetch("/api/stats-all").then((r) => r.json()),
    ])
      .then(([configData, statsData]) => {
        if (configData.error) {
          setError(configData.error);
          cachedHomeError = configData.error;
        } else {
          setData(configData);
          setError(null);
          cachedHomeData = configData;
          cachedHomeError = null;
        }
        if (!statsData.error) {
          setAllStats(statsData);
          cachedHomeAllStats = statsData;
        }
        const updated = new Date().toLocaleTimeString("en-US");
        setLastUpdated(updated);
        cachedHomeLastUpdated = updated;
      })
      .catch((e) => {
        setError(e.message);
        cachedHomeError = e.message;
      })
      .finally(() => {
        if (!silent) setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetchData(!!cachedHomeData);
  }, [fetchData]);

  useEffect(() => {
    cachedHomeRefreshInterval = refreshInterval;
  }, [refreshInterval]);

  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (refreshInterval > 0) {
      timerRef.current = setInterval(fetchData, refreshInterval * 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [refreshInterval, fetchData]);

  useEffect(() => {
    const fetchStatus = () => {
      fetch("/api/agent-status")
        .then(r => r.json())
        .then(d => {
          if (d.statuses) {
            const map: Record<string, string> = {};
            for (const s of d.statuses) map[s.agentId] = s.state;
            setAgentStates(map);
            cachedHomeAgentStates = map;
          }
        })
        .catch(() => {});
    };
    fetchStatus();
    const timer = setInterval(fetchStatus, 30000);
    return () => clearInterval(timer);
  }, []);

  if (error && !data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-red-400">{t("common.loadError")}: {error}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-[var(--text-muted)]">{t("common.loading")}</p>
      </div>
    );
  }

  return (
    <div className="p-3 md:p-4 max-w-6xl mx-auto">
      <div className="flex flex-col gap-2 mb-3 md:flex-row md:items-center md:justify-between">
        <div className="hidden md:block">
          <h1 className="text-xl font-bold flex items-center gap-2">⚡ {t("home.pageTitle")}</h1>
          <p className="text-[var(--text-muted)] text-xs mt-0.5">
            {data.totalWorkflows} {t("home.workflowCount")} · {data.activeWorkflows} {t("home.activeCount")}
            {data.user ? ` · ${data.user.name}` : ""}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="shrink-0">
          <N8nStatus hideIconOnMobile />
        </div>
        <div className="flex items-center gap-2 min-w-0 max-w-full overflow-x-auto pb-1 md:overflow-visible md:pb-0">
          <select
            value={refreshInterval}
            onChange={(e) => setRefreshInterval(Number(e.target.value))}
            className="shrink-0 px-3 py-2 rounded-lg bg-[var(--card-glass)] backdrop-blur-[18px] border border-[var(--border)] text-sm text-[var(--text)] cursor-pointer hover:border-[var(--accent)] transition"
          >
            {REFRESH_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          {refreshInterval === 0 && (
            <button onClick={() => fetchData(false)} disabled={loading}
              className="shrink-0 px-3 py-2 rounded-lg bg-[var(--card)] border border-[var(--border)] text-sm hover:border-[var(--accent)] transition disabled:opacity-50"
            >{loading ? "⏳" : "🔄"}</button>
          )}
          {lastUpdated && (
            <span className="shrink-0 text-xs text-[var(--text-muted)] whitespace-nowrap">
              {t("home.updatedAt")} {lastUpdated}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 mb-3">
        {(["active","inactive","all"] as const).map(f => (
          <span key={f} onClick={() => setWorkflowFilter(f)}
            className={`px-3 py-1 text-xs rounded-lg border cursor-pointer transition orange-tab ${workflowFilter === f ? "orange-tab-active" : "orange-tab-inactive"}`}>
            {f.charAt(0).toUpperCase() + f.slice(1)} ({f === "all" ? data.workflows.length : data.workflows.filter(w => f === "active" ? w.active : !w.active).length})
          </span>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {data.workflows
          .filter(w => workflowFilter === "all" ? true : workflowFilter === "active" ? w.active : !w.active)
          .sort((a, b) => (a.active === b.active ? 0 : a.active ? -1 : 1))
          .map((wf) => (
          <WorkflowCard key={wf.id} workflow={wf} n8nUrl={process.env.NEXT_PUBLIC_N8N_URL} t={t} />
        ))}
      </div>

      {data.workflows.filter(w => w.lastExecution).length > 0 && (
        <div className="mt-4 p-4 rounded-xl glass">
          <h2 className="text-sm font-semibold text-[var(--text-muted)] mb-3">⚡ Recent Workflow Activity</h2>
          <div className="space-y-2">
            {data.workflows
              .filter(w => w.lastExecution)
              .sort((a, b) => new Date(b.lastExecution!.startedAt).getTime() - new Date(a.lastExecution!.startedAt).getTime())
              .slice(0, 10)
              .map(agent => (
              <div key={agent.id} className="flex items-start gap-3 p-3 rounded-lg bg-[var(--bg)] border border-[var(--border)]">
                <span className="text-lg leading-none mt-0.5">{agent.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-[var(--text)]">{agent.name}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                      agent.lastExecution!.status === 'success' ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"
                    }`}>
                      {agent.lastExecution!.status}
                    </span>
                    <span className="text-[10px] text-[var(--text-muted)]">
                      {formatTimeAgo(agent.lastExecution!.startedAt)}
                    </span>
                  </div>
                  <div className="flex text-xs text-[var(--text-muted)]">
                    <span>Mode: {agent.lastExecution!.mode}</span>
                    {agent.lastExecution!.duration && (
                      <span className="ml-3">Duration: {formatDuration(agent.lastExecution!.duration)}</span>
                    )}
                    <a href={`/executions?workflow=${agent.id}`} className="ml-3 text-[var(--accent)] hover:underline">View executions →</a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {allStats && (
        <div className="mt-8 p-5 rounded-xl glass">
          <div className="flex flex-col gap-2 mb-4 md:flex-row md:items-center md:justify-between">
            <h2 className="text-sm font-semibold text-[var(--text)]">{t("home.globalTrend")}</h2>
            <div className="flex rounded-lg border border-[var(--border)] overflow-hidden">
              {(Object.keys(RANGE_LABELS) as TimeRange[]).map((r) => (
                <button key={r} onClick={() => setStatsRange(r)}
                  className={`px-3 py-1 text-xs transition ${statsRange === r ? "bg-[var(--accent)] text-[var(--bg)] font-medium" : "bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]"}`}
                >{RANGE_LABELS[r]}</button>
              ))}
            </div>
          </div>
          {(() => {
            const currentData = allStats.daily;
            const totals = allStats.totals;
            return (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                  <div className="p-3 rounded-lg bg-[var(--bg)] border border-[var(--border)]">
                    <div className="text-[10px] text-[var(--text-muted)]">{t("home.totalExecutions")}</div>
                    <div className="text-lg font-bold text-blue-400">{totals.executions}</div>
                  </div>
                  <div className="p-3 rounded-lg bg-[var(--bg)] border border-[var(--border)]">
                    <div className="text-[10px] text-[var(--text-muted)]">{t("home.totalSuccess")}</div>
                    <div className="text-lg font-bold text-emerald-400">{totals.successCount}</div>
                  </div>
                  <div className="p-3 rounded-lg bg-[var(--bg)] border border-[var(--border)]">
                    <div className="text-[10px] text-[var(--text-muted)]">{t("home.totalErrors")}</div>
                    <div className="text-lg font-bold text-red-400">{totals.errorCount}</div>
                  </div>
                </div>
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-[var(--text-muted)]">{t("home.executionTrend")}</span>
                    <div className="flex items-center gap-3 text-[10px]">
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> Success</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500 inline-block" /> Error</span>
                    </div>
                  </div>
                  <TrendChart data={currentData} lines={[
                    { key: "successCount", color: "#10b981", label: "Success" },
                    { key: "errorCount", color: "#ef4444", label: "Error" },
                  ]} t={t} />
                </div>
                {statsRange === "daily" && (
                  <div>
                    <span className="text-xs text-[var(--text-muted)]">{t("home.avgDurationTrend")}</span>
                    <DurationTrendChart data={currentData} t={t} />
                  </div>
                )}
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
}
