import type { VisualizerStatus } from "@/lib/visualizers/types";
import {
  defaultChispaHomePalette,
  hashString,
  statusGlyphs,
  type ChispaHomePalette,
  type ScenePalette,
  type TimeOfDay,
} from "./theme";
import { SCENE_HEIGHT, SCENE_WIDTH, ZONES, type PlacedAgent, type SceneZone } from "./zones";

/**
 * Procedural ChispaHome renderer.
 *
 * All art is generated from code (rects, paths and palette tokens) — no
 * third-party assets are used, so the module carries no external asset license.
 */

const INTERIOR = { x: 24, y: 96, w: 592, h: 204 };

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function truncate(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return `${cut}…`;
}

function drawStars(ctx: CanvasRenderingContext2D, palette: ScenePalette, timeOfDay: TimeOfDay) {
  if (timeOfDay !== "night") return;
  const count = 42;
  for (let index = 0; index < count; index += 1) {
    const x = (hashString(`star-x-${index}`) % (SCENE_WIDTH - 16)) + 8;
    const y = (hashString(`star-y-${index}`) % 60) + 4;
    const size = index % 5 === 0 ? 2 : 1;
    ctx.globalAlpha = index % 3 === 0 ? 0.75 : 0.45;
    ctx.fillStyle = palette.windowGlow;
    ctx.fillRect(x, y, size, size);
  }
  ctx.globalAlpha = 1;
}

function drawZoneLabel(ctx: CanvasRenderingContext2D, zone: SceneZone, label: string, palette: ScenePalette) {
  ctx.font = "600 9px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  const width = ctx.measureText(label).width + 10;
  ctx.globalAlpha = 0.82;
  ctx.fillStyle = palette.labelBackground;
  roundRectPath(ctx, zone.labelAt.x, zone.labelAt.y - 9, width, 13, 4);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = palette.labelText;
  ctx.fillText(label, zone.labelAt.x + 5, zone.labelAt.y - 5.5);
}

function drawDesk(ctx: CanvasRenderingContext2D, zone: SceneZone, palette: ScenePalette) {
  const deskY = zone.rect.y + zone.rect.h - 26;
  ctx.fillStyle = palette.furniture;
  ctx.fillRect(zone.rect.x + 8, deskY, 58, 5);
  ctx.fillStyle = palette.furnitureShade;
  ctx.fillRect(zone.rect.x + 12, deskY + 5, 4, 14);
  ctx.fillRect(zone.rect.x + 58, deskY + 5, 4, 14);
  // monitor
  ctx.fillStyle = palette.furnitureShade;
  ctx.fillRect(zone.rect.x + 26, deskY - 14, 20, 13);
  ctx.fillStyle = palette.windowGlow;
  ctx.fillRect(zone.rect.x + 28, deskY - 12, 16, 9);
  // lamp
  ctx.fillStyle = palette.lamp;
  ctx.fillRect(zone.rect.x + 52, deskY - 8, 5, 5);
  ctx.fillStyle = palette.furnitureShade;
  ctx.fillRect(zone.rect.x + 54, deskY - 3, 2, 4);
  // plant
  ctx.fillStyle = palette.plantShade;
  ctx.fillRect(zone.rect.x + zone.rect.w - 26, deskY + 2, 9, 8);
  ctx.fillStyle = palette.plant;
  ctx.fillRect(zone.rect.x + zone.rect.w - 28, deskY - 10, 13, 12);
}

function drawKitchen(ctx: CanvasRenderingContext2D, zone: SceneZone, palette: ScenePalette) {
  const counterY = zone.rect.y + zone.rect.h - 30;
  ctx.fillStyle = palette.houseShade;
  ctx.fillRect(zone.rect.x + 8, counterY, 72, 6);
  ctx.fillStyle = palette.furniture;
  ctx.fillRect(zone.rect.x + 10, counterY + 6, 68, 16);
  // coffee machine
  ctx.fillStyle = palette.furnitureShade;
  ctx.fillRect(zone.rect.x + 22, counterY - 14, 16, 14);
  ctx.fillStyle = palette.lamp;
  ctx.fillRect(zone.rect.x + 25, counterY - 11, 10, 4);
  ctx.fillStyle = palette.windowGlow;
  ctx.fillRect(zone.rect.x + 28, counterY - 6, 4, 4);
  // mugs
  ctx.fillStyle = palette.wall;
  ctx.fillRect(zone.rect.x + 44, counterY - 5, 5, 5);
  ctx.fillRect(zone.rect.x + 54, counterY - 5, 5, 5);
  // stools
  ctx.fillStyle = palette.furniture;
  ctx.fillRect(zone.rect.x + 92, counterY + 10, 14, 4);
  ctx.fillStyle = palette.furnitureShade;
  ctx.fillRect(zone.rect.x + 97, counterY + 14, 4, 10);
  // wall shelf
  ctx.fillStyle = palette.wallShade;
  ctx.fillRect(zone.rect.x + zone.rect.w - 56, zone.rect.y + 22, 40, 3);
  ctx.fillStyle = palette.plant;
  ctx.fillRect(zone.rect.x + zone.rect.w - 50, zone.rect.y + 14, 5, 8);
  ctx.fillStyle = palette.furniture;
  ctx.fillRect(zone.rect.x + zone.rect.w - 38, zone.rect.y + 15, 5, 7);
  ctx.fillRect(zone.rect.x + zone.rect.w - 28, zone.rect.y + 16, 5, 6);
}

function drawServers(ctx: CanvasRenderingContext2D, zone: SceneZone, palette: ScenePalette) {
  const baseY = zone.rect.y + zone.rect.h - 34;
  for (let index = 0; index < 3; index += 1) {
    const x = zone.rect.x + 10 + index * 26;
    ctx.fillStyle = palette.furnitureShade;
    ctx.fillRect(x, baseY, 22, 32);
    ctx.fillStyle = palette.houseShade;
    ctx.fillRect(x + 2, baseY + 3, 18, 5);
    ctx.fillRect(x + 2, baseY + 12, 18, 5);
    ctx.fillRect(x + 2, baseY + 21, 18, 5);
  }
  // cable tray
  ctx.strokeStyle = palette.furniture;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(zone.rect.x + 10, zone.rect.y + 26);
  ctx.lineTo(zone.rect.x + zone.rect.w - 10, zone.rect.y + 26);
  ctx.stroke();
}

function drawErrors(
  ctx: CanvasRenderingContext2D,
  zone: SceneZone,
  palette: ScenePalette,
  errorColor: string,
) {
  // notice board
  ctx.fillStyle = palette.wallShade;
  ctx.fillRect(zone.rect.x + 10, zone.rect.y + 20, 54, 34);
  ctx.fillStyle = palette.house;
  ctx.fillRect(zone.rect.x + 13, zone.rect.y + 23, 48, 28);
  ctx.strokeStyle = errorColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(zone.rect.x + 28, zone.rect.y + 30);
  ctx.lineTo(zone.rect.x + 44, zone.rect.y + 44);
  ctx.moveTo(zone.rect.x + 44, zone.rect.y + 30);
  ctx.lineTo(zone.rect.x + 28, zone.rect.y + 44);
  ctx.stroke();
  // toolbox
  ctx.fillStyle = palette.furniture;
  ctx.fillRect(zone.rect.x + zone.rect.w - 40, zone.rect.y + zone.rect.h - 24, 24, 14);
  ctx.fillStyle = palette.furnitureShade;
  ctx.fillRect(zone.rect.x + zone.rect.w - 34, zone.rect.y + zone.rect.h - 28, 12, 4);
  // rug
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = errorColor;
  ctx.fillRect(zone.rect.x + 96, zone.rect.y + zone.rect.h - 20, 74, 14);
  ctx.globalAlpha = 1;
}

function drawGarden(ctx: CanvasRenderingContext2D, zone: SceneZone, palette: ScenePalette) {
  ctx.fillStyle = palette.ground;
  ctx.fillRect(zone.rect.x, zone.rect.y, zone.rect.w, zone.rect.h);
  for (let index = 0; index < 40; index += 1) {
    const x = zone.rect.x + 6 + (hashString(`grass-${index}`) % (zone.rect.w - 12));
    const y = zone.rect.y + 6 + (hashString(`grass-y-${index}`) % (zone.rect.h - 12));
    ctx.fillStyle = palette.groundAccent;
    ctx.fillRect(x, y, 2, 2);
  }
  // trees
  for (const offset of [zone.rect.x + 30, zone.rect.x + zone.rect.w - 50]) {
    ctx.fillStyle = palette.furnitureShade;
    ctx.fillRect(offset + 6, zone.rect.y + 12, 5, 20);
    ctx.fillStyle = palette.plantShade;
    ctx.fillRect(offset, zone.rect.y + 4, 17, 14);
    ctx.fillStyle = palette.plant;
    ctx.fillRect(offset + 3, zone.rect.y, 11, 10);
  }
  // pond
  ctx.fillStyle = palette.window;
  roundRectPath(ctx, zone.rect.x + zone.rect.w / 2 - 34, zone.rect.y + 12, 68, 20, 9);
  ctx.fill();
}

/** Static house shell, rooms and furniture. Drawn once into an offscreen canvas. */
export function drawBackground(
  ctx: CanvasRenderingContext2D,
  palette: ChispaHomePalette,
  timeOfDay: TimeOfDay,
  zoneLabels: Record<string, string>,
): void {
  const scene = palette[timeOfDay];

  ctx.clearRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);
  // sky + ground
  ctx.fillStyle = scene.sky;
  ctx.fillRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);
  ctx.fillStyle = scene.skyAccent;
  ctx.globalAlpha = 0.35;
  for (let index = 0; index < 4; index += 1) {
    const y = 40 + index * 34;
    ctx.fillRect(0, y, SCENE_WIDTH, 12);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = scene.ground;
  ctx.fillRect(0, 300, SCENE_WIDTH, SCENE_HEIGHT - 300);
  drawStars(ctx, scene, timeOfDay);

  // roof
  ctx.fillStyle = scene.roof;
  ctx.beginPath();
  ctx.moveTo(8, 100);
  ctx.lineTo(320, 18);
  ctx.lineTo(632, 100);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = scene.roofShade;
  ctx.beginPath();
  ctx.moveTo(8, 100);
  ctx.lineTo(320, 18);
  ctx.lineTo(320, 34);
  ctx.lineTo(56, 100);
  ctx.closePath();
  ctx.fill();
  // chimney
  ctx.fillStyle = scene.roofShade;
  ctx.fillRect(508, 26, 26, 46);
  ctx.fillStyle = scene.houseShade;
  ctx.fillRect(504, 22, 34, 8);

  // house body
  ctx.fillStyle = scene.house;
  ctx.fillRect(20, 96, 600, 208);
  ctx.fillStyle = scene.houseShade;
  ctx.fillRect(20, 96, 600, 6);

  // interior
  ctx.fillStyle = scene.wall;
  ctx.fillRect(INTERIOR.x, INTERIOR.y, INTERIOR.w, INTERIOR.h);
  ctx.fillStyle = scene.wallShade;
  ctx.fillRect(INTERIOR.x, INTERIOR.y + 100, INTERIOR.w, 4);

  // rooms
  for (const zone of ZONES) {
    if (zone.id === "garden") continue;
    ctx.fillStyle = scene.floor;
    ctx.fillRect(zone.rect.x, zone.rect.y, zone.rect.w, zone.rect.h);
    // floor tiles
    ctx.fillStyle = scene.floorAccent;
    ctx.globalAlpha = 0.4;
    for (let x = zone.rect.x; x < zone.rect.x + zone.rect.w; x += 22) {
      ctx.fillRect(x, zone.rect.y, 1, zone.rect.h);
    }
    for (let y = zone.rect.y; y < zone.rect.y + zone.rect.h; y += 20) {
      ctx.fillRect(zone.rect.x, y, zone.rect.w, 1);
    }
    ctx.globalAlpha = 1;
    // room frame
    ctx.strokeStyle = scene.houseShade;
    ctx.lineWidth = 2;
    ctx.strokeRect(zone.rect.x + 1, zone.rect.y + 1, zone.rect.w - 2, zone.rect.h - 2);
  }

  const desk = ZONES.find((zone) => zone.id === "desk")!;
  const kitchen = ZONES.find((zone) => zone.id === "kitchen")!;
  const servers = ZONES.find((zone) => zone.id === "servers")!;
  const errors = ZONES.find((zone) => zone.id === "errors")!;
  const garden = ZONES.find((zone) => zone.id === "garden")!;

  drawDesk(ctx, desk, scene);
  drawKitchen(ctx, kitchen, scene);
  drawServers(ctx, servers, scene);
  drawErrors(ctx, errors, scene, palette.status.error);
  drawGarden(ctx, garden, scene);

  // room labels
  for (const zone of ZONES) {
    const label = zoneLabels[zone.id];
    if (label) drawZoneLabel(ctx, zone, label, scene);
  }

  // ground path
  ctx.fillStyle = scene.groundAccent;
  ctx.fillRect(280, 300, 80, 8);
}

export interface AmbientState {
  time: number;
  timeOfDay: TimeOfDay;
}

/** Cheap animated details: server LEDs, lamp pulse, error flicker, chimney smoke. */
export function drawAmbient(ctx: CanvasRenderingContext2D, palette: ChispaHomePalette, ambient: AmbientState): void {
  const scene = palette[ambient.timeOfDay];
  const seconds = ambient.time / 1000;
  const servers = ZONES.find((zone) => zone.id === "servers")!;
  const baseY = servers.rect.y + servers.rect.h - 34;

  for (let index = 0; index < 3; index += 1) {
    const x = servers.rect.x + 10 + index * 26;
    for (let row = 0; row < 3; row += 1) {
      const blink = Math.sin(seconds * (2 + index * 0.6) + row) > 0;
      ctx.fillStyle = blink ? scene.serverGlow : scene.furniture;
      ctx.globalAlpha = blink ? 0.95 : 0.4;
      ctx.fillRect(x + 4, baseY + 5 + row * 9, 3, 2);
      ctx.fillRect(x + 15, baseY + 5 + row * 9, 3, 2);
    }
  }
  ctx.globalAlpha = 1;

  // lamp / screen glow pulse
  const desk = ZONES.find((zone) => zone.id === "desk")!;
  const pulse = 0.25 + 0.2 * Math.sin(seconds * 1.6);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = scene.lamp;
  ctx.beginPath();
  ctx.arc(desk.rect.x + 54, desk.rect.y + desk.rect.h - 33, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // error corner flicker
  const errors = ZONES.find((zone) => zone.id === "errors")!;
  const flicker = Math.sin(seconds * 5.3) > 0.75 ? 0.22 : 0.08;
  ctx.globalAlpha = flicker;
  ctx.fillStyle = palette.status.error;
  ctx.fillRect(errors.rect.x, errors.rect.y, errors.rect.w, errors.rect.h);
  ctx.globalAlpha = 1;

  // chimney smoke
  for (let index = 0; index < 3; index += 1) {
    const phase = (seconds * 0.35 + index * 0.33) % 1;
    ctx.globalAlpha = (1 - phase) * 0.35;
    ctx.fillStyle = scene.labelText;
    const x = 520 + Math.sin(phase * 6 + index) * 6;
    const y = 18 - phase * 26;
    ctx.beginPath();
    ctx.arc(x, y, 3 + phase * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export interface AgentRenderOptions {
  selectedKey?: string | null;
  hoveredKey?: string | null;
  showLabels?: boolean;
}

function agentColor(palette: ChispaHomePalette, name: string): string {
  const colors = palette.agentColors;
  return colors[hashString(name) % colors.length] ?? colors[0];
}

export function agentBounds(placed: { x: number; y: number }): {
  x: number;
  y: number;
  w: number;
  h: number;
} {
  return { x: placed.x - 12, y: placed.y - 38, w: 34, h: 46 };
}

/** Draws one agent, its name label (never its id) and its status/tool bubble. */
export function drawAgent(
  ctx: CanvasRenderingContext2D,
  placed: PlacedAgent,
  palette: ChispaHomePalette,
  timeOfDay: TimeOfDay,
  options: AgentRenderOptions,
  time: number,
): void {
  const scene = palette[timeOfDay];
  const { agent, x, y, status } = placed;
  const body = agentColor(palette, agent.name);
  const bob = Math.sin(time / 520 + hashString(placed.key) % 100) * (status === "working" ? 0.8 : 1.6);
  const drawY = y + bob;
  const selected = options.selectedKey === placed.key;
  const hovered = options.hoveredKey === placed.key;

  // shadow
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.ellipse(x + 3, y + 8, 7, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // body: a small 9x13 pixel character, procedural
  ctx.fillStyle = body;
  ctx.fillRect(x - 1, drawY - 4, 9, 9);
  ctx.fillStyle = scene.labelText;
  ctx.globalAlpha = 0.92;
  ctx.fillRect(x + 1, drawY - 8, 5, 5);
  ctx.globalAlpha = 1;
  ctx.fillStyle = scene.houseShade;
  ctx.fillRect(x + 1, drawY - 8, 5, 2);
  ctx.fillStyle = body;
  ctx.fillRect(x + 1, drawY + 5, 3, 3);
  ctx.fillRect(x + 5, drawY + 5, 3, 3);

  // selection / hover ring
  if (selected || hovered) {
    ctx.strokeStyle = selected ? palette.status.working : scene.labelText;
    ctx.lineWidth = selected ? 2 : 1;
    ctx.globalAlpha = selected ? 1 : 0.6;
    ctx.beginPath();
    ctx.ellipse(x + 3, y + 8, 12, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // status bubble
  const bubbleX = x + 8;
  const bubbleY = drawY - 18;
  ctx.fillStyle = palette.status[status];
  roundRectPath(ctx, bubbleX, bubbleY, 12, 12, 3);
  ctx.fill();
  ctx.fillStyle = "#0b0d14";
  ctx.font = "700 8px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(statusGlyphs[status], bubbleX + 6, bubbleY + 6.5);

  if (options.showLabels === false) return;

  // name label (flow name only — never the external id)
  ctx.font = "600 8px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const label = truncate(ctx, agent.name, 84);
  const labelWidth = ctx.measureText(label).width + 8;
  const labelY = drawY - 30;
  ctx.globalAlpha = selected || hovered ? 1 : 0.86;
  ctx.fillStyle = scene.labelBackground;
  roundRectPath(ctx, x + 3 - labelWidth / 2, labelY, labelWidth, 12, 3);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = scene.labelText;
  ctx.fillText(label, x + 3, labelY + 6.5);

  // current tool pill, only when the adapter reports one
  if (agent.currentTool) {
    const toolText = truncate(ctx, `⚙ ${agent.currentTool}`, 96);
    const toolWidth = ctx.measureText(toolText).width + 8;
    ctx.fillStyle = palette.status.working;
    ctx.globalAlpha = 0.85;
    roundRectPath(ctx, x + 3 - toolWidth / 2, labelY - 13, toolWidth, 11, 3);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#100c08";
    ctx.fillText(toolText, x + 3, labelY - 7.5);
  }
}

export interface SceneStats {
  byStatus: Record<VisualizerStatus, number>;
}

export function summarizeAgents(agents: { status: VisualizerStatus }[]): SceneStats {
  const byStatus: Record<VisualizerStatus, number> = {
    working: 0,
    idle: 0,
    waiting: 0,
    error: 0,
    offline: 0,
  };
  for (const agent of agents) byStatus[agent.status] = (byStatus[agent.status] ?? 0) + 1;
  return { byStatus };
}

export { defaultChispaHomePalette };
