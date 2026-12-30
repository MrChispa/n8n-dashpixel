"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n";
import {
  VISUALIZERS,
  visualizerForPath,
  type VisualizerDefinition,
} from "@/lib/visualizers/registry";
import {
  readVisualizerPreference,
  VISUALIZER_PREFERENCE_EVENT,
  writeVisualizerPreference,
} from "@/lib/visualizers/preference";

type SwitcherVariant = "sidebar" | "drawer" | "dock";

function useVisualizerPreference(activeSlug: string | undefined) {
  const [preferred, setPreferred] = useState<string | null>(null);

  useEffect(() => {
    setPreferred(readVisualizerPreference());
    const sync = () => setPreferred(readVisualizerPreference());
    window.addEventListener("storage", sync);
    window.addEventListener(VISUALIZER_PREFERENCE_EVENT, sync as EventListener);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(VISUALIZER_PREFERENCE_EVENT, sync as EventListener);
    };
  }, []);

  useEffect(() => {
    if (activeSlug) writeVisualizerPreference(activeSlug as VisualizerDefinition["slug"]);
  }, [activeSlug]);

  return preferred;
}

function SwitcherOption({
  item,
  active,
  preferred,
  onSelect,
  compact,
  label,
  description,
}: {
  item: VisualizerDefinition;
  active: boolean;
  preferred: boolean;
  onSelect: () => void;
  compact?: boolean;
  label: string;
  description: string;
}) {
  return (
    <Link
      href={item.href}
      onClick={onSelect}
      aria-current={active ? "page" : undefined}
      title={description}
      data-visualizer-option={item.slug}
      className={`flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] ${
        active
          ? "bg-[var(--accent)]/16 text-[var(--accent)] border border-[var(--accent)]/40"
          : "border border-transparent text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg)]"
      }`}
    >
      <span aria-hidden="true" className="text-sm leading-none">{item.icon}</span>
      <span className={compact ? "sr-only" : "truncate"}>{label}</span>
      {preferred && !active && (
        <span
          aria-hidden="true"
          className="ml-auto h-1.5 w-1.5 rounded-full bg-[var(--accent)]/60"
        />
      )}
    </Link>
  );
}

export function VisualizerSwitcher({
  variant = "sidebar",
  collapsed = false,
}: {
  variant?: SwitcherVariant;
  collapsed?: boolean;
}) {
  const pathname = usePathname();
  const { t } = useI18n();
  const active = visualizerForPath(pathname);
  const preferred = useVisualizerPreference(active?.slug);

  if (variant === "dock") {
    if (!active) return null;
    return (
      <nav
        aria-label={t("visualizers.switcher")}
        className="md:hidden fixed bottom-3 left-1/2 z-40 -translate-x-1/2 flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--card)]/95 p-1 shadow-lg backdrop-blur"
      >
        {VISUALIZERS.map((item) => (
          <SwitcherOption
            key={item.slug}
            item={item}
            active={active.slug === item.slug}
            preferred={preferred === item.slug}
            onSelect={() => writeVisualizerPreference(item.slug)}
            compact
            label={t(item.labelKey)}
            description={t(item.descriptionKey)}
          />
        ))}
      </nav>
    );
  }

  if (collapsed && variant === "sidebar") {
    return (
      <div className="flex flex-col items-center gap-1">
        {VISUALIZERS.map((item) => (
          <Link
            key={item.slug}
            href={item.href}
            onClick={() => writeVisualizerPreference(item.slug)}
            title={t(item.labelKey)}
            aria-label={t(item.labelKey)}
            aria-current={active?.slug === item.slug ? "page" : undefined}
            className={`flex h-9 w-9 items-center justify-center rounded-lg border text-base transition-colors ${
              active?.slug === item.slug
                ? "border-[var(--accent)]/40 bg-[var(--accent)]/14 text-[var(--accent)]"
                : "border-[var(--border)] bg-[var(--bg)]/80 text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            <span aria-hidden="true">{item.icon}</span>
          </Link>
        ))}
      </div>
    );
  }

  return (
    <section
      aria-label={t("visualizers.switcher")}
      className="rounded-xl border border-[var(--border)] bg-[var(--card)]/65 p-1.5"
    >
      <div className="px-2 pt-1 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
        {t("visualizers.switcher")}
      </div>
      <div className={variant === "drawer" ? "grid grid-cols-2 gap-1" : "grid grid-cols-1 gap-0.5"}>
        {VISUALIZERS.map((item) => (
          <SwitcherOption
            key={item.slug}
            item={item}
            active={active?.slug === item.slug}
            preferred={preferred === item.slug}
            onSelect={() => writeVisualizerPreference(item.slug)}
            label={t(item.labelKey)}
            description={t(item.descriptionKey)}
          />
        ))}
      </div>
    </section>
  );
}

/** Mobile bottom dock; rendered from the sidebar shell so every page keeps it. */
export function VisualizerSwitcherDock() {
  return <VisualizerSwitcher variant="dock" />;
}
