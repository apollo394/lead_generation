import type { CronSchedule, DiscoveryJobRun, DiscoveryProvider, DiscoveryRunType } from "@/types";
import { uid } from "@/lib/utils";
import { DiscoveryService } from "@/services/discovery/discovery-service";
import { useIcpStore } from "@/store/icp-store";
import { useJobStore } from "@/store/job-store";
import { useLeadStore } from "@/store/lead-store";

export interface RunDiscoveryArgs {
  type: DiscoveryRunType;
  icpId: string;
  providers: DiscoveryProvider[];
  max: number;
  dedupe: boolean;
  schedule?: Pick<CronSchedule, "id" | "name">;
  onProgress?: (percent: number, label: string) => void;
}

/**
 * Orchestrates one discovery run: calls the (mock) DiscoveryService, adds the candidates to the
 * lead store as `pending_verification`, and logs the run. This is the only path that creates
 * discovered leads, so every discovered lead lands in the human verification queue.
 */
export async function runDiscovery(args: RunDiscoveryArgs): Promise<DiscoveryJobRun> {
  const icp = useIcpStore.getState().profiles.find((p) => p.id === args.icpId);
  const startedAt = new Date().toISOString();
  const outcome = await DiscoveryService.run(icp, args.providers, args.max, {
    dedupe: args.dedupe,
    existing: useLeadStore.getState().leads,
    onProgress: args.onProgress,
  });

  useLeadStore.getState().addLeads(outcome.leads);

  const run: DiscoveryJobRun = {
    id: uid("run"),
    type: args.type,
    icpId: args.icpId,
    icpName: icp?.name ?? "Unknown ICP",
    providers: args.providers,
    scheduleId: args.schedule?.id,
    scheduleName: args.schedule?.name,
    startedAt,
    found: outcome.found,
    duplicates: outcome.duplicates,
    added: outcome.added,
    status: "completed",
  };
  useJobStore.getState().addRun(run);
  return run;
}

export function runSummary(run: Pick<DiscoveryJobRun, "found" | "duplicates" | "added">): string {
  return `${run.found} found, ${run.duplicates} duplicate${run.duplicates === 1 ? "" : "s"} skipped, ${run.added} sent to Verification`;
}

/** Execute one schedule now (used by "Run now" and by the on-load catch-up). */
export async function runSchedule(schedule: CronSchedule): Promise<DiscoveryJobRun> {
  const run = await runDiscovery({
    type: "cron",
    icpId: schedule.icpId,
    providers: schedule.providers,
    max: schedule.maxLeads,
    dedupe: schedule.dedupe,
    schedule: { id: schedule.id, name: schedule.name },
  });
  useJobStore.getState().markScheduleRan(schedule.id, runSummary(run));
  return run;
}
