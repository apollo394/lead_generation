"use client";

import { useEffect } from "react";
import { runSchedule, runSummary } from "@/services/discovery/run-job";
import { useContactStore } from "@/store/contact-store";
import { useIcpStore } from "@/store/icp-store";
import { useJobStore } from "@/store/job-store";
import { useLeadStore } from "@/store/lead-store";
import { useToastStore } from "@/store/toast-store";

let bootstrapped = false;

/**
 * Runs once per page load after the persisted stores are hydrated:
 *  - guarantees every lead already in outreach has a confirmed primary contact
 *  - simulated cron catch-up: a schedule whose `nextRun` has passed runs exactly once
 *    (there is no background scheduler in this POC)
 */
export function AppBootstrap() {
  useEffect(() => {
    if (bootstrapped) return;
    bootstrapped = true;

    const icp = useIcpStore.getState().profiles.find(
      (p) => p.id === useIcpStore.getState().activeIcpId
    );
    const icpTitles = (icp?.sections ?? [])
      .flatMap((s) => s.filters)
      .filter((f) => f.catalogKey === "job_title" && Array.isArray(f.selected))
      .flatMap((f) => f.selected as string[]);
    useContactStore
      .getState()
      .ensurePrimaryForOutreach(useLeadStore.getState().leads, icpTitles);

    const now = Date.now();
    const due = useJobStore
      .getState()
      .schedules.filter((s) => s.enabled && s.nextRun && new Date(s.nextRun).getTime() <= now);
    if (due.length === 0) return;

    (async () => {
      for (const schedule of due) {
        const run = await runSchedule(schedule);
        useToastStore.getState().push({
          title: `Scheduled job “${schedule.name}” caught up`,
          description: `${runSummary(run)}. Simulated catch-up on app load.`,
          href: "/verification",
          hrefLabel: "Review in Verification",
        });
      }
    })();
  }, []);

  return null;
}
