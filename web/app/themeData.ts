import fs from "fs";
import path from "path";
import { getSiteMeta, getSubreddits } from "@/lib/data";

// Server-side loaders for the keyword trend data. Shared by the homepage
// (app/page.tsx) and the per-theme pages (app/theme/[id]/page.tsx) so the
// loading logic lives in exactly one place.

// ── Shapes of data/keyword_details.json ──────────────────────────────────────
export type SamplePost = {
  title: string;
  subreddit: string;
  date: string;
  id: string;
  // A short body excerpt around the matched keyword, or null when the keyword
  // matched the title instead (export_keyword_details.py).
  excerpt: string | null;
};
export type KeywordEntry = {
  term: string;
  hits: number;
  precision: number | null;
  // Display status from the keyword's YAML annotation: "audit-gate-fail",
  // "researcher-accepted", "low-volume", or null for a clean keyword.
  status: string | null;
  // Latest post-level drift re-check (scripts/drift_check.py, monthly), or
  // null when never re-checked. `drifting` is true when that re-check landed
  // below the 60% cut line — the validation figure above is then known to
  // run high.
  drift_precision?: number | null;
  drift_date?: string | null;
  drift_n?: number | null;
  drifting?: boolean;
  sample_posts: SamplePost[];
};
export type SubredditEntry = { name: string; hits: number; pct: number };
export type CategoryDetail = {
  keywords: KeywordEntry[];
  /** Each community's share of the theme's posts across the charted line. */
  subreddits: SubredditEntry[];
  /** The same shares over the last 12 charted months. */
  subreddits_12m?: SubredditEntry[];
  total_hits: number;
  unique_posts: number;
};
export type KeywordDetailsData = Record<string, CategoryDetail>;

// Theme-to-category mapping (merging done server-side to reduce client payload)
export const THEME_CATEGORIES: Record<string, string[]> = {
  therapy:       ["therapy"],
  consciousness: ["consciousness"],
  addiction:     ["addiction"],
  romance:       ["romance"],
  sexual_erp:    ["sexual_erp"],
  rupture:       ["rupture"],
};

// One point per MONTH (date is "YYYY-MM-01"). `hitsPerK` is the POOLED monthly
// rate: the month's post-only count over the month's measurable posts, times
// 1,000. The charts render monthly points, so loadThemeData aggregates daily →
// monthly server-side rather than shipping ~5,600 daily points per theme.
// `value` is the month's matching posts and `total` all its measurable posts.
export type ThemeDataPoint = { date: string; value: number; total: number; hitsPerK: number };
export type ThemeData = Record<string, ThemeDataPoint[]>;

// `filename` selects the source: "keyword_trends.json" (all communities, the
// published default) or "composition_trends.json" (the ex-CharacterAI view —
// see docs/characterai_composition_fault_2026-05-16.md). Both files share an
// identical schema, so the same loader serves both.
export function loadThemeData(filename: string = "keyword_trends.json"): ThemeData {
  const filePath = path.join(process.cwd(), "data", filename);
  if (!fs.existsSync(filePath)) return {};

  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (e) {
    console.error("Failed to parse keyword_trends.json:", e);
    return {};
  }

  // Measurable posts per day: the per-1,000 denominator. Posts stored as
  // '[removed]'/'[deleted]' are already out of this series (src/db/operations.py,
  // measurable_post_where) — a post whose text did not survive to capture is
  // not something this instrument can measure.
  const totalEntries = (
    (raw["_total_posts"] as Array<{ date: string; count: number }> | undefined) ?? []
  )
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));
  const totalByDate: Record<string, number> = {};
  for (const e of totalEntries) totalByDate[e.date] = e.count;

  // Per-theme coverage_start: dates before this are unreliable keyword coverage
  // and are filtered out of the rendered series. Rule computed in
  // src/db/operations.py export_keyword_trends_json.
  const coverageStart = (raw["_coverage_start"] as Record<string, string | null> | undefined) ?? {};

  const result: ThemeData = {};
  for (const [themeId, categories] of Object.entries(THEME_CATEGORIES)) {
    // Determine this theme's coverage_start (earliest of its merged categories).
    let themeCoverageStart: string | null = null;
    for (const cat of categories) {
      const cs = coverageStart[cat];
      if (cs && (!themeCoverageStart || cs < themeCoverageStart)) {
        themeCoverageStart = cs;
      }
    }

    // Sum the POST-ONLY series across merged categories. Post-only is the
    // longitudinally comparable series: comment tagging only began March 2026,
    // so the post+comment series has a step artifact there. There is no
    // LLM-classified series in the published chart.
    const rawByDate: Record<string, number> = {};
    for (const cat of categories) {
      type Entry = { date: string; count: number; count_post_only?: number };
      for (const e of (raw[cat] as Entry[] | undefined) ?? []) {
        rawByDate[e.date] = (rawByDate[e.date] ?? 0) + (e.count_post_only ?? e.count);
      }
    }

    // Stop at the last month the record covers in full
    // and leave out any earlier month with missing days.
    const { last_complete_month: lastMonth, incomplete_months } = getSiteMeta();
    const drawn = (d: string) =>
      d.slice(0, 7) <= lastMonth && !incomplete_months.includes(d.slice(0, 7));

    // Walk the CORPUS calendar (_total_posts dates), not just hit-days: the
    // export omits days with zero hits, so a hit-day walk would drop those
    // days' posts out of the denominator and read every sparse month high. A
    // day the corpus has posts but the theme has none belongs in the month's
    // denominator with a numerator of 0. Days with no collection at all stay
    // absent — a hole in the record is not a quiet day.
    // coverage_start bounds the walk; without one (no reliable coverage yet)
    // fall back to hit-days only rather than emitting years of zeros.
    let dates: string[];
    if (themeCoverageStart) {
      dates = totalEntries
        .map((e) => e.date)
        .filter((d) => d >= themeCoverageStart! && drawn(d));
    } else {
      dates = Object.keys(rawByDate).sort().filter(drawn);
    }

    // Aggregate daily → monthly as a POOLED rate: one month's hits over one
    // month's measurable posts. Decided 2026-09-08, replacing a mean of daily
    // 7-day-smoothed rates. Three reasons. The old estimator ran 2-8% high
    // against the pooled rate, by an amount that drifted by era, because a mean
    // of ratios weights a quiet day as heavily as a busy one. Its numerator
    // window ran over hit-days while its denominator ran over the calendar, so
    // on a sparse theme the two covered different spans of time. And it turned
    // a gap in collection into a spike — romance May 2024 drew 5.79 against
    // neighbours near 1.7. The pooled rate needs no smoothing: the monthly
    // bucket already is the smoothing. It is also what the public dataset
    // publishes as `rate_per_1k` and what the homepage sentence describes, so
    // chart, dataset and prose are now one number.
    const monthly: Record<string, { count: number; eligible: number }> = {};
    for (const date of dates) {
      const m = date.slice(0, 7) + "-01";
      if (!monthly[m]) monthly[m] = { count: 0, eligible: 0 };
      monthly[m].count += rawByDate[date] ?? 0;
      monthly[m].eligible += totalByDate[date] ?? 0;
    }
    result[themeId] = Object.keys(monthly)
      .sort()
      .map((m) => ({
        date: m,
        value: monthly[m].count,
        total: monthly[m].eligible,
        hitsPerK:
          monthly[m].eligible > 0
            ? (monthly[m].count / monthly[m].eligible) * 1000
            : 0,
      }));
  }
  return result;
}

/** Posts behind the theme charts: every counted post from the month the
 *  earliest line begins to the last month drawn. The full archive is several
 *  times larger, but most of it is communities the theme lines leave out, so
 *  that number says little here. */
export function loadCountedPosts(): number {
  try {
    const raw = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "data", "keyword_trends.json"), "utf8"),
    );
    const starts = Object.values(raw["_coverage_start"] as Record<string, string | null>)
      .filter((d): d is string => d != null)
      .sort();
    // The same months loadThemeData draws.
    const { last_complete_month: lastMonth, incomplete_months } = getSiteMeta();
    return (raw["_total_posts"] as { date: string; count: number }[])
      .filter((e) => {
        const month = e.date.slice(0, 7);
        return e.date >= starts[0] && month <= lastMonth && !incomplete_months.includes(month);
      })
      .reduce((n, e) => n + e.count, 0);
  } catch {
    return 0;
  }
}

export function loadKeywordDetails(): KeywordDetailsData {
  const filePath = path.join(process.cwd(), "data", "keyword_details.json");
  if (!fs.existsSync(filePath)) return {};
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (e) {
    console.error("Failed to parse keyword_details.json:", e);
    return {};
  }
}

// ── Community composition over time ──────────────────────────────────────────
// Per-community monthly post volume, from community_activity.json. §1 shows
// r/CharacterAI on its own (55-85% of all volume by year — it would crush a shared
// scale) and every other companionship community as a stacked area, so the
// field's turnover is visible: r/replika's 2023 dominance collapsing while a
// new generation rises to fill a roughly flat total.

export type CaiPoint = { month: string; value: number };
export type CompositionPoint = {
  month: string;
  replika: number;
  chai: number;
  nomi: number;
  kindroid: number;
  chatgptcomplaints: number;
  myboyfriendisai: number;
  other: number;
};
export type CommunityComposition = {
  characterai: CaiPoint[];
  composition: CompositionPoint[];
};

export function loadCommunityComposition(): CommunityComposition {
  const filePath = path.join(process.cwd(), "data", "community_activity.json");
  if (!fs.existsSync(filePath)) return { characterai: [], composition: [] };
  let raw: { months: string[]; activity: Record<string, number[]> };
  try {
    raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (e) {
    console.error("Failed to parse community_activity.json:", e);
    return { characterai: [], composition: [] };
  }
  const months = raw.months ?? [];
  const activity = raw.activity ?? {};
  if (months.length === 0) return { characterai: [], composition: [] };

  const at = (sub: string, i: number) => activity[sub]?.[i] ?? 0;

  // "Other" = every community that feeds the theme lines and has no band of its
  // own. `counted` comes from the export, so a community kept as context only
  // (general AI, ambient, r/therapyGPT, the three sexual-product subs) can
  // never leak in here, and nothing has to be listed twice.
  const banded = new Set([
    "CharacterAI", "replika", "ChaiApp", "NomiAI", "KindroidAI",
    "ChatGPTcomplaints", "MyBoyfriendIsAI",
  ]);
  const otherSubs = getSubreddits()
    .filter((s) => s.counted && !banded.has(s.subreddit))
    .map((s) => s.subreddit);

  const characterai: CaiPoint[] = months.map((m, i) => ({
    month: m,
    value: at("CharacterAI", i),
  }));
  const composition: CompositionPoint[] = months.map((m, i) => ({
    month: m,
    replika: at("replika", i),
    chai: at("ChaiApp", i),
    nomi: at("NomiAI", i),
    kindroid: at("KindroidAI", i),
    chatgptcomplaints: at("ChatGPTcomplaints", i),
    myboyfriendisai: at("MyBoyfriendIsAI", i),
    other: otherSubs.reduce((s, sub) => s + at(sub, i), 0),
  }));
  return { characterai, composition };
}

// ── Recovery-community volume ────────────────────────────────────────────────
// Monthly post volume for the recovery / quitting communities, read from
// community_activity.json (post-table based). snapshots.json was the previous
// source, but snapshot rows only exist for days the collector reached Reddit —
// the 2026-05-29..06-09 outage left a hole there that the posts table (Arctic
// Shift-recovered) doesn't have. These communities are the counter-current to
// AI companionship: organized quitting and peer support.
// The two genuine recovery communities. r/AI_Addiction (too small) and
// r/CharacterAIrunaways (migration, not recovery) are deliberately excluded —
// see recoveryData.ts.
export const RECOVERY_SUBS = [
  "ChatbotAddiction",
  "Character_AI_Recovery",
] as const;

export type RecoveryVolumePoint = { month: string; [sub: string]: string | number };

export function loadRecoveryVolume(): RecoveryVolumePoint[] {
  const filePath = path.join(process.cwd(), "data", "community_activity.json");
  if (!fs.existsSync(filePath)) return [];
  let raw: { months: string[]; activity: Record<string, number[]> };
  try {
    raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (e) {
    console.error("Failed to parse community_activity.json for recovery:", e);
    return [];
  }
  const months = raw.months ?? [];
  const activity = raw.activity ?? {};

  const lastMonth = getSiteMeta().last_complete_month;
  return months
    .map((m, i) => {
      const row: RecoveryVolumePoint = { month: m.slice(0, 7) };
      for (const sub of RECOVERY_SUBS) row[sub] = activity[sub]?.[i] ?? 0;
      return row;
    })
    .filter((r) => r.month <= lastMonth);
}

// ── Ambient T4 cluster — monthly post volume by sub ─────────────────────────
// Powers the §5 chart. r/aiwars (the all-sides debate arena) sits alone in
// the top line panel; every partisan room — r/antiAI plus the five mid-tier
// subs — is stacked underneath, with r/antiAI as the dominant band. The
// arena/partisan split makes a structural distinction visible: aiwars is
// not a side, the others are. r/trueantiAI and r/ProAI (both under 200/mo)
// are too small to register as bands and are mentioned in the caption
// instead. Read engagement, not opinion — these subs are excluded from
// every keyword measurement (see CLAUDE.md §2.1 LOCKED).

export type AmbientTopPoint = {
  month: string;
  aiwars: number;
};
export type AmbientStackPoint = {
  month: string;
  antiAI: number;
  Ai_art_is_not_art: number;
  DefendingAIArt: number;
  BetterOffline: number;
  ArtistHate: number;
  AIDangers: number;
  FuckAI: number;
};
export type AmbientData = {
  top: AmbientTopPoint[];
  stack: AmbientStackPoint[];
};

export function loadAmbientCohort(): AmbientData {
  const filePath = path.join(process.cwd(), "data", "community_activity.json");
  if (!fs.existsSync(filePath)) return { top: [], stack: [] };
  let raw: { months: string[]; activity: Record<string, number[]> };
  try {
    raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (e) {
    console.error("Failed to parse community_activity.json for ambient:", e);
    return { top: [], stack: [] };
  }
  const months = raw.months ?? [];
  const activity = raw.activity ?? {};
  if (months.length === 0) return { top: [], stack: [] };

  const at = (sub: string, i: number) => activity[sub]?.[i] ?? 0;

  const top: AmbientTopPoint[] = months.map((m, i) => ({
    month: m,
    aiwars: at("aiwars", i),
  }));
  const stack: AmbientStackPoint[] = months.map((m, i) => ({
    month: m,
    antiAI: at("antiAI", i),
    Ai_art_is_not_art: at("Ai_art_is_not_art", i),
    DefendingAIArt: at("DefendingAIArt", i),
    BetterOffline: at("BetterOffline", i),
    ArtistHate: at("ArtistHate", i),
    AIDangers: at("AIDangers", i),
    FuckAI: at("FuckAI", i),
  }));
  return { top, stack };
}
