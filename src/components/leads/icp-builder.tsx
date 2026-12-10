"use client";

import { useMemo, useState } from "react";
import { Plus, Save, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectMenu } from "@/components/ui/select-menu";
import { categoryLabels, icpFieldCatalog } from "@/config/icp-fields";
import { estimateResultCount } from "@/services/qualification/filter-leads";
import { useLeadStore } from "@/store/lead-store";
import type { IcpFilter, IcpFilterKey } from "@/types";
import { uid } from "@/lib/utils";

export function IcpBuilder() {
  const leads = useLeadStore((s) => s.leads);
  const filters = useLeadStore((s) => s.activeFilters);
  const profiles = useLeadStore((s) => s.icpProfiles);
  const activeIcpId = useLeadStore((s) => s.activeIcpId);
  const setActiveFilters = useLeadStore((s) => s.setActiveFilters);
  const saveIcpProfile = useLeadStore((s) => s.saveIcpProfile);
  const setActiveIcp = useLeadStore((s) => s.setActiveIcp);
  const [profileName, setProfileName] = useState("");
  const [addingKey, setAddingKey] = useState<IcpFilterKey | "">("");

  const estimate = useMemo(() => estimateResultCount(leads, filters), [leads, filters]);

  const unusedFields = icpFieldCatalog.filter(
    (f) => !filters.some((active) => active.key === f.key)
  );

  function addFilter(key: IcpFilterKey) {
    const field = icpFieldCatalog.find((f) => f.key === key);
    if (!field) return;
    const next: IcpFilter = {
      id: uid("flt"),
      key: field.key,
      label: field.label,
      description: field.description,
      operator: field.operator === "boolean" ? "boolean" : field.operator === "range" ? "range" : "in",
      value:
        field.operator === "boolean"
          ? true
          : field.operator === "range"
            ? { min: 2 }
            : field.options?.slice(0, 1) || [],
    };
    setActiveFilters([...filters, next]);
    setAddingKey("");
  }

  function updateFilter(id: string, value: IcpFilter["value"]) {
    setActiveFilters(filters.map((f) => (f.id === id ? { ...f, value } : f)));
  }

  function removeFilter(id: string) {
    setActiveFilters(filters.filter((f) => f.id !== id));
  }

  function toggleOption(filter: IcpFilter, option: string) {
    const current = Array.isArray(filter.value) ? filter.value.map(String) : [];
    const next = current.includes(option)
      ? current.filter((v) => v !== option)
      : [...current, option];
    updateFilter(filter.id, next);
  }

  return (
    <div className="bento-tile">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-200 px-4 py-3">
        <div>
          <h2 className="text-base font-semibold text-zinc-900">ICP filter builder</h2>
          <p className="text-sm text-zinc-500">
            Define who is worth discovering — quality over volume.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SelectMenu
            value={activeIcpId}
            onChange={setActiveIcp}
            size="sm"
            className="w-[200px]"
            options={profiles.map((p) => ({ value: p.id, label: p.name }))}
            placeholder="Select ICP…"
          />
          <div className="rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-medium text-teal-800">
            Est. results: {estimate}
          </div>
          <Button variant="outline" size="sm" onClick={() => setActiveFilters([])}>
            Clear
          </Button>
        </div>
      </div>

      <div className="space-y-3 p-4">
        {(Object.keys(categoryLabels) as Array<keyof typeof categoryLabels>).map((category) => {
          const categoryFilters = filters.filter(
            (f) => icpFieldCatalog.find((c) => c.key === f.key)?.category === category
          );
          if (categoryFilters.length === 0) return null;
          return (
            <div key={category}>
              <div className="mb-2 flex items-center gap-2 border-b border-zinc-200 pb-1.5">
                <span className="h-4 w-1 rounded-full bg-teal-600" aria-hidden />
                <h3 className="text-sm font-bold uppercase tracking-[0.08em] text-zinc-900">
                  {categoryLabels[category]}
                </h3>
              </div>
              <div className="space-y-1.5">
                {categoryFilters.map((filter) => {
                  const field = icpFieldCatalog.find((f) => f.key === filter.key);
                  return (
                    <div
                      key={filter.id}
                      className="flex flex-col gap-2 rounded-lg border border-zinc-200 bg-zinc-50/70 px-3 py-2.5 lg:flex-row lg:items-center lg:gap-4"
                    >
                      <div className="min-w-0 lg:w-[260px] lg:shrink-0">
                        <div className="text-base font-medium leading-snug text-zinc-900">
                          {filter.label}
                        </div>
                        <div className="text-sm leading-snug text-zinc-500">
                          {filter.description}
                        </div>
                      </div>

                      <div
                        className="h-px w-full bg-zinc-200 lg:h-10 lg:w-px lg:shrink-0"
                        aria-hidden
                      />

                      <div className="min-w-0 flex-1">
                      {filter.operator === "boolean" ? (
                        <label className="flex items-center gap-2 text-sm text-zinc-700">
                          <input
                            type="checkbox"
                            checked={Boolean(filter.value)}
                            onChange={(e) => updateFilter(filter.id, e.target.checked)}
                          />
                          Required
                        </label>
                      ) : filter.operator === "range" ? (
                        <Input
                          type="number"
                          className="max-w-[140px]"
                          value={
                            typeof filter.value === "object" && filter.value && "min" in filter.value
                              ? filter.value.min ?? ""
                              : ""
                          }
                          onChange={(e) =>
                            updateFilter(filter.id, { min: Number(e.target.value) || 0 })
                          }
                          placeholder="Minimum"
                        />
                      ) : field?.options ? (
                        <div className="scrollbar-thin flex flex-wrap gap-1.5 lg:flex-nowrap lg:overflow-x-auto lg:py-0.5">
                          {field.options.map((option) => {
                            const selected =
                              Array.isArray(filter.value) &&
                              filter.value.map(String).includes(option);
                            return (
                              <button
                                key={option}
                                type="button"
                                onClick={() => toggleOption(filter, option)}
                                className={`shrink-0 cursor-pointer whitespace-nowrap rounded-md border px-2.5 py-1.5 text-sm transition-colors ${
                                  selected
                                    ? "border-teal-700 bg-teal-700 text-white"
                                    : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300"
                                }`}
                              >
                                {option}
                                {selected && <X className="ml-1 inline h-3 w-3" />}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <Input
                          value={Array.isArray(filter.value) ? filter.value.join(", ") : String(filter.value)}
                          onChange={(e) =>
                            updateFilter(
                              filter.id,
                              e.target.value
                                .split(",")
                                .map((v) => v.trim())
                                .filter(Boolean)
                            )
                          }
                          placeholder="Comma-separated values"
                        />
                      )}
                      </div>

                      <button
                        type="button"
                        onClick={() => removeFilter(filter.id)}
                        className="cursor-pointer self-end rounded-md p-1 text-zinc-400 hover:bg-white hover:text-zinc-700 lg:self-center"
                        aria-label={`Remove ${filter.label}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {filters.length === 0 && (
          <div className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-4 py-8 text-center text-sm text-zinc-500">
            No ICP filters active. Add filters to estimate a focused prospect set.
          </div>
        )}

        <div className="relative z-20 flex flex-wrap items-center gap-2 border-t border-zinc-200 pt-3">
          <SelectMenu
            value={addingKey}
            placeholder="Add filter…"
            placement="top"
            className="w-[240px]"
            onChange={(value) => setAddingKey(value as IcpFilterKey | "")}
            options={unusedFields.map((f) => ({
              value: f.key,
              label: `${categoryLabels[f.category]} · ${f.label}`,
            }))}
          />
          <Button
            size="sm"
            variant="secondary"
            disabled={!addingKey}
            onClick={() => addingKey && addFilter(addingKey)}
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </Button>
          <div className="ml-auto flex items-center gap-2">
            <Input
              className="h-9 w-[200px]"
              placeholder="Save as ICP name"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
            />
            <Button
              size="sm"
              disabled={!profileName.trim() || filters.length === 0}
              onClick={() => {
                saveIcpProfile({
                  name: profileName.trim(),
                  description: "Custom ICP configuration",
                  filters,
                });
                setProfileName("");
              }}
            >
              <Save className="h-3.5 w-3.5" />
              Save ICP
            </Button>
          </div>
        </div>

        {filters.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {filters.map((f) => (
              <span
                key={f.id}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-1 text-[11px] text-zinc-600"
              >
                <span className="font-medium text-zinc-800">{f.label}:</span>
                {Array.isArray(f.value)
                  ? f.value.join(", ")
                  : typeof f.value === "object" && f.value && "min" in f.value
                    ? `≥ ${f.value.min}`
                    : String(f.value)}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
