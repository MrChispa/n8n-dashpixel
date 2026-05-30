"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";

interface HealthData {
  ok: boolean;
  n8nVersion?: string;
  uptime?: number;
  cpu?: { model: string; load: number } | null;
  memory?: { total: number; used: number; available: number } | null;
  db?: { client: string; connected: boolean } | null;
  user?: string;
  webUrl?: string;
  error?: string;
}

function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
}

function formatUptime(seconds: number): string {
  if (!seconds) return "-";
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const parts: string[] = [];
  if (d > 0) parts.push(`${d}d`);
  if (h > 0) parts.push(`${h}h`);
  parts.push(`${m}m`);
  return parts.join(" ");
}

export default function HealthPage() {
  const { t } = useI18n();
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/gateway-health")
      .then(r => r.json())
      .then(d => {
        if (d.error) setError(d.error);
        else setHealth(d);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="min-h-screen flex items-center justify-center"><p className="text-[var(--text-muted)]">{t("common.loading")}</p></div>;

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">💚 {t("health.title")}</h1>
          <p className="text-[var(--text-muted)] text-sm mt-1">{t("health.subtitle")}</p>
        </div>
        <Link href="/" className="px-4 py-2 rounded-lg bg-[var(--card)] border border-[var(--border)] text-sm hover:border-[var(--accent)] transition">{t("common.backHome")}</Link>
      </div>

      {error && (
        <div className="p-6 rounded-xl border border-red-500/30 bg-red-500/10 text-center">
          <p className="text-red-400 text-lg mb-2">❌ {t("health.error")}</p>
          <p className="text-[var(--text-muted)] text-sm">{error}</p>
        </div>
      )}

      {health && (
        <div className="space-y-4">
          <div className={`p-6 rounded-xl border ${health.ok ? 'border-emerald-500/30 bg-emerald-500/5 glass' : 'border-red-500/30 bg-red-500/10'}`}>
            <div className="flex items-center gap-3 mb-4">
              <span className={`text-4xl ${health.ok ? '' : 'opacity-50'}`}>⚡</span>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold text-[var(--text)]">n8n</h2>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${health.ok ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                    {health.ok ? t("health.ok") : t("health.error")}
                  </span>
                </div>
                {health.n8nVersion && <p className="text-sm text-[var(--text-muted)]">{t("health.version")}: {health.n8nVersion}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {health.uptime !== undefined && (
                <div className="p-4 rounded-lg bg-[var(--card-glass)] backdrop-blur-[12px] border border-[var(--border)]">
                  <div className="text-xs text-[var(--text-muted)] mb-1">{t("health.uptime")}</div>
                  <div className="text-lg font-bold text-[var(--text)]">{formatUptime(health.uptime)}</div>
                </div>
              )}
              {health.cpu && (
                <div className="p-4 rounded-lg bg-[var(--bg)] border border-[var(--border)]">
                  <div className="text-xs text-[var(--text-muted)] mb-1">{t("health.cpu")}</div>
                  <div className="text-lg font-bold text-[var(--text)]">{(health.cpu.load * 100).toFixed(0)}%</div>
                  {health.cpu.model && <div className="text-[10px] text-[var(--text-muted)] mt-1 truncate">{health.cpu.model}</div>}
                </div>
              )}
              {health.memory && (
                <div className="p-4 rounded-lg bg-[var(--bg)] border border-[var(--border)]">
                  <div className="text-xs text-[var(--text-muted)] mb-1">{t("health.memory")}</div>
                  <div className="text-lg font-bold text-[var(--text)]">{formatBytes(health.memory.used)} / {formatBytes(health.memory.total)}</div>
                  <div className="w-full h-1.5 rounded-full bg-[var(--border)] mt-2 overflow-hidden">
                    <div className="h-full rounded-full bg-[var(--accent)] transition-all"
                      style={{ width: `${(health.memory.used / health.memory.total) * 100}%` }}
                    />
                  </div>
                </div>
              )}
              {health.db && (
                <div className="p-4 rounded-lg bg-[var(--bg)] border border-[var(--border)]">
                  <div className="text-xs text-[var(--text-muted)] mb-1">{t("health.db")}</div>
                  <div className="text-lg font-bold text-[var(--text)]">{health.db.client}</div>
                  <span className={`text-xs ${health.db.connected ? 'text-green-400' : 'text-red-400'}`}>
                    {health.db.connected ? "✅ Connected" : "❌ Disconnected"}
                  </span>
                </div>
              )}
              {health.user && (
                <div className="p-4 rounded-lg bg-[var(--bg)] border border-[var(--border)]">
                  <div className="text-xs text-[var(--text-muted)] mb-1">{t("health.user")}</div>
                  <div className="text-lg font-bold text-[var(--text)]">{health.user}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
