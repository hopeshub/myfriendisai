"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import type { SubredditSummary, CommunityActivity } from "@/lib/types";
import type { CommunityMetrics } from "@/lib/data";
import { mostlyRemoved } from "@/lib/communityCharts";
import { dayLabel, monthLong } from "@/lib/metrics";
import CommunityName from "./CommunityName";
import { GROUPS, kindOf, type Group } from "./kinds";
import Sparkline from "./Sparkline";

type SortKey = "postsPerDay" | "posters" | "avgComments" | "subscribers";

type Row = {
  sub: SubredditSummary;
  postsPerDay: number | null;
  posters: number | null;
  avgComments: number | null;
  subscribers: number | null;
  /** Most of the latest week's posts were removed, so the first two disagree. */
  removed: boolean;
};

function fmt(n: number | null, decimals = 0): string {
  if (n == null) return "—";
  return n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

function SortHeader({
  label,
  sortKey,
  current,
  onSort,
  className = "",
}: {
  label: ReactNode;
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
        className={`inline-flex items-center justify-end gap-1 text-right py-2 min-h-11 md:min-h-0 whitespace-nowrap sm:whitespace-normal text-sm md:text-xs hover:text-[#C8D0DC] transition-colors ${active ? "text-[#F8FAFC]" : "text-[#7E8B9E]"}`}
      >
        <span>{label}</span>
        {/* Only ↑ and ↓ are in the site's font; a phone may draw ↕ as an emoji. */}
        <span aria-hidden className={`text-sm md:text-[11px] ${active ? "" : "opacity-40"}`}>
          {active && current.asc ? "↑" : "↓"}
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
  peopleWeek,
}: {
  subreddits: SubredditSummary[];
  activity: CommunityActivity;
  metrics: CommunityMetrics;
  /** Last day of the week "People posting" covers, e.g. "Dec 17". */
  peopleWeek: string;
}) {
  // Posts per day, not subscribers: Reddit's subscriber counts have been frozen
  // since mid-2026 and put the general-AI communities, which the theme lines
  // leave out, at the top of the page.
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({
    key: "postsPerDay",
    asc: false,
  });
  const [group, setGroup] = useState<Group | null>(null);

  function handleSort(key: SortKey) {
    setSort((prev) => prev.key === key ? { key, asc: !prev.asc } : { key, asc: false });
  }

  const rows: Row[] = useMemo(
    () =>
      subreddits.map((sub) => {
        const postsPerDay = metrics.postsPerDay7d[sub.subreddit] ?? null;
        return {
          sub,
          postsPerDay,
          posters: sub.unique_post_authors_7d,
          avgComments: metrics.avgComments28d[sub.subreddit] ?? null,
          subscribers: sub.subscribers,
          removed: mostlyRemoved(sub.unique_post_authors_7d, postsPerDay),
        };
      }),
    [subreddits, metrics],
  );

  const shown = rows.filter(
    (r) => group === null || kindOf(r.sub.subreddit, r.sub.tier)?.group === group,
  );
  const sections = [
    { id: "counted", title: "Counted in the theme lines", rows: shown.filter((r) => r.sub.counted) },
    { id: "context", title: "Followed for context, not counted", rows: shown.filter((r) => !r.sub.counted) },
  ].filter((g) => g.rows.length > 0);

  return (
    <div>
      <div role="group" aria-label="Filter by kind of community" className="flex gap-2 flex-wrap mb-6">
        {[{ id: null, label: "All" }, ...GROUPS].map((g) => (
          <button
            key={g.id ?? "all"}
            onClick={() => setGroup(g.id)}
            aria-pressed={group === g.id}
            className={`text-sm md:text-xs px-3 py-2 md:py-1 min-h-11 md:min-h-0 rounded-full border transition-colors ${
              group === g.id
                ? "bg-[#1A1D27] text-[#F8FAFC] border-[#475569]"
                : "border-[#2A2D3A] text-[#9AA7B8] hover:border-[#475569]"
            }`}
          >
            {g.label}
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
            <SortHeader label={<>People posting, <span className="whitespace-nowrap">week to {peopleWeek}</span></>} sortKey="posters" current={sort} onSort={handleSort} className="hidden sm:table-cell" />
            <SortHeader label="Comments per post" sortKey="avgComments" current={sort} onSort={handleSort} className="hidden md:table-cell" />
            <SortHeader
              label={
                metrics.subscribersRange ? (
                  <>Subscribers, <span className="whitespace-nowrap">{metrics.subscribersRange}</span></>
                ) : (
                  "Subscribers"
                )
              }
              sortKey="subscribers"
              current={sort}
              onSort={handleSort}
              className="hidden md:table-cell"
            />
          </tr>
        </thead>
        {sections.map((g, i) => (
          <tbody key={g.id}>
            <tr className="border-t border-[#2A2D3A]">
              <th
                scope="colgroup"
                colSpan={6}
                className={`${i === 0 ? "pt-6" : "pt-10"} pb-2 text-base font-semibold text-[#F8FAFC]`}
              >
                {g.title}{" "}
                <span className="font-normal text-[#7E8B9E]">({g.rows.length})</span>
              </th>
            </tr>
            {[...g.rows].sort((a, b) => compare(a, b, sort)).map((r) => (
              <tr key={r.sub.subreddit} className="border-t border-[#2A2D3A] hover:bg-[#1A1D27] transition-colors">
                {/* The link fills its cell, so the whole name is a target on a phone. */}
                <td className="p-0">
                  <Link href={`/communities/${r.sub.subreddit}`} className="group block py-3">
                    <span className="block font-medium text-sm text-[#F8FAFC] group-hover:underline [overflow-wrap:anywhere]">
                      <CommunityName name={r.sub.subreddit} />
                    </span>
                    <span className="block text-sm md:text-xs text-[#7E8B9E] mt-0.5">
                      {kindOf(r.sub.subreddit, r.sub.tier)?.tag}
                    </span>
                  </Link>
                </td>
                <td className="py-3 pl-4">
                  <Sparkline values={activity.activity[r.sub.subreddit] ?? []} />
                </td>
                <td className="py-3 pl-4 text-sm tabular-nums text-right text-[#C8D0DC]">
                  <span className="relative">
                    {fmt(r.postsPerDay, 1)}
                    {r.removed && <span className="absolute left-full">*</span>}
                  </span>
                </td>
                <td className="py-3 pl-4 text-sm tabular-nums text-right text-[#C8D0DC] hidden sm:table-cell">{fmt(r.posters)}</td>
                <td className="py-3 pl-4 text-sm tabular-nums text-right text-[#C8D0DC] hidden md:table-cell">{fmt(r.avgComments, 1)}</td>
                <td
                  className="py-3 pl-4 text-sm tabular-nums text-right text-[#C8D0DC] hidden md:table-cell"
                  title={metrics.subscribersAsOf[r.sub.subreddit] ? `Last collected ${dayLabel(metrics.subscribersAsOf[r.sub.subreddit]!)}` : undefined}
                >
                  {fmt(r.subscribers)}
                </td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>

      <div className="mt-8 text-[14px] md:text-[13px] text-[#9AA7B8] max-w-[680px] space-y-2" style={{ lineHeight: 1.6 }}>
        {shown.some((r) => r.removed) && (
          <p>
            * Most posts here were removed before the archive could read them,
            so they aren&rsquo;t counted.
            <span className="hidden sm:inline">
              {" "}
              People posting still includes the people who wrote them.
            </span>
          </p>
        )}
        <p>
          <strong>Since 2023</strong> is posts a month from January 2023 to{" "}
          {monthLong(activity.months[activity.months.length - 1])}. Every row
          covers the same months, but each has its own height, so compare
          shapes, not sizes.
        </p>
        <p>
          <strong>Posts a day</strong> is the average of the last seven
          complete days collected. Removed posts are left out.
          <span className="hidden sm:inline">
            {" "}
            <strong>People posting</strong> counts everyone who posted in the
            week, including people whose posts were removed.
          </span>
        </p>
        <p className="hidden md:block">
          <strong>Comments per post</strong> averages the last 28 days
          measured. A dash means I don&rsquo;t collect that community&rsquo;s
          comments.
        </p>
        <p className="hidden md:block">
          <strong>Subscribers</strong> are the last figures Reddit gave out
          before it closed the access this project used, in mid-2026. A dash
          means I began following the community after that.
        </p>
      </div>
    </div>
  );
}
