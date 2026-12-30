import type { VisualizerStatus } from "@/lib/visualizers/types";
import { CHISPAHOME_ASSET_MANIFEST, type VisualizerArt } from "./assets";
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
 * Hybrid ChispaHome renderer.
 *
 * When the baked art exists (`VisualizerArt.room` / `guests`) the room image is
 * drawn scaled to the scene and agents use spritesheet frames. Every entry
 * point takes the art as an optional last argument and falls back to the
 * original procedural pixel art when an asset is missing or failed to load.
 * Labels, status bubbles and the tool pill are always drawn by code.
 */

/** Procedural art was authored for a 640x360 scene; the world is now 1280x720. */
const PROCEDURAL_SCALE = SCENE_WIDTH / 640;

/** Guest sprites are 32x32 source frames drawn at this multiple. */
const GUEST_SCALE = 1.8;
/** Working / error animation speed (frames per second). */
const GUEST_FPS = 6;
/** Walking cycle speed while an agent is moving between targets. */
const WALK_FPS = 8;

/** Cream/brown label scheme shared by bubbles, name pills and tool pills. */
const LABEL_STYLE = {
  fill: "#f6ecd8",
  border: "#7a533a",
  text: "#3b2415",
} as const;

const NIGHT_WASH = "rgba(10, 18, 44, 0.42)";
const DAY_WASH = "rgba(255, 238, 205, 0.06)";

/** Warm lamp glows laid over the baked room art at night (scene units). */
const LAMP_GLOWS: readonly { x: number; y: number; r: number }[] = [
  { x: 270, y: 430, r: 250 }, // desk / PC studio
  { x: 700, y: 425, r: 260 }, // coffee breakroom
  { x: 215, y: 165, r: 220 }, // library nook
  { x: 1075, y: 190, r: 200 }, // warning board corner
  { x: 1090, y: 560, r: 240 }, // server racks / bed room
];

function zoneOrThrow(id: string): SceneZone {
  const zone = ZONES.find((candidate) => candidate.id === id);
  if (!zone) throw new Error(`ChispaHome: unknown zone ${id}`);
  return zone;
}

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

function fillSoftGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha: number,
): void {
  if (alpha <= 0 || radius <= 0) return;
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
  const previous = ctx.globalAlpha;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = previous;
}

function drawStars(ctx: CanvasRenderingContext2D, palette: ScenePalette, timeOfDay: TimeOfDay): void {
  if (timeOfDay !== "night") return;
  const count = 64;
  for (let index = 0; index < count; index += 1) {
    const x = (hashString(`star-x-${index}`) % (SCENE_WIDTH - 16)) + 8;
    const y = (hashString(`star-y-${index}`) % 12) + 2;
    const size = index % 5 === 0 ? 2 : 1;
    ctx.globalAlpha = index % 3 === 0 ? 0.75 : 0.45;
    ctx.fillStyle = palette.windowGlow;
    ctx.fillRect(x, y, size, size);
  }
  ctx.globalAlpha = 1;
}

function drawZoneLabel(ctx: CanvasRenderingContext2D, zone: SceneZone, label: string, palette: ScenePalette): void {
  ctx.font = "700 18px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  const width = ctx.measureText(label).width + 20;
  const height = 26;
  const top = zone.labelAt.y - 12;
  ctx.globalAlpha = 0.88;
  ctx.fillStyle = palette.labelBackground;
  roundRectPath(ctx, zone.labelAt.x, top, width, height, 8);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = palette.labelText;
  ctx.fillText(label, zone.labelAt.x + 10, top + 4.5);
}

/* -------------------------------------------------------------------------- */
/* Procedural fallback art (local 640x360 design units, scaled to the world)   */
/* -------------------------------------------------------------------------- */

/** Runs `paint` in the zone's local 640x360 coordinate space, scaled up. */
function drawZoneArt(
  ctx: CanvasRenderingContext2D,
  zone: SceneZone,
  paint: (ctx: CanvasRenderingContext2D, width: number, height: number) => void,
): void {
  ctx.save();
  ctx.translate(zone.rect.x, zone.rect.y);
  ctx.scale(PROCEDURAL_SCALE, PROCEDURAL_SCALE);
  paint(ctx, zone.rect.w / PROCEDURAL_SCALE, zone.rect.h / PROCEDURAL_SCALE);
  ctx.restore();
}

function drawDesk(ctx: CanvasRenderingContext2D, width: number, height: number, palette: ScenePalette): void {
  const deskY = height - 26;
  ctx.fillStyle = palette.furniture;
  ctx.fillRect(8, deskY, 58, 5);
  ctx.fillStyle = palette.furnitureShade;
  ctx.fillRect(12, deskY + 5, 4, 14);
  ctx.fillRect(58, deskY + 5, 4, 14);
  // monitor
  ctx.fillStyle = palette.furnitureShade;
  ctx.fillRect(26, deskY - 14, 20, 13);
  ctx.fillStyle = palette.windowGlow;
  ctx.fillRect(28, deskY - 12, 16, 9);
  // lamp
  ctx.fillStyle = palette.lamp;
  ctx.fillRect(52, deskY - 8, 5, 5);
  ctx.fillStyle = palette.furnitureShade;
  ctx.fillRect(54, deskY - 3, 2, 4);
  // plant
  ctx.fillStyle = palette.plantShade;
  ctx.fillRect(width - 26, deskY + 2, 9, 8);
  ctx.fillStyle = palette.plant;
  ctx.fillRect(width - 28, deskY - 10, 13, 12);
}

function drawKitchen(ctx: CanvasRenderingContext2D, width: number, height: number, palette: ScenePalette): void {
  const counterY = height - 30;
  ctx.fillStyle = palette.houseShade;
  ctx.fillRect(8, counterY, 72, 6);
  ctx.fillStyle = palette.furniture;
  ctx.fillRect(10, counterY + 6, 68, 16);
  // coffee machine
  ctx.fillStyle = palette.furnitureShade;
  ctx.fillRect(22, counterY - 14, 16, 14);
  ctx.fillStyle = palette.lamp;
  ctx.fillRect(25, counterY - 11, 10, 4);
  ctx.fillStyle = palette.windowGlow;
  ctx.fillRect(28, counterY - 6, 4, 4);
  // mugs
  ctx.fillStyle = palette.wall;
  ctx.fillRect(44, counterY - 5, 5, 5);
  ctx.fillRect(54, counterY - 5, 5, 5);
  // stools
  ctx.fillStyle = palette.furniture;
  ctx.fillRect(92, counterY + 10, 14, 4);
  ctx.fillStyle = palette.furnitureShade;
  ctx.fillRect(97, counterY + 14, 4, 10);
  // wall shelf
  ctx.fillStyle = palette.wallShade;
  ctx.fillRect(width - 56, 22, 40, 3);
  ctx.fillStyle = palette.plant;
  ctx.fillRect(width - 50, 14, 5, 8);
  ctx.fillStyle = palette.furniture;
  ctx.fillRect(width - 38, 15, 5, 7);
  ctx.fillRect(width - 28, 16, 5, 6);
}

function drawServers(ctx: CanvasRenderingContext2D, width: number, height: number, palette: ScenePalette): void {
  const baseY = height - 34;
  for (let index = 0; index < 3; index += 1) {
    const x = 10 + index * 26;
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
  ctx.moveTo(10, 26);
  ctx.lineTo(width - 10, 26);
  ctx.stroke();
}

function drawErrors(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: ScenePalette,
  errorColor: string,
): void {
  // notice board
  ctx.fillStyle = palette.wallShade;
  ctx.fillRect(10, 20, 54, 34);
  ctx.fillStyle = palette.house;
  ctx.fillRect(13, 23, 48, 28);
  ctx.strokeStyle = errorColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28, 30);
  ctx.lineTo(44, 44);
  ctx.moveTo(44, 30);
  ctx.lineTo(28, 44);
  ctx.stroke();
  // toolbox
  ctx.fillStyle = palette.furniture;
  ctx.fillRect(width - 40, height - 24, 24, 14);
  ctx.fillStyle = palette.furnitureShade;
  ctx.fillRect(width - 34, height - 28, 12, 4);
  // rug
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = errorColor;
  ctx.fillRect(96, height - 20, 74, 14);
  ctx.globalAlpha = 1;
}

function drawGarden(ctx: CanvasRenderingContext2D, width: number, height: number, palette: ScenePalette): void {
  ctx.fillStyle = palette.ground;
  ctx.fillRect(0, 0, width, height);
  for (let index = 0; index < 40; index += 1) {
    const x = 6 + (hashString(`grass-${index}`) % (width - 12));
    const y = 6 + (hashString(`grass-y-${index}`) % (height - 12));
    ctx.fillStyle = palette.groundAccent;
    ctx.fillRect(x, y, 2, 2);
  }
  // trees
  for (const offset of [30, width - 50]) {
    ctx.fillStyle = palette.furnitureShade;
    ctx.fillRect(offset + 6, 12, 5, 20);
    ctx.fillStyle = palette.plantShade;
    ctx.fillRect(offset, 4, 17, 14);
    ctx.fillStyle = palette.plant;
    ctx.fillRect(offset + 3, 0, 11, 10);
  }
  // pond
  ctx.fillStyle = palette.window;
  roundRectPath(ctx, width / 2 - 34, 12, 68, 20, 9);
  ctx.fill();
}

function drawProceduralBackground(
  ctx: CanvasRenderingContext2D,
  palette: ChispaHomePalette,
  timeOfDay: TimeOfDay,
): void {
  const scene = palette[timeOfDay];

  // sky + stars in the shell margin
  ctx.fillStyle = scene.sky;
  ctx.fillRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);
  drawStars(ctx, scene, timeOfDay);

  // house shell
  ctx.fillStyle = scene.house;
  roundRectPath(ctx, 16, 16, SCENE_WIDTH - 32, SCENE_HEIGHT - 32, 20);
  ctx.fill();
  ctx.fillStyle = scene.houseShade;
  ctx.fillRect(24, 24, SCENE_WIDTH - 48, 8);
  // interior wall
  ctx.fillStyle = scene.wall;
  roundRectPath(ctx, 24, 30, SCENE_WIDTH - 48, SCENE_HEIGHT - 62, 14);
  ctx.fill();

  // room floors + frames
  for (const zone of ZONES) {
    if (zone.id === "garden") continue;
    ctx.fillStyle = scene.floor;
    ctx.fillRect(zone.rect.x, zone.rect.y, zone.rect.w, zone.rect.h);
    ctx.fillStyle = scene.floorAccent;
    ctx.globalAlpha = 0.35;
    for (let x = zone.rect.x + 44; x < zone.rect.x + zone.rect.w; x += 44) {
      ctx.fillRect(x, zone.rect.y, 1, zone.rect.h);
    }
    for (let y = zone.rect.y + 40; y < zone.rect.y + zone.rect.h; y += 40) {
      ctx.fillRect(zone.rect.x, y, zone.rect.w, 1);
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = scene.houseShade;
    ctx.lineWidth = 3;
    ctx.strokeRect(zone.rect.x + 1.5, zone.rect.y + 1.5, zone.rect.w - 3, zone.rect.h - 3);
  }

  drawZoneArt(ctx, zoneOrThrow("desk"), (c, w, h) => drawDesk(c, w, h, scene));
  drawZoneArt(ctx, zoneOrThrow("kitchen"), (c, w, h) => drawKitchen(c, w, h, scene));
  drawZoneArt(ctx, zoneOrThrow("servers"), (c, w, h) => drawServers(c, w, h, scene));
  drawZoneArt(ctx, zoneOrThrow("errors"), (c, w, h) => drawErrors(c, w, h, scene, palette.status.error));
  drawZoneArt(ctx, zoneOrThrow("garden"), (c, w, h) => drawGarden(c, w, h, scene));
}

/* -------------------------------------------------------------------------- */
/* Image-based background                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Draws the baked room background scaled to the scene, plus a night wash and
 * warm lamp glows (night) or a barely-there warm wash (day) so day/night still
 * reads over the image.
 */
export function drawBackgroundArt(
  ctx: CanvasRenderingContext2D,
  room: CanvasImageSource,
  palette: ChispaHomePalette,
  timeOfDay: TimeOfDay,
): void {
  ctx.drawImage(room, 0, 0, SCENE_WIDTH, SCENE_HEIGHT);
  if (timeOfDay === "night") {
    ctx.fillStyle = NIGHT_WASH;
    ctx.fillRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);
    for (const glow of LAMP_GLOWS) {
      fillSoftGlow(ctx, glow.x, glow.y, glow.r, palette.night.lamp, 0.18);
    }
  } else {
    ctx.fillStyle = DAY_WASH;
    ctx.fillRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);
  }
}

/**
 * Static background: baked art when loaded, otherwise the procedural house.
 * Room labels are always drawn by code so i18n overrides keep working.
 */
export function drawBackground(
  ctx: CanvasRenderingContext2D,
  palette: ChispaHomePalette,
  timeOfDay: TimeOfDay,
  zoneLabels: Record<string, string>,
  art?: VisualizerArt | null,
): void {
  const scene = palette[timeOfDay];
  ctx.clearRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);
  if (art?.room) {
    drawBackgroundArt(ctx, art.room, palette, timeOfDay);
  } else {
    drawProceduralBackground(ctx, palette, timeOfDay);
  }
  for (const zone of ZONES) {
    const label = zoneLabels[zone.id];
    if (label) drawZoneLabel(ctx, zone, label, scene);
  }
}

export interface AmbientState {
  time: number;
  timeOfDay: TimeOfDay;
}

/** Cheap animated details: server LEDs, lamp pulse, error flicker. */
export function drawAmbient(
  ctx: CanvasRenderingContext2D,
  palette: ChispaHomePalette,
  ambient: AmbientState,
  art?: VisualizerArt | null,
): void {
  const scene = palette[ambient.timeOfDay];
  const seconds = ambient.time / 1000;

  if (art?.room) {
    // Over baked art only soft light effects are layered: pulsing lamp warmth
    // at night and a faint error-corner tint.
    if (ambient.timeOfDay === "night") {
      const pulse = 0.08 + 0.06 * Math.sin(seconds * 1.6);
      fillSoftGlow(ctx, LAMP_GLOWS[0].x, LAMP_GLOWS[0].y, LAMP_GLOWS[0].r * 0.55, palette.night.lamp, pulse);
      fillSoftGlow(ctx, LAMP_GLOWS[1].x, LAMP_GLOWS[1].y, LAMP_GLOWS[1].r * 0.55, palette.night.lamp, pulse);
    }
    const errors = zoneOrThrow("errors");
    const flicker = Math.sin(seconds * 5.3) > 0.75 ? 0.1 : 0.04;
    ctx.globalAlpha = flicker;
    ctx.fillStyle = palette.status.error;
    ctx.fillRect(errors.rect.x, errors.rect.y, errors.rect.w, errors.rect.h);
    ctx.globalAlpha = 1;
    return;
  }

  const scale = PROCEDURAL_SCALE;
  const servers = zoneOrThrow("servers");
  const serversBaseY = servers.rect.y + (servers.rect.h / scale - 34) * scale;

  for (let index = 0; index < 3; index += 1) {
    const x = servers.rect.x + (10 + index * 26) * scale;
    for (let row = 0; row < 3; row += 1) {
      const blink = Math.sin(seconds * (2 + index * 0.6) + row) > 0;
      ctx.fillStyle = blink ? scene.serverGlow : scene.furniture;
      ctx.globalAlpha = blink ? 0.95 : 0.4;
      ctx.fillRect(x + 4 * scale, serversBaseY + (5 + row * 9) * scale, 3 * scale, 2 * scale);
      ctx.fillRect(x + 15 * scale, serversBaseY + (5 + row * 9) * scale, 3 * scale, 2 * scale);
    }
  }
  ctx.globalAlpha = 1;

  // lamp / screen glow pulse
  const desk = zoneOrThrow("desk");
  const pulse = 0.25 + 0.2 * Math.sin(seconds * 1.6);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = scene.lamp;
  ctx.beginPath();
  ctx.arc(
    desk.rect.x + 54 * scale,
    desk.rect.y + (desk.rect.h / scale - 33) * scale,
    16 * scale,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.globalAlpha = 1;

  // error corner flicker
  const errors = zoneOrThrow("errors");
  const flicker = Math.sin(seconds * 5.3) > 0.75 ? 0.22 : 0.08;
  ctx.globalAlpha = flicker;
  ctx.fillStyle = palette.status.error;
  ctx.fillRect(errors.rect.x, errors.rect.y, errors.rect.w, errors.rect.h);
  ctx.globalAlpha = 1;
}

/* -------------------------------------------------------------------------- */
/* Agents                                                                      */
/* -------------------------------------------------------------------------- */

export interface AgentRenderOptions {
  selectedKey?: string | null;
  hoveredKey?: string | null;
  showLabels?: boolean;
  /** Dense scenes: only the focused agent keeps its name label. */
  labelsOnlyForFocused?: boolean;
  /** Motion state: moving agents cycle the walk row and can face left. */
  moving?: boolean;
  facing?: 1 | -1;
}

/** Roster/scene ordering: most urgent status first. */
export const STATUS_RANK: Record<VisualizerStatus, number> = {
  error: 0,
  working: 1,
  waiting: 2,
  idle: 3,
  offline: 4,
};

export function statusRank(status: VisualizerStatus | undefined): number {
  return STATUS_RANK[status ?? "idle"] ?? 5;
}

function agentColor(palette: ChispaHomePalette, name: string): string {
  const colors = palette.agentColors;
  return colors[hashString(name) % colors.length] ?? colors[0];
}

/** Sprite plus labels: ~76 wide and 116 tall above the placement anchor. */
/** Maximum helper sprites drawn next to one agent. */
export const MAX_VISIBLE_WORKERS = 3;

export function agentWorkerCount(agent: { workers?: { label: string }[] } | undefined): number {
  return Math.min(MAX_VISIBLE_WORKERS, agent?.workers?.length ?? 0);
}

export function agentBounds(placed: { x: number; y: number; agent?: { workers?: { label: string }[] } }): {
  x: number;
  y: number;
  w: number;
  h: number;
} {
  const extraWidth = agentWorkerCount(placed.agent) * 24;
  return { x: placed.x - 35, y: placed.y - 108, w: 76 + extraWidth, h: 116 };
}

const WORKER_SCALE = 0.62;

function workerSceneStatus(status: string | undefined): VisualizerStatus {
  if (status === "error") return "error";
  if (status === "waiting") return "waiting";
  if (status === "success") return "idle";
  return "working";
}

/** Small helper sprites drawn beside the parent flow (in-flight runs only). */
function drawWorkers(
  ctx: CanvasRenderingContext2D,
  placed: PlacedAgent,
  sheet: HTMLImageElement | null,
  palette: ChispaHomePalette,
  timeOfDay: TimeOfDay,
  time: number,
): void {
  const workers = placed.agent.workers ?? [];
  if (workers.length === 0) return;
  const frame = CHISPAHOME_ASSET_MANIFEST.guestFrame;
  const smoothing = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;

  workers.slice(0, MAX_VISIBLE_WORKERS).forEach((worker, index) => {
    const wx = placed.x + 34 + index * 24;
    const wy = placed.y + 14;
    const sceneStatus = workerSceneStatus(worker.status);
    const width = frame.width * GUEST_SCALE * WORKER_SCALE;
    const height = frame.height * GUEST_SCALE * WORKER_SCALE;

    ctx.globalAlpha = 0.28;
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.ellipse(wx, wy, 9, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    if (sheet) {
      const seed = (hashString(worker.label) + index) % frame.cols;
      const { col, row } = guestFrame(sceneStatus, time, seed, false);
      ctx.drawImage(
        sheet,
        col * frame.width,
        row * frame.height,
        frame.width,
        frame.height,
        Math.round(wx - width / 2),
        Math.round(wy - height),
        width,
        height,
      );
    } else {
      ctx.fillStyle = palette.status[sceneStatus];
      ctx.fillRect(Math.round(wx - 5), Math.round(wy - 16), 10, 16);
    }

    // status dot above the helper
    ctx.fillStyle = palette.status[sceneStatus];
    ctx.beginPath();
    ctx.arc(wx, wy - height - 7, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.imageSmoothingEnabled = smoothing;
}

function pickGuestSheet(art: VisualizerArt | null | undefined, name: string): HTMLImageElement | null {
  if (!art || art.guests.length === 0) return null;
  return art.guests[hashString(name) % art.guests.length] ?? null;
}

/**
 * Deterministic frame: moving agents cycle row 0 at walk speed; resting agents
 * keep the existing per-status behaviour (working/error animate, others hold
 * frame 0).
 */
function guestFrame(
  status: VisualizerStatus,
  time: number,
  seed: number,
  moving: boolean,
): { col: number; row: number } {
  const { cols, rows } = CHISPAHOME_ASSET_MANIFEST.guestFrame;
  if (moving) {
    const step = Math.floor((time * WALK_FPS) / 1000) + seed;
    const col = ((step % cols) + cols) % cols;
    return { col, row: 0 };
  }
  if (status === "working" || status === "error") {
    const step = Math.floor((time * GUEST_FPS) / 1000) + seed;
    const col = ((step % cols) + cols) % cols;
    const row = status === "error" && rows > 1 ? 1 : 0;
    return { col, row };
  }
  return { col: 0, row: 0 };
}

function drawSelectionRing(
  ctx: CanvasRenderingContext2D,
  placed: PlacedAgent,
  palette: ChispaHomePalette,
  timeOfDay: TimeOfDay,
  options: AgentRenderOptions,
  centerX: number,
  centerY: number,
  radiusX: number,
  radiusY: number,
): void {
  const selected = options.selectedKey === placed.key;
  const hovered = options.hoveredKey === placed.key;
  if (!selected && !hovered) return;
  ctx.strokeStyle = selected ? palette.status.working : palette[timeOfDay].labelText;
  ctx.lineWidth = selected ? 2.5 : 1.5;
  ctx.globalAlpha = selected ? 1 : 0.6;
  ctx.beginPath();
  ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/**
 * Draws a guest spritesheet frame with its feet anchored near the placement
 * point. Returns the world-space top edge of the drawn body so labels can sit
 * above it.
 */
export function drawAgentArt(
  ctx: CanvasRenderingContext2D,
  placed: PlacedAgent,
  sheet: HTMLImageElement,
  palette: ChispaHomePalette,
  timeOfDay: TimeOfDay,
  options: AgentRenderOptions,
  time: number,
): number {
  const { x, y, status, key } = placed;
  const frame = CHISPAHOME_ASSET_MANIFEST.guestFrame;
  const seed = hashString(key) % frame.cols;
  const moving = options.moving === true;
  const { col, row } = guestFrame(status, time, seed, moving);
  const centerX = x + 3;
  const width = frame.width * GUEST_SCALE;
  const height = frame.height * GUEST_SCALE;
  const feetY = y + 8;
  const destX = Math.round(centerX - width / 2);
  const destY = Math.round(feetY - height);

  // shadow
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.ellipse(centerX, feetY, 13, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  const smoothing = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  if (moving && options.facing === -1) {
    ctx.save();
    ctx.translate(centerX, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(
      sheet,
      col * frame.width,
      row * frame.height,
      frame.width,
      frame.height,
      -width / 2,
      destY,
      width,
      height,
    );
    ctx.restore();
  } else {
    ctx.drawImage(
      sheet,
      col * frame.width,
      row * frame.height,
      frame.width,
      frame.height,
      destX,
      destY,
      width,
      height,
    );
  }
  ctx.imageSmoothingEnabled = smoothing;

  drawSelectionRing(ctx, placed, palette, timeOfDay, options, centerX, y + 4, 22, 8);
  return destY;
}

/** Procedural pixel character fallback. Returns the top edge of the body. */
function drawProceduralAgent(
  ctx: CanvasRenderingContext2D,
  placed: PlacedAgent,
  palette: ChispaHomePalette,
  timeOfDay: TimeOfDay,
  options: AgentRenderOptions,
): number {
  const scene = palette[timeOfDay];
  const { agent, x, y } = placed;
  const body = agentColor(palette, agent.name);
  const centerX = x + 3;

  // shadow
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.ellipse(centerX, y + 8, 7, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // body: a small 9x13 pixel character
  ctx.fillStyle = body;
  ctx.fillRect(x - 1, y - 4, 9, 9);
  ctx.fillStyle = scene.labelText;
  ctx.globalAlpha = 0.92;
  ctx.fillRect(x + 1, y - 8, 5, 5);
  ctx.globalAlpha = 1;
  ctx.fillStyle = scene.houseShade;
  ctx.fillRect(x + 1, y - 8, 5, 2);
  ctx.fillStyle = body;
  ctx.fillRect(x + 1, y + 5, 3, 3);
  ctx.fillRect(x + 5, y + 5, 3, 3);

  drawSelectionRing(ctx, placed, palette, timeOfDay, options, centerX, y + 4, 12, 5);
  return y - 8;
}

/** Cream speech bubble with brown border, downward tail and the status glyph. */
function drawStatusBubble(
  ctx: CanvasRenderingContext2D,
  status: VisualizerStatus,
  centerX: number,
  bodyTop: number,
): void {
  const bubbleW = 20;
  const bubbleH = 18;
  const bubbleX = centerX + 11;
  const bubbleY = bodyTop - 4;

  // tail
  ctx.fillStyle = LABEL_STYLE.border;
  ctx.beginPath();
  ctx.moveTo(bubbleX + 2, bubbleY + bubbleH - 1);
  ctx.lineTo(bubbleX + 7, bubbleY + bubbleH + 5);
  ctx.lineTo(bubbleX + 12, bubbleY + bubbleH - 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = LABEL_STYLE.fill;
  ctx.beginPath();
  ctx.moveTo(bubbleX + 4, bubbleY + bubbleH - 2);
  ctx.lineTo(bubbleX + 7.2, bubbleY + bubbleH + 2.4);
  ctx.lineTo(bubbleX + 10, bubbleY + bubbleH - 2);
  ctx.closePath();
  ctx.fill();

  // bubble body
  roundRectPath(ctx, bubbleX, bubbleY, bubbleW, bubbleH, 6);
  ctx.fillStyle = LABEL_STYLE.fill;
  ctx.fill();
  ctx.strokeStyle = LABEL_STYLE.border;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = LABEL_STYLE.text;
  ctx.font = "700 13px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(statusGlyphs[status], bubbleX + bubbleW / 2, bubbleY + bubbleH / 2 + 0.8);
}

/**
 * Draws one agent (art sprite when available, procedural pixel body otherwise)
 * plus its status bubble, name label (never the external id) and tool pill.
 */
export function drawAgent(
  ctx: CanvasRenderingContext2D,
  placed: PlacedAgent,
  palette: ChispaHomePalette,
  timeOfDay: TimeOfDay,
  options: AgentRenderOptions,
  time: number,
  art?: VisualizerArt | null,
): void {
  const { agent, status } = placed;
  const centerX = placed.x + 3;
  const bob = Math.sin(time / 520 + (hashString(placed.key) % 100)) * (status === "working" ? 0.8 : 1.6);
  const animated: PlacedAgent = { ...placed, y: placed.y + bob };
  const selected = options.selectedKey === placed.key;
  const hovered = options.hoveredKey === placed.key;

  const sheet = pickGuestSheet(art, agent.name);
  const bodyTop = sheet
    ? drawAgentArt(ctx, animated, sheet, palette, timeOfDay, options, time)
    : drawProceduralAgent(ctx, animated, palette, timeOfDay, options);

  drawWorkers(ctx, animated, sheet, palette, timeOfDay, time);

  drawStatusBubble(ctx, status, centerX, bodyTop);

  if (options.showLabels === false) return;
  if (options.labelsOnlyForFocused && !(selected || hovered)) return;

  // name label (flow name only — never the external id)
  ctx.font = "700 15px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const label = truncate(ctx, agent.name, 104);
  const labelHeight = 19;
  const labelWidth = ctx.measureText(label).width + 12;
  const labelY = bodyTop - 25;
  ctx.globalAlpha = selected || hovered ? 1 : 0.94;
  ctx.fillStyle = LABEL_STYLE.fill;
  roundRectPath(ctx, centerX - labelWidth / 2, labelY, labelWidth, labelHeight, 6);
  ctx.fill();
  ctx.strokeStyle = selected ? palette.status.working : LABEL_STYLE.border;
  ctx.lineWidth = selected ? 1.6 : 1;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = LABEL_STYLE.text;
  ctx.fillText(label, centerX, labelY + labelHeight / 2 + 0.5);

  // current tool pill: only for the focused agent so rooms stay readable
  if (agent.currentTool && (selected || hovered)) {
    ctx.font = "600 12px ui-sans-serif, system-ui, sans-serif";
    const toolText = truncate(ctx, `⚙ ${agent.currentTool}`, 96);
    const toolWidth = ctx.measureText(toolText).width + 12;
    const toolHeight = 16;
    const toolY = labelY - toolHeight - 4;
    ctx.fillStyle = LABEL_STYLE.border;
    ctx.globalAlpha = 0.95;
    roundRectPath(ctx, centerX - toolWidth / 2, toolY, toolWidth, toolHeight, 5);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = LABEL_STYLE.fill;
    ctx.fillText(toolText, centerX, toolY + toolHeight / 2 + 0.5);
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
