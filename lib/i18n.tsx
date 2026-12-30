"use client";

import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from "react";

export type Locale = "en";

const en: Record<string, any> = {
  "site.title": "N8N BrainMatic",
    "site.desc": "Monitor your n8n workflows, executions, and credentials",

    "nav.overview": "Overview",
    "nav.workflows": "Workflows",
    "nav.credentials": "Credentials",
    "nav.monitor": "Monitor",
    "nav.executions": "Executions",
    "nav.stats": "Statistics",
    "nav.pixelOffice": "Pixel Office",
    "nav.chispaHome": "ChispaHome",
    "nav.alerts": "Alerts",
    "nav.health": "Health",
    "nav.experiments": "Experiments",
    "nav.expandSidebar": "Expand sidebar",
    "nav.collapseSidebar": "Collapse sidebar",
    "nav.bugsOn": "Bugs On",
    "nav.bugsOff": "Bugs Off",
    "nav.bugsCount": "Count",

    "visualizers.switcher": "Office Visualizer",
    "visualizers.pixelOffice.desc": "Editable pixel office with live flows",
    "visualizers.chispaHome.desc": "Cozy Chispa house with themed rooms",

    "chispa.title": "ChispaHome",
    "chispa.subtitle": "Casa Chispa con los flujos de n8n en cada sala",
    "chispa.loading": "cargando...",
    "chispa.refresh": "Actualizar",
    "chispa.zoneDesk": "Escritorio",
    "chispa.zoneKitchen": "Cocina y café",
    "chispa.zoneServers": "Sala de espera",
    "chispa.zoneErrors": "Rincón de errores",
    "chispa.zoneGarden": "Biblioteca",
    "chispa.statusWorking": "Trabajando",
    "chispa.statusIdle": "En reposo",
    "chispa.statusWaiting": "En espera",
    "chispa.statusError": "Error",
    "chispa.statusOffline": "Desconectado",
    "chispa.activeWorkflows": "Flujos activos",
    "chispa.totalWorkflows": "Flujos totales",
    "chispa.recentExecutions": "Ejecuciones recientes",
    "chispa.recentErrors": "Errores recientes",
    "chispa.failureRate": "Tasa de fallos",
    "chispa.healthOk": "n8n en línea",
    "chispa.healthDown": "n8n caído",
    "chispa.roster": "Flujos",
    "chispa.detail": "Detalle del flujo",
    "chispa.noSelection": "Elegí un flujo en la casa o en la lista para ver el detalle.",
    "chispa.noAgents": "Todavía no hay flujos para mostrar.",
    "chispa.openWorkflow": "Abrir flujo ↗",
    "chispa.executions": "Ejecuciones",
    "chispa.errors": "Errores",
    "chispa.lastActive": "Última actividad",
    "chispa.currentTool": "Herramienta actual",
    "chispa.role": "Rol",
    "chispa.message": "Mensaje",
    "chispa.tags": "Etiquetas",
    "chispa.day": "Día",
    "chispa.night": "Noche",
    "chispa.labelToggle": "Mostrar u ocultar nombres",
    "chispa.sceneLabel": "Escena de ChispaHome: los flujos agrupados en la sala según su estado",
    "chispa.selectAgentHint": "También podés elegir un flujo con las flechas del teclado desde la lista.",
    "chispa.filterActive": "Activos",
    "chispa.filterAll": "Todos",
    "chispa.filterInactive": "Inactivos",
    "chispa.showingCaption": "Mostrando {shown} de {total}",
    "chispa.noMatches": "Ningún flujo coincide con el filtro.",
    "chispa.workersTitle": "Ejecuciones en curso",
    "chispa.workerRunning": "En curso",
    "chispa.workerWaiting": "En espera",
    "chispa.workerSuccess": "OK",
    "chispa.workerError": "Con error",

    "common.loading": "loading...",
    "common.loadError": "Failed to load",
    "common.backHome": "← Back to Home",
    "common.noData": "No data",
    "common.close": "Close",
    "common.justNow": "just now",
    "common.minutesAgo": "min ago",
    "common.hoursAgo": "hours ago",
    "common.daysAgo": "days ago",
    "common.manualRefresh": "Manual Refresh",
    "common.seconds": "sec",
    "common.minute": "min",
    "common.minutes": "min",

    "home.title": "⚡ N8N BrainMatic",
    "home.pageTitle": "N8N Workflows",
    "home.workflowCount": "workflows",
    "home.activeCount": "active",
    "home.updatedAt": "Updated at",
    "home.globalTrend": "📊 Global Execution Trends",
    "home.totalExecutions": "Total Executions",
    "home.totalSuccess": "Successful",
    "home.totalErrors": "Failed",
    "home.executionTrend": "🔢 Daily Executions",
    "home.avgDurationTrend": "⏱️ Avg Duration Trend",
    "home.successRate": "Success Rate",
    "home.noDurationData": "No duration data",
    "home.workflowTaskTracking": "Workflow Activity",
    "home.workflowTaskState.working": "Running",
    "home.workflowTaskState.idle": "Idle",
    "home.workflowTaskState.offline": "Inactive",
    "home.workflowTaskSubtasks": "Recent executions",
    "home.workflowTaskNoSubtasks": "No recent executions",
    "home.workflowTaskNoCron": "No scheduled activity",

    "workflow.name": "Name",
    "workflow.status": "Status",
    "workflow.active": "Active",
    "workflow.inactive": "Inactive",
    "workflow.triggers": "Triggers",
    "workflow.executions": "Executions",
    "workflow.lastExec": "Last Execution",
    "workflow.successRate": "Success Rate",
    "workflow.avgDuration": "Avg Duration",
    "workflow.stats": "Stats",
    "workflow.openEditor": "Open in n8n",
    "workflow.duration": "Duration",

    "credential.title": "Credentials",
    "credential.subtitle": "Connected services and AI providers",
    "credential.totalPrefix": "",
    "credential.type": "Type",
    "credential.configured": "configured",
    "credential.notConfigured": "Not configured",
    "credential.requiredFields": "Required fields",

    "execution.title": "Executions",
    "execution.count": "executions",
    "execution.status.success": "Success",
    "execution.status.error": "Error",
    "execution.status.running": "Running",
    "execution.status.waiting": "Waiting",
    "execution.status.crashed": "Crashed",
    "execution.mode": "Mode",
    "execution.started": "Started",
    "execution.duration": "Duration",
    "execution.selectWorkflow": "Select a workflow to view executions",
    "execution.backToWorkflows": "← Back to workflows",

    "stats.title": "Statistics",
    "stats.subtitle": "Execution and performance analysis",
    "stats.totalExecutions": "Total Executions",
    "stats.totalSuccess": "Successful",
    "stats.totalErrors": "Failed",
    "stats.dataPeriod": "Data Period",
    "stats.executionTrend": "🔢 Execution Trend",
    "stats.avgDuration": "⏱️ Avg Duration",
    "stats.selectWorkflow": "Select a workflow to view statistics",
    "stats.backToWorkflows": "← Back to workflows",
    "stats.noDurationData": "No duration data",
    "stats.successRate": "Success Rate",

    "alerts.title": "Error Monitor",
    "alerts.subtitle": "Failed execution monitoring",
    "alerts.triggered": "Recent Failures ({count})",
    "alerts.noAlerts": "No recent failures",
    "alerts.checkInterval": "Check Interval",
    "alerts.failureRate": "Failure Rate",
    "alerts.workflow": "Workflow",
    "alerts.status": "Status",
    "alerts.started": "Started",
    "alerts.mode": "Mode",
    "alerts.topFailures": "Top Failed Workflows",

    "health.title": "Instance Health",
    "health.subtitle": "n8n server status and resource usage",
    "health.version": "Version",
    "health.uptime": "Uptime",
    "health.cpu": "CPU",
    "health.memory": "Memory",
    "health.db": "Database",
    "health.user": "User",
    "health.ok": "Healthy",
    "health.error": "Unreachable",
    "health.fetchError": "Cannot check instance health",

    "gateway.healthy": "Instance is running",
    "gateway.unhealthy": "Instance is down",
    "gateway.fetchError": "Cannot check instance status",

    "range.daily": "Daily",
    "range.weekly": "Weekly",
    "range.monthly": "Monthly",

    "refresh.manual": "Manual",
    "refresh.10s": "10s",
    "refresh.30s": "30s",
    "refresh.1m": "1 min",
    "refresh.5m": "5 min",
    "refresh.10m": "10 min",

    "pixelOffice.title": "N8N Workflows Office",
    "pixelOffice.editMode": "Edit Layout",
    "pixelOffice.exitEdit": "Exit Edit",
    "pixelOffice.save": "Save",
    "pixelOffice.reset": "Reset",
    "pixelOffice.undo": "Undo",
    "pixelOffice.redo": "Redo",
    "pixelOffice.sound": "Sound",
    "pixelOffice.resetView": "Reset View",
    "pixelOffice.state.working": "Working",
    "pixelOffice.state.idle": "Idle",
    "pixelOffice.state.offline": "Offline",
    "pixelOffice.state.waiting": "Waiting",
    "pixelOffice.broadcast.online": "is online",
    "pixelOffice.broadcast.offline": "is offline",
    "pixelOffice.heatmap.title": "Workflow Execution Heatmap",
    "pixelOffice.heatmap.messages": "executions",
    "pixelOffice.idleRank.title": "Idle Leaderboard",
    "pixelOffice.idleRank.online": "Online",
    "pixelOffice.idleRank.active": "Active",
    "pixelOffice.idleRank.idle": "Idle",
    "pixelOffice.serverStatus.checking": "Checking server status...",
    "pixelOffice.serverStatus.healthy": "Service healthy",
    "pixelOffice.serverStatus.degraded": "Service degraded",
    "pixelOffice.serverStatus.down": "Service down",
    "pixelOffice.serverStatus.unknown": "Status unknown",
    "pixelOffice.serverStatus.fetchFailed": "Failed to check status",
    "pixelOffice.gatewaySre.name": "OnCall SRE",
    "pixelOffice.gatewaySre.statusLabel": "Instance Status",
    "pixelOffice.gatewaySre.responseMs": "Check latency",
    "pixelOffice.gatewaySre.status.unknown": "Monitoring",
    "pixelOffice.gatewaySre.status.healthy": "Healthy",
    "pixelOffice.gatewaySre.status.degraded": "Degraded",
    "pixelOffice.gatewaySre.status.down": "Down",
    "pixelOffice.gatewaySre.tip.unknown": "Waiting for health data",
    "pixelOffice.gatewaySre.tip.healthy": "Instance healthy",
    "pixelOffice.gatewaySre.tip.degraded": "Instance degraded: latency high",
    "pixelOffice.gatewaySre.tip.down": "Instance down",
};

interface I18nContextType {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: string) => string;
}

const dicts: Record<string, Record<string, string>> = { en };

const I18nContext = createContext<I18nContextType>({
  locale: "en",
  setLocale: () => {},
  t: (key) => key,
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    const saved = localStorage.getItem("locale") as Locale;
    if (saved && saved === "en") {
      setLocaleState(saved);
    }
  }, []);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    if (typeof window !== "undefined") {
      localStorage.setItem("locale", l);
    }
  }, []);

  const t = useCallback(
    (key: string) => dicts[locale]?.[key] ?? dicts.en?.[key] ?? key,
    [locale]
  );

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}

export function LanguageSwitcher() {
  const { locale, setLocale } = useI18n();
  return (
    <span className="px-3 py-1.5 text-xs font-medium text-[var(--text-muted)]">
      🌐 Espanglish
    </span>
  );
}
