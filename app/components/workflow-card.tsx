"use client";

export interface WorkflowCardData {
  id: string;
  name: string;
  emoji: string;
  active: boolean;
  tags: Array<{ id: string; name: string }>;
  triggerTypes: string[];
  executionCount: number;
  successCount: number;
  errorCount: number;
  successRate: number;
  lastExecution: {
    id: string;
    status: string;
    startedAt: string;
    mode: string;
    duration: number | null;
  } | null;
  weeklyDuration: number[];
}

type TFunc = (key: string) => string;

function formatMs(ms: number): string {
  if (!ms) return "-";
  if (ms < 1000) return ms + "ms";
  if (ms < 60000) return (ms / 1000).toFixed(1) + "s";
  return (ms / 60000).toFixed(1) + "m";
}

function formatTimeAgo(ts: string): string {
  const diff = Date.now() - new Date(ts).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function MiniSparkline({ data, width = 80, height = 20, color }: { data: number[]; width?: number; height?: number; color?: string }) {
  const hasData = data.some(v => v > 0);
  if (!hasData) return null;
  const max = Math.max(...data, 1);
  const pad = 2;
  const pts = data.map((v, i) => {
    const x = pad + (i / (data.length - 1 || 1)) * (width - pad * 2);
    const y = v === 0 ? height - pad : (height - pad) - (v / max) * (height - pad * 2 - 2);
    return { x, y, v };
  });
  const line = pts.map((p) => `${p.x},${p.y}`).join(" ");
  const area = `${pts[0].x},${height} ${line} ${pts[pts.length - 1].x},${height}`;
  const id = `s${Math.random().toString(36).slice(2, 8)}`;

  return (
    <svg width={width} height={height} className="inline-block align-middle">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color || "#38bdf8"} stopOpacity={0.3} />
          <stop offset="100%" stopColor={color || "#38bdf8"} stopOpacity={0.02} />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#${id})`} />
      <polyline points={line} fill="none" stroke={color || "#38bdf8"} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const TRIGGER_COLORS: Record<string, string> = {
  webhook: "bg-purple-500/20 text-purple-300 border-purple-500/30",
  schedule: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
  manual: "bg-gray-500/20 text-gray-300 border-gray-500/30",
  form: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  chat: "bg-green-500/20 text-green-300 border-green-500/30",
  email: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
};

function TriggerBadge({ type }: { type: string }) {
  const colors = TRIGGER_COLORS[type] || "bg-gray-500/20 text-gray-300 border-gray-500/30";
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium border ${colors}`}>
      {type}
    </span>
  );
}

export function WorkflowCard({
  workflow,
  n8nUrl,
  t,
}: {
  workflow: WorkflowCardData;
  n8nUrl?: string;
  t: TFunc;
}) {
  const editorUrl = n8nUrl ? `${n8nUrl}/workflow/${workflow.id}` : null;
  const execUrl = `/executions?workflow=${workflow.id}`;
  const statsUrl = `/stats?workflow=${workflow.id}`;

  const handleCardClick = () => {
    if (editorUrl) {
      window.open(editorUrl, '_blank', 'noopener,noreferrer');
    } else {
      window.location.href = execUrl;
    }
  };

  return (
    <div onClick={handleCardClick}
      className="rounded-xl border border-[var(--border)] bg-[var(--card-glass)] backdrop-blur-[18px] p-2.5 card-hover transition-all duration-200 cursor-pointer">
      <div className="flex items-center gap-2 mb-1.5">
        <span className="text-xl">{workflow.emoji}</span>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-[var(--text)] truncate">{workflow.name}</h3>
        </div>
        <span className={`inline-flex items-center gap-1 text-xs ${
          workflow.active ? "text-green-400" : "text-red-400"
        }`}>
          <span className={`w-2 h-2 rounded-full ${workflow.active ? "bg-green-400 animate-pulse" : "bg-red-400"}`} />
          {workflow.active ? t("workflow.active") : t("workflow.inactive")}
        </span>
      </div>

      <div className="space-y-1">
        <div>
          <span className="text-xs text-[var(--text-muted)] block">{t("workflow.triggers")}</span>
          <div className="flex flex-wrap gap-1 mt-0.5">
            {workflow.triggerTypes.map(t => <TriggerBadge key={t} type={t} />)}
            {workflow.tags.map(tag => (
              <span key={tag.id} className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium border bg-[var(--bg)] text-[var(--text-muted)] border-[var(--border)]">
                #{tag.name}
              </span>
            ))}
          </div>
        </div>

        <div>
          <span className="text-xs text-[var(--text-muted)] block">{t("workflow.executions")}</span>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-sm font-medium text-[var(--text)]">{workflow.executionCount}</span>
            {workflow.executionCount > 0 && (
              <>
                <span className="text-xs text-green-400">✅ {workflow.successCount}</span>
                <span className="text-xs text-red-400">❌ {workflow.errorCount}</span>
                <span className="text-xs text-[var(--text-muted)]">
                  ({workflow.successRate}% {t("workflow.successRate").toLowerCase()})
                </span>
              </>
            )}
          </div>
        </div>

        {workflow.lastExecution && (
          <div className="pt-1 mt-1 border-t border-[var(--border)]">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--text-muted)]">{t("workflow.lastExec")}</span>
              <span className={`font-medium ${
                workflow.lastExecution.status === 'success' ? 'text-green-400' : 'text-red-400'
              }`}>
                {workflow.lastExecution.status}
              </span>
            </div>
            <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)] mt-0.5">
              <span>{formatTimeAgo(workflow.lastExecution.startedAt)}</span>
              {workflow.lastExecution.duration && (
                <span>{t("workflow.duration")}: {formatMs(workflow.lastExecution.duration)}</span>
              )}
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 pt-1" onClick={e => e.stopPropagation()}>
          <span onClick={() => window.location.href = execUrl}
            className="skeuo-btn px-2 py-1 rounded-lg text-[10px] cursor-pointer text-[var(--text-muted)] hover:text-[var(--text)]"
          >{t("workflow.executions")} →</span>
          <span onClick={() => window.location.href = statsUrl}
            className="skeuo-btn px-2 py-1 rounded-lg text-[10px] cursor-pointer text-[var(--text-muted)] hover:text-[var(--text)]"
          >📊 {t("workflow.stats")}</span>
          {editorUrl && (
            <span onClick={() => window.open(editorUrl, '_blank', 'noopener,noreferrer')}
              className="skeuo-btn px-2 py-1 rounded-lg text-[10px] cursor-pointer text-[var(--accent)]"
            >{t("workflow.openEditor")} ↗</span>
          )}
        </div>
      </div>
    </div>
  );
}
