"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CompanySize, Lead } from "@/types";
import { sourceTypeLabels } from "@/lib/labels";

const COLORS = [
  "#0f766e",
  "#1d4ed8",
  "#a16207",
  "#be123c",
  "#52525b",
  "#7c3aed",
  "#0891b2",
];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const TOOLTIP_STYLE = { borderRadius: 8, borderColor: "#e4e4e7", fontSize: 13 };
const AXIS_TICK = { fontSize: 12, fill: "#71717a" };

/** Build a stable 14-day window from lead data (no wall-clock Date.now). */
function buildDiscoverySeries(leads: Lead[]) {
  const dayKeys = leads
    .map((l) => l.source.discoveredAt.slice(0, 10))
    .filter(Boolean);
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
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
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
  const text =
    full.length > maxChars
      ? `${full.slice(0, Math.max(1, maxChars - 1))}…`
      : full;
  return (
    <text x={x - 8} y={y} dy={4} textAnchor="end" fontSize={12} fill="#52525b">
      <title>{full}</title>
      {text}
    </text>
  );
}

const COMPANY_SIZES: CompanySize[] = [
  "1-10",
  "11-50",
  "51-200",
  "201-500",
  "501-1000",
  "1000+",
];

/** Where each lead currently sits in the five-step workflow. */
const STAGES = [
  {
    name: "In verification",
    color: "#a16207",
    match: [
      "discovered",
      "pending_verification",
      "in_review",
      "needs_more_information",
    ],
  },
  { name: "Verified", color: "#0f766e", match: ["verified"] },
  { name: "Contact set", color: "#1d4ed8", match: ["contact_identified"] },
  {
    name: "In outreach",
    color: "#7c3aed",
    match: [
      "outreach_draft_ready",
      "outreach_contacted",
      "outreach_follow_up",
      "outreach_responded",
      "outreach_not_interested",
    ],
  },
  { name: "Rejected", color: "#be123c", match: ["rejected"] },
] as const;

interface SliceLabelProps {
  cx: number;
  cy: number;
  midAngle: number;
  outerRadius: number;
  index: number;
  name: string;
  value: number;
}

const RAD = Math.PI / 180;

/**
 * Leader-line label for the donut: a dot on the slice edge, an elbow line in the slice colour,
 * then the provider name and count, so each name is visibly tied to its colour.
 */
function SliceLabel({
  cx,
  cy,
  midAngle,
  outerRadius,
  index,
  name,
  value,
}: SliceLabelProps) {
  const color = COLORS[index % COLORS.length];
  const cos = Math.cos(-midAngle * RAD);
  const sin = Math.sin(-midAngle * RAD);
  const sx = cx + outerRadius * cos;
  const sy = cy + outerRadius * sin;
  const elbow = outerRadius + (index % 2 === 0 ? 12 : 26);
  const mx = cx + elbow * cos;
  const my = cy + elbow * sin;
  const right = cos >= 0;
  const ex = mx + (right ? 14 : -14);
  const text = name.length > 15 ? `${name.slice(0, 14)}…` : name;
  return (
    <g>
      <circle cx={sx} cy={sy} r={2.5} fill={color} />
      <polyline
        points={`${sx},${sy} ${mx},${my} ${ex},${my}`}
        fill="none"
        stroke={color}
        strokeWidth={1.25}
      />
      <text
        x={ex + (right ? 5 : -5)}
        y={my}
        dy={4}
        textAnchor={right ? "start" : "end"}
        fontSize={12}
        fill="#3f3f46"
      >
        <title>{`${name}: ${value}`}</title>
        {text}{" "}
        <tspan fontWeight={600} fill="#18181b">
          {value}
        </tspan>
      </text>
    </g>
  );
}

export function LeadCharts({ leads }: { leads: Lead[] }) {
  const chartData = useMemo(() => {
    const bySourceMap = new Map<string, number>();
    const byIndustryMap = new Map<string, number>();
    const byCountryMap = new Map<string, number>();
    const scoreBySource = new Map<string, { total: number; n: number }>();
    const bySize = new Map<string, number>(COMPANY_SIZES.map((s) => [s, 0]));
    const byQual = [
      { label: "High", value: 0 },
      { label: "Good", value: 0 },
      { label: "Review", value: 0 },
      { label: "Low", value: 0 },
    ];

    const discoveryByDay = buildDiscoverySeries(leads);
    const stages = STAGES.map((st) => ({
      name: st.name,
      color: st.color,
      value: 0,
    }));

    for (const lead of leads) {
      const source = sourceTypeLabels[lead.source.type];
      bySourceMap.set(source, (bySourceMap.get(source) || 0) + 1);
      byIndustryMap.set(
        lead.company.industry,
        (byIndustryMap.get(lead.company.industry) || 0) + 1,
      );
      const country = lead.company.location.country || "Unknown";
      byCountryMap.set(country, (byCountryMap.get(country) || 0) + 1);
      const sc = scoreBySource.get(source) ?? { total: 0, n: 0 };
      sc.total += lead.qualification.score;
      sc.n += 1;
      scoreBySource.set(source, sc);
      bySize.set(
        lead.company.companySize,
        (bySize.get(lead.company.companySize) || 0) + 1,
      );
      if (lead.qualification.label === "high_match") byQual[0].value += 1;
      if (lead.qualification.label === "good_match") byQual[1].value += 1;
      if (lead.qualification.label === "needs_review") byQual[2].value += 1;
      if (lead.qualification.label === "low_match") byQual[3].value += 1;
      const stageIndex = STAGES.findIndex((st) =>
        (st.match as readonly string[]).includes(lead.status),
      );
      if (stageIndex >= 0) stages[stageIndex].value += 1;
      const day = lead.source.discoveredAt.slice(0, 10);
      const point = discoveryByDay.find((p) => p.key === day);
      if (point) point.value += 1;
    }

    const top = (m: Map<string, number>, n: number) =>
      Array.from(m.entries())
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, n);

    return {
      discoveryByDay,
      bySource: Array.from(bySourceMap.entries()).map(([name, value]) => ({
        name,
        value,
      })),
      byIndustry: top(byIndustryMap, 8),
      byCountry: top(byCountryMap, 6),
      byQual,
      stages,
      bySize: COMPANY_SIZES.map((s) => ({
        name: s,
        value: bySize.get(s) ?? 0,
      })),
      scoreBySource: Array.from(scoreBySource.entries())
        .map(([name, v]) => ({ name, value: Math.round(v.total / v.n) }))
        .sort((a, b) => b.value - a.value),
    };
  }, [leads]);

  const {
    discoveryByDay,
    bySource,
    byIndustry,
    byCountry,
    byQual,
    stages,
    bySize,
    scoreBySource,
  } = chartData;

  const [industryRef, industryWidth] = useElementWidth<HTMLDivElement>();
  // Reserve at most ~45% of the card for labels. Labels never wrap; they truncate with a tooltip.
  const industryLabelWidth = useMemo(() => {
    const longest = byIndustry.reduce(
      (max, i) => Math.max(max, i.name.length),
      0,
    );
    const wanted = longest * 6.6 + 20;
    const cap = industryWidth > 0 ? industryWidth * 0.45 : 200;
    return Math.round(Math.min(Math.max(wanted, 72), Math.max(cap, 72), 220));
  }, [byIndustry, industryWidth]);
  const industryMaxChars = Math.max(
    6,
    Math.floor((industryLabelWidth - 16) / 6.4),
  );

  const gridProps = (
    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f4f4f5" />
  );
  const yAxisProps = {
    allowDecimals: false,
    tick: AXIS_TICK,
    axisLine: false,
    tickLine: false,
    width: 28,
  } as const;

  return (
    // The wrapper is a size container: columns react to the space next to the sidebar, not the viewport.
    // Eight charts: 4 across x 2 rows on wide screens (rows share the free height), 2 across otherwise.
    <div className="@container flex min-w-0 flex-1 flex-col">
      <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 @2xl:grid-cols-2 @2xl:auto-rows-[minmax(280px,1fr)] @[94rem]:grid-cols-4">
        <ChartCard title="Discovery over time" subtitle="Last 14 days">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={discoveryByDay}>
              {gridProps}
              <XAxis
                dataKey="label"
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
                interval="preserveStartEnd"
                minTickGap={16}
              />
              <YAxis {...yAxisProps} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="value" fill="#0f766e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Leads by source" subtitle="Provider attribution">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
              <Pie
                data={bySource}
                dataKey="value"
                nameKey="name"
                innerRadius="48%"
                outerRadius="68%"
                paddingAngle={2}
                labelLine={false}
                label={(p) => (
                  <SliceLabel {...(p as unknown as SliceLabelProps)} />
                )}
              >
                {bySource.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={TOOLTIP_STYLE} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Qualification mix" subtitle="ICP match labels">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byQual}>
              {gridProps}
              <XAxis
                dataKey="label"
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
              />
              <YAxis {...yAxisProps} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="value" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Top industries" subtitle="Current pipeline">
          <div ref={industryRef} className="h-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={byIndustry}
                layout="vertical"
                margin={{ left: 0, right: 12 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="#f4f4f5"
                />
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

        <ChartCard
          title="Pipeline stages"
          subtitle="Where every lead sits right now"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={stages}
              layout="vertical"
              margin={{ left: 0, right: 28 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                horizontal={false}
                stroke="#f4f4f5"
              />
              <XAxis type="number" allowDecimals={false} hide />
              <YAxis
                type="category"
                dataKey="name"
                width={112}
                interval={0}
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={22}>
                {stages.map((s) => (
                  <Cell key={s.name} fill={s.color} />
                ))}
                <LabelList
                  dataKey="value"
                  position="right"
                  fontSize={12}
                  fill="#3f3f46"
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Company size" subtitle="Employees per lead company">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={bySize} margin={{ left: 0, right: 22, top: 8 }}>
              <defs>
                <linearGradient id="sizeFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7c3aed" stopOpacity={0.45} />
                  <stop offset="100%" stopColor="#7c3aed" stopOpacity={0.04} />
                </linearGradient>
              </defs>
              {gridProps}
              <XAxis
                dataKey="name"
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
                interval={0}
              />
              <YAxis {...yAxisProps} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#7c3aed"
                strokeWidth={2.5}
                fill="url(#sizeFill)"
                dot={{ r: 3, fill: "#7c3aed" }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Leads by country" subtitle="Top locations">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={byCountry}
              layout="vertical"
              margin={{ left: 0, right: 28 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                horizontal={false}
                stroke="#f4f4f5"
              />
              <XAxis type="number" allowDecimals={false} hide />
              <YAxis
                type="category"
                dataKey="name"
                width={112}
                interval={0}
                tick={<TruncatedTick maxChars={14} />}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar
                dataKey="value"
                fill="#0891b2"
                radius={[0, 6, 6, 0]}
                barSize={20}
              >
                <LabelList
                  dataKey="value"
                  position="right"
                  fontSize={12}
                  fill="#3f3f46"
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Match score by source"
          subtitle="Average ICP score (0-100)"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={scoreBySource} margin={{ top: 18 }}>
              {gridProps}
              <XAxis
                dataKey="name"
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
                interval={0}
                tickFormatter={(v: string) =>
                  v.length > 8 ? `${v.slice(0, 7)}…` : v
                }
              />
              <YAxis {...yAxisProps} domain={[0, 100]} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {scoreBySource.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
                <LabelList
                  dataKey="value"
                  position="top"
                  fontSize={12}
                  fill="#3f3f46"
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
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
        <div
          className="truncate text-base font-semibold text-zinc-900"
          title={title}
        >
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
