"use client";

import { useEffect, useState, useCallback } from "react";
import { useI18n } from "@/lib/i18n";

interface HealthResult {
  ok: boolean;
  error?: string;
  data?: any;
  webUrl?: string;
  n8nVersion?: string;
  user?: string;
}

interface N8nStatusProps {
  compact?: boolean;
  className?: string;
  hideIconOnMobile?: boolean;
}

export function N8nStatus({ compact = false, className = "", hideIconOnMobile = false }: N8nStatusProps) {
  const { t } = useI18n();
  const [health, setHealth] = useState<HealthResult | null>(null);
  const [showError, setShowError] = useState(false);
  const [showVersionTip, setShowVersionTip] = useState(false);

  const check = useCallback(() => {
    fetch("/api/gateway-health")
      .then((r) => r.json())
      .then((d) => setHealth(d))
      .catch(() => setHealth({ ok: false, error: t("gateway.fetchError") }));
  }, [t]);

  useEffect(() => {
    check();
    const timer = setInterval(check, 10000);
    return () => clearInterval(timer);
  }, [check]);

  const versionTitle = health?.n8nVersion
    ? `n8n ${health.n8nVersion}`
    : "n8n";

  return (
    <div className={`relative inline-flex items-center gap-1.5 ${className}`.trim()}>
      <a
        href={health?.ok && health.webUrl ? health.webUrl : undefined}
        target="_blank"
        rel="noopener noreferrer"
        title={versionTitle}
        onMouseEnter={() => setShowVersionTip(true)}
        onMouseLeave={() => setShowVersionTip(false)}
        onFocus={() => setShowVersionTip(true)}
        onBlur={() => setShowVersionTip(false)}
        className={`inline-flex items-center rounded-full font-medium border hover:bg-[var(--accent)]/30 transition-colors cursor-pointer ${
          compact ? "px-2 py-1 text-[10px]" : "px-2 py-0.5 text-xs"
        } ${
          health?.ok
            ? "bg-[var(--accent)]/25 text-[var(--accent)] border-[var(--accent)]/45 animate-pulse"
            : "bg-[var(--accent)]/15 text-[var(--text-muted)] border-[var(--border)]"
        }`}
      >
        {compact ? "N8N" : hideIconOnMobile ? (
          <>
            <span className="md:hidden">n8n</span>
            <span className="hidden md:inline">⚡ n8n</span>
          </>
        ) : "⚡ n8n"}
        <span className="opacity-50 text-[10px]">↗</span>
      </a>
      {showVersionTip && (
        <div className="absolute top-full left-0 mt-1 z-50 px-2 py-1 rounded-md bg-black/80 border border-white/10 text-white text-[10px] whitespace-nowrap shadow-lg pointer-events-none">
          {versionTitle}{health?.user ? ` · ${health.user}` : ""}
        </div>
      )}
      {!health ? (
        <span className={compact ? "text-[10px] text-[var(--text-muted)]" : "text-xs text-[var(--text-muted)]"}>--</span>
      ) : health.ok ? (
        <span className={compact ? "text-green-400 text-xs cursor-help" : "text-green-400 text-sm cursor-help"} title={t("gateway.healthy")}>✅</span>
      ) : (
        <span
          className={compact ? "text-red-400 text-xs cursor-pointer" : "text-red-400 text-sm cursor-pointer"}
          title={health.error || t("gateway.unhealthy")}
          onClick={() => setShowError((v) => !v)}
        >❌</span>
      )}
      {showError && health && !health.ok && health.error && (
        <div className="absolute top-full left-0 mt-1 z-50 px-3 py-2 rounded-lg bg-red-500/15 border border-red-500/30 text-red-300 text-xs max-w-64 whitespace-pre-wrap shadow-lg">
          {health.error}
        </div>
      )}
    </div>
  );
}
