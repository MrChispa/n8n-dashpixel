import type { VisualizerStatus } from "@/lib/visualizers/types";
import type { ZoneId } from "./zones";

export interface ChispaHomeLabels {
  zoneDesk: string;
  zoneKitchen: string;
  zoneServers: string;
  zoneErrors: string;
  zoneGarden: string;
  statusWorking: string;
  statusIdle: string;
  statusWaiting: string;
  statusError: string;
  statusOffline: string;
  activeWorkflows: string;
  totalWorkflows: string;
  recentExecutions: string;
  recentErrors: string;
  failureRate: string;
  healthOk: string;
  healthDown: string;
  roster: string;
  detail: string;
  noSelection: string;
  noAgents: string;
  openWorkflow: string;
  executions: string;
  errors: string;
  lastActive: string;
  currentTool: string;
  role: string;
  message: string;
  tags: string;
  day: string;
  night: string;
  labelToggle: string;
  sceneLabel: string;
  selectAgentHint: string;
  filterActive: string;
  filterAll: string;
  filterInactive: string;
  showingCaption: string;
  noMatches: string;
  workersTitle: string;
  workerRunning: string;
  workerWaiting: string;
  workerSuccess: string;
  workerError: string;
}

export const defaultLabels: ChispaHomeLabels = {
  zoneDesk: "Escritorio",
  zoneKitchen: "Cocina y café",
  zoneServers: "Sala de espera",
  zoneErrors: "Rincón de errores",
  zoneGarden: "Biblioteca",
  statusWorking: "Trabajando",
  statusIdle: "En reposo",
  statusWaiting: "En espera",
  statusError: "Error",
  statusOffline: "Desconectado",
  activeWorkflows: "Flujos activos",
  totalWorkflows: "Flujos totales",
  recentExecutions: "Ejecuciones recientes",
  recentErrors: "Errores recientes",
  failureRate: "Tasa de fallos",
  healthOk: "n8n en línea",
  healthDown: "n8n caído",
  roster: "Flujos",
  detail: "Detalle del flujo",
  noSelection: "Elegí un flujo en la casa o en la lista para ver el detalle.",
  noAgents: "Todavía no hay flujos para mostrar.",
  openWorkflow: "Abrir flujo ↗",
  executions: "Ejecuciones",
  errors: "Errores",
  lastActive: "Última actividad",
  currentTool: "Herramienta actual",
  role: "Rol",
  message: "Mensaje",
  tags: "Etiquetas",
  day: "Día",
  night: "Noche",
  labelToggle: "Mostrar u ocultar nombres",
  sceneLabel: "Escena de ChispaHome: los flujos agrupados en la sala según su estado",
  selectAgentHint: "También podés elegir un flujo con las flechas del teclado desde la lista.",
  filterActive: "Activos",
  filterAll: "Todos",
  filterInactive: "Inactivos",
  showingCaption: "Mostrando {shown} de {total}",
  noMatches: "Ningún flujo coincide con el filtro.",
  workersTitle: "Ejecuciones en curso",
  workerRunning: "En curso",
  workerWaiting: "En espera",
  workerSuccess: "OK",
  workerError: "Con error",
};

export const zoneLabelKey: Record<ZoneId, keyof ChispaHomeLabels> = {
  desk: "zoneDesk",
  kitchen: "zoneKitchen",
  servers: "zoneServers",
  errors: "zoneErrors",
  garden: "zoneGarden",
};

export const statusLabelKey: Record<VisualizerStatus, keyof ChispaHomeLabels> = {
  working: "statusWorking",
  idle: "statusIdle",
  waiting: "statusWaiting",
  error: "statusError",
  offline: "statusOffline",
};
