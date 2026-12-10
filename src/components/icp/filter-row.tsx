"use client";

import { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { Plus, Sparkles, Trash2, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { suggestionsFor } from "@/config/icp-fields";
import type { IcpFilter, IcpFilterOption } from "@/types";

/** One ICP filter: category label on the left, a divider, and its options on a wrapping line. */
export function FilterRow({
  filter,
  onChange,
  onRemove,
}: {
  filter: IcpFilter;
  onChange: (patch: Partial<IcpFilter>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-lg border border-zinc-200 bg-zinc-50/70 px-3 py-2.5 @3xl:flex-row @3xl:items-center @3xl:gap-4">
      <div className="min-w-0 @3xl:w-[240px] @3xl:shrink-0">
        <div className="flex min-w-0 items-center gap-1.5">
          <div
            className="truncate text-base font-medium leading-snug text-zinc-900"
            title={filter.label}
          >
            {filter.label}
          </div>
          {filter.required && (
            <span className="shrink-0 rounded border border-amber-200 bg-amber-50 px-1 text-[10px] font-semibold uppercase text-amber-700">
              Must
            </span>
          )}
          {!filter.catalogKey && (
            <span className="shrink-0 rounded border border-violet-200 bg-violet-50 px-1 text-[10px] font-semibold uppercase text-violet-700">
              Custom
            </span>
          )}
        </div>
        {filter.description && (
          <div
            className="text-sm leading-snug text-zinc-500"
            title={filter.description}
          >
            {filter.description}
          </div>
        )}
      </div>

      <div
        className="h-px w-full bg-zinc-200 @3xl:h-10 @3xl:w-px @3xl:shrink-0"
        aria-hidden
      />

      <div className="min-w-0 flex-1">
        <FilterControl filter={filter} onChange={onChange} />
      </div>

      <div className="flex shrink-0 items-center gap-1.5 self-end @3xl:self-center">
        {(filter.type === "multi-select" || filter.type === "tags") && (
          <AddOptionButton filter={filter} onChange={onChange} />
        )}
        <button
          type="button"
          onClick={onRemove}
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-rose-300 bg-rose-50 text-rose-600 shadow-sm transition-colors hover:bg-rose-100"
          aria-label={`Remove ${filter.label}`}
          title="Remove filter"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function FilterControl({
  filter,
  onChange,
}: {
  filter: IcpFilter;
  onChange: (patch: Partial<IcpFilter>) => void;
}) {
  if (filter.type === "boolean") {
    const value = Boolean(filter.selected);
    return (
      <div className="inline-flex rounded-md border border-zinc-200 bg-white p-0.5 text-sm">
        {[
          { v: true, label: "Yes" },
          { v: false, label: "No" },
        ].map((o) => (
          <button
            key={o.label}
            type="button"
            onClick={() => onChange({ selected: o.v })}
            className={cn(
              "cursor-pointer rounded px-3 py-1 transition-colors",
              value === o.v
                ? "bg-teal-700 text-white"
                : "text-zinc-600 hover:bg-zinc-100",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    );
  }

  if (filter.type === "range") {
    const [min, max] =
      Array.isArray(filter.selected) && filter.selected.length === 2
        ? (filter.selected as [number, number])
        : [0, 1000];
    return (
      <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-600">
        <Input
          type="number"
          className="w-[110px]"
          value={min}
          aria-label={`${filter.label} minimum`}
          onChange={(e) =>
            onChange({ selected: [Number(e.target.value) || 0, max] })
          }
        />
        <span>to</span>
        <Input
          type="number"
          className="w-[110px]"
          value={max}
          aria-label={`${filter.label} maximum`}
          onChange={(e) =>
            onChange({ selected: [min, Number(e.target.value) || 0] })
          }
        />
      </div>
    );
  }

  if (filter.type === "text") {
    return (
      <Input
        value={typeof filter.selected === "string" ? filter.selected : ""}
        placeholder="Keyword or phrase"
        onChange={(e) => onChange({ selected: e.target.value })}
      />
    );
  }

  return <OptionChips filter={filter} onChange={onChange} />;
}

function OptionChips({
  filter,
  onChange,
}: {
  filter: IcpFilter;
  onChange: (patch: Partial<IcpFilter>) => void;
}) {
  const selected = Array.isArray(filter.selected)
    ? (filter.selected as string[])
    : [];

  function toggle(id: string) {
    onChange({
      selected: selected.includes(id)
        ? selected.filter((v) => v !== id)
        : [...selected, id],
    });
  }

  function removeOption(id: string) {
    onChange({
      options: filter.options.filter((o) => o.id !== id),
      selected: selected.filter((v) => v !== id),
    });
  }

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
      {filter.options.length === 0 && (
        <span className="text-sm text-zinc-400">
          {filter.type === "tags" ? "No tags yet" : "No options yet"}
        </span>
      )}
      {filter.options.map((option) => {
        const on = selected.includes(option.id);
        return (
          <span
            key={option.id}
            className={cn(
              "inline-flex max-w-full items-stretch overflow-hidden rounded-md border text-sm transition-colors",
              on
                ? "border-teal-700 bg-teal-700 text-white"
                : "border-zinc-300 bg-white text-zinc-700 hover:border-zinc-400",
            )}
          >
            <button
              type="button"
              onClick={() => toggle(option.id)}
              title={
                on
                  ? `Click to unselect ${option.label}`
                  : `Click to select ${option.label}`
              }
              aria-pressed={on}
              className="inline-flex min-w-0 cursor-pointer items-center px-2.5 py-1.5"
            >
              <span className="truncate">{option.label}</span>
            </button>
            <button
              type="button"
              onClick={() => removeOption(option.id)}
              title={`Remove ${option.label}`}
              aria-label={`Remove option ${option.label}`}
              className={cn(
                "inline-flex cursor-pointer items-center border-l px-1.5 transition-colors",
                on
                  ? "border-teal-500 text-teal-100 hover:bg-rose-600 hover:text-white"
                  : "border-zinc-200 text-zinc-400 hover:bg-rose-50 hover:text-rose-600",
              )}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        );
      })}
    </div>
  );
}

/**
 * "Add option" sits beside the delete icon on every option-based row. The popover offers recommended
 * values (filtered as you type) plus free text; every added option is selected straight away.
 */
function AddOptionButton({
  filter,
  onChange,
}: {
  filter: IcpFilter;
  onChange: (patch: Partial<IcpFilter>) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const selected = Array.isArray(filter.selected)
    ? (filter.selected as string[])
    : [];

  const typed = draft.trim().toLowerCase();
  const suggestions = suggestionsFor(filter).filter(
    (o) => !typed || o.label.toLowerCase().includes(typed),
  );
  const exists = filter.options.some((o) => o.label.toLowerCase() === typed);

  function add(raw: string | IcpFilterOption) {
    const option: IcpFilterOption =
      typeof raw === "string"
        ? { id: raw.trim(), label: raw.trim(), custom: true }
        : raw;
    if (!option.label) return;
    const existing = filter.options.find(
      (o) => o.label.toLowerCase() === option.label.toLowerCase(),
    );
    if (existing) {
      if (!selected.includes(existing.id))
        onChange({ selected: [...selected, existing.id] });
    } else {
      // Typed options use their label as id so matching compares the same text the user typed;
      // restored built-in options keep their original id.
      onChange({
        options: [...filter.options, option],
        selected: [...selected, option.id],
      });
    }
    setDraft("");
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setDraft("");
      }}
    >
      <Popover.Trigger asChild>
        <button
          type="button"
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-teal-600 bg-teal-50 px-3 text-sm font-semibold text-teal-800 shadow-sm transition-colors hover:bg-teal-100 data-[state=open]:bg-teal-100"
          aria-label={`Add option to ${filter.label}`}
        >
          <Plus className="h-4 w-4" /> Add option
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          collisionPadding={12}
          className="z-50 w-80 rounded-xl border border-zinc-200 bg-white p-3 shadow-lg outline-none"
        >
          <div className="mb-2 text-sm font-semibold text-zinc-900">
            Add to {filter.label}
          </div>
          <div className="flex gap-2">
            <Input
              autoFocus
              value={draft}
              placeholder="Type an option, press Enter"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  add(draft);
                }
              }}
            />
            <button
              type="button"
              disabled={!typed || exists}
              onClick={() => add(draft)}
              className="shrink-0 cursor-pointer rounded-md bg-teal-700 px-3 text-sm font-medium text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Add
            </button>
          </div>

          <div className="mb-1.5 mt-3 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-teal-700">
            <Sparkles className="h-3 w-3" /> Recommended
          </div>
          {suggestions.length > 0 ? (
            <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto">
              {suggestions.slice(0, 14).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => add(o)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2 py-1 text-sm text-teal-800 transition-colors hover:border-teal-400 hover:bg-teal-100"
                >
                  <Plus className="h-3 w-3" /> {o.label}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-zinc-500">
              {typed
                ? "No matching recommendation. Press Enter to add your own."
                : "No more recommendations. Type your own above."}
            </p>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
