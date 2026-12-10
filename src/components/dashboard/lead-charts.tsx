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

  // Size the industry axis to the longest label so each name stays on a single line.
  const industryLabelWidth = useMemo(() => {
    const longest = byIndustry.reduce((max, i) => Math.max(max, i.name.length), 0);
    return Math.min(Math.max(longest * 7 + 12, 104), 200);
  }, [byIndustry]);

  // Legend split: Hunter / Google Business / PhantomBuster on the left,
  // Apollo / Public Directory / Manual (then any others) on the right.
  // Colours stay tied to each source's slice index in the donut.
  const sourceLegend = useMemo(() => {
    const leftOrder = ["Hunter", "Google Business", "PhantomBuster"];
    const rightOrder = ["Apollo", "Public Directory", "Manual"];
    const items = bySource.map((s, i) => ({ ...s, color: COLORS[i % COLORS.length] }));
    const left = leftOrder
      .map((name) => items.find((s) => s.name === name))
      .filter((s): s is (typeof items)[number] => Boolean(s));
    const right = [
      ...rightOrder
        .map((name) => items.find((s) => s.name === name))
        .filter((s): s is (typeof items)[number] => Boolean(s)),
      ...items.filter((s) => ![...leftOrder, ...rightOrder].includes(s.name)),
    ];
    return { left, right };
  }, [bySource]);

  return (
    <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,0.85fr)_minmax(0,1.6fr)]">
      <ChartCard title="Discovery over time" subtitle="Last 14 days">
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={discoveryByDay}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f4f4f5" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 12, fill: "#71717a" }}
              axisLine={false}
              tickLine={false}
              interval={2}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 12, fill: "#71717a" }}
              axisLine={false}
              tickLine={false}
              width={28}
            />
            <Tooltip contentStyle={{ borderRadius: 8, borderColor: "#e4e4e7", fontSize: 13 }} />
            <Bar dataKey="value" fill="#0f766e" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Leads by source" subtitle="Provider attribution">
        <div className="grid h-[200px] grid-cols-[minmax(0,1fr)_152px_minmax(0,1fr)] items-center gap-1.5">
          <SourceLegend items={sourceLegend.left} align="left" />
          <ResponsiveContainer width="100%" height={196}>
            <PieChart>
              <Pie
                data={bySource}
                dataKey="value"
                nameKey="name"
                innerRadius={48}
                outerRadius={74}
                paddingAngle={2}
              >
                {bySource.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 8, borderColor: "#e4e4e7", fontSize: 13 }} />
            </PieChart>
          </ResponsiveContainer>
          <SourceLegend items={sourceLegend.right} align="right" />
        </div>
      </ChartCard>

      <ChartCard title="Qualification mix" subtitle="ICP match labels">
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={byQual}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f4f4f5" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 12, fill: "#71717a" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 12, fill: "#71717a" }}
              axisLine={false}
              tickLine={false}
              width={28}
            />
            <Tooltip contentStyle={{ borderRadius: 8, borderColor: "#e4e4e7", fontSize: 13 }} />
            <Bar dataKey="value" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Top industries" subtitle="Current pipeline">
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={byIndustry} layout="vertical" margin={{ left: 8, right: 8 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f4f4f5" />
            <XAxis type="number" allowDecimals={false} hide />
            <YAxis
              type="category"
              dataKey="name"
              width={industryLabelWidth + 16}
              tickMargin={16}
              interval={0}
              tick={{ fontSize: 12, fill: "#52525b" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip contentStyle={{ borderRadius: 8, borderColor: "#e4e4e7", fontSize: 13 }} />
            <Bar dataKey="value" fill="#0f766e" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

function SourceLegend({
  items,
  align,
}: {
  items: { name: string; color: string }[];
  align: "left" | "right";
}) {
  return (
    <div className={`flex flex-col gap-2 ${align === "left" ? "items-end" : "items-start"}`}>
      {items.map((s) => (
        <div
          key={s.name}
          className={`flex items-center gap-1.5 text-[11px] leading-tight text-zinc-600 ${
            align === "left" ? "flex-row-reverse text-right" : ""
          }`}
        >
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ background: s.color }}
          />
          {s.name}
        </div>
      ))}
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
    <div className="bento-tile p-5">
      <div className="mb-3">
        <div className="text-base font-semibold text-zinc-900">{title}</div>
        <div className="text-sm text-zinc-500">{subtitle}</div>
      </div>
      {children}
    </div>
  );
}
