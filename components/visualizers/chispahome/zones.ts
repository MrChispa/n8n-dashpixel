import type { VisualizerAgent, VisualizerStatus } from "@/lib/visualizers/types";
import type { MotionObstacle } from "./motion";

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
  /** Floor area agents may walk on (inset from the room rect). */
  walkArea: ZoneRect;
  /** Furniture rects baked into the room art that agents must walk around. */
  obstacles: MotionObstacle[];
}

/** Scene world size in logical units (the canvas scales this to its container). */
export const SCENE_WIDTH = 1280;
export const SCENE_HEIGHT = 720;

/**
 * Room rects are anchored to the composed 1280x720 room art so the baked
 * background and the procedural fallback share the same layout.
 */
export const ZONES: readonly SceneZone[] = [
  {
    id: "desk",
    status: "working",
    rect: { x: 60, y: 300, w: 420, h: 260 },
    labelAt: { x: 340, y: 548 },
    walkArea: { x: 68, y: 308, w: 404, h: 244 },
    // Desk image sits in the middle-top of the studio; strips around/below it stay walkable.
    obstacles: [{ x: 95, y: 330, w: 250, h: 170 }],
  },
  {
    id: "kitchen",
    status: "idle",
    rect: { x: 500, y: 300, w: 400, h: 250 },
    labelAt: { x: 780, y: 538 },
    walkArea: { x: 512, y: 312, w: 376, h: 226 },
    // Sofa (lower part reaches into the room) and coffee table/machine.
    obstacles: [
      { x: 670, y: 144, w: 256, h: 256 },
      { x: 690, y: 400, w: 150, h: 150 },
    ],
  },
  {
    id: "servers",
    status: "waiting",
    rect: { x: 900, y: 380, w: 350, h: 310 },
    labelAt: { x: 1100, y: 678 },
    walkArea: { x: 912, y: 392, w: 326, h: 286 },
    // Plant pot in the corner leaves the rest of the floor open.
    obstacles: [{ x: 928, y: 463, w: 115, h: 115 }],
  },
  {
    id: "errors",
    status: "error",
    rect: { x: 900, y: 60, w: 350, h: 240 },
    labelAt: { x: 1100, y: 288 },
    walkArea: { x: 912, y: 72, w: 326, h: 216 },
    // Server racks, warning board and cabinets along the back wall.
    obstacles: [
      { x: 925, y: 90, w: 120, h: 150 },
      { x: 1055, y: 105, w: 90, h: 70 },
      { x: 1150, y: 85, w: 125, h: 150 },
    ],
  },
  {
    id: "garden",
    status: "offline",
    rect: { x: 20, y: 40, w: 430, h: 250 },
    labelAt: { x: 330, y: 278 },
    walkArea: { x: 28, y: 48, w: 414, h: 234 },
    // Bookshelf, side table, plant and wall poster.
    obstacles: [
      { x: 0, y: 40, w: 220, h: 230 },
      { x: 290, y: 120, w: 90, h: 100 },
      { x: 175, y: 150, w: 90, h: 90 },
      { x: 200, y: 25, w: 110, h: 100 },
    ],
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

const SLOT_SPACING_X = 124;
const SLOT_SPACING_Y = 70;
/** First slot sits inset from the room's top-left corner (label + sprite space). */
const SLOT_OFFSET_X = 30;
const SLOT_OFFSET_Y = 54;
const SLOT_MARGIN = 16;

/**
 * Deterministic slot inside a zone rect. Agents are laid out on a grid that
 * wraps inside the room; the slot index is the agent's order inside its zone.
 */
export function slotForIndex(zone: SceneZone, index: number): { x: number; y: number } {
  const usableWidth = Math.max(zone.rect.w - SLOT_OFFSET_X - SLOT_MARGIN, SLOT_SPACING_X);
  const columns = Math.max(1, Math.floor(usableWidth / SLOT_SPACING_X));
  const column = index % columns;
  const row = Math.floor(index / columns);
  const x = zone.rect.x + SLOT_OFFSET_X + column * SLOT_SPACING_X;
  const usableHeight = Math.max(zone.rect.h - SLOT_OFFSET_Y - SLOT_MARGIN, SLOT_SPACING_Y);
  const rows = Math.max(1, Math.floor(usableHeight / SLOT_SPACING_Y));
  const wrappedRow = row % rows;
  const y = zone.rect.y + SLOT_OFFSET_Y + wrappedRow * SLOT_SPACING_Y;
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
