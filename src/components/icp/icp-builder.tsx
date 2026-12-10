"use client";

import { useMemo, useState } from "react";
import {
  ChevronDown,
  Copy,
  Eraser,
  FolderPlus,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SelectMenu } from "@/components/ui/select-menu";
import {
  AddFilterDialog,
  TextFieldsDialog,
} from "@/components/icp/icp-dialogs";
import { FilterRow } from "@/components/icp/filter-row";
import {
  categoryOrder,
  getCatalogEntry,
  type IcpCategory,
} from "@/config/icp-fields";
import { cn } from "@/lib/utils";
import { estimateResultCount } from "@/services/qualification/filter-leads";
import { useActiveIcp, useIcpStore } from "@/store/icp-store";
import { useLeadStore } from "@/store/lead-store";
import type { IcpFilterKey, IcpSection } from "@/types";

type DialogState =
  | { kind: "newProfile" }
  | { kind: "addSection" }
  | { kind: "renameSection"; section: IcpSection }
  | { kind: "deleteSection"; section: IcpSection }
  | { kind: "addFilter"; section: IcpSection }
  | { kind: "clear" }
  | null;

/** Which catalog category a section belongs to: default sections by id, custom ones by their filters. */
function sectionCategory(section: IcpSection): IcpCategory | undefined {
  const fromId = section.id.replace(/^sec_/, "") as IcpCategory;
  if (section.id.startsWith("sec_") && categoryOrder.includes(fromId))
    return fromId;
  for (const f of section.filters) {
    const entry = f.catalogKey ? getCatalogEntry(f.catalogKey) : undefined;
    if (entry) return entry.category;
  }
  return undefined;
}

export function IcpBuilder() {
  const leads = useLeadStore((s) => s.leads);
  const profile = useActiveIcp();
  const profiles = useIcpStore((s) => s.profiles);
  const activeIcpId = useIcpStore((s) => s.activeIcpId);
  const collapsed = useIcpStore((s) => s.collapsedSectionIds);
  const store = useIcpStore.getState;
  const setActiveIcp = useIcpStore((s) => s.setActiveIcp);
  const toggleCollapsed = useIcpStore((s) => s.toggleSectionCollapsed);
  const [dialog, setDialog] = useState<DialogState>(null);

  const estimate = useMemo(
    () => estimateResultCount(leads, profile),
    [leads, profile],
  );
  const usedKeys = useMemo<IcpFilterKey[]>(
    () =>
      (profile?.sections ?? [])
        .flatMap((s) => s.filters)
        .map((f) => f.catalogKey)
        .filter((k): k is IcpFilterKey => Boolean(k)),
    [profile],
  );

  if (!profile) return null;
  const profileId = profile.id;
  const totalFilters = profile.sections.reduce(
    (n, s) => n + s.filters.length,
    0,
  );
  const close = () => setDialog(null);

  return (
    <div className="bento-tile @container min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-teal-700! bg-teal-50 px-4 py-4">
        <div className="min-w-0 flex-[1_1_16rem]">
          <h2 className="text-2xl font-bold tracking-tight text-teal-900">
            ICP filter builder
          </h2>
          <p className="mt-0.5 text-sm text-zinc-600">
            Define who is worth discovering. Quality over volume.
          </p>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <SelectMenu
            value={activeIcpId}
            onChange={setActiveIcp}
            size="sm"
            className="w-[210px] max-w-full"
            options={profiles.map((p) => ({ value: p.id, label: p.name }))}
            placeholder="Select ICP…"
          />
          <div
            className="whitespace-nowrap rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-medium text-teal-800 tabular-nums"
            title="Matching leads in the current lead pool"
          >
            Est. results: {estimate}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setDialog({ kind: "newProfile" })}
          >
            <Plus className="h-3.5 w-3.5" /> New
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => store().duplicateProfile(profileId)}
          >
            <Copy className="h-3.5 w-3.5" /> Duplicate
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={totalFilters === 0}
            onClick={() => setDialog({ kind: "clear" })}
          >
            <Eraser className="h-3.5 w-3.5" /> Clear
          </Button>
        </div>
      </div>

      <div className="space-y-5 bg-zinc-100/70 p-4">
        {profile.sections.map((section, sectionIndex) => {
          const isCollapsed = collapsed.includes(section.id);
          return (
            <section
              key={section.id}
              className="min-w-0 overflow-hidden rounded-xl border border-zinc-300 bg-white shadow-sm"
            >
              <div className="flex min-w-0 flex-wrap items-center gap-2 border-b border-teal-100 bg-teal-50 px-4 py-2.5">
                <button
                  type="button"
                  onClick={() => toggleCollapsed(section.id)}
                  className="flex min-w-0 cursor-pointer items-center gap-2 text-left"
                  aria-expanded={!isCollapsed}
                  aria-label={`${isCollapsed ? "Expand" : "Collapse"} ${section.title}`}
                >
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 shrink-0 text-zinc-400 transition-transform",
                      isCollapsed && "-rotate-90",
                    )}
                  />
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white tabular-nums"
                    aria-hidden
                  >
                    {sectionIndex + 1}
                  </span>
                  <h3
                    className="min-w-0 truncate text-sm font-bold uppercase tracking-[0.08em] text-zinc-900"
                    title={section.title}
                  >
                    {section.title}
                  </h3>
                  <span className="shrink-0 rounded-md bg-zinc-100 px-1.5 py-0.5 text-[11px] font-medium text-zinc-500 tabular-nums">
                    {section.filters.length}
                  </span>
                </button>
                <div className="ml-auto flex shrink-0 items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 border-teal-600 bg-white px-3 text-sm font-semibold text-teal-800 shadow-sm hover:bg-teal-100"
                    onClick={() => setDialog({ kind: "addFilter", section })}
                  >
                    <Plus className="h-4 w-4" /> Add filter
                  </Button>
                  <button
                    type="button"
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-600 shadow-sm hover:bg-zinc-100 hover:text-zinc-900"
                    title="Rename section"
                    aria-label={`Rename ${section.title}`}
                    onClick={() =>
                      setDialog({ kind: "renameSection", section })
                    }
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-rose-300 bg-rose-50 text-rose-600 shadow-sm hover:bg-rose-100"
                    title="Delete section"
                    aria-label={`Delete ${section.title}`}
                    onClick={() =>
                      setDialog({ kind: "deleteSection", section })
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {!isCollapsed && (
                <div className="space-y-2 p-4">
                  {section.description && (
                    <p className="px-1 pb-1 text-sm text-zinc-500">
                      {section.description}
                    </p>
                  )}
                  {section.filters.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-4 py-5 text-center text-sm text-zinc-500">
                      No filters in this section yet.{" "}
                      <button
                        type="button"
                        className="cursor-pointer font-medium text-teal-700 hover:underline"
                        onClick={() =>
                          setDialog({ kind: "addFilter", section })
                        }
                      >
                        Add a filter
                      </button>
                    </div>
                  ) : (
                    section.filters.map((filter) => (
                      <FilterRow
                        key={filter.id}
                        filter={filter}
                        onChange={(patch) =>
                          store().updateFilter(
                            profileId,
                            section.id,
                            filter.id,
                            patch,
                          )
                        }
                        onRemove={() =>
                          store().removeFilter(profileId, section.id, filter.id)
                        }
                      />
                    ))
                  )}
                </div>
              )}
            </section>
          );
        })}

        {profile.sections.length === 0 && (
          <div className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-4 py-8 text-center text-sm text-zinc-500">
            This ICP has no sections. Add a section to start defining your ideal
            customer.
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-dashed border-teal-500 bg-teal-50 px-4 py-3">
          <Button
            variant="success"
            size="lg"
            className="h-11 px-5 text-base font-semibold shadow-md"
            onClick={() => setDialog({ kind: "addSection" })}
          >
            <FolderPlus className="h-5 w-5" /> Add section
          </Button>
          <div className="min-w-0 flex-1 text-sm text-teal-900">
            Group more filters into a new section, e.g. funding signals or
            buying intent.
            <span className="block text-xs text-teal-700/80">
              Changes are saved automatically in this browser.
            </span>
          </div>
        </div>
      </div>

      <TextFieldsDialog
        open={dialog?.kind === "newProfile"}
        onOpenChange={(o) => !o && close()}
        title="New ICP profile"
        description="Start from an empty profile and add your own sections and filters."
        fields={[
          {
            key: "name",
            label: "Profile name",
            placeholder: "e.g. Healthcare mid-market",
            required: true,
          },
        ]}
        submitLabel="Create profile"
        onSubmit={(v) => store().createProfile(v.name.trim())}
      />
      <TextFieldsDialog
        open={dialog?.kind === "addSection"}
        onOpenChange={(o) => !o && close()}
        title="Add section"
        fields={[
          {
            key: "title",
            label: "Section title",
            placeholder: "e.g. Funding signals",
            required: true,
          },
          {
            key: "description",
            label: "Description",
            placeholder: "Optional",
            multiline: true,
          },
        ]}
        submitLabel="Add section"
        onSubmit={(v) =>
          store().addSection(profileId, v.title.trim(), v.description.trim())
        }
      />
      <TextFieldsDialog
        open={dialog?.kind === "renameSection"}
        onOpenChange={(o) => !o && close()}
        title="Rename section"
        fields={[
          { key: "title", label: "Section title", required: true },
          { key: "description", label: "Description", multiline: true },
        ]}
        initial={
          dialog?.kind === "renameSection"
            ? {
                title: dialog.section.title,
                description: dialog.section.description ?? "",
              }
            : undefined
        }
        submitLabel="Save"
        onSubmit={(v) => {
          if (dialog?.kind !== "renameSection") return;
          store().updateSection(profileId, dialog.section.id, {
            title: v.title.trim(),
            description: v.description.trim() || undefined,
          });
        }}
      />
      <ConfirmDialog
        open={dialog?.kind === "deleteSection"}
        onOpenChange={(o) => !o && close()}
        title="Delete section?"
        description={
          dialog?.kind === "deleteSection"
            ? `“${dialog.section.title}” and its ${dialog.section.filters.length} filter(s) will be removed from this ICP.`
            : ""
        }
        confirmLabel="Delete section"
        destructive
        onConfirm={() => {
          if (dialog?.kind === "deleteSection")
            store().deleteSection(profileId, dialog.section.id);
        }}
      />
      <ConfirmDialog
        open={dialog?.kind === "clear"}
        onOpenChange={(o) => !o && close()}
        title="Clear all filters?"
        description="Every filter in this profile is removed. Sections are kept."
        confirmLabel="Clear filters"
        destructive
        onConfirm={() => store().clearProfile(profileId)}
      />
      <AddFilterDialog
        open={dialog?.kind === "addFilter"}
        onOpenChange={(o) => !o && close()}
        usedKeys={usedKeys}
        sectionTitle={dialog?.kind === "addFilter" ? dialog.section.title : ""}
        category={
          dialog?.kind === "addFilter"
            ? sectionCategory(dialog.section)
            : undefined
        }
        onAdd={(filter) => {
          if (dialog?.kind === "addFilter")
            store().addFilter(profileId, dialog.section.id, filter);
        }}
      />
    </div>
  );
}
