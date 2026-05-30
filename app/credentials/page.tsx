"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";

interface CredentialItem {
  id: string;
  name: string;
  type: string;
  createdAt: string;
  updatedAt: string;
}

interface AiProvider {
  name: string;
  displayName: string;
  configured: number;
}

interface GroupedType {
  type: string;
  displayName: string;
  count: number;
  items: CredentialItem[];
}

interface CredentialsData {
  credentials: CredentialItem[];
  aiProviders: AiProvider[];
  byType: GroupedType[];
}

export default function CredentialsPage() {
  const { t } = useI18n();
  const [data, setData] = useState<CredentialsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/credentials")
      .then(r => r.json())
      .then(d => {
        if (d.error) setError(d.error);
        else setData(d);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><p className="text-[var(--text-muted)]">{t("common.loading")}</p></div>;
  }

  if (error) {
    return <div className="min-h-screen flex items-center justify-center"><p className="text-red-400">{t("common.loadError")}: {error}</p></div>;
  }

  const hasAiProviders = !!(data?.aiProviders?.length);

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <div className="flex flex-col gap-3 mb-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold">🔑 {t("credential.title")}</h1>
          <p className="text-[var(--text-muted)] text-sm mt-1">{t("credential.subtitle")}</p>
        </div>
        <Link href="/" className="px-4 py-2 rounded-lg bg-[var(--card)] border border-[var(--border)] text-sm hover:border-[var(--accent)] transition">{t("common.backHome")}</Link>
      </div>

      {hasAiProviders && (
        <div className="mb-8">
          <h2 className="text-sm font-semibold text-[var(--text)] mb-3">🤖 AI Providers</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {data!.aiProviders.map(provider => (
              <div key={provider.name} className={`p-4 rounded-xl border ${provider.configured > 0 ? 'border-emerald-500/30 bg-emerald-500/5' : 'glass'}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-sm text-[var(--text)]">{provider.displayName}</span>
                  {provider.configured > 0 ? (
                    <span className="text-xs text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">{provider.configured} {t("credential.configured")}</span>
                  ) : (
                    <span className="text-xs text-[var(--text-muted)]">{t("credential.notConfigured")}</span>
                  )}
                </div>
                <div className="text-xs text-[var(--text-muted)]">
                  <span className="opacity-70">{provider.configured > 0 ? '✅ Configured in n8n' : '❌ Not in use'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <h2 className="text-sm font-semibold text-[var(--text)] mb-3">{t("credential.title")}</h2>
        {data!.byType.length === 0 ? (
          <p className="text-[var(--text-muted)] text-sm">{t("common.noData")}</p>
        ) : (
          <div className="space-y-4">
            {data!.byType.map(group => (
              <div key={group.type} className="rounded-xl border border-[var(--border)] bg-[var(--card-glass)] backdrop-blur-[18px] overflow-hidden">
                <div className="px-4 py-3 border-b border-[var(--border)] bg-[var(--bg)] flex items-center justify-between">
                  <span className="text-sm font-medium text-[var(--text)]">{group.displayName}</span>
                  <span className="text-xs text-[var(--text-muted)]">{group.count}</span>
                </div>
                <div className="divide-y divide-[var(--border)]">
                  {group.items.map(cred => (
                    <div key={cred.id} className="px-4 py-3 flex items-center justify-between">
                      <div>
                        <span className="text-sm text-[var(--text)]">{cred.name}</span>
                        <span className="text-xs text-[var(--text-muted)] ml-2">({cred.type})</span>
                      </div>
                      <span className="text-[10px] text-[var(--text-muted)]">
                        {new Date(cred.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
