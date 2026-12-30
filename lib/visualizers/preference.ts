import { DEFAULT_VISUALIZER, getVisualizer, type VisualizerSlug } from "./registry";

export const VISUALIZER_PREFERENCE_KEY = "visualizer-mode";
/** Same-tab notification so mounted switchers stay in sync. */
export const VISUALIZER_PREFERENCE_EVENT = "visualizer-mode-change";

export function readVisualizerPreference(): VisualizerSlug | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = window.localStorage.getItem(VISUALIZER_PREFERENCE_KEY);
    return getVisualizer(stored)?.slug ?? null;
  } catch {
    return null;
  }
}

export function writeVisualizerPreference(slug: VisualizerSlug): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(VISUALIZER_PREFERENCE_KEY, slug);
    window.dispatchEvent(new CustomEvent(VISUALIZER_PREFERENCE_EVENT, { detail: slug }));
  } catch {
    /* storage unavailable (private mode): preference is simply not persisted */
  }
}

export function preferredVisualizer(): VisualizerSlug {
  return readVisualizerPreference() ?? DEFAULT_VISUALIZER;
}
