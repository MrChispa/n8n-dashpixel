import type { VisualizerAgent, VisualizerStatus } from "@/lib/visualizers/types";

export type ZoneId = "desk" | "kitchen" | "servers" | "errors" | "garden";

export interface ZoneRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SceneZone {
  id: ZoneId;
  /** Status routed to this room. */
  status: VisualizerStatus;
  rect: ZoneRect;
  /** World-space anchor of the room label. */
  labelAt: { x: number; y: number };
}

/** Scene world size in logical units (the canvas scales this to its container). */
export const SCENE_WIDTH = 640;
export const SCENE_HEIGHT = 360;

export const ZONES: readonly SceneZone[] = [
  {
    id: "desk",
    status: "working",
    rect: { x: 40, y: 104, w: 252, h: 80 },
    labelAt: { x: 52, y: 118 },
  },
  {
    id: "kitchen",
    status: "idle",
    rect: { x: 308, y: 104, w: 288, h: 80 },
    labelAt: { x: 320, y: 118 },
  },
  {
    id: "servers",
    status: "waiting",
    rect: { x: 40, y: 196, w: 250, h: 88 },
    labelAt: { x: 52, y: 210 },
  },
  {
    id: "errors",
    status: "error",
    rect: { x: 308, y: 196, w: 288, h: 88 },
    labelAt: { x: 320, y: 210 },
  },
  {
    id: "garden",
    status: "offline",
    rect: { x: 24, y: 306, w: 592, h: 42 },
    labelAt: { x: 40, y: 320 },
  },
];

const ZONE_BY_STATUS: Record<VisualizerStatus, SceneZone> = ZONES.reduce(
  (accumulator, zone) => {
    accumulator[zone.status] = zone;
    return accumulator;
  },
  {} as Record<VisualizerStatus, SceneZone>,
);

export function zoneForStatus(status: VisualizerStatus): SceneZone {
  return ZONE_BY_STATUS[status] ?? ZONE_BY_STATUS.idle;
}

export function zoneById(id: ZoneId): SceneZone {
  return ZONES.find((zone) => zone.id === id) ?? ZONES[0];
}

const SLOT_SPACING_X = 26;
const SLOT_SPACING_Y = 22;

/**
 * Deterministic slot inside a zone rect. Agents are laid out on a grid that
 * wraps inside the room; the slot index is the agent's order inside its zone.
 */
export function slotForIndex(zone: SceneZone, index: number): { x: number; y: number } {
  const usableWidth = Math.max(zone.rect.w - 11, SLOT_SPACING_X);
  const columns = Math.max(1, Math.floor(usableWidth / SLOT_SPACING_X));
  const column = index % columns;
  const row = Math.floor(index / columns);
  const x = zone.rect.x + 18 + column * SLOT_SPACING_X;
  const maxRows = Math.max(1, Math.floor(zone.rect.h / SLOT_SPACING_Y));
  const wrappedRow = row % maxRows;
  const y = zone.rect.y + 30 + wrappedRow * SLOT_SPACING_Y;
  return { x, y };
}

export interface PlacedAgent {
  agent: VisualizerAgent;
  key: string;
  zone: SceneZone;
  x: number;
  y: number;
  status: VisualizerStatus;
}

/** Stable key for an agent: external id when present, otherwise its name. */
export function agentKey(agent: VisualizerAgent, index: number): string {
  return agent.id ?? `${agent.name}#${index}`;
}

/**
 * Places every agent in the room that matches its normalized status.
 * Deterministic: same input order -> same positions.
 */
export function placeAgents(agents: VisualizerAgent[]): PlacedAgent[] {
  const counters = new Map<ZoneId, number>();
  return agents.map((agent, index) => {
    const status: VisualizerStatus = agent.status ?? "idle";
    const zone = zoneForStatus(status);
    const slotIndex = counters.get(zone.id) ?? 0;
    counters.set(zone.id, slotIndex + 1);
    const slot = slotForIndex(zone, slotIndex);
    return {
      agent,
      key: agentKey(agent, index),
      zone,
      x: slot.x,
      y: slot.y,
      status,
    };
  });
}
