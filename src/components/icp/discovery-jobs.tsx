"use client";

import { CronPanel } from "@/components/icp/cron-panel";
import { ManualJobPanel } from "@/components/icp/manual-job-panel";
import { CalendarClock, Play } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { providerLabel } from "@/services/discovery/discovery-service";
import { useJobStore } from "@/store/job-store";

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

/** "Get ICP profiles": run a discovery job on demand or on a simulated schedule. */
export function DiscoveryJobs() {
  return (
    <div className="space-y-3">
      <section className="bento-tile @container min-w-0">
        <div className="border-b border-zinc-200 px-4 py-3">
          <h2 className="text-base font-semibold text-zinc-900">
            Find new leads
          </h2>
          <p className="text-sm text-zinc-500">
            Choose who to look for and where to look. New leads always wait for
            your review before anything happens.
          </p>
        </div>
        <div className="bg-zinc-100/70 p-4">
          <Tabs defaultValue="manual" className="space-y-4">
            <TabsList className="grid h-auto w-full grid-cols-1 gap-3 border-0 bg-transparent p-0 @xl:grid-cols-2">
              <ModeTab
                value="manual"
                icon={<Play className="h-5 w-5" />}
                title="Manual job"
                text="Find leads right now, one time, with a single click."
              />
              <ModeTab
                value="cron"
                icon={<CalendarClock className="h-5 w-5" />}
                title="Cron job"
                text="Find leads automatically on a schedule, like every Monday at 9am."
              />
            </TabsList>
            <TabsContent value="manual" className="mt-0">
              <ManualJobPanel />
            </TabsContent>
            <TabsContent value="cron" className="mt-0">
              <CronPanel />
            </TabsContent>
          </Tabs>
        </div>
      </section>

      <RunHistory />
    </div>
  );
}

/** Large, clearly labelled mode switch so the two ways of running a job are obvious. */
function ModeTab({
  value,
  icon,
  title,
  text,
}: {
  value: string;
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <TabsTrigger
      value={value}
      className="group flex h-auto items-center gap-3 whitespace-normal rounded-xl border-2 border-zinc-300 bg-white p-4 text-left shadow-sm hover:border-teal-400 data-[state=active]:border-teal-600 data-[state=active]:bg-teal-50 data-[state=active]:shadow-md"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-600 group-data-[state=active]:bg-teal-700 group-data-[state=active]:text-white">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-base font-semibold text-zinc-900">
          {title}
        </span>
        <span className="block text-sm font-normal text-zinc-500">{text}</span>
      </span>
    </TabsTrigger>
  );
}

function RunHistory() {
  const runs = useJobStore((s) => s.runs);
  return (
    <section className="bento-tile min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-zinc-200 px-4 py-3">
        <div>
          <h2 className="text-base font-semibold text-zinc-900">Run history</h2>
          <p className="text-sm text-zinc-500">
            Manual and scheduled runs. The last 50 are kept.
          </p>
        </div>
        <span className="text-xs text-zinc-400 tabular-nums">
          {runs.length} runs
        </span>
      </div>
      <div className="scrollbar-thin max-h-[340px] overflow-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="sticky top-0 z-10 border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-3 py-2.5 font-medium">Type</th>
              <th className="px-3 py-2.5 font-medium">ICP</th>
              <th className="px-3 py-2.5 font-medium">Providers</th>
              <th className="px-3 py-2.5 font-medium">Started</th>
              <th className="px-3 py-2.5 text-right font-medium">Found</th>
              <th className="px-3 py-2.5 text-right font-medium">Already had</th>
              <th className="px-3 py-2.5 text-right font-medium">Added</th>
              <th className="px-3 py-2.5 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {runs.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-8 text-center text-sm text-zinc-500"
                >
                  No runs yet. Run a manual job or a schedule to see results
                  here.
                </td>
              </tr>
            ) : (
              runs.map((r) => (
                <tr
                  key={r.id}
                  className="border-b border-zinc-100 last:border-0"
                >
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <span
                      className={cn(
                        "rounded-md border px-2 py-0.5 text-xs font-medium",
                        r.type === "manual"
                          ? "border-sky-200 bg-sky-50 text-sky-700"
                          : "border-violet-200 bg-violet-50 text-violet-700",
                      )}
                    >
                      {r.type === "manual" ? "Manual" : "Cron"}
                    </span>
                    {r.scheduleName && (
                      <div
                        className="mt-0.5 max-w-[140px] truncate text-xs text-zinc-400"
                        title={r.scheduleName}
                      >
                        {r.scheduleName}
                      </div>
                    )}
                  </td>
                  <td className="max-w-[170px] px-3 py-2.5">
                    <div className="truncate" title={r.icpName}>
                      {r.icpName}
                    </div>
                  </td>
                  <td className="max-w-[200px] px-3 py-2.5 text-zinc-600">
                    <div
                      className="truncate"
                      title={r.providers.map(providerLabel).join(", ")}
                    >
                      {r.providers.map(providerLabel).join(", ")}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-zinc-600">
                    {fmt(r.startedAt)}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {r.found}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {r.duplicates}
                  </td>
                  <td className="px-3 py-2.5 text-right font-medium tabular-nums text-teal-700">
                    {r.added}
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={cn(
                        "rounded-md border px-2 py-0.5 text-xs font-medium capitalize",
                        r.status === "completed"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : r.status === "failed"
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : "border-sky-200 bg-sky-50 text-sky-700",
                      )}
                    >
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
