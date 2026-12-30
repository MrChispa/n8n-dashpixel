"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { emptySnapshot, type VisualizerDataSource, type VisualizerSnapshot } from "./types";

export interface UseVisualizerDataOptions {
  /** Polling interval in ms. Use 0 to fetch once and stop. */
  intervalMs?: number;
  /** Snapshot used before the first load resolves. */
  initialSnapshot?: VisualizerSnapshot | null;
}

export interface UseVisualizerDataResult {
  snapshot: VisualizerSnapshot;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

/**
 * Shared data hook: drives any `VisualizerDataSource` and exposes a normalized
 * snapshot. This is the only place a visualizer route touches the data layer.
 */
export function useVisualizerData(
  source: VisualizerDataSource,
  options: UseVisualizerDataOptions = {},
): UseVisualizerDataResult {
  const { intervalMs = 15000, initialSnapshot = null } = options;
  const [snapshot, setSnapshot] = useState<VisualizerSnapshot>(
    initialSnapshot ?? emptySnapshot(source.id),
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const inFlight = useRef(false);

  const refresh = useCallback(() => setTick((value) => value + 1), []);

  useEffect(() => {
    let disposed = false;
    const controller = new AbortController();

    const load = async () => {
      if (inFlight.current) return;
      inFlight.current = true;
      try {
        const next = await source.load({ signal: controller.signal });
        if (disposed) return;
        setSnapshot(next);
        setError(next.error ?? null);
      } catch (cause) {
        if (disposed) return;
        setError(cause instanceof Error ? cause.message : "Failed to load visualizer data");
      } finally {
        inFlight.current = false;
        if (!disposed) setLoading(false);
      }
    };

    void load();
    const timer = intervalMs > 0 ? setInterval(() => void load(), intervalMs) : null;

    return () => {
      disposed = true;
      controller.abort();
      if (timer) clearInterval(timer);
    };
  }, [source, intervalMs, tick]);

  return { snapshot, loading, error, refresh };
}
