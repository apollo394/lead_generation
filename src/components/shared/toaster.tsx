"use client";

import Link from "next/link";
import { CheckCircle2, Info, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToastStore } from "@/store/toast-store";

const tones = {
  success: { icon: CheckCircle2, className: "text-teal-700" },
  info: { icon: Info, className: "text-sky-600" },
  warning: { icon: TriangleAlert, className: "text-amber-600" },
};

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);
  if (toasts.length === 0) return null;
  return (
    <div
      className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2"
      role="status"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const tone = tones[t.tone ?? "success"];
        const Icon = tone.icon;
        return (
          <div
            key={t.id}
            className="bento-tile pointer-events-auto flex min-w-0 items-start gap-3 p-3 shadow-lg"
          >
            <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", tone.className)} />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium text-zinc-900">{t.title}</div>
              {t.description && <div className="text-xs text-zinc-500">{t.description}</div>}
              {t.href && (
                <Link
                  href={t.href}
                  onClick={() => dismiss(t.id)}
                  className="mt-1 inline-block text-xs font-medium text-teal-700 hover:underline"
                >
                  {t.hrefLabel ?? "Open"}
                </Link>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="cursor-pointer rounded p-0.5 text-zinc-400 hover:text-zinc-700"
              aria-label="Dismiss"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
