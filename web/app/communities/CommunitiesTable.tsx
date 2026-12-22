"use client";

import { Fragment, useMemo, useState } from "react";
import Link from "next/link";
import type { SubredditSummary, CommunityActivity } from "@/lib/types";
import type { CommunityMetrics } from "@/lib/data";
import Sparkline from "./Sparkline";

type SortKey = "postsPerDay" | "posters" | "avgComments" | "subscribers";

type Row = {
  sub: SubredditSummary;
  postsPerDay: number | null;
  posters: number | null;
  avgComments: number | null;
  subscribers: number | null;
};

function fmt(n: number | null, decimals = 0): string {
  if (n == null) return "—";
  return n.toLocaleString("en-US", { maximumFractionDigits: decimals });
}

const TIER_LABELS: Record<number, string> = {
  1: "Companion",
  2: "Companion apps",
  3: "Quitting",
  0: "General AI",
  4: "For and against AI",
};
const TIER_ORDER = [1, 2, 3, 0, 4];

function SortHeader({
  label,
  sortKey,
  current,
  onSort,
  className = "",
}: {
  label: string;
  sortKey: SortKey;
  current: { key: SortKey; asc: boolean };
  onSort: (key: SortKey) => void;
  className?: string;
}) {
  const active = current.key === sortKey;
  return (
    <th
      scope="col"
      aria-sort={active ? (current.asc ? "ascending" : "descending") : "none"}
      className={`pb-3 pl-4 font-medium text-right align-bottom ${className}`}
    >
      <button
        onClick={() => onSort(sortKey)}
        className={`inline-flex items-center justify-end gap-1 text-right py-2 min-h-11 md:min-h-0 text-sm md:text-xs hover:text-[#C8D0DC] transition-colors ${active ? "text-[#F8FAFC]" : "text-[#7E8B9E]"}`}
      >
        {label}
        <span aria-hidden className="text-sm md:text-[11px]">
          {active ? (current.asc ? "↑" : "↓") : "↕"}
        </span>
      </button>
    </th>
  );
}

function compare(a: Row, b: Row, sort: { key: SortKey; asc: boolean }): number {
  const av = a[sort.key];
  const bv = b[sort.key];
  // Missing values always sort to the bottom, ascending or descending.
  if (av == null && bv == null) return 0;
  if (av == null) return 1;
  if (bv == null) return -1;
  return sort.asc ? av - bv : bv - av;
}

export default function CommunitiesTable({
  subreddits,
  activity,
  metrics,
}: {
  subreddits: SubredditSummary[];
  activity: CommunityActivity;
  metrics: CommunityMetrics;
}) {
  // Posts per day, not subscribers: Reddit's subscriber counts have been frozen
  // since mid-2026 and put the general-AI communities, which the theme lines
  // leave out, at the top of the page.
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({
    key: "postsPerDay",
    asc: false,
  });
  const [tier, setTier] = useState<number | null>(null);

  function handleSort(key: SortKey) {
    setSort((prev) => prev.key === key ? { key, asc: !prev.asc } : { key, asc: false });
  }

  const rows: Row[] = useMemo(
    () =>
      subreddits.map((sub) => ({
        sub,
        postsPerDay: metrics.postsPerDay7d[sub.subreddit] ?? null,
        posters: sub.unique_post_authors_7d,
        avgComments: metrics.avgComments28d[sub.subreddit] ?? null,
        subscribers: sub.subscribers,
      })),
    [subreddits, metrics],
  );

  const shown = rows.filter((r) => tier === null || r.sub.tier === tier);
  const groups = [
    { id: "counted", title: "Counted in the theme lines", rows: shown.filter((r) => r.sub.counted) },
    { id: "context", title: "Tracked for context only", rows: shown.filter((r) => !r.sub.counted) },
  ].filter((g) => g.rows.length > 0);

  return (
    <div>
      <div role="group" aria-label="Filter by kind of community" className="flex gap-2 flex-wrap mb-6">
        {[null, ...TIER_ORDER].map((t) => (
          <button
            key={t ?? "all"}
            onClick={() => setTier(t)}
            aria-pressed={tier === t}
            className={`text-sm md:text-xs px-3 py-2 md:py-1 min-h-11 md:min-h-0 rounded-full border transition-colors ${
              tier === t
                ? "bg-[#1A1D27] text-[#F8FAFC] border-[#475569]"
                : "border-[#2A2D3A] text-[#9AA7B8] hover:border-[#475569]"
            }`}
          >
            {t === null ? "All" : TIER_LABELS[t]}
          </button>
        ))}
      </div>

      <table className="w-full text-left">
        <thead>
          <tr className="text-sm md:text-xs">
            <th scope="col" className="pb-3 font-medium text-[#7E8B9E] align-bottom">
              <span className="inline-flex items-center py-2 min-h-11 md:min-h-0">Community</span>
            </th>
            <th scope="col" className="pb-3 pl-4 font-medium text-[#7E8B9E] align-bottom">
              <span className="inline-flex items-center py-2 min-h-11 md:min-h-0 whitespace-nowrap">Since 2023</span>
            </th>
            <SortHeader label="Posts a day" sortKey="postsPerDay" current={sort} onSort={handleSort} />
            <SortHeader label="People posting, week" sortKey="posters" current={sort} onSort={handleSort} className="hidden sm:table-cell" />
            <SortHeader label="Comments per post" sortKey="avgComments" current={sort} onSort={handleSort} className="hidden md:table-cell" />
            <SortHeader
              label={metrics.subscribersRange ? `Subscribers, ${metrics.subscribersRange}` : "Subscribers"}
              sortKey="subscribers"
              current={sort}
              onSort={handleSort}
              className="hidden md:table-cell"
            />
          </tr>
        </thead>
        {groups.map((g) => (
          <tbody key={g.id}>
            <tr className="border-t border-[#2A2D3A]">
              <th
                scope="colgroup"
                colSpan={6}
                className="pt-6 pb-2 text-sm font-semibold text-[#F8FAFC]"
              >
                {g.title}{" "}
                <span className="font-normal text-[#7E8B9E]">({g.rows.length})</span>
              </th>
            </tr>
            {[...g.rows].sort((a, b) => compare(a, b, sort)).map((r) => (
              <tr key={r.sub.subreddit} className="border-t border-[#2A2D3A] hover:bg-[#1A1D27] transition-colors">
                <td className="py-3">
                  <Link
                    href={`/communities/${r.sub.subreddit}`}
                    className="font-medium text-sm text-[#F8FAFC] hover:underline [overflow-wrap:anywhere]"
                  >
                    r/
                    {r.sub.subreddit.split("_").map((part, i) => (
                      <Fragment key={i}>
                        {i > 0 && <>_<wbr /></>}
                        {part}
                      </Fragment>
                    ))}
                  </Link>
                  {r.sub.tier != null && (
                    <div className="text-sm md:text-xs text-[#7E8B9E] mt-0.5">{TIER_LABELS[r.sub.tier]}</div>
                  )}
                </td>
                <td className="py-3 pl-4">
                  <Sparkline values={activity.activity[r.sub.subreddit] ?? []} />
                </td>
                <td className="py-3 pl-4 text-sm tabular-nums text-right text-[#C8D0DC]">{fmt(r.postsPerDay, 1)}</td>
                <td className="py-3 pl-4 text-sm tabular-nums text-right text-[#C8D0DC] hidden sm:table-cell">{fmt(r.posters)}</td>
                <td className="py-3 pl-4 text-sm tabular-nums text-right text-[#C8D0DC] hidden md:table-cell">{fmt(r.avgComments, 1)}</td>
                <td
                  className="py-3 pl-4 text-sm tabular-nums text-right text-[#C8D0DC] hidden md:table-cell"
                  title={metrics.subscribersAsOf[r.sub.subreddit] ? `Last collected ${metrics.subscribersAsOf[r.sub.subreddit]}` : undefined}
                >
                  {fmt(r.subscribers)}
                </td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>

      <div className="mt-8 text-sm md:text-xs text-[#7E8B9E] max-w-[680px] space-y-2" style={{ lineHeight: 1.6 }}>
        <p>
          <strong>Since 2023</strong> is posts per month from January 2023 to
          the last complete month. Every row covers the same months; each has
          its own height, so compare shapes, not sizes.
        </p>
        <p>
          <strong>Posts a day</strong> is the average of the last seven
          complete days. <strong>People posting</strong> counts accounts that
          posted in the last seven, including those whose posts were removed;
          removed posts are left out of posts a day. <strong>Comments per post</strong> averages
          the last 28 days measured; a dash means this project doesn&rsquo;t
          collect that community&rsquo;s comments.
        </p>
        <p>
          <strong>Subscribers</strong> are the last figures Reddit gave out
          before it closed the access this project used, in mid-2026.
        </p>
      </div>
    </div>
  );
}
