"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Lead } from "@/types";
import { sourceTypeLabels } from "@/lib/labels";

const COLORS = ["#0f766e", "#1d4ed8", "#a16207", "#be123c", "#52525b", "#7c3aed"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Build a stable 14-day window from lead data (no wall-clock Date.now). */
function buildDiscoverySeries(leads: Lead[]) {
  const dayKeys = leads.map((l) => l.source.discoveredAt.slice(0, 10)).filter(Boolean);
  const endKey =
    dayKeys.sort().at(-1) ??
    // Stable fallback for empty datasets (POC reference day)
    "2026-03-09";

  const [ey, em, ed] = endKey.split("-").map(Number);
  const endUtc = Date.UTC(ey, em - 1, ed);

  return Array.from({ length: 14 }, (_, i) => {
    const ms = endUtc - (13 - i) * 24 * 60 * 60 * 1000;
    const d = new Date(ms);
    const key = d.toISOString().slice(0, 10);
    const label = `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
    return { label, key, value: 0 };
  });
}

export function LeadCharts({ leads }: { leads: Lead[] }) {
  const chartData = useMemo(() => {
    const bySourceMap = new Map<string, number>();
    const byIndustryMap = new Map<string, number>();
    const byQual = [
      { label: "High", value: 0 },
      { label: "Good", value: 0 },
      { label: "Review", value: 0 },
      { label: "Low", value: 0 },
    ];

    const discoveryByDay = buildDiscoverySeries(leads);

    for (const lead of leads) {
      const source = sourceTypeLabels[lead.source.type];
      bySourceMap.set(source, (bySourceMap.get(source) || 0) + 1);
      byIndustryMap.set(
        lead.company.industry,
        (byIndustryMap.get(lead.company.industry) || 0) + 1
      );
      if (lead.qualification.label === "high_match") byQual[0].value += 1;
      if (lead.qualification.label === "good_match") byQual[1].value += 1;
      if (lead.qualification.label === "needs_review") byQual[2].value += 1;
      if (lead.qualification.label === "low_match") byQual[3].value += 1;
      const day = lead.source.discoveredAt.slice(0, 10);
      const point = discoveryByDay.find((p) => p.key === day);
      if (point) point.value += 1;
    }

    const bySource = Array.from(bySourceMap.entries()).map(([name, value]) => ({
      name,
      value,
    }));
    const byIndustry = Array.from(byIndustryMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);

    return { discoveryByDay, bySource, byIndustry, byQual };
  }, [leads]);

  const { discoveryByDay, bySource, byIndustry, byQual } = chartData;

  return (
    <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-4">
      <ChartCard title="Discovery over time" subtitle="Last 14 days">
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={discoveryByDay}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f4f4f5" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: "#a1a1aa" }}
              axisLine={false}
              tickLine={false}
              interval={2}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 10, fill: "#a1a1aa" }}
              axisLine={false}
              tickLine={false}
              width={24}
            />
            <Tooltip contentStyle={{ borderRadius: 8, borderColor: "#e4e4e7", fontSize: 12 }} />
            <Bar dataKey="value" fill="#0f766e" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Leads by source" subtitle="Provider attribution">
        <ResponsiveContainer width="100%" height={180}>
          <PieChart>
            <Pie
              data={bySource}
              dataKey="value"
              nameKey="name"
              innerRadius={42}
              outerRadius={68}
              paddingAngle={2}
            >
              {bySource.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={{ borderRadius: 8, borderColor: "#e4e4e7", fontSize: 12 }} />
          </PieChart>
        </ResponsiveContainer>
        <div className="mt-1 flex flex-wrap gap-2">
          {bySource.map((s, i) => (
            <div key={s.name} className="flex items-center gap-1.5 text-[11px] text-zinc-500">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: COLORS[i % COLORS.length] }}
              />
              {s.name}
            </div>
          ))}
        </div>
      </ChartCard>

      <ChartCard title="Qualification mix" subtitle="ICP match labels">
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={byQual}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f4f4f5" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: "#a1a1aa" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 10, fill: "#a1a1aa" }}
              axisLine={false}
              tickLine={false}
              width={24}
            />
            <Tooltip contentStyle={{ borderRadius: 8, borderColor: "#e4e4e7", fontSize: 12 }} />
            <Bar dataKey="value" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Top industries" subtitle="Current pipeline">
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={byIndustry} layout="vertical" margin={{ left: 8, right: 8 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f4f4f5" />
            <XAxis type="number" allowDecimals={false} hide />
            <YAxis
              type="category"
              dataKey="name"
              width={92}
              tick={{ fontSize: 10, fill: "#71717a" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip contentStyle={{ borderRadius: 8, borderColor: "#e4e4e7", fontSize: 12 }} />
            <Bar dataKey="value" fill="#0f766e" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="mb-3">
        <div className="text-sm font-medium text-zinc-900">{title}</div>
        <div className="text-xs text-zinc-400">{subtitle}</div>
      </div>
      {children}
    </div>
  );
}
