"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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

const COLORS = ["#0f766e", "#1d4ed8", "#a16207", "#be123c", "#52525b", "#7c3aed", "#0891b2"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const TOOLTIP_STYLE = { borderRadius: 8, borderColor: "#e4e4e7", fontSize: 13 };
const AXIS_TICK = { fontSize: 12, fill: "#71717a" };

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

/** Track an element's content width so chart labels can adapt to the card, not the viewport. */
function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

interface TickProps {
  x?: number;
  y?: number;
  payload?: { value: string };
  maxChars: number;
}

/** Single-line Y tick that truncates with an ellipsis and exposes the full name via <title>. */
function TruncatedTick({ x = 0, y = 0, payload, maxChars }: TickProps) {
  const full = payload?.value ?? "";
  const text = full.length > maxChars ? `${full.slice(0, Math.max(1, maxChars - 1))}…` : full;
  return (
    <text x={x - 8} y={y} dy={4} textAnchor="end" fontSize={12} fill="#52525b">
      <title>{full}</title>
      {text}
    </text>
  );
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
      .slice(0, 8);

    return { discoveryByDay, bySource, byIndustry, byQual };
  }, [leads]);

  const { discoveryByDay, bySource, byIndustry, byQual } = chartData;

  const [industryRef, industryWidth] = useElementWidth<HTMLDivElement>();
  // Reserve at most ~45% of the card for labels. Labels never wrap; they truncate with a tooltip.
  const industryLabelWidth = useMemo(() => {
    const longest = byIndustry.reduce((max, i) => Math.max(max, i.name.length), 0);
    const wanted = longest * 6.6 + 20;
    const cap = industryWidth > 0 ? industryWidth * 0.45 : 200;
    return Math.round(Math.min(Math.max(wanted, 72), Math.max(cap, 72), 220));
  }, [byIndustry, industryWidth]);
  const industryMaxChars = Math.max(6, Math.floor((industryLabelWidth - 16) / 6.4));

  // Colours stay tied to each source's slice index in the donut.
  const sourceLegend = useMemo(() => {
    const leftOrder = ["Hunter", "Google Business", "PhantomBuster"];
    const items = bySource.map((s, i) => ({ ...s, color: COLORS[i % COLORS.length] }));
    const left = leftOrder
      .map((name) => items.find((s) => s.name === name))
      .filter((s): s is (typeof items)[number] => Boolean(s));
    const right = items.filter((s) => !leftOrder.includes(s.name));
    return { left, right };
  }, [bySource]);

  return (
    // The wrapper is a size container: columns react to the space next to the sidebar, not the viewport.
    // 2x2 on wide containers; the grid fills the remaining page height so there is no empty space below.
    <div className="@container h-full min-w-0">
      <div className="grid h-full min-w-0 grid-cols-1 gap-3 @xl:grid-cols-2 @xl:grid-rows-[repeat(2,minmax(280px,340px))]">
        <ChartCard title="Discovery over time" subtitle="Last 14 days">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={discoveryByDay}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f4f4f5" />
              <XAxis
                dataKey="label"
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
                interval="preserveStartEnd"
                minTickGap={16}
              />
              <YAxis
                allowDecimals={false}
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
                width={28}
              />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="value" fill="#0f766e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Leads by source" subtitle="Provider attribution">
          {/* Legend sits under the donut when the card is narrow, and either side when it is wide. */}
          <div className="@container h-full min-w-0">
            <div className="grid h-full min-w-0 grid-cols-1 content-center items-center gap-2 @min-[360px]:grid-cols-[minmax(0,1fr)_minmax(150px,1.5fr)_minmax(0,1fr)] @min-[360px]:gap-1.5">
              <div className="order-2 min-w-0 @min-[360px]:order-1">
                <SourceLegend items={sourceLegend.left} align="left" />
              </div>
              <div className="order-1 h-full min-h-[200px] min-w-0 @min-[360px]:order-2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={bySource}
                      dataKey="value"
                      nameKey="name"
                      innerRadius="58%"
                      outerRadius="86%"
                      paddingAngle={2}
                    >
                      {bySource.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="order-3 min-w-0">
                <SourceLegend items={sourceLegend.right} align="right" />
              </div>
            </div>
          </div>
        </ChartCard>

        <ChartCard title="Qualification mix" subtitle="ICP match labels">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byQual}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f4f4f5" />
              <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} />
              <YAxis
                allowDecimals={false}
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
                width={28}
              />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="value" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Top industries" subtitle="Current pipeline">
          <div ref={industryRef} className="h-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byIndustry} layout="vertical" margin={{ left: 0, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f4f4f5" />
                <XAxis type="number" allowDecimals={false} hide />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={industryLabelWidth}
                  interval={0}
                  tick={<TruncatedTick maxChars={industryMaxChars} />}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="value" fill="#0f766e" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>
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
    <div
      className={`flex min-w-0 flex-row flex-wrap justify-center gap-x-4 gap-y-1.5 @min-[360px]:flex-col @min-[360px]:flex-nowrap @min-[360px]:justify-start @min-[360px]:gap-y-2 ${
        align === "left" ? "@min-[360px]:items-end" : "@min-[360px]:items-start"
      }`}
    >
      {items.map((s) => (
        <div
          key={s.name}
          title={s.name}
          className={`flex min-w-0 items-center gap-1.5 text-[11px] leading-tight text-zinc-600 ${
            align === "left" ? "@min-[360px]:flex-row-reverse @min-[360px]:text-right" : ""
          }`}
        >
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
          <span className="min-w-0 truncate">{s.name}</span>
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
    <div className="bento-tile flex min-h-[280px] min-w-0 flex-col p-5">
      <div className="mb-3 min-w-0 shrink-0">
        <div className="truncate text-base font-semibold text-zinc-900" title={title}>
          {title}
        </div>
        <div className="truncate text-sm text-zinc-500" title={subtitle}>
          {subtitle}
        </div>
      </div>
      <div className="min-h-0 flex-1">{children}</div>
    </div>
  );
}
