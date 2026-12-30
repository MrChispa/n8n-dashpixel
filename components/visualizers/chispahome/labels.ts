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
}

export const defaultLabels: ChispaHomeLabels = {
  zoneDesk: "Desk studio",
  zoneKitchen: "Coffee kitchen",
  zoneServers: "Server corner",
  zoneErrors: "Error nook",
  zoneGarden: "Garden",
  statusWorking: "Working",
  statusIdle: "Idle",
  statusWaiting: "Waiting",
  statusError: "Error",
  statusOffline: "Offline",
  activeWorkflows: "Active flows",
  totalWorkflows: "Total flows",
  recentExecutions: "Recent executions",
  recentErrors: "Recent errors",
  failureRate: "Failure rate",
  healthOk: "n8n online",
  healthDown: "n8n unreachable",
  roster: "Agents",
  detail: "Agent detail",
  noSelection: "Pick an agent in the house or in the list to see details.",
  noAgents: "No agents reported by the data source yet.",
  openWorkflow: "Open workflow ↗",
  executions: "Executions",
  errors: "Errors",
  lastActive: "Last activity",
  currentTool: "Current tool",
  role: "Role",
  message: "Message",
  tags: "Tags",
  day: "Day",
  night: "Night",
  labelToggle: "Toggle name labels",
  sceneLabel: "ChispaHome scene: agents grouped in the room matching their status",
  selectAgentHint: "Use the list to select an agent from the keyboard.",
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
