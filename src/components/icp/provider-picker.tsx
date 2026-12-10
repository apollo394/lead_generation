"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { DISCOVERY_PROVIDERS } from "@/services/discovery/discovery-service";
import type { DiscoveryProvider } from "@/types";

/** Multi-select of discovery providers rendered as toggle chips. */
export function ProviderPicker({
  value,
  onChange,
}: {
  value: DiscoveryProvider[];
  onChange: (next: DiscoveryProvider[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Providers">
      {DISCOVERY_PROVIDERS.map((p) => {
        const on = value.includes(p.id);
        return (
          <button
            key={p.id}
            type="button"
            aria-pressed={on}
            onClick={() =>
              onChange(on ? value.filter((v) => v !== p.id) : [...value, p.id])
            }
            className={cn(
              "inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1.5 text-sm transition-colors",
              on
                ? "border-teal-700 bg-teal-700 text-white"
                : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300",
            )}
          >
            {on && <Check className="h-3 w-3" />}
            {p.label}
          </button>
        );
      })}
    </div>
  );
}
