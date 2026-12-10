"use client";

import { useContactStore } from "@/store/contact-store";
import { useIcpStore } from "@/store/icp-store";
import { useJobStore } from "@/store/job-store";
import { useLeadStore } from "@/store/lead-store";
import { useSettingsStore } from "@/store/settings-store";

/** Restore every persisted domain store to its seeded demo state. */
export function resetAllDemoData() {
  useLeadStore.getState().resetLeads();
  useIcpStore.getState().resetIcp();
  useJobStore.getState().resetJobs();
  useContactStore.getState().resetContacts();
  useSettingsStore.getState().resetSettings();
}
