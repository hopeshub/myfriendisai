// Types and wording shared by the server-side loader (lineage.ts) and the
// chart, which runs in the browser and so can't import a file that reads disk.

export type Lane = {
  id: string;
  /** The community that was here before the others. */
  oldest: boolean;
  /** How many of its first 100 posters had posted in an older community I
   *  count: in `source` if one community supplied 20 or more, in any of them
   *  otherwise. Null if fewer than 20 had, which is too few to publish. */
  count: number | null;
  source: string | null;
  firstPost: string; // YYYY-MM-DD, the first post counted
  /** Index of the first month with a post. */
  start: number;
  values: number[]; // one per month
  peak: number;
  peakMonth: string; // YYYY-MM
  /** Every older community that 20+ of its first 100 posters had posted in. */
  from: { id: string; count: number }[];
};

/** Was it already open before the first charted month? */
export const openedBefore = (l: Lane, firstMonth: string) => l.firstPost.slice(0, 7) < firstMonth;

/** Where a community's first people came from, as the line under its name.
 *  `short` is for a phone. */
export function laneNote(l: Lane, short = false): string {
  if (l.oldest) return `here since ${l.firstPost.slice(0, 4)}`;
  const its = short ? "of first 100" : "of its first 100";
  const others = short ? "from others I count" : "had posted in another community I count";
  if (l.count == null) return `fewer than 20 ${its} ${others}`;
  return l.source
    ? `${l.count} ${its} ${short ? "" : "came "}from r/${l.source}`
    : `${l.count} ${its} ${others}`;
}

export type LineageEvent = { date: string; label: string };
