import type { ComponentType } from "react";
import type { VisualizerAgent, VisualizerMetrics } from "./types";

export type VisualizerSlug = "pixel-office" | "chispa-home";

/** Props shared by every embeddable visualizer component. */
export interface VisualizerComponentProps {
  agents: VisualizerAgent[];
  metrics: VisualizerMetrics;
  onSelectAgent?: (agent: VisualizerAgent | null) => void;
}

export interface VisualizerDefinition {
  slug: VisualizerSlug;
  name: string;
  href: string;
  icon: string;
  /** i18n key for the sidebar label. */
  labelKey: string;
  /** i18n key for the switcher description. */
  descriptionKey: string;
  /**
   * Lazy component loader so a visualizer can be embedded (or mounted in a
   * route) without pulling its code into unrelated bundles.
   * Undefined when the visualizer is only reachable through its own route.
   */
  loadComponent?: () => Promise<{ default: ComponentType<VisualizerComponentProps> }>;
}

export const VISUALIZERS: readonly VisualizerDefinition[] = [
  {
    slug: "pixel-office",
    name: "Pixel Office",
    href: "/pixel-office",
    icon: "🏢",
    labelKey: "nav.pixelOffice",
    descriptionKey: "visualizers.pixelOffice.desc",
  },
  {
    slug: "chispa-home",
    name: "ChispaHome",
    href: "/chispa-home",
    icon: "🏡",
    labelKey: "nav.chispaHome",
    descriptionKey: "visualizers.chispaHome.desc",
    loadComponent: () => import("@/components/visualizers/chispahome"),
  },
];

export const DEFAULT_VISUALIZER: VisualizerSlug = "pixel-office";

export function getVisualizer(slug: string | null | undefined): VisualizerDefinition | undefined {
  return VISUALIZERS.find((item) => item.slug === slug);
}

/** Resolves the switcher entry matching the current pathname. */
export function visualizerForPath(pathname: string | null | undefined): VisualizerDefinition | undefined {
  if (!pathname) return undefined;
  return VISUALIZERS.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
}
