import fs from "fs";
import path from "path";
import type { Lane, LineageEvent } from "./lineageShared";

// ── Where each community's first people came from ────────────────────────────
// Monthly posts come from community_activity.json, rebuilt every day. The
// founders figures come from community_founders.json, a fixed file written by
// scripts/homepage_figures.py --write: who a community's first 100 posters were
// doesn't change from day to day.

/** Ten of the counted communities. One that drew its first posters mostly from
 *  another sits below it. The rest are on /communities. */
const LANES = [
  "replika", "SoulmateAI", "Paradot", "NomiAI", "KindroidAI",
  "CharacterAI", "CharacterAIrunaways",
  "MyBoyfriendIsAI", "MyBoyfriendIsAI_Open", "ChatGPTcomplaints",
];

export const LINEAGE_EVENTS: LineageEvent[] = [
  { date: "2023-02-03", label: "Replika’s companions change" },
  { date: "2023-09-30", label: "The Soulmate app closes" },
  { date: "2024-09-24", label: "Character.AI retires its old website" },
  { date: "2025-08-07", label: "OpenAI removes 4o for the first time" },
  { date: "2026-02-13", label: "4o is retired" },
];

type Founders = Record<
  string,
  { first_post: string; of_first_100_from?: Record<string, number>; of_first_100_from_anywhere?: number | null }
>;

export function loadLineage(): { months: string[]; lanes: Lane[] } {
  const read = (name: string) =>
    JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", name), "utf8"));
  let activity: { months: string[]; activity: Record<string, number[]> };
  let founders: Founders;
  try {
    activity = read("community_activity.json");
    founders = read("community_founders.json");
  } catch (e) {
    console.error("Failed to load the lineage chart's data:", e);
    return { months: [], lanes: [] };
  }
  const months = activity.months ?? [];
  const lanes = LANES.filter((id) => activity.activity[id] && founders[id]).map((id) => {
    const values = activity.activity[id];
    const f = founders[id];
    const from = Object.entries(f.of_first_100_from ?? {})
      .map(([parent, count]) => ({ id: parent, count }))
      .sort((a, b) => b.count - a.count);
    const peak = Math.max(...values);
    return {
      id,
      oldest: f.of_first_100_from === undefined,
      count: from[0]?.count ?? f.of_first_100_from_anywhere ?? null,
      source: from[0]?.id ?? null,
      firstPost: f.first_post,
      start: Math.max(0, values.findIndex((v) => v > 0)),
      values,
      peak,
      peakMonth: months[values.indexOf(peak)],
      from,
    };
  });
  return { months, lanes };
}
