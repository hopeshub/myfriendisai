// Types and wording shared by the server-side loader (lineage.ts) and the
// chart, which runs in the browser and so can't import a file that reads disk.

export type Lane = {
  id: string;
  /** The community that was here before the others. */
  oldest: boolean;
  /** How many of its first 100 posters had posted in an older community I
   *  follow: in `source` if one community supplied 20 or more, in any of them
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

/** The line under a community's name. */
export function laneNote(l: Lane, short = false): string {
  if (l.oldest) return `here since ${l.firstPost.slice(0, 4)}`;
  if (l.count == null) return "fewer than 20 of its first 100 from the others";
  const verb = short ? "" : "came ";
  return l.source
    ? `${l.count} of its first 100 ${verb}from r/${l.source}`
    : `${l.count} of its first 100 ${short ? "from the others" : "came from any of the others"}`;
}

export type LineageEvent = { date: string; label: string };
