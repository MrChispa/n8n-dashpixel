/**
 * ChispaHome visual tokens.
 *
 * Everything visual is derived from these palettes, so the module can be
 * re-themed for another host app without touching the renderer. Colors are
 * plain CSS/canvas color strings. No dependency on dashn8n theme variables.
 */

export type TimeOfDay = "day" | "night";

export interface ScenePalette {
  sky: string;
  skyAccent: string;
  ground: string;
  groundAccent: string;
  house: string;
  houseShade: string;
  roof: string;
  roofShade: string;
  floor: string;
  floorAccent: string;
  wall: string;
  wallShade: string;
  window: string;
  windowGlow: string;
  lamp: string;
  furniture: string;
  furnitureShade: string;
  labelBackground: string;
  labelText: string;
  serverGlow: string;
  fireGlow: string;
  plant: string;
  plantShade: string;
}

export interface ChispaHomePalette {
  day: ScenePalette;
  night: ScenePalette;
  /** Agent body colors, picked deterministically per name. */
  agentColors: string[];
  status: {
    working: string;
    idle: string;
    waiting: string;
    error: string;
    offline: string;
  };
}

export const defaultAgentColors = [
  "#d9741e",
  "#5a8f6a",
  "#6d7fd4",
  "#c7598a",
  "#3f9fa8",
  "#c2a13c",
  "#a1704b",
  "#8a6fd4",
];

export const defaultChispaHomePalette: ChispaHomePalette = {
  day: {
    sky: "#cfe6f2",
    skyAccent: "#f7e4c4",
    ground: "#9ec27a",
    groundAccent: "#88ae66",
    house: "#f3e3c8",
    houseShade: "#d9c3a1",
    roof: "#c9612f",
    roofShade: "#a04a22",
    floor: "#e0c49c",
    floorAccent: "#c9a878",
    wall: "#fbf1de",
    wallShade: "#e4d2b4",
    window: "#bfe3f0",
    windowGlow: "#ffe9b8",
    lamp: "#ffe6a8",
    furniture: "#b9825a",
    furnitureShade: "#8f5f3c",
    labelBackground: "rgba(28, 20, 12, 0.72)",
    labelText: "#fff5e4",
    serverGlow: "#5fd0c0",
    fireGlow: "#ffb27a",
    plant: "#6ea356",
    plantShade: "#4d7a3b",
  },
  night: {
    sky: "#0d1426",
    skyAccent: "#1b2438",
    ground: "#1d2b26",
    groundAccent: "#16211d",
    house: "#2a3048",
    houseShade: "#1f2438",
    roof: "#7a3a1e",
    roofShade: "#562611",
    floor: "#2c2a3c",
    floorAccent: "#232134",
    wall: "#232a40",
    wallShade: "#1a2032",
    window: "#1a2438",
    windowGlow: "#f0b45c",
    lamp: "#ffcf7a",
    furniture: "#4a3a52",
    furnitureShade: "#33273a",
    labelBackground: "rgba(8, 12, 24, 0.78)",
    labelText: "#f3ecdf",
    serverGlow: "#4fe0c0",
    fireGlow: "#ff9b4a",
    plant: "#2f5a3c",
    plantShade: "#234430",
  },
  agentColors: defaultAgentColors,
  status: {
    working: "#d9741e",
    idle: "#7fb38a",
    waiting: "#c9a227",
    error: "#d1544b",
    offline: "#7a7f8f",
  },
};

export const statusGlyphs: Record<keyof ChispaHomePalette["status"], string> = {
  working: "⚙",
  idle: "☕",
  waiting: "⏳",
  error: "!",
  offline: "z",
};

/** Deterministic hash so an agent keeps the same color across renders/devices. */
export function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
