"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";

interface TriggeredAlert {
  id: string;
  workflowId: string;
  workflowName: string;
  status: string;
  startedAt: string;
  mode: string;
}

interface WorkflowFailure {
  workflowId: string;
  workflowName: string;
  failureCount: number;
  active: boolean;
}

interface AlertData {
  enabled: boolean;
  triggeredAlerts: TriggeredAlert[];
  workflowFailureRates: WorkflowFailure[];
  totalExecutions: number;
  failedExecutions: number;
  failureRate: number;
}

export default function AlertsPage() {
  const { t } = useI18n();
  const [data, setData] = useState<AlertData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/alerts")
      .then(r => r.json())
      .then(d => {
        if (d.error) setError(d.error);
        else setData(d);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="min-h-screen flex items-center justify-center"><p className="text-[var(--text-muted)]">{t("common.loading")}</p></div>;
  if (error) return <div className="min-h-screen flex items-center justify-center"><p className="text-red-400">{t("common.loadError")}: {error}</p></div>;

  const alertData = data;
  if (!alertData) return null;

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">🔔 {t("alerts.title")}</h1>
          <p className="text-[var(--text-muted)] text-sm mt-1">{t("alerts.subtitle")}</p>
        </div>
        <Link href="/" className="px-4 py-2 rounded-lg bg-[var(--card)] border border-[var(--border)] text-sm hover:border-[var(--accent)] transition">{t("common.backHome")}</Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="p-4 rounded-xl border border-[var(--border)] glass">
          <div className="text-xs text-[var(--text-muted)] mb-1">{t("stats.totalExecutions")}</div>
          <div className="text-xl font-bold text-[var(--text)]">{alertData.totalExecutions}</div>
        </div>
        <div className="p-4 rounded-xl border border-red-500/30 bg-red-500/5">
          <div className="text-xs text-[var(--text-muted)] mb-1">{t("stats.totalErrors")}</div>
          <div className="text-xl font-bold text-red-400">{alertData.failedExecutions}</div>
        </div>
        <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--card)]">
          <div className="text-xs text-[var(--text-muted)] mb-1">{t("alerts.failureRate")}</div>
          <div className="text-xl font-bold text-amber-400">{alertData.failureRate}%</div>
        </div>
      </div>

      {alertData.workflowFailureRates.length > 0 && (
        <div className="mb-6">
          <h2 className="text-sm font-semibold text-[var(--text)] mb-3">🔥 {t("alerts.topFailures")}</h2>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card-glass)] backdrop-blur-[18px] overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[var(--bg)] border-b border-[var(--border)]">
                  <th className="px-4 py-3 text-left text-xs text-[var(--text-muted)] font-medium uppercase tracking-wider">{t("alerts.workflow")}</th>
                  <th className="px-4 py-3 text-right text-xs text-[var(--text-muted)] font-medium uppercase tracking-wider">{t("alerts.status")}</th>
                  <th className="px-4 py-3 text-right text-xs text-[var(--text-muted)] font-medium uppercase tracking-wider">{t("stats.totalErrors")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {alertData.workflowFailureRates.slice(0, 10).map(wf => (
                  <tr key={wf.workflowId} className="hover:bg-[var(--bg)]/50 transition">
                    <td className="px-4 py-3">
                      <span className="text-[var(--text)]">{wf.workflowName}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className={`text-xs ${wf.active ? 'text-green-400' : 'text-red-400'}`}>
                        {wf.active ? t("workflow.active") : t("workflow.inactive")}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="text-red-400 font-medium">{wf.failureCount}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div>
        <h2 className="text-sm font-semibold text-[var(--text)] mb-3">{t("alerts.triggered")}</h2>
        {alertData.triggeredAlerts.length === 0 ? (
          <div className="p-8 rounded-xl border border-emerald-500/30 bg-emerald-500/5 text-center">
            <p className="text-emerald-400 text-lg mb-1">✅ {t("alerts.noAlerts")}</p>
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--border)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[var(--bg)] border-b border-[var(--border)]">
                    <th className="px-4 py-3 text-left text-xs text-[var(--text-muted)] font-medium uppercase tracking-wider">{t("alerts.workflow")}</th>
                    <th className="px-4 py-3 text-left text-xs text-[var(--text-muted)] font-medium uppercase tracking-wider">{t("alerts.status")}</th>
                    <th className="px-4 py-3 text-left text-xs text-[var(--text-muted)] font-medium uppercase tracking-wider">{t("alerts.started")}</th>
                    <th className="px-4 py-3 text-left text-xs text-[var(--text-muted)] font-medium uppercase tracking-wider">{t("alerts.mode")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {alertData.triggeredAlerts.map(alert => (
                    <tr key={alert.id} className="hover:bg-[var(--bg)]/50 transition">
                      <td className="px-4 py-3">
                        <a href={`/executions?workflow=${alert.workflowId}`} className="text-[var(--accent)] hover:underline">{alert.workflowName}</a>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-red-400 text-xs font-medium">{alert.status}</span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--text-muted)]">
                        {alert.startedAt ? new Date(alert.startedAt).toLocaleString() : "-"}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--text-muted)]">{alert.mode}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
