"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function SessionsRedirect() {
  const router = useRouter();
  useEffect(() => { router.replace("/executions"); }, [router]);
  return <div className="min-h-screen flex items-center justify-center"><p className="text-[var(--text-muted)]">Redirecting...</p></div>;
}
