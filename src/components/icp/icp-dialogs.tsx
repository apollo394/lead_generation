"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { SelectMenu } from "@/components/ui/select-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  categoryLabels,
  categoryOrder,
  filterFromCatalog,
  icpCatalog,
} from "@/config/icp-fields";
import type { IcpCategory } from "@/config/icp-fields";
import type { IcpFilter, IcpFilterKey, IcpFilterType } from "@/types";
import { uid } from "@/lib/utils";

interface FieldDef {
  key: string;
  label: string;
  placeholder?: string;
  multiline?: boolean;
  required?: boolean;
}

/** Small reusable form dialog: used for new profile, add section and rename section. */
export function TextFieldsDialog({
  open,
  onOpenChange,
  title,
  description,
  fields,
  initial,
  submitLabel,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  fields: FieldDef[];
  initial?: Record<string, string>;
  submitLabel: string;
  onSubmit: (values: Record<string, string>) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {/* Mounted only while open, so state resets on every open without effects. */}
        <TextFieldsForm
          fields={fields}
          initial={initial}
          submitLabel={submitLabel}
          onCancel={() => onOpenChange(false)}
          onSubmit={(values) => {
            onSubmit(values);
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

function TextFieldsForm({
  fields,
  initial,
  submitLabel,
  onCancel,
  onSubmit,
}: {
  fields: FieldDef[];
  initial?: Record<string, string>;
  submitLabel: string;
  onCancel: () => void;
  onSubmit: (values: Record<string, string>) => void;
}) {
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(fields.map((f) => [f.key, initial?.[f.key] ?? ""])),
  );
  const valid = fields.every((f) => !f.required || values[f.key]?.trim());
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onSubmit(values);
      }}
    >
      {fields.map((f) => (
        <div key={f.key}>
          <label className="mb-1 block text-xs font-medium text-zinc-600">
            {f.label}
            {f.required && <span className="text-rose-500"> *</span>}
          </label>
          {f.multiline ? (
            <Textarea
              className="min-h-[72px]"
              placeholder={f.placeholder}
              value={values[f.key]}
              onChange={(e) =>
                setValues({ ...values, [f.key]: e.target.value })
              }
            />
          ) : (
            <Input
              autoFocus={f === fields[0]}
              placeholder={f.placeholder}
              value={values[f.key]}
              onChange={(e) =>
                setValues({ ...values, [f.key]: e.target.value })
              }
            />
          )}
        </div>
      ))}
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={!valid}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

const FILTER_TYPE_OPTIONS: { value: IcpFilterType; label: string }[] = [
  { value: "multi-select", label: "Multi-select (pick from options)" },
  { value: "tags", label: "Tags (free keywords)" },
  { value: "boolean", label: "Yes / No" },
  { value: "range", label: "Number range" },
  { value: "text", label: "Free text" },
];

export function AddFilterDialog({
  open,
  onOpenChange,
  usedKeys,
  sectionTitle,
  category,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  usedKeys: IcpFilterKey[];
  sectionTitle: string;
  /** When set, only catalog filters that belong to this section's category are offered. */
  category?: IcpCategory;
  onAdd: (filter: IcpFilter) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Add filter</DialogTitle>
          <DialogDescription>
            Add a predefined filter or build a custom one for “{sectionTitle}”.
          </DialogDescription>
        </DialogHeader>
        <AddFilterBody
          usedKeys={usedKeys}
          category={category}
          onAdd={(f) => {
            onAdd(f);
            onOpenChange(false);
          }}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function AddFilterBody({
  usedKeys,
  category: scope,
  onAdd,
  onCancel,
}: {
  usedKeys: IcpFilterKey[];
  category?: IcpCategory;
  onAdd: (filter: IcpFilter) => void;
  onCancel: () => void;
}) {
  return (
    <Tabs defaultValue="catalog">
      <TabsList>
        <TabsTrigger value="catalog">
          {scope ? `${categoryLabels[scope]} filters` : "From catalog"}
        </TabsTrigger>
        <TabsTrigger value="custom">Custom filter</TabsTrigger>
      </TabsList>

      <TabsContent value="catalog" className="mt-3">
        <div className="scrollbar-none max-h-[48vh] space-y-3 overflow-y-auto pr-1">
          {categoryOrder
            .filter((c) => !scope || c === scope)
            .map((category) => {
              const entries = icpCatalog.filter((e) => e.category === category);
              return (
                <div key={category}>
                  {!scope && (
                    <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-400">
                      {categoryLabels[category]}
                    </div>
                  )}
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {entries.map((entry) => {
                      const used = usedKeys.includes(entry.key);
                      return (
                        <button
                          key={entry.key}
                          type="button"
                          disabled={used}
                          onClick={() => onAdd(filterFromCatalog(entry))}
                          className="min-w-0 cursor-pointer rounded-lg border border-zinc-200 bg-white px-3 py-2 text-left transition-colors hover:border-teal-300 hover:bg-teal-50/50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <div
                            className="truncate text-sm font-medium text-zinc-900"
                            title={entry.label}
                          >
                            {entry.label}
                          </div>
                          <div
                            className="truncate text-xs text-zinc-500"
                            title={entry.description}
                          >
                            {used
                              ? "Already in this profile"
                              : entry.description}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
        </div>
        <div className="mt-4 flex justify-end">
          <Button variant="outline" size="sm" onClick={onCancel}>
            Close
          </Button>
        </div>
      </TabsContent>

      <TabsContent value="custom" className="mt-3">
        <CustomFilterForm onAdd={onAdd} onCancel={onCancel} />
      </TabsContent>
    </Tabs>
  );
}

function CustomFilterForm({
  onAdd,
  onCancel,
}: {
  onAdd: (filter: IcpFilter) => void;
  onCancel: () => void;
}) {
  const [label, setLabel] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<IcpFilterType>("multi-select");
  const [required, setRequired] = useState(false);
  const [optionDraft, setOptionDraft] = useState("");
  const [options, setOptions] = useState<string[]>([]);
  const hasOptions = type === "multi-select" || type === "tags";

  function addOption() {
    const v = optionDraft.trim();
    if (!v || options.some((o) => o.toLowerCase() === v.toLowerCase())) {
      setOptionDraft("");
      return;
    }
    setOptions([...options, v]);
    setOptionDraft("");
  }

  function submit() {
    if (!label.trim()) return;
    const selected: IcpFilter["selected"] =
      type === "boolean"
        ? true
        : type === "range"
          ? [0, 1000]
          : type === "text"
            ? ""
            : [];
    onAdd({
      id: uid("flt"),
      label: label.trim(),
      description: description.trim() || undefined,
      type,
      options: hasOptions
        ? options.map((o) => ({ id: o, label: o, custom: true }))
        : [],
      selected,
      required: required || undefined,
    });
  }

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-600">
            Label<span className="text-rose-500"> *</span>
          </label>
          <Input
            autoFocus
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Funding stage"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-600">
            Type
          </label>
          <SelectMenu
            value={type}
            onChange={(v) => setType(v as IcpFilterType)}
            options={FILTER_TYPE_OPTIONS}
          />
        </div>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-zinc-600">
          Description
        </label>
        <Input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What this filter means for your ICP"
        />
      </div>

      {hasOptions && (
        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-600">
            Options
          </label>
          <div className="flex gap-2">
            <Input
              value={optionDraft}
              placeholder="Type an option and press Enter"
              onChange={(e) => setOptionDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addOption();
                }
              }}
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="h-9"
              onClick={addOption}
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </Button>
          </div>
          {options.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {options.map((o) => (
                <span
                  key={o}
                  className="inline-flex max-w-full items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 text-sm text-zinc-700"
                >
                  <span className="truncate">{o}</span>
                  <button
                    type="button"
                    className="cursor-pointer text-zinc-400 hover:text-zinc-700"
                    aria-label={`Remove ${o}`}
                    onClick={() => setOptions(options.filter((x) => x !== o))}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-700">
        <input
          type="checkbox"
          checked={required}
          onChange={(e) => setRequired(e.target.checked)}
          className="accent-teal-700"
        />
        Must-have filter
      </label>

      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={!label.trim()}>
          Add custom filter
        </Button>
      </div>
    </form>
  );
}
