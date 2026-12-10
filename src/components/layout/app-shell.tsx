"use client";

import { AppSidebar } from "./app-sidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen gap-3 overflow-hidden bg-[var(--background)] p-3">
      <AppSidebar />
      <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="h-full min-h-0">{children}</div>
      </main>
    </div>
  );
}
