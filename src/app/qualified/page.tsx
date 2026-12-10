"use client";

import { PageHeader } from "@/components/shared/page-header";

export default function QualifiedPage() {
  return (
    <div className="flex h-full min-w-0 flex-col gap-3 overflow-hidden">
      <PageHeader
        title="Qualified Leads"
        description="Verified companies. Find and confirm the right contact person before outreach."
      />
      <div className="scrollbar-none min-w-0 flex-1 space-y-3 overflow-y-auto">
        <div className="bento-tile p-6 text-sm text-zinc-500">Contact workspace loads here.</div>
      </div>
    </div>
  );
}
