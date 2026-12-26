// ── Metric display rules ─────────────────────────────────────────────────────
// Small pure helpers shared by the communities table and the per-community
// page, so both read the same numbers the same way. No file IO here — these
// run in client components too.

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

type CommentRow = {
  avg_comments_per_post: number | null;
  unique_comment_authors_7d: number | null;
};

/**
 * Was this row's comment average actually measured?
 *
 * The pipeline collects comment threads for the companionship communities
 * only; for the ambient tier and the three NSFW-scope subs it writes a 0
 * rather than a null. A 0 with no comment authors behind it means "not
 * collected", not "nobody replied" — so it must render as no data. A real
 * average, including a real 0 alongside counted comment authors, is kept.
 */
export function hasCommentAverage(row: CommentRow): boolean {
  if (row.avg_comments_per_post == null) return false;
  return row.avg_comments_per_post !== 0 || !!row.unique_comment_authors_7d;
}

/** "2026-05-28" + "2026-06-07" → "May–Jun 2026". One month → "May 2026". */
export function monthRange(from: string | null, to: string | null): string {
  if (!from || !to) return "";
  const label = (d: string) =>
    `${MONTH_NAMES[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;
  const a = label(from);
  const b = label(to);
  if (a === b) return a;
  return from.slice(0, 4) === to.slice(0, 4)
    ? `${a.split(" ")[0]}–${b}`
    : `${a}–${b}`;
}

/**
 * A community's monthly post volume before it existed is a run of zeros, which
 * plots as a flat line along the axis and then a cliff at its founding month.
 * Blank those leading months so the line simply starts when the community
 * does. Zeros after the first active month are real quiet months and stay.
 */
export function fromFirstActiveMonth(values: number[]): (number | null)[] {
  const first = values.findIndex((v) => v > 0);
  if (first <= 0) return values;
  return values.map((v, i) => (i < first ? null : v));
}

/** "2026-05" → "May 2026", for chart axes and table cells. In a sentence, use monthLong. */
export function monthLabel(month: string): string {
  return `${MONTH_NAMES[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
}

const FULL_MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December",
];

/** "2026-11" or "2026-11-01" → "November 2026", for sentences. */
export function monthLong(month: string): string {
  return `${FULL_MONTH_NAMES[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
}

/** "2026-12-17" → "December 17, 2026". */
export function dayLabel(day: string): string {
  return `${FULL_MONTH_NAMES[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}, ${day.slice(0, 4)}`;
}

const STALE_DAYS = 3;

/** Has it been more than three days since the end of the newest post's day? */
export function isStale(newestPostDay: string): boolean {
  if (!newestPostDay) return false;
  const age = Date.now() - Date.parse(`${newestPostDay}T23:59:59Z`);
  return age > STALE_DAYS * 86_400_000;
}

/**
 * Round axis numbers for a chart that starts at zero: 0, 10k, 20k, 30k, 40k
 * rather than Recharts' own 0, 8.5k, 17k, 26k, 34k. Three to five steps.
 */
export function axisTicks(max: number): number[] {
  const rough = Math.max(max, 1) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough && s % 1 === 0) ?? 1;
  const n = Math.max(1, Math.ceil(max / step));
  return Array.from({ length: n + 1 }, (_, i) => i * step);
}

/** 7500 → "7.5k", 5000 → "5k", 400 → "400". */
export function shortCount(n: number): string {
  return n >= 1000 ? `${Number((n / 1000).toFixed(1))}k` : String(n);
}

/** Every month from the first to the last of sorted "YYYY-MM-01" dates. */
export function monthSpan(dates: string[]): string[] {
  if (!dates.length) return [];
  const out: string[] = [];
  const at = new Date(`${dates[0]}T00:00:00Z`);
  const last = dates[dates.length - 1];
  for (;;) {
    const month = at.toISOString().slice(0, 10);
    out.push(month);
    if (month >= last) return out;
    at.setUTCMonth(at.getUTCMonth() + 1);
  }
}
