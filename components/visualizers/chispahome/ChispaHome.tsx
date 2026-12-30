"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { VisualizerAgent, VisualizerMetrics, VisualizerStatus } from "@/lib/visualizers/types";
import { AgentDetailPanel } from "./AgentDetailPanel";
import { emptyVisualizerArt, loadVisualizerArt, type VisualizerArt } from "./assets";
import { MetricsBar } from "./MetricsBar";
import { defaultLabels, zoneLabelKey, statusLabelKey, type ChispaHomeLabels } from "./labels";
import { createMotion, motionSpeed, resolveWalkablePoint, stepMotion, type AgentMotion } from "./motion";
import { agentBounds, drawAgent, drawAmbient, drawBackground, statusRank } from "./renderer";
import {
  defaultChispaHomePalette,
  hashString,
  type ChispaHomePalette,
  type TimeOfDay,
} from "./theme";
import { SCENE_HEIGHT, SCENE_WIDTH, ZONES, placeAgents, type PlacedAgent } from "./zones";

export interface ChispaHomeProps {
  /** Normalized agents — the only data the visualizer renders. */
  agents: VisualizerAgent[];
  metrics?: VisualizerMetrics;
  /** Optional selection callback (host can open its own detail view). */
  onSelectAgent?: (agent: VisualizerAgent | null) => void;
  /** Optional link builder, e.g. open the workflow in n8n. */
  getAgentHref?: (agent: VisualizerAgent) => string | undefined;
  labels?: Partial<ChispaHomeLabels>;
  palette?: Partial<ChispaHomePalette>;
  initialTimeOfDay?: TimeOfDay;
  loading?: boolean;
  className?: string;
}

const MAX_DPR = 2;

/** Filter persisted between visits (same idea as the dashboard visualizer-mode key). */
const FILTER_STORAGE_KEY = "chispahome-filter";
/** Above this many visible agents, only the focused one keeps its name label. */
const LABEL_DENSITY_LIMIT = 24;

type FilterScope = "active" | "all" | "inactive";
const FILTER_STATUSES: VisualizerStatus[] = ["error", "waiting", "working", "idle"];

interface StoredFilter {
  scope: FilterScope;
  statuses: VisualizerStatus[];
}

const DEFAULT_FILTER: StoredFilter = { scope: "active", statuses: [] };

function readFilter(): StoredFilter {
  if (typeof window === "undefined") return DEFAULT_FILTER;
  try {
    const raw = window.localStorage.getItem(FILTER_STORAGE_KEY);
    if (!raw) return DEFAULT_FILTER;
    const parsed = JSON.parse(raw) as Partial<StoredFilter>;
    const scope: FilterScope =
      parsed.scope === "all" || parsed.scope === "inactive" ? parsed.scope : "active";
    const statuses = Array.isArray(parsed.statuses)
      ? (parsed.statuses.filter((value) => FILTER_STATUSES.includes(value)) as VisualizerStatus[])
      : [];
    return { scope, statuses };
  } catch {
    return DEFAULT_FILTER;
  }
}

function writeFilter(value: StoredFilter): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FILTER_STORAGE_KEY, JSON.stringify(value));
  } catch {
    /* storage unavailable: filter simply is not persisted */
  }
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ChispaHome({
  agents,
  metrics = {},
  onSelectAgent,
  getAgentHref,
  labels: labelOverrides,
  palette: paletteOverrides,
  initialTimeOfDay = "night",
  loading = false,
  className,
}: ChispaHomeProps) {
  const labels = useMemo<ChispaHomeLabels>(() => ({ ...defaultLabels, ...labelOverrides }), [labelOverrides]);
  const palette = useMemo<ChispaHomePalette>(
    () => ({
      ...defaultChispaHomePalette,
      ...paletteOverrides,
      day: { ...defaultChispaHomePalette.day, ...paletteOverrides?.day },
      night: { ...defaultChispaHomePalette.night, ...paletteOverrides?.night },
      status: { ...defaultChispaHomePalette.status, ...paletteOverrides?.status },
      agentColors: paletteOverrides?.agentColors ?? defaultChispaHomePalette.agentColors,
    }),
    [paletteOverrides],
  );

  const [scope, setScope] = useState<FilterScope>(() => readFilter().scope);
  const [statusFilter, setStatusFilter] = useState<VisualizerStatus[]>(() => readFilter().statuses);

  useEffect(() => {
    writeFilter({ scope, statuses: statusFilter });
  }, [scope, statusFilter]);

  const visibleAgents = useMemo(() => {
    const inScope = agents.filter((agent) => {
      if (scope === "all") return true;
      const offline = agent.status === "offline";
      return scope === "inactive" ? offline : !offline;
    });
    const narrowed =
      statusFilter.length === 0
        ? inScope
        : inScope.filter((agent) => statusFilter.includes(agent.status));
    return [...narrowed].sort((a, b) => {
      const rank = statusRank(a.status) - statusRank(b.status);
      return rank !== 0 ? rank : a.name.localeCompare(b.name);
    });
  }, [agents, scope, statusFilter]);

  const placed = useMemo(() => placeAgents(visibleAgents), [visibleAgents]);
  const labelsOnlyForFocused = placed.length > LABEL_DENSITY_LIMIT;

  const toggleStatusFilter = useCallback((status: VisualizerStatus) => {
    setStatusFilter((current) =>
      current.includes(status) ? current.filter((value) => value !== status) : [...current, status],
    );
  }, []);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(initialTimeOfDay);
  const [showLabels, setShowLabels] = useState(true);
  const [art, setArt] = useState<VisualizerArt>(() => emptyVisualizerArt());

  useEffect(() => {
    setTimeOfDay(initialTimeOfDay);
  }, [initialTimeOfDay]);

  // Load the baked art once; the state update repaints the scene when it lands.
  useEffect(() => {
    let active = true;
    void loadVisualizerArt().then((loaded) => {
      if (active) setArt(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const backgroundRef = useRef<HTMLCanvasElement | null>(null);
  const motionsRef = useRef<Map<string, AgentMotion>>(new Map());
  const pendingRoomsRef = useRef<Map<string, { x: number; y: number }>>(new Map());
  const placedSnapshotRef = useRef<Map<string, { x: number; y: number; zoneId: string }>>(new Map());
  const lastFrameTimeRef = useRef<number | null>(null);
  const hoveredKeyRef = useRef<string | null>(null);
  const placedRef = useRef<PlacedAgent[]>(placed);
  const selectedRef = useRef<string | null>(null);
  const showLabelsRef = useRef(showLabels);
  const labelsOnlyForFocusedRef = useRef(labelsOnlyForFocused);
  const timeOfDayRef = useRef(timeOfDay);
  const rafRef = useRef<number | null>(null);

  placedRef.current = placed;
  selectedRef.current = selectedKey;
  showLabelsRef.current = showLabels;
  labelsOnlyForFocusedRef.current = labelsOnlyForFocused;
  timeOfDayRef.current = timeOfDay;

  const zoneLabels = useMemo(
    () =>
      ZONES.reduce<Record<string, string>>((accumulator, zone) => {
        accumulator[zone.id] = labels[zoneLabelKey[zone.id]];
        return accumulator;
      }, {}),
    [labels],
  );

  const selectedAgent = useMemo(
    () => placed.find((item) => item.key === selectedKey)?.agent ?? null,
    [placed, selectedKey],
  );

  const select = useCallback(
    (agent: VisualizerAgent | null) => {
      setSelectedKey(agent ? (placedRef.current.find((item) => item.agent === agent)?.key ?? null) : null);
      onSelectAgent?.(agent);
    },
    [onSelectAgent],
  );

  /** Keeps one motion state per agent and routes room changes through a walk. */
  useEffect(() => {
    const motions = motionsRef.current;
    const pendingRooms = pendingRoomsRef.current;
    const snapshots = placedSnapshotRef.current;
    const nextKeys = new Set(placed.map((item) => item.key));
    for (const key of Array.from(motions.keys())) {
      if (!nextKeys.has(key)) motions.delete(key);
    }
    for (const key of Array.from(pendingRooms.keys())) {
      if (!nextKeys.has(key)) pendingRooms.delete(key);
    }
    for (const key of Array.from(snapshots.keys())) {
      if (!nextKeys.has(key)) snapshots.delete(key);
    }
    // Reduced motion renders static frames at the placement slots.
    const snap = prefersReducedMotion();
    for (const item of placed) {
      const previous = snapshots.get(item.key);
      let motion = motions.get(item.key);
      if (!motion) {
        motion = createMotion(item.x, item.y, hashString(item.key));
        motions.set(item.key, motion);
      }
      if (snap) {
        motion.x = item.x;
        motion.y = item.y;
        motion.targetX = item.x;
        motion.targetY = item.y;
        motion.moving = false;
        motion.facing = 1;
        motion.pauseUntil = 0;
        pendingRooms.delete(item.key);
      } else if (
        previous &&
        (previous.x !== item.x || previous.y !== item.y || previous.zoneId !== item.zone.id)
      ) {
        // placeAgents moved the agent to another room/slot: walk there instead
        // of teleporting, then wander inside the new room's walkArea.
        const otherMotions = Array.from(motions.values()).filter((entry) => entry !== motion);
        const target = resolveWalkablePoint(item.zone, item.x, item.y, otherMotions);
        pendingRooms.set(item.key, target);
      }
      snapshots.set(item.key, { x: item.x, y: item.y, zoneId: item.zone.id });
    }
  }, [placed]);

  // Background is redrawn only when the palette, time of day or canvas size changes.
  const paintBackground = useCallback(
    (pixelWidth: number, pixelHeight: number) => {
      const offscreen = backgroundRef.current ?? document.createElement("canvas");
      if (offscreen.width !== pixelWidth || offscreen.height !== pixelHeight) {
        offscreen.width = pixelWidth;
        offscreen.height = pixelHeight;
      }
      const context = offscreen.getContext("2d");
      if (!context) return null;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, pixelWidth, pixelHeight);
      const scale = pixelWidth / SCENE_WIDTH;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      drawBackground(context, palette, timeOfDayRef.current, zoneLabels, art);
      backgroundRef.current = offscreen;
      return offscreen;
    },
    [palette, zoneLabels, art],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const reducedMotion = prefersReducedMotion();
    let disposed = false;

    const resize = () => {
      const width = Math.max(320, Math.round(container.clientWidth));
      const scale = Math.min(MAX_DPR, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round((width * (SCENE_HEIGHT / SCENE_WIDTH)) * scale);
      paintBackground(canvas.width, canvas.height);
      drawFrame(performance.now());
    };

    const drawFrame = (time: number) => {
      const context = canvas.getContext("2d");
      if (!context || canvas.width === 0) return;
      const background = backgroundRef.current ?? paintBackground(canvas.width, canvas.height);
      const scale = canvas.width / SCENE_WIDTH;

      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      if (background) context.drawImage(background, 0, 0);

      context.setTransform(scale, 0, 0, scale, 0, 0);
      drawAmbient(context, palette, { time, timeOfDay: timeOfDayRef.current }, art);

      const motions = motionsRef.current;
      const pendingRooms = pendingRoomsRef.current;

      if (!reducedMotion) {
        const previousTime = lastFrameTimeRef.current;
        lastFrameTimeRef.current = time;
        const dt = previousTime === null ? 0 : Math.min(Math.max(time - previousTime, 0), 100);
        const allMotions = Array.from(motions.values());

        for (const item of placedRef.current) {
          const motion = motions.get(item.key);
          if (!motion) continue;
          const pending = pendingRooms.get(item.key);
          if (pending) {
            const dx = pending.x - motion.x;
            const dy = pending.y - motion.y;
            const distance = Math.hypot(dx, dy);
            if (distance <= 0.5) {
              motion.x = pending.x;
              motion.y = pending.y;
              motion.targetX = motion.x;
              motion.targetY = motion.y;
              motion.moving = false;
              motion.pauseUntil = time;
              pendingRooms.delete(item.key);
            } else {
              if (Math.abs(dx) > 0.01) motion.facing = dx < 0 ? -1 : 1;
              motion.moving = true;
              if (dt > 0) {
                const speed = motionSpeed(item.status, motion.seed);
                const stepDistance = Math.min(distance, (speed * dt) / 1000);
                motion.x += (dx / distance) * stepDistance;
                motion.y += (dy / distance) * stepDistance;
              }
            }
          } else {
            stepMotion(motion, item.zone, allMotions, item.status, dt, time);
          }
        }
      } else {
        lastFrameTimeRef.current = null;
      }

      const items = [...placedRef.current].sort((a, b) => {
        const ay = reducedMotion ? a.y : (motions.get(a.key)?.y ?? a.y);
        const by = reducedMotion ? b.y : (motions.get(b.key)?.y ?? b.y);
        return ay - by;
      });

      for (const item of items) {
        const motion = reducedMotion ? null : motions.get(item.key);
        const x = reducedMotion ? item.x : (motion?.x ?? item.x);
        const y = reducedMotion ? item.y : (motion?.y ?? item.y);
        drawAgent(
          context,
          { ...item, x, y },
          palette,
          timeOfDayRef.current,
          {
            selectedKey: selectedRef.current,
            hoveredKey: hoveredKeyRef.current,
            showLabels: showLabelsRef.current,
            labelsOnlyForFocused: labelsOnlyForFocusedRef.current,
            moving: motion?.moving ?? false,
            facing: motion?.facing ?? 1,
          },
          time,
          art,
        );
      }
    };

    const loop = (time: number) => {
      if (disposed) return;
      drawFrame(time);
      rafRef.current = requestAnimationFrame(loop);
    };

    resize();

    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => resize()) : null;
    observer?.observe(container);

    if (reducedMotion) {
      // Static rendering: only repaint when state changes (handled by the effects below).
      drawFrame(0);
    } else {
      rafRef.current = requestAnimationFrame(loop);
    }

    return () => {
      disposed = true;
      observer?.disconnect();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [art, palette, paintBackground]);

  // Repaint a static frame when data or toggles change (also covers reduced motion).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    paintBackground(canvas.width, canvas.height);
    const context = canvas.getContext("2d");
    if (!context) return;
    const background = backgroundRef.current;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (background) context.drawImage(background, 0, 0);
    const scale = canvas.width / SCENE_WIDTH;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    const reduced = prefersReducedMotion();
    const motions = motionsRef.current;
    const items = [...placedRef.current].sort((a, b) => {
      const ay = reduced ? a.y : (motions.get(a.key)?.y ?? a.y);
      const by = reduced ? b.y : (motions.get(b.key)?.y ?? b.y);
      return ay - by;
    });
    for (const item of items) {
      const motion = reduced ? null : motions.get(item.key);
      const x = reduced ? item.x : (motion?.x ?? item.x);
      const y = reduced ? item.y : (motion?.y ?? item.y);
      drawAgent(
        context,
        { ...item, x, y },
        palette,
        timeOfDay,
        {
          selectedKey,
          hoveredKey: hoveredKeyRef.current,
          showLabels,
          labelsOnlyForFocused,
          moving: motion?.moving ?? false,
          facing: motion?.facing ?? 1,
        },
        performance.now(),
        art,
      );
    }
  }, [art, placed, selectedKey, showLabels, timeOfDay, palette, paintBackground, labelsOnlyForFocused]);

  const worldFromEvent = useCallback(
    (event: ReactMouseEvent<HTMLCanvasElement> | ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * SCENE_WIDTH;
    const y = ((event.clientY - rect.top) / rect.height) * SCENE_HEIGHT;
    return { x, y };
  }, []);

  const pickAt = useCallback((point: { x: number; y: number }): PlacedAgent | null => {
    const motions = motionsRef.current;
    const candidates = [...placedRef.current].reverse();
    for (const item of candidates) {
      const motion = motions.get(item.key);
      const x = motion?.x ?? item.x;
      const y = motion?.y ?? item.y;
      const box = agentBounds({ ...item, x, y });
      if (point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h) {
        return item;
      }
    }
    return null;
  }, []);

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLCanvasElement>) => {
      const point = worldFromEvent(event);
      if (!point) return;
      const hit = pickAt(point);
      hoveredKeyRef.current = hit?.key ?? null;
      const canvas = canvasRef.current;
      if (canvas) canvas.style.cursor = hit ? "pointer" : "default";
    },
    [pickAt, worldFromEvent],
  );

  const onClick = useCallback(
    (event: ReactMouseEvent<HTMLCanvasElement>) => {
      const point = worldFromEvent(event);
      if (!point) return;
      const hit = pickAt(point);
      select(hit?.agent ?? null);
    },
    [pickAt, select, worldFromEvent],
  );

  const onKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLCanvasElement>) => {
      if (placed.length === 0) return;
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      const currentIndex = placed.findIndex((item) => item.key === selectedKey);
      const delta = event.key === "ArrowRight" ? 1 : -1;
      const nextIndex = currentIndex === -1 ? 0 : (currentIndex + delta + placed.length) % placed.length;
      select(placed[nextIndex].agent);
    },
    [placed, select, selectedKey],
  );

  const href = selectedAgent ? getAgentHref?.(selectedAgent) : undefined;

  return (
    <div className={`flex flex-col gap-3 ${className ?? ""}`}>
      <MetricsBar metrics={metrics} labels={labels} loading={loading} />

      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={labels.roster}>
        {([
          { id: "active" as FilterScope, label: labels.filterActive },
          { id: "all" as FilterScope, label: labels.filterAll },
          { id: "inactive" as FilterScope, label: labels.filterInactive },
        ]).map((option) => {
          const active = scope === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => setScope(option.id)}
              aria-pressed={active}
              data-filter-scope={option.id}
              className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] ${
                active
                  ? "border-[var(--accent)]/40 bg-[var(--accent)]/14 text-[var(--accent)]"
                  : "border-[var(--border)] bg-[var(--card)]/70 text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              {option.label}
            </button>
          );
        })}
        <span aria-hidden="true" className="mx-1 h-4 w-px bg-[var(--border)]" />
        {FILTER_STATUSES.map((status) => {
          const active = statusFilter.includes(status);
          return (
            <button
              key={status}
              type="button"
              onClick={() => toggleStatusFilter(status)}
              aria-pressed={active}
              data-filter-status={status}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] ${
                active
                  ? "border-[var(--accent)]/40 bg-[var(--accent)]/14 text-[var(--accent)]"
                  : "border-[var(--border)] bg-[var(--card)]/70 text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full"
                style={{ background: palette.status[status] }}
              />
              {labels[statusLabelKey[status]]}
            </button>
          );
        })}
        <span className="ml-auto text-[11px] tabular-nums text-[var(--text-muted)]">
          {labels.showingCaption.replace("{shown}", String(placed.length)).replace("{total}", String(agents.length))}
        </span>
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div
          ref={containerRef}
          className="relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)]"
        >
          <canvas
            ref={canvasRef}
            tabIndex={0}
            role="img"
            aria-label={labels.sceneLabel}
            onPointerMove={onPointerMove}
            onPointerLeave={() => {
              hoveredKeyRef.current = null;
            }}
            onClick={onClick}
            onKeyDown={onKeyDown}
            className="block w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)]"
            style={{ aspectRatio: `${SCENE_WIDTH} / ${SCENE_HEIGHT}` }}
          />

          <div className="absolute right-2 top-2 flex gap-1">
            <button
              type="button"
              onClick={() => setTimeOfDay((value) => (value === "night" ? "day" : "night"))}
              aria-label={timeOfDay === "night" ? labels.day : labels.night}
              className="rounded-md border border-[var(--border)] bg-[var(--card)]/85 px-2 py-1 text-[11px] text-[var(--text)] backdrop-blur hover:border-[var(--accent)]/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
            >
              {timeOfDay === "night" ? `☀ ${labels.day}` : `☾ ${labels.night}`}
            </button>
            <button
              type="button"
              onClick={() => setShowLabels((value) => !value)}
              aria-pressed={showLabels}
              aria-label={labels.labelToggle}
              className={`rounded-md border px-2 py-1 text-[11px] backdrop-blur focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] ${
                showLabels
                  ? "border-[var(--accent)]/40 bg-[var(--accent)]/14 text-[var(--accent)]"
                  : "border-[var(--border)] bg-[var(--card)]/85 text-[var(--text-muted)]"
              }`}
            >
              🏷
            </button>
          </div>

          {agents.length === 0 ? (
            <div className="absolute inset-0 flex items-center justify-center bg-[var(--bg)]/55 p-4 text-center text-xs text-[var(--text-muted)]">
              {labels.noAgents}
            </div>
          ) : placed.length === 0 ? (
            <div className="absolute inset-x-0 bottom-2 flex justify-center p-2">
              <span className="rounded-md border border-[var(--border)] bg-[var(--card)]/90 px-3 py-1.5 text-[11px] text-[var(--text-muted)]">
                {labels.noMatches}
              </span>
            </div>
          ) : null}
        </div>

        <aside className="flex min-h-0 flex-col gap-3">
          <AgentDetailPanel agent={selectedAgent} labels={labels} href={href} />

          <section
            className="rounded-xl border border-[var(--border)] bg-[var(--card)]/60 p-2"
            aria-label={labels.roster}
          >
            <div className="flex items-center justify-between px-1 pb-1">
              <span className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                {labels.roster}
              </span>
              <span className="text-[11px] tabular-nums text-[var(--text-muted)]">
                {placed.length}/{agents.length}
              </span>
            </div>
            <ul className="max-h-[320px] space-y-0.5 overflow-y-auto pr-1">
              {placed.map((item) => {
                const active = selectedKey === item.key;
                const color = palette.status[item.status];
                return (
                  <li key={item.key}>
                    <button
                      type="button"
                      onClick={() => select(item.agent)}
                      aria-current={active ? "true" : undefined}
                      className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] ${
                        active
                          ? "bg-[var(--accent)]/14 text-[var(--accent)]"
                          : "text-[var(--text)] hover:bg-[var(--bg)]"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 flex-none rounded-full"
                        style={{ background: color }}
                      />
                      <span aria-hidden="true">{item.agent.emoji || "🤖"}</span>
                      <span className="min-w-0 flex-1 truncate" title={item.agent.name}>
                        {item.agent.name}
                      </span>
                      <span className="flex-none text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                        {labels[statusLabelKey[item.status]]}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="px-1 pt-1 text-[10px] text-[var(--text-muted)]">{labels.selectAgentHint}</p>
          </section>
        </aside>
      </div>
    </div>
  );
}

export default ChispaHome;
