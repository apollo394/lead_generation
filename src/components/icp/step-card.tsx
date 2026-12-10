import { cn } from "@/lib/utils";

/** A numbered card used to group related settings, matching the ICP filter sections above. */
export function StepCard({
  step,
  title,
  hint,
  children,
  className,
}: {
  step: number;
  title: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "min-w-0 overflow-hidden rounded-xl border border-zinc-300 bg-white shadow-sm",
        className,
      )}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2 border-b border-teal-100 bg-teal-50 px-4 py-2.5">
        <span
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold tabular-nums text-white"
          aria-hidden
        >
          {step}
        </span>
        <h3 className="min-w-0 truncate text-sm font-bold uppercase tracking-[0.08em] text-zinc-900">
          {title}
        </h3>
        {hint && <span className="ml-auto text-sm text-zinc-500">{hint}</span>}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}
