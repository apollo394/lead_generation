"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table";
import {
  ArrowRight,
  ChevronDown,
  Download,
  Eye,
  Search,
  SendToBack,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  QualificationBadge,
  ScorePill,
  SourceBadge,
  VerificationBadge,
} from "@/components/shared/status-badge";
import { downloadCsv, formatDate } from "@/lib/utils";
import { useLeadStore } from "@/store/lead-store";
import type { Lead } from "@/types";
import { LeadQuickView } from "./lead-quick-view";

export function LeadsTable({ leads }: { leads: Lead[] }) {
  const sendToVerification = useLeadStore((s) => s.sendToVerification);
  const [sorting, setSorting] = useState<SortingState>([{ id: "score", desc: true }]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({
    revenue: false,
    updated: false,
  });
  const [quickViewId, setQuickViewId] = useState<string | null>(null);
  const [sourceFilter, setSourceFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const filtered = useMemo(() => {
    return leads.filter((lead) => {
      if (sourceFilter !== "all" && lead.source.type !== sourceFilter) return false;
      if (statusFilter !== "all" && lead.verification.status !== statusFilter) return false;
      return true;
    });
  }, [leads, sourceFilter, statusFilter]);

  const columns = useMemo<ColumnDef<Lead>[]>(
    () => [
      {
        id: "select",
        header: ({ table }) => (
          <Checkbox
            checked={table.getIsAllPageRowsSelected()}
            onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
            aria-label="Select all"
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(v) => row.toggleSelected(!!v)}
            aria-label="Select row"
          />
        ),
        enableSorting: false,
      },
      {
        accessorKey: "company.name",
        id: "company",
        header: "Company",
        cell: ({ row }) => (
          <div>
            <div className="font-medium text-zinc-900">{row.original.company.name}</div>
            <div className="text-xs text-zinc-500">{row.original.company.industry}</div>
          </div>
        ),
      },
      {
        id: "contact",
        header: "Contact",
        accessorFn: (row) => row.contact.fullName,
        cell: ({ row }) => (
          <div>
            <div className="text-sm text-zinc-900">{row.original.contact.fullName}</div>
            <div className="text-xs text-zinc-500">{row.original.contact.jobTitle}</div>
          </div>
        ),
      },
      {
        id: "location",
        header: "Location",
        accessorFn: (row) =>
          `${row.company.location.city}, ${row.company.location.state || row.company.location.country}`,
        cell: ({ getValue }) => (
          <span className="text-sm text-zinc-600">{String(getValue())}</span>
        ),
      },
      {
        id: "size",
        header: "Size",
        accessorFn: (row) => row.company.companySize,
      },
      {
        id: "revenue",
        header: "Revenue",
        accessorFn: (row) => row.company.annualRevenue || "—",
      },
      {
        id: "source",
        header: "Source",
        cell: ({ row }) => (
          <SourceBadge type={row.original.source.type} name={row.original.source.name} />
        ),
      },
      {
        id: "score",
        header: "Score",
        accessorFn: (row) => row.qualification.score,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <ScorePill score={row.original.qualification.score} />
            <QualificationBadge label={row.original.qualification.label} />
          </div>
        ),
      },
      {
        id: "verification",
        header: "Verification",
        accessorFn: (row) => row.verification.status,
        cell: ({ row }) => <VerificationBadge status={row.original.verification.status} />,
      },
      {
        id: "updated",
        header: "Updated",
        accessorFn: (row) => row.updatedAt,
        cell: ({ getValue }) => (
          <span className="text-xs text-zinc-500">{formatDate(String(getValue()))}</span>
        ),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setQuickViewId(row.original.id)}
              aria-label="Quick view"
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Link
              href={`/verification?lead=${row.original.id}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
              aria-label="Open verification"
              title="Open verification"
            >
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ),
      },
    ],
    []
  );

  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting, globalFilter, rowSelection, columnVisibility },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    globalFilterFn: (row, _columnId, filterValue) => {
      const q = String(filterValue).toLowerCase();
      const lead = row.original;
      return (
        lead.company.name.toLowerCase().includes(q) ||
        lead.contact.fullName.toLowerCase().includes(q) ||
        lead.company.industry.toLowerCase().includes(q) ||
        lead.contact.jobTitle.toLowerCase().includes(q)
      );
    },
    initialState: { pagination: { pageSize: 10 } },
    getRowId: (row) => row.id,
  });

  const selectedIds = Object.keys(rowSelection).filter((id) => rowSelection[id]);
  const quickLead = leads.find((l) => l.id === quickViewId) || null;

  function exportSelected() {
    const rows = (selectedIds.length
      ? filtered.filter((l) => selectedIds.includes(l.id))
      : filtered
    ).map((l) => ({
      company: l.company.name,
      contact: l.contact.fullName,
      title: l.contact.jobTitle,
      email: l.contact.email || "",
      industry: l.company.industry,
      location: `${l.company.location.city}, ${l.company.location.country}`,
      size: l.company.companySize,
      revenue: l.company.annualRevenue || "",
      source: l.source.name,
      score: l.qualification.score,
      verification: l.verification.status,
      website: l.company.website || "",
      linkedin: l.contact.linkedInUrl || "",
    }));
    downloadCsv("simpli-leads-export.csv", rows);
  }

  return (
    <div className="rounded-xl border border-zinc-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="flex flex-wrap items-center gap-2 border-b border-zinc-200 px-4 py-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-zinc-400" />
          <Input
            className="pl-8"
            placeholder="Search company, contact, industry…"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
          />
        </div>
        <select
          className="h-9 rounded-md border border-zinc-200 bg-white px-2 text-sm"
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
        >
          <option value="all">All sources</option>
          <option value="apollo">Apollo</option>
          <option value="google_business">Google Business</option>
          <option value="phantombuster">PhantomBuster</option>
          <option value="hunter">Hunter</option>
          <option value="public_directory">Public Directory</option>
          <option value="manual">Manual</option>
        </select>
        <select
          className="h-9 rounded-md border border-zinc-200 bg-white px-2 text-sm"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All statuses</option>
          <option value="pending_verification">Pending</option>
          <option value="in_review">In review</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
          <option value="needs_more_information">Needs info</option>
        </select>
        <details className="relative">
          <summary className="flex h-9 cursor-pointer list-none items-center gap-1 rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-700">
            Columns <ChevronDown className="h-3.5 w-3.5" />
          </summary>
          <div className="absolute right-0 z-20 mt-1 w-44 rounded-lg border border-zinc-200 bg-white p-2 shadow-lg">
            {table
              .getAllColumns()
              .filter((c) => c.getCanHide())
              .map((column) => (
                <label
                  key={column.id}
                  className="flex items-center gap-2 rounded px-2 py-1.5 text-xs text-zinc-700 hover:bg-zinc-50"
                >
                  <Checkbox
                    checked={column.getIsVisible()}
                    onCheckedChange={(v) => column.toggleVisibility(!!v)}
                  />
                  {column.id}
                </label>
              ))}
          </div>
        </details>
        <Button variant="outline" size="sm" onClick={exportSelected}>
          <Download className="h-3.5 w-3.5" />
          CSV
        </Button>
        <Button
          size="sm"
          disabled={selectedIds.length === 0}
          onClick={() => {
            sendToVerification(selectedIds);
            setRowSelection({});
          }}
        >
          <SendToBack className="h-3.5 w-3.5" />
          Send to verification ({selectedIds.length})
        </Button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50/80 text-xs uppercase tracking-wide text-zinc-500">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-3 py-2.5 font-medium"
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    <div className="flex cursor-pointer items-center gap-1 select-none">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {{
                        asc: " ↑",
                        desc: " ↓",
                      }[header.column.getIsSorted() as string] ?? null}
                    </div>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center text-sm text-zinc-500">
                  No leads match the current ICP and table filters.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-zinc-100 transition-colors hover:bg-zinc-50/80"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-3 py-3 align-middle">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between px-4 py-3 text-sm text-zinc-500">
        <div>
          {filtered.length} leads · page {table.getState().pagination.pageIndex + 1} of{" "}
          {table.getPageCount() || 1}
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next
          </Button>
        </div>
      </div>

      <LeadQuickView lead={quickLead} open={!!quickLead} onClose={() => setQuickViewId(null)} />
    </div>
  );
}
