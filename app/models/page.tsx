"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function ModelsRedirect() {
  const router = useRouter();
  useEffect(() => { router.replace("/credentials"); }, [router]);
  return <div className="min-h-screen flex items-center justify-center"><p className="text-[var(--text-muted)]">Redirecting...</p></div>;
}
