"use client";

import { useEffect } from "react";
import { AppSidebar } from "./app-sidebar";
import { useLeadStore } from "@/store/lead-store";

export function AppShell({ children }: { children: React.ReactNode }) {
  const setHydrated = useLeadStore((s) => s.setHydrated);
  const hydrated = useLeadStore((s) => s.hydrated);

  useEffect(() => {
    setHydrated(true);
  }, [setHydrated]);

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--background)]">
      <AppSidebar />
      <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Always render children so Instant Navigation can validate segments */}
        <div className={hydrated ? "h-full" : "pointer-events-none h-full opacity-60"}>
          {children}
        </div>
        {!hydrated && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[var(--background)]/40 text-sm text-zinc-500">
            Loading workspace…
          </div>
        )}
      </main>
    </div>
  );
}
