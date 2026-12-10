"use client";

import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { IcpFilter } from "@/types";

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
          <div className="text-sm leading-snug text-zinc-500" title={filter.description}>
            {filter.description}
          </div>
        )}
      </div>

      <div className="h-px w-full bg-zinc-200 @3xl:h-10 @3xl:w-px @3xl:shrink-0" aria-hidden />

      <div className="min-w-0 flex-1">
        <FilterControl filter={filter} onChange={onChange} />
      </div>

      <button
        type="button"
        onClick={onRemove}
        className="cursor-pointer self-end rounded-md p-1 text-zinc-400 hover:bg-white hover:text-rose-600 @3xl:self-center"
        aria-label={`Remove ${filter.label}`}
        title="Remove filter"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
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
              value === o.v ? "bg-teal-700 text-white" : "text-zinc-600 hover:bg-zinc-100"
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    );
  }

  if (filter.type === "range") {
    const [min, max] = Array.isArray(filter.selected) && filter.selected.length === 2
      ? (filter.selected as [number, number])
      : [0, 1000];
    return (
      <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-600">
        <Input
          type="number"
          className="w-[110px]"
          value={min}
          aria-label={`${filter.label} minimum`}
          onChange={(e) => onChange({ selected: [Number(e.target.value) || 0, max] })}
        />
        <span>to</span>
        <Input
          type="number"
          className="w-[110px]"
          value={max}
          aria-label={`${filter.label} maximum`}
          onChange={(e) => onChange({ selected: [min, Number(e.target.value) || 0] })}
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
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const selected = Array.isArray(filter.selected) ? (filter.selected as string[]) : [];

  function toggle(id: string) {
    onChange({
      selected: selected.includes(id) ? selected.filter((v) => v !== id) : [...selected, id],
    });
  }

  function addOption() {
    const label = draft.trim();
    setDraft("");
    setAdding(false);
    if (!label) return;
    const existing = filter.options.find((o) => o.label.toLowerCase() === label.toLowerCase());
    if (existing) {
      if (!selected.includes(existing.id)) onChange({ selected: [...selected, existing.id] });
      return;
    }
    // Custom option ids equal their label so matching logic compares the same text the user typed.
    onChange({
      options: [...filter.options, { id: label, label, custom: true }],
      selected: [...selected, label],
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
      {filter.options.length === 0 && !adding && (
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
                : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300"
            )}
          >
            <button
              type="button"
              onClick={() => toggle(option.id)}
              title={option.label}
              aria-pressed={on}
              className="inline-flex min-w-0 cursor-pointer items-center gap-1 px-2.5 py-1.5"
            >
              <span className="truncate">{option.label}</span>
              {on && <X className="h-3 w-3 shrink-0" />}
            </button>
            {option.custom && (
              <button
                type="button"
                onClick={() => removeOption(option.id)}
                title="Delete custom option"
                aria-label={`Delete custom option ${option.label}`}
                className={cn(
                  "inline-flex cursor-pointer items-center border-l px-1.5",
                  on
                    ? "border-teal-500 text-teal-100 hover:bg-teal-800"
                    : "border-zinc-200 text-zinc-400 hover:bg-zinc-100 hover:text-rose-600"
                )}
              >
                <Trash2 className="h-3 w-3" />
              </button>
            )}
          </span>
        );
      })}

      {adding ? (
        <Input
          autoFocus
          className="h-8 w-[170px]"
          placeholder="New option, Enter to add"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={addOption}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addOption();
            } else if (e.key === "Escape") {
              setDraft("");
              setAdding(false);
            }
          }}
        />
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-dashed border-zinc-300 px-2.5 py-1.5 text-sm text-zinc-500 transition-colors hover:border-teal-500 hover:text-teal-700"
        >
          <Plus className="h-3 w-3" /> Add option
        </button>
      )}
    </div>
  );
}
