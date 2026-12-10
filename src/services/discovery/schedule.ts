import type { CronSchedule } from "@/types";

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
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

export const TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
];

interface CronFields {
  minutes: number[];
  hours: number[];
  doms: number[];
  months: number[];
  dows: number[];
  domAny: boolean;
  dowAny: boolean;
}

function parseField(raw: string, min: number, max: number): number[] | null {
  const out = new Set<number>();
  for (const part of raw.split(",")) {
    const [rangePart, stepPart] = part.split("/");
    const step = stepPart === undefined ? 1 : Number(stepPart);
    if (!Number.isInteger(step) || step < 1) return null;
    let lo: number;
    let hi: number;
    if (rangePart === "*") {
      lo = min;
      hi = max;
    } else if (/^\d+-\d+$/.test(rangePart)) {
      [lo, hi] = rangePart.split("-").map(Number);
    } else if (/^\d+$/.test(rangePart)) {
      lo = Number(rangePart);
      hi = stepPart === undefined ? lo : max;
    } else {
      return null;
    }
    if (lo < min || hi > max || lo > hi) return null;
    for (let v = lo; v <= hi; v += step) out.add(v);
  }
  return out.size ? [...out].sort((a, b) => a - b) : null;
}

/** Parse a standard five-field cron expression. Returns null when invalid. */
export function parseCron(expr: string): CronFields | null {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) return null;
  const [m, h, dom, mon, dow] = parts;
  const minutes = parseField(m, 0, 59);
  const hours = parseField(h, 0, 23);
  const doms = parseField(dom, 1, 31);
  const months = parseField(mon, 1, 12);
  const dowRaw = parseField(dow, 0, 7);
  if (!minutes || !hours || !doms || !months || !dowRaw) return null;
  const dows = [...new Set(dowRaw.map((d) => (d === 7 ? 0 : d)))].sort((a, b) => a - b);
  return {
    minutes,
    hours,
    doms,
    months,
    dows,
    domAny: dom === "*",
    dowAny: dow === "*",
  };
}

export function isValidCron(expr: string): boolean {
  return parseCron(expr) !== null;
}

/** Every schedule frequency compiles to a cron expression so next-run logic lives in one place. */
export function scheduleToCron(
  s: Pick<CronSchedule, "frequency" | "weekdays" | "cronExpression" | "time">
): string {
  if (s.frequency === "custom") return s.cronExpression.trim();
  const [hh, mm] = s.time.split(":").map(Number);
  const m = Number.isFinite(mm) ? mm : 0;
  const h = Number.isFinite(hh) ? hh : 9;
  if (s.frequency === "weekly") {
    const days = s.weekdays.length ? [...s.weekdays].sort((a, b) => a - b) : [1];
    return `${m} ${h} * * ${days.join(",")}`;
  }
  return `${m} ${h} * * *`;
}

const formatterCache = new Map<string, Intl.DateTimeFormat>();
function formatter(tz: string) {
  let f = formatterCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
    });
    formatterCache.set(tz, f);
  }
  return f;
}

function safeTz(tz: string): string {
  try {
    formatter(tz);
    return tz;
  } catch {
    return "UTC";
  }
}

function zonedParts(ms: number, tz: string) {
  const parts = formatter(tz).formatToParts(new Date(ms));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return {
    y: get("year"),
    mo: get("month"),
    d: get("day"),
    h: get("hour") % 24,
    mi: get("minute"),
  };
}

function tzOffsetMs(utcMs: number, tz: string): number {
  const p = zonedParts(utcMs, tz);
  const asUtc = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi);
  return asUtc - Math.floor(utcMs / 60000) * 60000;
}

function zonedToUtc(y: number, mo: number, d: number, h: number, mi: number, tz: string): number {
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const off1 = tzOffsetMs(guess, tz);
  const first = guess - off1;
  const off2 = tzOffsetMs(first, tz);
  return off1 === off2 ? first : guess - off2;
}

/** Next fire time strictly after `from`, interpreted in the given timezone. */
export function computeNextRun(
  schedule: Pick<CronSchedule, "frequency" | "weekdays" | "cronExpression" | "time" | "timezone">,
  from: Date = new Date()
): string | undefined {
  const fields = parseCron(scheduleToCron(schedule));
  if (!fields) return undefined;
  const tz = safeTz(schedule.timezone || "UTC");
  const start = zonedParts(from.getTime(), tz);

  for (let offset = 0; offset <= 400; offset++) {
    // Walk the local calendar using UTC math so DST never skips or repeats a day.
    const day = new Date(Date.UTC(start.y, start.mo - 1, start.d + offset));
    const y = day.getUTCFullYear();
    const mo = day.getUTCMonth() + 1;
    const d = day.getUTCDate();
    const dow = day.getUTCDay();
    if (!fields.months.includes(mo)) continue;
    const domOk = fields.doms.includes(d);
    const dowOk = fields.dows.includes(dow);
    const dayOk =
      fields.domAny && fields.dowAny
        ? true
        : fields.domAny
          ? dowOk
          : fields.dowAny
            ? domOk
            : domOk || dowOk;
    if (!dayOk) continue;
    for (const h of fields.hours) {
      for (const mi of fields.minutes) {
        const ms = zonedToUtc(y, mo, d, h, mi, tz);
        if (ms > from.getTime()) return new Date(ms).toISOString();
      }
    }
  }
  return undefined;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function listToText(values: number[], names?: readonly string[], offset = 0) {
  return values.map((v) => (names ? names[v - offset] : String(v))).join(", ");
}

/** Plain-English preview for a cron expression. */
export function describeCron(expr: string): string {
  const f = parseCron(expr);
  if (!f) return "Invalid cron expression";
  const parts = expr.trim().split(/\s+/);
  const [mField, hField] = parts;
  const everyMinute = mField === "*" && hField === "*";
  let time: string;
  if (everyMinute) time = "every minute";
  else if (mField.startsWith("*/") && hField === "*") time = `every ${mField.slice(2)} minutes`;
  else if (hField === "*" && f.minutes.length === 1) time = `at minute ${f.minutes[0]} of every hour`;
  else if (hField.startsWith("*/") && f.minutes.length === 1)
    time = `every ${hField.slice(2)} hours at minute ${f.minutes[0]}`;
  else if (f.hours.length * f.minutes.length <= 4)
    time =
      "at " +
      f.hours.flatMap((h) => f.minutes.map((m) => `${pad(h)}:${pad(m)}`)).join(", ");
  else time = `at minutes ${f.minutes.join(",")} past hours ${f.hours.join(",")}`;

  const dayBits: string[] = [];
  if (!f.dowAny) {
    if (f.dows.length === 5 && f.dows.join() === "1,2,3,4,5") dayBits.push("on weekdays");
    else dayBits.push(`on ${listToText(f.dows, WEEKDAYS)}`);
  }
  if (!f.domAny) dayBits.push(`on day ${f.doms.join(", ")} of the month`);
  if (parts[3] !== "*") dayBits.push(`in ${listToText(f.months, MONTHS, 1)}`);
  if (f.dowAny && f.domAny && parts[3] === "*" && !everyMinute && !time.startsWith("every"))
    dayBits.unshift("every day");

  const out = `${time.charAt(0).toUpperCase()}${time.slice(1)} ${dayBits.join(" ")}`.trim();
  return out;
}

export function describeSchedule(
  s: Pick<CronSchedule, "frequency" | "weekdays" | "cronExpression" | "time" | "timezone">
): string {
  if (s.frequency === "daily") return `Daily at ${s.time} (${s.timezone})`;
  if (s.frequency === "weekly") {
    const days = s.weekdays.length ? [...s.weekdays].sort((a, b) => a - b) : [1];
    return `Weekly on ${days.map((d) => WEEKDAYS[d]).join(", ")} at ${s.time} (${s.timezone})`;
  }
  return `${describeCron(s.cronExpression)} (${s.timezone})`;
}

export function defaultTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}
