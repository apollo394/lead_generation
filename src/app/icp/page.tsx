"use client";

import { PageHeader } from "@/components/shared/page-header";

export default function IcpPage() {
  return (
    <div className="flex h-full min-w-0 flex-col gap-3 overflow-hidden">
      <PageHeader
        title="ICP Builder"
        description="Define who is worth discovering, then run discovery jobs. Discovered leads always go to human verification."
      />
      <div className="scrollbar-none min-w-0 flex-1 space-y-3 overflow-y-auto">
        <div className="bento-tile p-6 text-sm text-zinc-500">ICP builder loads here.</div>
      </div>
    </div>
  );
}
