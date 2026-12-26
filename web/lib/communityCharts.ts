// ── A community page's figures and small charts, worked out at build time ────
// The page only draws monthly means and a few latest-known figures. Shipping
// the daily snapshots (~1,300 rows × 11 fields) made every community page
// ~400 KB, so this reduces them on the server to exactly what is drawn. It
// also decides what is worth drawing: a chart with nothing to say is left out,
// not replaced by an apology. No file IO: pure functions over snapshot rows.
import type { Snapshot } from "./types";
import { hasCommentAverage } from "./metrics";

// A shorter run of months is a stray dot, or two joined by a diagonal, which
// reads as a trend that isn't there.
const MIN_MONTHS = 3;

// An average over fewer posts than this is a reading of one or two posts.
const MIN_POSTS = 5;

// Fewer people than this posting in a week, even in the busiest month, and
// the averages are one or two people's posts.
const MIN_PEOPLE = 10;

// March 11 to May 26, 2026 the collector read Reddit's own listing, which
// leaves out removed posts; the archive, used before and since, keeps them.
const LISTING_MONTHS = { from: "2026-03", to: "2026-05" };

export type Panel = {
  id: "people" | "comments" | "score";
  title: string;
  /** Follows the number in the chart's readout. */
  unit: string;
  decimals: number;
  /** One value per month of `months`; null where nothing was measured. */
  values: (number | null)[];
  /** The panel's last month, when it stops before the axis does. */
  endsIn: string | null;
};

export type CommunityPanels = {
  /** The axis all the panels share, unbroken. */
  months: string[];
  panels: Panel[];
  /** The months to shade, when the axis covers them. */
  band: { from: string; to: string } | null;
  /** Does any line break off and start again? */
  gaps: boolean;
};

/** The newest reading of one field, with its date. Rows that came from the
 *  archive have no subscriber count, so the newest row can lack a value. */
export function lastKnown(
  snapshots: Snapshot[],
  key: "subscribers" | "unique_post_authors_7d",
): { value: number; date: string } | null {
  let found: { value: number; date: string } | null = null;
  for (const s of snapshots) {
    const value = s[key];
    if (typeof value === "number" && (!found || s.snapshot_date > found.date)) {
      found = { value, date: s.snapshot_date };
    }
  }
  return found;
}

/**
 * Were most of the past week's posts removed? People posting counts the
 * authors of removed posts and posts a day doesn't, so in such a community the
 * two seem to contradict each other (170 people, 2.4 posts a day) unless the
 * page says why. Each person posted at least once, so twice as many people as
 * surviving posts means at least half were removed.
 */
export function mostlyRemoved(posters: number | null, postsPerDay: number | null): boolean {
  return posters != null && postsPerDay != null && posters > 2 * 7 * postsPerDay && posters >= MIN_PEOPLE;
}

// Months with no reading get no value at all, so a measure that stopped being
// collected ends where it stopped.
function monthlyMeans(
  snapshots: Snapshot[],
  value: (s: Snapshot) => number | null,
): Map<string, number> {
  const sums = new Map<string, { sum: number; n: number }>();
  for (const s of snapshots) {
    const v = value(s);
    if (v == null) continue;
    const month = s.snapshot_date.slice(0, 7);
    const at = sums.get(month) ?? { sum: 0, n: 0 };
    sums.set(month, { sum: at.sum + v, n: at.n + 1 });
  }
  return new Map([...sums].map(([m, { sum, n }]) => [m, sum / n]));
}

/** Keeps only the values in unbroken runs of at least MIN_MONTHS. */
function longRuns(values: (number | null)[]): (number | null)[] {
  const out: (number | null)[] = values.map(() => null);
  for (let i = 0; i < values.length; i++) {
    let end = i;
    while (end < values.length && values[end] != null) end++;
    if (end - i >= MIN_MONTHS) for (let k = i; k < end; k++) out[k] = values[k];
    i = end;
  }
  return out;
}

/**
 * The small charts for one community, or null when none is worth drawing.
 * `months` runs from the community's first charted month to the last complete
 * one, and `posts` is how many it had in each. `averages` is false where too
 * few posts survive to average.
 */
export function buildPanels(
  snapshots: Snapshot[],
  months: string[],
  posts: number[],
  averages: boolean,
): CommunityPanels | null {
  // Posters only. People who comment were added to the combined count in March
  // 2026, and more completely in June, so that series steps up where nothing
  // happened (r/KindroidAI 72 to 329 while its posters stayed near 70).
  const people = monthlyMeans(snapshots, (s) => s.unique_post_authors_7d);
  const busiest = Math.max(0, ...months.map((m) => people.get(m) ?? 0));
  if (busiest < MIN_PEOPLE) return null;

  const average = (value: (s: Snapshot) => number | null) => {
    const means = monthlyMeans(snapshots, value);
    return longRuns(months.map((m, i) => (posts[i] >= MIN_POSTS ? means.get(m) ?? null : null)));
  };
  const drawn: Omit<Panel, "endsIn">[] = [
    {
      id: "people" as const,
      title: "People posting per week",
      unit: "people",
      decimals: 0,
      values: longRuns(months.map((m) => people.get(m) ?? null)),
    },
    ...(averages
      ? [
          {
            id: "comments" as const,
            title: "Comments per post",
            unit: "comments per post",
            decimals: 1,
            values: average((s) => (hasCommentAverage(s) ? s.avg_comments_per_post : null)),
          },
          {
            id: "score" as const,
            title: "Score per post",
            unit: "average score",
            decimals: 1,
            values: average((s) => s.avg_score_per_post),
          },
        ]
      : []),
  ].filter((p) => p.values.some((v) => v != null));
  if (drawn.length === 0) return null;

  const start = months.findIndex((_, i) => drawn.some((p) => p.values[i] != null));
  const axis = months.slice(start);
  const panels = drawn.map((p) => {
    const values = p.values.slice(start);
    const last = values.findLastIndex((v) => v != null);
    return { ...p, values, endsIn: last < axis.length - 1 ? axis[last] : null };
  });
  return {
    months: axis,
    panels,
    band: axis.includes(LISTING_MONTHS.from) && axis.includes(LISTING_MONTHS.to) ? LISTING_MONTHS : null,
    gaps: panels.some(({ values }) => {
      const first = values.findIndex((v) => v != null);
      const last = values.findLastIndex((v) => v != null);
      return values.slice(first, last).some((v) => v == null);
    }),
  };
}
