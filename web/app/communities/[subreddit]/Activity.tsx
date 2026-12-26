// ── How active a community is ────────────────────────────────────────────────
// The latest figures, then up to three small charts on one time axis. A figure
// with no value and a chart with too little behind it are left out, and each
// note is printed only when the thing it explains is on the page.

import type { Snapshot } from "@/lib/types";
import { buildPanels } from "@/lib/communityCharts";
import { dayLabel, monthLong } from "@/lib/metrics";
import { textColor } from "@/app/styles";
import MonthChart from "../MonthChart";
import { dayShort } from "../dates";

type Reading = { value: number; date: string } | null;

const fixed = (n: number, decimals: number) =>
  n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

const small = "text-[14px] md:text-[13px]";
const COLUMNS = ["", "sm:grid-cols-1", "sm:grid-cols-2", "sm:grid-cols-3", "sm:grid-cols-4"];

export default function Activity({
  subreddit,
  snapshots,
  months,
  posts,
  people,
  postsPerDay,
  commentsPerPost,
  subscribers,
  removed,
}: {
  subreddit: string;
  snapshots: Snapshot[];
  /** The community's own months, first to last complete. */
  months: string[];
  /** Posts in each of those months. */
  posts: number[];
  people: Reading;
  postsPerDay: number | null;
  commentsPerPost: number | null;
  subscribers: Reading;
  /** Most of the latest week's posts were removed. */
  removed: boolean;
}) {
  const cards: { label: string; value: string; note?: string }[] = [];
  if (postsPerDay != null) {
    cards.push({
      label: "Posts a day",
      value: fixed(postsPerDay, 1),
      note: removed ? "removed posts left out" : undefined,
    });
  }
  if (people) {
    cards.push({
      label: `People posting, week to ${dayShort(people.date)}`,
      value: fixed(people.value, 0),
      note: removed ? "removed posts included" : undefined,
    });
  }
  if (commentsPerPost != null) {
    cards.push({ label: "Comments per post", value: fixed(commentsPerPost, 1) });
  }
  if (subscribers) {
    cards.push({
      label: "Subscribers",
      value: fixed(subscribers.value, 0),
      note: `as of ${dayLabel(subscribers.date)}`,
    });
  }
  if (cards.length === 0) return null;

  // Comments and scores are averaged over the posts that survive. Where most
  // don't, the average follows how posts were collected: r/ChaiApp's comments
  // ran at 15 to 57 a post in spring 2026 and under 4 on either side.
  const charts = buildPanels(snapshots, months, posts, !removed);

  return (
    <section className="mt-12">
      <h2 className="font-semibold text-base text-[#F1F4F8]">Activity</h2>
      <dl
        className={`grid grid-cols-2 ${COLUMNS[cards.length]} gap-x-4 gap-y-5 mt-3 p-5 sm:p-6 bg-[#1A1D27] rounded-xl`}
      >
        {cards.map((c) => (
          <div key={c.label} className="flex flex-col-reverse justify-end">
            <dt className={small} style={{ color: textColor.lead, lineHeight: 1.45 }}>
              {c.label}
              {c.note && (
                <span className="block" style={{ color: textColor.caption }}>
                  {c.note}
                </span>
              )}
            </dt>
            <dd className="text-2xl font-semibold tabular-nums text-[#F8FAFC]">{c.value}</dd>
          </div>
        ))}
      </dl>
      <p className={`${small} mt-3 max-w-[680px]`} style={{ color: textColor.caption, lineHeight: 1.6 }}>
        {postsPerDay != null && "Posts a day is the average of the last seven complete days collected. "}
        {people &&
          "People posting counts everyone who posted that week, even if the post was later removed; posts a day leaves removed posts out. "}
        {commentsPerPost != null && "Comments per post averages the last 28 days measured. "}
        {subscribers &&
          "The subscriber count is the last one Reddit gave out before it closed the access this project used."}
      </p>

      {charts && (
        <div className="mt-8">
          <p className={`${small} max-w-[680px]`} style={{ color: textColor.lead, lineHeight: 1.6 }}>
            Monthly averages, {monthLong(charts.months[0])} to{" "}
            {monthLong(charts.months[charts.months.length - 1])}.
            {charts.gaps && " A gap in a line means too little data to average."}
            {charts.band &&
              " Shaded: March to May 2026, when posts came straight from Reddit, which leaves out removed ones. Don’t compare months across that break."}
          </p>
          <div
            className={`grid grid-cols-1 gap-8 mt-5 ${
              charts.panels.length === 3
                ? "lg:grid-cols-3"
                : charts.panels.length === 2
                  ? "lg:grid-cols-2"
                  : "max-w-[680px]"
            }`}
          >
            {charts.panels.map((p) => (
              <div key={p.id} className="min-w-0">
                <h3 className="text-sm font-semibold text-[#F1F4F8] mb-2">{p.title}</h3>
                <MonthChart
                  months={charts.months}
                  values={p.values}
                  name={`${p.title} in r/${subreddit}, averaged by month`}
                  unit={p.unit}
                  decimals={p.decimals}
                  height={150}
                  band={charts.band ?? undefined}
                />
                {p.endsIn && (
                  <p className={`${small} mt-1.5`} style={{ color: textColor.caption }}>
                    Ends in {monthLong(p.endsIn)},{" "}
                    {p.id === "score"
                      ? "when Reddit closed the access it came from."
                      : "the last month I collected it."}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
