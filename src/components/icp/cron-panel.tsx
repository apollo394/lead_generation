"use client";

import { useMemo, useState } from "react";
import { Loader2, Pause, Pencil, Play, Plus, Trash2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { SelectMenu } from "@/components/ui/select-menu";
import { Switch } from "@/components/ui/switch";
import { DuplicateSwitch, Field } from "@/components/icp/manual-job-panel";
import { StepCard } from "@/components/icp/step-card";
import { ProviderPicker } from "@/components/icp/provider-picker";
import { cn, uid } from "@/lib/utils";
import { providerLabel } from "@/services/discovery/discovery-service";
import { runSchedule } from "@/services/discovery/run-job";
import {
  TIMEZONES,
  WEEKDAYS,
  computeNextRun,
  defaultTimezone,
  describeCron,
  describeSchedule,
  isValidCron,
} from "@/services/discovery/schedule";
import { useIcpStore } from "@/store/icp-store";
import { useJobStore } from "@/store/job-store";
import type { CronFrequency, CronSchedule, DiscoveryProvider } from "@/types";

const fmt = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "—";

export function CronPanel() {
  const schedules = useJobStore((s) => s.schedules);
  const profiles = useIcpStore((s) => s.profiles);
  const [editing, setEditing] = useState<CronSchedule | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [deleting, setDeleting] = useState<CronSchedule | null>(null);
  const [runningId, setRunningId] = useState<string | null>(null);
  const icpName = (id: string) =>
    profiles.find((p) => p.id === id)?.name ?? "Deleted ICP";

  async function runNow(schedule: CronSchedule) {
    setRunningId(schedule.id);
    try {
      await runSchedule(schedule);
    } finally {
      setRunningId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
        Demo note: schedules only run inside this browser. If a run was missed
        while the app was closed, it runs once the next time you open the app.
        New leads always wait for your review.
      </div>

      <ScheduleForm
        key={`${formKey}-${editing?.id ?? "new"}`}
        initial={editing}
        onDone={() => {
          setEditing(null);
          setFormKey((k) => k + 1);
        }}
      />

      <section className="min-w-0 overflow-hidden rounded-xl border border-zinc-300 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-teal-100 bg-teal-50 px-4 py-2.5">
          <h3 className="text-sm font-bold uppercase tracking-[0.08em] text-zinc-900">
            Your schedules
          </h3>
          <span className="rounded-md bg-white px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-zinc-500">
            {schedules.length}
          </span>
        </div>
        <div className="min-w-0 overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                {[
                  "Name",
                  "ICP",
                  "Schedule",
                  "Next run",
                  "Last run",
                  "Status",
                  "",
                ].map((h) => (
                  <th key={h || "actions"} className="px-3 py-2.5 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {schedules.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-sm text-zinc-500"
                  >
                    No schedules yet. Create one above.
                  </td>
                </tr>
              ) : (
                schedules.map((s) => (
                  <tr
                    key={s.id}
                    className="border-b border-zinc-100 align-top last:border-0"
                  >
                    <td className="max-w-[180px] px-3 py-3">
                      <div
                        className="truncate font-medium text-zinc-900"
                        title={s.name}
                      >
                        {s.name}
                      </div>
                      <div className="truncate text-xs text-zinc-500">
                        {s.providers.map(providerLabel).join(", ")} · max{" "}
                        {s.maxLeads}
                      </div>
                    </td>
                    <td className="max-w-[160px] px-3 py-3">
                      <div className="truncate" title={icpName(s.icpId)}>
                        {icpName(s.icpId)}
                      </div>
                    </td>
                    <td className="max-w-[220px] px-3 py-3 text-zinc-600">
                      {describeSchedule(s)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 tabular-nums text-zinc-600">
                      {s.enabled ? fmt(s.nextRun) : "Paused"}
                    </td>
                    <td className="px-3 py-3 text-zinc-600">
                      <div className="whitespace-nowrap tabular-nums">
                        {fmt(s.lastRun)}
                      </div>
                      {s.lastRunSummary && (
                        <div className="max-w-[200px] text-xs text-zinc-400">
                          {s.lastRunSummary}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={cn(
                          "inline-flex rounded-md border px-2 py-0.5 text-xs font-medium",
                          runningId === s.id
                            ? "border-sky-200 bg-sky-50 text-sky-700"
                            : s.enabled
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-zinc-200 bg-zinc-100 text-zinc-600",
                        )}
                      >
                        {runningId === s.id
                          ? "Running"
                          : s.enabled
                            ? "Active"
                            : "Paused"}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <IconButton
                          label={
                            s.enabled ? "Pause schedule" : "Enable schedule"
                          }
                          onClick={() =>
                            useJobStore.getState().toggleSchedule(s.id)
                          }
                        >
                          {s.enabled ? (
                            <Pause className="h-3.5 w-3.5" />
                          ) : (
                            <Play className="h-3.5 w-3.5" />
                          )}
                        </IconButton>
                        <IconButton
                          label="Run now"
                          disabled={runningId !== null}
                          onClick={() => runNow(s)}
                        >
                          {runningId === s.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Zap className="h-3.5 w-3.5" />
                          )}
                        </IconButton>
                        <IconButton
                          label="Edit schedule"
                          onClick={() => setEditing(s)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </IconButton>
                        <IconButton
                          label="Delete schedule"
                          danger
                          onClick={() => setDeleting(s)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete schedule?"
        description={`“${deleting?.name ?? ""}” will stop running. Leads it already discovered stay in Verification.`}
        confirmLabel="Delete schedule"
        destructive
        onConfirm={() =>
          deleting && useJobStore.getState().deleteSchedule(deleting.id)
        }
      />
    </div>
  );
}

function IconButton({
  label,
  onClick,
  children,
  danger,
  disabled,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40",
        danger
          ? "border-rose-300 bg-rose-50 text-rose-600 hover:bg-rose-100"
          : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100",
      )}
    >
      {children}
    </button>
  );
}

function ScheduleForm({
  initial,
  onDone,
}: {
  initial: CronSchedule | null;
  onDone: () => void;
}) {
  const profiles = useIcpStore((s) => s.profiles);
  const activeIcpId = useIcpStore((s) => s.activeIcpId);
  const [name, setName] = useState(initial?.name ?? "");
  const [icpId, setIcpId] = useState(initial?.icpId ?? activeIcpId);
  const [providers, setProviders] = useState<DiscoveryProvider[]>(
    initial?.providers ?? ["apollo", "hunter"],
  );
  const [maxLeads, setMaxLeads] = useState(initial?.maxLeads ?? 10);
  const [frequency, setFrequency] = useState<CronFrequency>(
    initial?.frequency ?? "daily",
  );
  const [weekdays, setWeekdays] = useState<number[]>(initial?.weekdays ?? [1]);
  const [cronExpression, setCronExpression] = useState(
    initial?.cronExpression ?? "0 9 * * 1-5",
  );
  const [time, setTime] = useState(initial?.time ?? "09:00");
  const [timezone, setTimezone] = useState(
    initial?.timezone ?? defaultTimezone(),
  );
  const [enabled, setEnabled] = useState(initial?.enabled ?? true);
  const [dedupe, setDedupe] = useState(initial?.dedupe ?? true);

  const cronValid = frequency !== "custom" || isValidCron(cronExpression);
  const draft = { frequency, weekdays, cronExpression, time, timezone };
  const nextRun = useMemo(
    () => (cronValid ? computeNextRun(draft) : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cronValid, frequency, weekdays, cronExpression, time, timezone],
  );
  const timezoneOptions = useMemo(() => {
    const list = TIMEZONES.includes(timezone)
      ? TIMEZONES
      : [timezone, ...TIMEZONES];
    return list.map((tz) => ({ value: tz, label: tz }));
  }, [timezone]);

  const valid =
    name.trim() &&
    providers.length > 0 &&
    maxLeads >= 1 &&
    cronValid &&
    (frequency !== "weekly" || weekdays.length > 0) &&
    (frequency === "custom" || /^\d{2}:\d{2}$/.test(time));

  function save() {
    if (!valid) return;
    const base = {
      name: name.trim(),
      icpId,
      providers,
      maxLeads,
      frequency,
      weekdays,
      cronExpression: cronExpression.trim(),
      time,
      timezone,
      enabled,
      dedupe,
    };
    if (initial) {
      useJobStore.getState().updateSchedule(initial.id, base);
    } else {
      useJobStore.getState().addSchedule({
        ...base,
        id: uid("cron"),
        nextRun: enabled ? computeNextRun(base) : undefined,
        createdAt: new Date().toISOString(),
      });
    }
    onDone();
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-zinc-900">
          {initial ? `Edit schedule: ${initial.name}` : "Create a new schedule"}
        </h3>
        {initial && (
          <Button variant="outline" size="sm" onClick={onDone}>
            Cancel edit
          </Button>
        )}
      </div>

      <StepCard
        step={1}
        title="Who to look for"
        hint="Name it, pick an ICP and a limit"
      >
        <div className="grid min-w-0 gap-4 @3xl:grid-cols-3">
          <Field
            label="Schedule name"
            hint="Only for you, so you can find it later."
          >
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Weekly healthcare search"
            />
          </Field>
          <Field label="ICP profile" hint="The set of filters you built above.">
            <SelectMenu
              value={icpId}
              onChange={setIcpId}
              options={profiles.map((p) => ({ value: p.id, label: p.name }))}
            />
          </Field>
          <Field label="Most leads to find each time">
            <Input
              type="number"
              min={1}
              max={200}
              className="max-w-[160px]"
              value={maxLeads}
              onChange={(e) =>
                setMaxLeads(
                  Math.max(0, Math.floor(Number(e.target.value) || 0)),
                )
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

      <StepCard step={3} title="When to run">
        <div className="grid min-w-0 gap-4 @3xl:grid-cols-2">
          <Field label="How often">
            <SelectMenu
              value={frequency}
              onChange={(v) => setFrequency(v as CronFrequency)}
              options={[
                { value: "daily", label: "Every day" },
                { value: "weekly", label: "On chosen days of the week" },
                { value: "custom", label: "Custom schedule (advanced)" },
              ]}
            />
          </Field>
          <Field label="Timezone">
            <SelectMenu
              value={timezone}
              onChange={setTimezone}
              options={timezoneOptions}
            />
          </Field>

          {frequency === "weekly" && (
            <div className="@3xl:col-span-2">
              <Field label="Which days?">
                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAYS.map((d, i) => {
                    const on = weekdays.includes(i);
                    return (
                      <button
                        key={d}
                        type="button"
                        aria-pressed={on}
                        onClick={() =>
                          setWeekdays(
                            on
                              ? weekdays.filter((x) => x !== i)
                              : [...weekdays, i],
                          )
                        }
                        className={cn(
                          "w-12 cursor-pointer rounded-md border py-1.5 text-sm transition-colors",
                          on
                            ? "border-teal-700 bg-teal-700 text-white"
                            : "border-zinc-300 bg-white text-zinc-700 hover:border-zinc-400",
                        )}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              </Field>
            </div>
          )}

          {frequency === "custom" ? (
            <div className="@3xl:col-span-2">
              <Field label="Schedule code (advanced): minute hour day month weekday">
                <Input
                  value={cronExpression}
                  onChange={(e) => setCronExpression(e.target.value)}
                  className={cn(
                    "max-w-sm font-mono",
                    !cronValid && "border-rose-400",
                  )}
                  placeholder="0 9 * * 1-5"
                  aria-invalid={!cronValid}
                />
              </Field>
              <p
                className={cn(
                  "mt-1 text-xs",
                  cronValid ? "text-zinc-500" : "text-rose-600",
                )}
              >
                {cronValid
                  ? `Runs: ${describeCron(cronExpression)}`
                  : "This code isn't valid. Example: 0 9 * * 1-5 means 9am, Monday to Friday."}
              </p>
            </div>
          ) : (
            <Field label="At what time?">
              <Input
                type="time"
                className="max-w-[160px]"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </Field>
          )}
        </div>
      </StepCard>

      <StepCard step={4} title="Options">
        <div className="grid min-w-0 gap-4 @3xl:grid-cols-2">
          <label className="flex cursor-pointer items-start gap-3">
            <Switch
              checked={enabled}
              onCheckedChange={setEnabled}
              aria-label="Schedule is on"
              className="mt-0.5"
            />
            <span className="min-w-0">
              <span className="block text-sm font-medium text-zinc-900">
                Schedule is on
              </span>
              <span className="block text-sm text-zinc-500">
                Turn this off to pause it without deleting it.
              </span>
            </span>
          </label>
          <DuplicateSwitch checked={dedupe} onChange={setDedupe} />
        </div>
      </StepCard>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-dashed border-teal-500 bg-teal-50 px-4 py-3">
        <Button
          variant="success"
          size="lg"
          className="h-11 px-5 text-base font-semibold shadow-md"
          onClick={save}
          disabled={!valid}
        >
          {!initial && <Plus className="h-5 w-5" />}
          {initial ? "Save changes" : "Create schedule"}
        </Button>
        <p className="min-w-0 flex-1 text-sm text-teal-900">
          {cronValid
            ? describeSchedule(draft)
            : "Fix the schedule code to preview when this will run."}
          {enabled && nextRun ? ` · Next run ${fmt(nextRun)}` : ""}
        </p>
      </div>
    </div>
  );
}
