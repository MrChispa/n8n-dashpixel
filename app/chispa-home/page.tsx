"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { n8nDataSource } from "@/lib/visualizers/adapters";
import { useVisualizerData } from "@/lib/visualizers/useVisualizerData";
import type { VisualizerAgent } from "@/lib/visualizers/types";
import type { ChispaHomeLabels } from "@/components/visualizers/chispahome/labels";

// Lazy: the ChispaHome scene (canvas renderer + procedural art) only loads on
// this route, keeping the rest of the dashboard bundle untouched.
const ChispaHome = dynamic(
  () => import("@/components/visualizers/chispahome").then((mod) => mod.ChispaHome),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-xl border border-[var(--border)] bg-[var(--card)]/60 p-6 text-center text-xs text-[var(--text-muted)]">
        loading...
      </div>
    ),
  },
);

function useChispaLabels(): ChispaHomeLabels {
  const { t } = useI18n();
  return useMemo(
    () => ({
      zoneDesk: t("chispa.zoneDesk"),
      zoneKitchen: t("chispa.zoneKitchen"),
      zoneServers: t("chispa.zoneServers"),
      zoneErrors: t("chispa.zoneErrors"),
      zoneGarden: t("chispa.zoneGarden"),
      statusWorking: t("chispa.statusWorking"),
      statusIdle: t("chispa.statusIdle"),
      statusWaiting: t("chispa.statusWaiting"),
      statusError: t("chispa.statusError"),
      statusOffline: t("chispa.statusOffline"),
      activeWorkflows: t("chispa.activeWorkflows"),
      totalWorkflows: t("chispa.totalWorkflows"),
      recentExecutions: t("chispa.recentExecutions"),
      recentErrors: t("chispa.recentErrors"),
      failureRate: t("chispa.failureRate"),
      healthOk: t("chispa.healthOk"),
      healthDown: t("chispa.healthDown"),
      roster: t("chispa.roster"),
      detail: t("chispa.detail"),
      noSelection: t("chispa.noSelection"),
      noAgents: t("chispa.noAgents"),
      openWorkflow: t("chispa.openWorkflow"),
      executions: t("chispa.executions"),
      errors: t("chispa.errors"),
      lastActive: t("chispa.lastActive"),
      currentTool: t("chispa.currentTool"),
      role: t("chispa.role"),
      message: t("chispa.message"),
      tags: t("chispa.tags"),
      day: t("chispa.day"),
      night: t("chispa.night"),
      labelToggle: t("chispa.labelToggle"),
      sceneLabel: t("chispa.sceneLabel"),
      selectAgentHint: t("chispa.selectAgentHint"),
      filterActive: t("chispa.filterActive"),
      filterAll: t("chispa.filterAll"),
      filterInactive: t("chispa.filterInactive"),
      showingCaption: t("chispa.showingCaption"),
      noMatches: t("chispa.noMatches"),
      workersTitle: t("chispa.workersTitle"),
      workerRunning: t("chispa.workerRunning"),
      workerWaiting: t("chispa.workerWaiting"),
      workerSuccess: t("chispa.workerSuccess"),
      workerError: t("chispa.workerError"),
    }),
    [t],
  );
}

function workflowHref(agent: VisualizerAgent): string | undefined {
  const url = agent.metadata?.workflowUrl;
  return typeof url === "string" && url.length > 0 ? url : undefined;
}

export default function ChispaHomePage() {
  const { t } = useI18n();
  const { theme } = useTheme();
  const labels = useChispaLabels();
  const { snapshot, loading, error, refresh } = useVisualizerData(n8nDataSource, { intervalMs: 10000 });

  const timeOfDay = theme === "light" ? "day" : "night";

  return (
    <div className="mx-auto w-full max-w-[1400px] p-4 pb-20 md:pb-6">
      <header className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold text-[var(--text)]">{t("chispa.title")}</h1>
          <p className="text-xs text-[var(--text-muted)]">{t("chispa.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          {error && (
            <span className="rounded-md border border-[var(--red)]/40 bg-[var(--red)]/10 px-2 py-1 text-[11px] text-[var(--red)]">
              {error}
            </span>
          )}
          <button
            type="button"
            onClick={refresh}
            className="rounded-lg border border-[var(--border)] bg-[var(--card)]/70 px-3 py-1.5 text-xs text-[var(--text)] hover:border-[var(--accent)]/40 hover:text-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
          >
            {t("chispa.refresh")}
          </button>
        </div>
      </header>

      <ChispaHome
        agents={snapshot.agents}
        metrics={snapshot.metrics}
        labels={labels}
        loading={loading}
        initialTimeOfDay={timeOfDay}
        getAgentHref={workflowHref}
      />
    </div>
  );
}
