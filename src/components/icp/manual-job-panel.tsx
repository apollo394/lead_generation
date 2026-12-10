"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Loader2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectMenu } from "@/components/ui/select-menu";
import { Switch } from "@/components/ui/switch";
import { ProviderPicker } from "@/components/icp/provider-picker";
import { StepCard } from "@/components/icp/step-card";
import { runDiscovery, runSummary } from "@/services/discovery/run-job";
import { useIcpStore } from "@/store/icp-store";
import type { DiscoveryJobRun, DiscoveryProvider } from "@/types";

export function ManualJobPanel() {
  const profiles = useIcpStore((s) => s.profiles);
  const activeIcpId = useIcpStore((s) => s.activeIcpId);
  const [icpOverride, setIcpOverride] = useState<string | null>(null);
  const [providers, setProviders] = useState<DiscoveryProvider[]>([
    "apollo",
    "hunter",
  ]);
  const [max, setMax] = useState(12);
  const [dedupe, setDedupe] = useState(true);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ percent: 0, label: "" });
  const [result, setResult] = useState<DiscoveryJobRun | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Defaults to the profile that is active in the builder unless the user picks another one.
  const icpId = icpOverride ?? activeIcpId;
  const canRun = !running && providers.length > 0 && max >= 1 && Boolean(icpId);

  async function run() {
    setRunning(true);
    setResult(null);
    setError(null);
    setProgress({ percent: 4, label: "Starting discovery job…" });
    try {
      const run = await runDiscovery({
        type: "manual",
        icpId,
        providers,
        max,
        dedupe,
        onProgress: (percent, label) => setProgress({ percent, label }),
      });
      setResult(run);
    } catch {
      setError("The discovery run failed. Nothing was added.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="space-y-3">
      <StepCard step={1} title="Who to look for" hint="Pick an ICP and a limit">
        <div className="grid min-w-0 gap-4 @3xl:grid-cols-2">
          <Field label="ICP profile" hint="The set of filters you built above.">
            <SelectMenu
              value={icpId}
              onChange={setIcpOverride}
              options={profiles.map((p) => ({ value: p.id, label: p.name }))}
            />
          </Field>
          <Field
            label="How many leads to find (most)"
            hint="The search stops at this number."
          >
            <Input
              type="number"
              min={1}
              max={200}
              value={max}
              className="max-w-[160px]"
              onChange={(e) =>
                setMax(Math.max(0, Math.floor(Number(e.target.value) || 0)))
              }
            />
          </Field>
        </div>
      </StepCard>

      <StepCard
        step={2}
        title="Where to look"
        hint="Choose one or more sources"
      >
        <ProviderPicker value={providers} onChange={setProviders} />
      </StepCard>

      <StepCard step={3} title="Before you run">
        <DuplicateSwitch checked={dedupe} onChange={setDedupe} />
      </StepCard>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-dashed border-teal-500 bg-teal-50 px-4 py-3">
        <Button
          variant="success"
          size="lg"
          className="h-11 px-5 text-base font-semibold shadow-md"
          onClick={run}
          disabled={!canRun}
        >
          {running ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Play className="h-5 w-5" />
          )}
          {running ? "Running…" : "Run now"}
        </Button>
        <p className="min-w-0 flex-1 text-sm text-teal-900">
          New leads go to the Verification page for you to review. Nothing is
          contacted automatically.
        </p>
      </div>

      {running && (
        <div
          className="rounded-lg border border-zinc-200 bg-zinc-50 p-3"
          role="status"
        >
          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs text-zinc-600">
            <span className="truncate">{progress.label}</span>
            <span className="tabular-nums">{progress.percent}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200">
            <div
              className="h-full rounded-full bg-teal-600 transition-[width] duration-300"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {result && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-teal-200 bg-teal-50 p-3">
          <div className="flex min-w-0 items-start gap-2 text-sm text-teal-900">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
            <span>{runSummary(result)}.</span>
          </div>
          <Button asChild size="sm" variant="success">
            <Link href="/verification">
              Review in Verification <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}

/** Plain-language switch: skip companies that are already in the lead list. */
export function DuplicateSwitch({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        aria-label="Skip leads I already have"
        className="mt-0.5"
      />
      <span className="min-w-0">
        <span className="block text-sm font-medium text-zinc-900">
          Skip leads I already have
        </span>
        <span className="block text-sm text-zinc-500">
          If a company is already in your lead list, it won&apos;t be added a
          second time.
        </span>
      </span>
    </label>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label className="mb-1 block text-sm font-medium text-zinc-800">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}
