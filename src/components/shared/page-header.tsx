import { cn } from "@/lib/utils";

/**
 * Standard page header: large teal title, description beside it, thin rule underneath
 * and an optional right-aligned count pill / actions.
 */
export function PageHeader({
  title,
  description,
  aside,
  className,
}: {
  title: string;
  description: string;
  aside?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-zinc-200 px-1 pb-4 pt-1",
        className
      )}
    >
      <div className="min-w-0 flex-[1_1_16rem]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <h1 className="text-3xl font-semibold tracking-tight text-teal-700 sm:text-4xl">
            {title}
          </h1>
          <p className="min-w-[min(100%,220px)] max-w-2xl flex-1 text-base leading-snug text-zinc-500">
            {description}
          </p>
        </div>
      </div>
      {aside && <div className="flex min-w-0 shrink-0 items-center gap-2 self-center">{aside}</div>}
    </header>
  );
}

export function CountPill({ children }: { children: React.ReactNode }) {
  return (
    <div className="whitespace-nowrap rounded-lg bg-zinc-50 px-3 py-1.5 text-sm text-zinc-600">
      {children}
    </div>
  );
}
