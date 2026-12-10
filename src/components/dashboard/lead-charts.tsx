"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { Eye } from "lucide-react";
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
/** Every animated series shares one duration and easing so bars, areas and the donut finish together. */
const ANIM = {
  isAnimationActive: true,
  animationBegin: 0,
  animationDuration: 2200,
  animationEasing: "ease-out",
} as const;
const TOOLTIP_STYLE = { borderRadius: 8, borderColor: "#e4e4e7", fontSize: 13 };
const AXIS_TICK = { fontSize: 12, fill: "#52525b" };
const AXIS_LINE = { stroke: "#a1a1aa", strokeWidth: 1.25 };
const AXIS_TITLE = { fontSize: 12, fontWeight: 600, fill: "#3f3f46" };
/** Axis titles tell the reader what each axis measures. */
const xLabel = (value: string) => ({
  value,
  position: "insideBottom" as const,
  offset: 0,
  ...AXIS_TITLE,
});
const yLabel = (value: string) => ({
  value,
  angle: -90,
  position: "insideLeft" as const,
  offset: 4,
  style: { textAnchor: "middle" as const },
  ...AXIS_TITLE,
});

/** Stable pseudo-random 2-9 per day, so mock history looks the same on every render. */
function demoCount(key: string) {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  return 2 + (h % 8);
}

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
    return { label, key, value: 0, demo: 0 };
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
const LABEL_GAP = 17;

/**
 * Work out each label's y so neighbouring labels never sit on top of each other:
 * labels on each side are sorted top to bottom and pushed apart by LABEL_GAP.
 */
function layoutLabelYs(
  values: number[],
  cy: number,
  outerRadius: number,
  startAngle = 0,
) {
  const total = values.reduce((a, b) => a + b, 0) || 1;
  let cum = 0;
  const items = values.map((v, i) => {
    const mid = startAngle + (360 * (cum + v / 2)) / total;
    cum += v;
    const cos = Math.cos(-mid * RAD);
    const y = cy + (outerRadius + 14) * Math.sin(-mid * RAD);
    return { i, y, right: cos >= 0 };
  });
  const out: number[] = [];
  for (const side of [true, false]) {
    const group = items
      .filter((it) => it.right === side)
      .sort((x, y) => x.y - y.y);
    for (let k = 1; k < group.length; k++) {
      group[k].y = Math.max(group[k].y, group[k - 1].y + LABEL_GAP);
    }
    // Keep the lowest label inside the card, pushing the stack back up if needed.
    const limit = cy + outerRadius + 26;
    if (group.length && group[group.length - 1].y > limit) {
      group[group.length - 1].y = limit;
      for (let k = group.length - 2; k >= 0; k--) {
        group[k].y = Math.min(group[k].y, group[k + 1].y - LABEL_GAP);
      }
    }
    for (const g of group) out[g.i] = g.y;
  }
  return out;
}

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
  labelY,
}: SliceLabelProps & { labelY: number }) {
  const color = COLORS[index % COLORS.length];
  const cos = Math.cos(-midAngle * RAD);
  const sin = Math.sin(-midAngle * RAD);
  const sx = cx + outerRadius * cos;
  const sy = cy + outerRadius * sin;
  const mx = cx + (outerRadius + 14) * cos;
  const right = cos >= 0;
  const ex = mx + (right ? 18 : -18);
  const text = name.length > 20 ? `${name.slice(0, 19)}…` : name;
  return (
    <g>
      <circle cx={sx} cy={sy} r={2.5} fill={color} />
      <polyline
        points={`${sx},${sy} ${mx},${labelY} ${ex},${labelY}`}
        fill="none"
        stroke={color}
        strokeWidth={1.25}
      />
      <text
        x={ex + (right ? 5 : -5)}
        y={labelY}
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
    // POC: only a few real runs exist, so quiet days get lighter "demo history" bars.
    for (const point of discoveryByDay) {
      if (point.value === 0) point.demo = demoCount(point.key);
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

  // Donut labels wait for the sweep animation to finish so their leader lines land on the final slice positions.
  const [donutDone, setDonutDone] = useState(false);

  const gridProps = (
    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f4f4f5" />
  );
  const yAxisProps = {
    allowDecimals: false,
    tick: AXIS_TICK,
    axisLine: AXIS_LINE,
    tickLine: AXIS_LINE,
    width: 52,
  } as const;

  return (
    // The wrapper is a size container: columns react to the space next to the sidebar, not the viewport.
    // Eight charts: 4 across x 2 rows on wide screens (rows share the free height), 2 across otherwise.
    <div className="@container flex min-w-0 flex-1 flex-col">
      <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 @2xl:grid-cols-2 @2xl:auto-rows-[minmax(280px,1fr)] @[94rem]:grid-cols-4">
        <ChartCard
          title="Discovery over time"
          subtitle="Last 14 days · light bars are demo history"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={discoveryByDay}>
              {gridProps}
              <XAxis
                dataKey="label"
                label={xLabel("Date")}
                height={46}
                tick={AXIS_TICK}
                axisLine={AXIS_LINE}
                tickLine={AXIS_LINE}
                interval="preserveStartEnd"
                minTickGap={16}
              />
              <YAxis {...yAxisProps} label={yLabel("Leads")} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar
                {...ANIM}
                name="Discovered"
                dataKey="value"
                stackId="d"
                fill="#0f766e"
              />
              <Bar
                {...ANIM}
                name="Earlier runs (demo)"
                dataKey="demo"
                stackId="d"
                fill="#99d5cf"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Leads by source" subtitle="Provider attribution">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
              <Pie
                {...ANIM}
                data={bySource}
                dataKey="value"
                nameKey="name"
                innerRadius="48%"
                outerRadius="68%"
                paddingAngle={2}
                labelLine={false}
                onAnimationEnd={() => setDonutDone(true)}
                label={(p) => {
                  if (!donutDone) return <g />;
                  const lp = p as unknown as SliceLabelProps;
                  const ys = layoutLabelYs(
                    bySource.map((d) => d.value),
                    lp.cy,
                    lp.outerRadius,
                  );
                  return <SliceLabel {...lp} labelY={ys[lp.index] ?? lp.cy} />;
                }}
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
                label={xLabel("Match level")}
                height={46}
                tick={AXIS_TICK}
                axisLine={AXIS_LINE}
                tickLine={AXIS_LINE}
              />
              <YAxis {...yAxisProps} label={yLabel("Leads")} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar
                {...ANIM}
                dataKey="value"
                fill="#1d4ed8"
                radius={[4, 4, 0, 0]}
              />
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
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={AXIS_TICK}
                  axisLine={AXIS_LINE}
                  tickLine={AXIS_LINE}
                  label={xLabel("Leads")}
                  height={46}
                />
                <YAxis
                  type="category"
                  label={yLabel("Industry")}
                  dataKey="name"
                  width={industryLabelWidth + 24}
                  interval={0}
                  tick={<TruncatedTick maxChars={industryMaxChars} />}
                  axisLine={AXIS_LINE}
                  tickLine={AXIS_LINE}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  {...ANIM}
                  dataKey="value"
                  fill="#0f766e"
                  radius={[0, 4, 4, 0]}
                />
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
              <XAxis
                type="number"
                allowDecimals={false}
                tick={AXIS_TICK}
                axisLine={AXIS_LINE}
                tickLine={AXIS_LINE}
                label={xLabel("Leads")}
                height={46}
              />
              <YAxis
                type="category"
                label={yLabel("Stage")}
                dataKey="name"
                width={136}
                interval={0}
                tick={AXIS_TICK}
                axisLine={AXIS_LINE}
                tickLine={AXIS_LINE}
              />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar {...ANIM} dataKey="value" radius={[0, 6, 6, 0]} barSize={22}>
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
                label={xLabel("Employees")}
                height={46}
                tick={AXIS_TICK}
                axisLine={AXIS_LINE}
                tickLine={AXIS_LINE}
                interval={0}
              />
              <YAxis {...yAxisProps} label={yLabel("Leads")} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Area
                {...ANIM}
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
              <XAxis
                type="number"
                allowDecimals={false}
                tick={AXIS_TICK}
                axisLine={AXIS_LINE}
                tickLine={AXIS_LINE}
                label={xLabel("Leads")}
                height={46}
              />
              <YAxis
                type="category"
                label={yLabel("Country")}
                dataKey="name"
                width={136}
                interval={0}
                tick={<TruncatedTick maxChars={14} />}
                axisLine={AXIS_LINE}
                tickLine={AXIS_LINE}
              />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar
                {...ANIM}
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
                label={xLabel("Source")}
                height={46}
                tick={AXIS_TICK}
                axisLine={AXIS_LINE}
                tickLine={AXIS_LINE}
                interval={0}
                tickFormatter={(v: string) =>
                  v.length > 8 ? `${v.slice(0, 7)}…` : v
                }
              />
              <YAxis
                {...yAxisProps}
                label={yLabel("Avg score")}
                domain={[0, 100]}
              />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar {...ANIM} dataKey="value" radius={[6, 6, 0, 0]}>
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

const INFO: Record<string, { what: string; read: string }> = {
  "Discovery over time": {
    what: "How many new leads your discovery runs and imports added each day over the last 14 days.",
    read: "Taller bar = busier day. Dark bars are real leads from this workspace; lighter bars are demo history that fills quiet days in this POC.",
  },
  "Leads by source": {
    what: "Which provider or import each lead came from (Apollo, Hunter, CSV upload and so on).",
    read: "Each coloured slice is one source. The thin line of the same colour leads to its name and lead count; a bigger slice means more leads.",
  },
  "Qualification mix": {
    what: "How well your leads match the active ICP, grouped into High, Good, Review and Low match.",
    read: "Lots of High and Good means discovery is targeting well. A tall Low bar suggests the ICP filters need tightening.",
  },
  "Top industries": {
    what: "The industries that appear most often in your current pipeline.",
    read: "Longer bar = more leads in that industry. Hover a bar for the exact count; long names are shortened here and shown in full on hover.",
  },
  "Pipeline stages": {
    what: "Where every lead currently sits in the five-step workflow, from verification to outreach.",
    read: "Each bar is one stage and the number at its end is the lead count. Leads only move forward after a person approves them.",
  },
  "Company size": {
    what: "How many leads fall into each company-size band (by employee count).",
    read: "The peak shows your most common company size. A shape leaning left means mostly small businesses; leaning right means larger companies.",
  },
  "Leads by country": {
    what: "The countries your leads are located in, top six.",
    read: "Longer bar = more leads in that country. Use it to spot regional focus or gaps.",
  },
  "Match score by source": {
    what: "The average ICP match score (0-100) of leads from each source.",
    read: "Taller bar = that source delivers better-fitting leads on average, so it is a good place to invest more discovery.",
  },
};

function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const info = INFO[title];
  return (
    <div className="bento-tile flex min-h-[280px] min-w-0 flex-col p-5">
      <div className="mb-3 flex min-w-0 shrink-0 items-start justify-between gap-3">
        <div className="min-w-0">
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
        {info && (
          <Popover.Root>
            <Popover.Trigger asChild>
              <button
                type="button"
                aria-label={`What does "${title}" show?`}
                title="What does this graph mean?"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-500 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 data-[state=open]:border-teal-400 data-[state=open]:bg-teal-50 data-[state=open]:text-teal-700"
              >
                <Eye className="h-4 w-4" />
              </button>
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Content
                align="end"
                sideOffset={8}
                collisionPadding={12}
                className="z-50 w-72 rounded-xl border border-zinc-200 bg-white p-4 text-sm shadow-lg outline-none"
              >
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-teal-700">
                  What it shows
                </div>
                <p className="leading-snug text-zinc-700">{info.what}</p>
                <div className="mb-1 mt-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-teal-700">
                  How to read it
                </div>
                <p className="leading-snug text-zinc-700">{info.read}</p>
                <Popover.Arrow className="fill-white stroke-zinc-200" />
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        )}
      </div>
      <div className="min-h-0 flex-1">{children}</div>
    </div>
  );
}
