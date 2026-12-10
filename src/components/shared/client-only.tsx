"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** Defer interactive children until after hydration to avoid prerender time APIs. */
export function ClientOnly({
  children,
  fallback = null,
}: {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  // false on the server and during hydration, true afterwards (no effect + setState needed).
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  if (!mounted) return <>{fallback}</>;
  return <>{children}</>;
}
