import type { VisualizerStatus } from "@/lib/visualizers/types";
import type { SceneZone } from "./zones";

/**
 * Dependency-free wandering engine for ChispaHome agents.
 *
 * Agents pick a random free spot inside their room's `walkArea`, walk towards
 * it at a status-dependent speed, rest briefly and repeat. They never leave
 * the walkable floor, never step into a furniture obstacle and keep a small
 * personal bubble around every other agent. Positions are feet anchors in
 * scene world units (1280x720).
 */

export interface MotionObstacle {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AgentMotion {
  x: number;
  y: number;
  /** Current wandering target (feet anchor). */
  targetX: number;
  targetY: number;
  moving: boolean;
  facing: 1 | -1;
  /** Timestamp (ms) until which the agent is resting. */
  pauseUntil: number;
  seed: number;
}

const STATUS_SPEED: Record<VisualizerStatus, number> = {
  working: 40,
  waiting: 30,
  error: 34,
  idle: 22,
  offline: 16,
};

/** Minimum distance between a new target and every other agent. */
const TARGET_AGENT_DISTANCE = 26;
/** Minimum distance maintained between two agents while walking. */
const MIN_AGENT_DISTANCE = 22;
const ARRIVE_DISTANCE = 2;
const REST_MIN_MS = 1200;
const REST_MAX_MS = 4200;
const TARGET_ATTEMPTS = 48;
const GRID_FALLBACK_STEP = 16;
const MAX_DT_MS = 100;

function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

function hash32(value: number): number {
  let x = value | 0;
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  x = x ^ (x >>> 16);
  return x >>> 0;
}

/** Deterministic pseudo-random float in [0, 1) from a seed and a salt. */
function random01(seed: number, salt: number): number {
  return hash32((seed | 0) ^ hash32(salt | 0)) / 4294967296;
}

function pointInRect(x: number, y: number, rect: MotionObstacle): boolean {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function insideObstacle(zone: SceneZone, x: number, y: number): boolean {
  for (const obstacle of zone.obstacles) {
    if (pointInRect(x, y, obstacle)) return true;
  }
  return false;
}

/** True when the point is on a room floor and outside every furniture rect. */
export function isWalkablePoint(zone: SceneZone, x: number, y: number): boolean {
  const area = zone.walkArea;
  if (x < area.x || x > area.x + area.w || y < area.y || y > area.y + area.h) return false;
  return !insideObstacle(zone, x, y);
}

/**
 * Nearest walkable point for a coordinate (usually a legacy grid slot that
 * lands on furniture). Prefers the floor in front of furniture over the strip
 * behind it.
 */
export function resolveWalkablePoint(
  zone: SceneZone,
  x: number,
  y: number,
  others: readonly AgentMotion[] = [],
): { x: number; y: number } {
  const area = zone.walkArea;
  const startX = clamp(x, area.x, area.x + area.w);
  const startY = clamp(y, area.y, area.y + area.h);
  const minSq = MIN_AGENT_DISTANCE * MIN_AGENT_DISTANCE;
  const spacedOk = (candidateX: number, candidateY: number): boolean => {
    for (const other of others) {
      const dx = candidateX - other.x;
      const dy = candidateY - other.y;
      if (dx * dx + dy * dy < minSq) return false;
    }
    return true;
  };
  if (isWalkablePoint(zone, startX, startY) && spacedOk(startX, startY)) {
    return { x: startX, y: startY };
  }

  let bestSpaced: { x: number; y: number } | null = null;
  let bestSpacedScore = Number.POSITIVE_INFINITY;
  let bestAny: { x: number; y: number } | null = null;
  let bestAnyScore = Number.POSITIVE_INFINITY;

  const consider = (candidateX: number, candidateY: number, penalty = 0) => {
    const px = clamp(candidateX, area.x, area.x + area.w);
    const py = clamp(candidateY, area.y, area.y + area.h);
    if (!isWalkablePoint(zone, px, py)) return;
    const score = Math.hypot(px - startX, py - startY) + penalty;
    if (score < bestAnyScore) {
      bestAnyScore = score;
      bestAny = { x: px, y: py };
    }
    if (score < bestSpacedScore && spacedOk(px, py)) {
      bestSpacedScore = score;
      bestSpaced = { x: px, y: py };
    }
  };

  for (const obstacle of zone.obstacles) {
    if (!pointInRect(startX, startY, obstacle)) continue;
    const eps = 0.5;
    consider(obstacle.x - eps, startY);
    consider(obstacle.x + obstacle.w + eps, startY);
    // Stepping out through the top edge leaves the agent visually behind the
    // furniture, so only use it when no front/side spot exists.
    consider(startX, obstacle.y - eps, 200);
    consider(startX, obstacle.y + obstacle.h + eps);
  }
  if (bestSpaced) return bestSpaced;

  for (let gy = area.y; gy <= area.y + area.h; gy += 8) {
    for (let gx = area.x; gx <= area.x + area.w; gx += 8) {
      if (!isWalkablePoint(zone, gx, gy)) continue;
      const score = Math.hypot(gx - startX, gy - startY);
      if (score < bestAnyScore) {
        bestAnyScore = score;
        bestAny = { x: gx, y: gy };
      }
      if (score < bestSpacedScore && spacedOk(gx, gy)) {
        bestSpacedScore = score;
        bestSpaced = { x: gx, y: gy };
      }
    }
  }
  return bestSpaced ?? bestAny ?? { x: startX, y: startY };
}

export function createMotion(x: number, y: number, seed: number): AgentMotion {
  return {
    x,
    y,
    targetX: x,
    targetY: y,
    moving: false,
    facing: 1,
    pauseUntil: 0,
    seed: Number.isFinite(seed) ? seed : 0,
  };
}

/** Status-dependent walking speed with a small stable per-agent offset. */
export function motionSpeed(status: VisualizerStatus, seed = 0): number {
  const base = STATUS_SPEED[status] ?? STATUS_SPEED.idle;
  const offset = ((Math.abs(Math.trunc(seed)) % 17) - 8) / 100;
  return base * (1 + offset);
}

function restDuration(motion: AgentMotion, now: number): number {
  const span = REST_MAX_MS - REST_MIN_MS;
  return REST_MIN_MS + random01(motion.seed, Math.floor(now / 17) ^ 0x51ed270b) * span;
}

function rest(motion: AgentMotion, now: number): void {
  motion.moving = false;
  motion.targetX = motion.x;
  motion.targetY = motion.y;
  motion.pauseUntil = now + restDuration(motion, now);
}

function isClearTarget(
  motion: AgentMotion,
  zone: SceneZone,
  others: AgentMotion[],
  x: number,
  y: number,
): boolean {
  if (!isWalkablePoint(zone, x, y)) return false;
  const minSq = TARGET_AGENT_DISTANCE * TARGET_AGENT_DISTANCE;
  for (const other of others) {
    if (other === motion) continue;
    const dx = x - other.x;
    const dy = y - other.y;
    if (dx * dx + dy * dy < minSq) return false;
  }
  return true;
}

function pickTarget(
  motion: AgentMotion,
  zone: SceneZone,
  others: AgentMotion[],
  now: number,
): boolean {
  const area = zone.walkArea;
  if (area.w <= 0 || area.h <= 0) return false;

  const seed = Math.trunc(motion.seed) | 0;
  const salt =
    (Math.floor(now) ^
      Math.imul(Math.round(motion.x) | 0, 73856093) ^
      Math.imul(Math.round(motion.y) | 0, 19349663)) |
    0;

  for (let attempt = 0; attempt < TARGET_ATTEMPTS; attempt += 1) {
    const rx = random01(seed, salt + attempt * 2 + 1);
    const ry = random01(seed, salt + attempt * 2 + 2);
    const x = area.x + rx * area.w;
    const y = area.y + ry * area.h;
    if (!isClearTarget(motion, zone, others, x, y)) continue;
    motion.targetX = x;
    motion.targetY = y;
    motion.moving = true;
    if (Math.abs(x - motion.x) > 0.01) motion.facing = x < motion.x ? -1 : 1;
    return true;
  }

  // Dense rooms: scan a coarse grid so an agent still finds a free spot.
  for (let gy = area.y + 4; gy <= area.y + area.h - 4; gy += GRID_FALLBACK_STEP) {
    for (let gx = area.x + 4; gx <= area.x + area.w - 4; gx += GRID_FALLBACK_STEP) {
      if (!isClearTarget(motion, zone, others, gx, gy)) continue;
      motion.targetX = gx;
      motion.targetY = gy;
      motion.moving = true;
      if (Math.abs(gx - motion.x) > 0.01) motion.facing = gx < motion.x ? -1 : 1;
      return true;
    }
  }
  return false;
}

/**
 * Advances one agent for a frame. `dtMs` is clamped to 100ms so returning to a
 * background tab never teleports anyone across the room.
 */
export function stepMotion(
  motion: AgentMotion,
  zone: SceneZone,
  others: AgentMotion[],
  status: VisualizerStatus,
  dtMs: number,
  now: number,
): void {
  const safeNow = Number.isFinite(now) ? now : 0;
  const dt = Number.isFinite(dtMs) ? clamp(dtMs, 0, MAX_DT_MS) : 0;

  // Legacy placement slots may land on furniture (or collide on wrapped grid
  // slots): recover onto a free floor spot.
  const otherAgents = others.filter((other) => other !== motion);
  const minStartSq = (MIN_AGENT_DISTANCE - 0.5) * (MIN_AGENT_DISTANCE - 0.5);
  const crowded = otherAgents.some((other) => {
    const ox = motion.x - other.x;
    const oy = motion.y - other.y;
    return ox * ox + oy * oy < minStartSq;
  });
  if (!isWalkablePoint(zone, motion.x, motion.y) || crowded) {
    const resolved = resolveWalkablePoint(zone, motion.x, motion.y, otherAgents);
    motion.x = resolved.x;
    motion.y = resolved.y;
    motion.targetX = motion.x;
    motion.targetY = motion.y;
    motion.moving = false;
    motion.pauseUntil = 0;
  }

  if (!motion.moving) {
    if (safeNow < motion.pauseUntil) return;
    if (!pickTarget(motion, zone, others, safeNow)) {
      motion.pauseUntil = safeNow + restDuration(motion, safeNow);
      return;
    }
  }

  // A target can become blocked by furniture boundaries or another agent
  // walking onto it: rest and choose a new one after the pause.
  if (!isClearTarget(motion, zone, others, motion.targetX, motion.targetY)) {
    rest(motion, safeNow);
    return;
  }

  const dx = motion.targetX - motion.x;
  const dy = motion.targetY - motion.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= ARRIVE_DISTANCE) {
    motion.x = motion.targetX;
    motion.y = motion.targetY;
    rest(motion, safeNow);
    return;
  }

  if (Math.abs(dx) > 0.01) motion.facing = dx < 0 ? -1 : 1;
  if (dt <= 0) return;

  const speed = motionSpeed(status, motion.seed);
  const stepLength = Math.min(distance, (speed * dt) / 1000);
  const nextX = motion.x + (dx / distance) * stepLength;
  const nextY = motion.y + (dy / distance) * stepLength;

  const area = zone.walkArea;
  const boundedX = clamp(nextX, area.x, area.x + area.w);
  const boundedY = clamp(nextY, area.y, area.y + area.h);

  if (insideObstacle(zone, boundedX, boundedY)) {
    rest(motion, safeNow);
    return;
  }

  const minSq = MIN_AGENT_DISTANCE * MIN_AGENT_DISTANCE;
  for (const other of others) {
    if (other === motion) continue;
    const ox = boundedX - other.x;
    const oy = boundedY - other.y;
    if (ox * ox + oy * oy < minSq) {
      // The next step would crowd another agent: pick a new target instead.
      if (!pickTarget(motion, zone, others, safeNow + 17)) rest(motion, safeNow);
      return;
    }
  }

  motion.x = boundedX;
  motion.y = boundedY;

  const remainingX = motion.targetX - motion.x;
  const remainingY = motion.targetY - motion.y;
  if (remainingX * remainingX + remainingY * remainingY <= 1) {
    motion.x = motion.targetX;
    motion.y = motion.targetY;
    rest(motion, safeNow);
  }
}
