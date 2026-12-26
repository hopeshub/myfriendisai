import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getSubreddits,
  getCommunityActivity,
  getCommunityMetrics,
  getSiteMeta,
  getSnapshotsForSubreddit,
} from "@/lib/data";
import { loadKeywordDetails, THEME_CATEGORIES } from "@/app/themeData";
import { THEMES } from "@/app/themes";
import { SHARE_IMAGE } from "@/app/shareImage";
import { textColor, themeKey } from "@/app/styles";
import { lastKnown, mostlyRemoved } from "@/lib/communityCharts";
import { monthLabel, monthLong } from "@/lib/metrics";
import { kindOf } from "../kinds";
import CommunityName from "../CommunityName";
import MonthChart, { type MonthEvent } from "../MonthChart";
import Activity from "./Activity";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ subreddit: string }>;
}): Promise<Metadata> {
  const { subreddit } = await params;
  const meta = getSubreddits().find((s) => s.subreddit === subreddit);
  // The page itself 404s on an unknown slug — don't emit real-looking
  // metadata for it.
  if (!meta) return { title: "Community not found" };
  const kind = kindOf(subreddit, meta.tier);
  const description =
    `A Reddit community${kind ? ` ${kind.phrase}` : ""}. Posts in r/${subreddit}, month by month` +
    (meta.counted
      ? ", and its share of each of the six theme lines."
      : ". Followed for context, not counted in the theme charts.");
  return {
    title: `r/${subreddit}`,
    description,
    alternates: { canonical: `/communities/${subreddit}` },
    // Repeat the card image + url/siteName/type: an openGraph/twitter block here replaces
    // the inherited one wholesale, so without this the route ships none of them.
    openGraph: {
      title: `r/${subreddit} — My Friend Is AI`,
      description,
      url: `/communities/${subreddit}`,
      siteName: "My Friend Is AI",
      type: "website",
      locale: "en_US",
      images: [SHARE_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: `r/${subreddit} — My Friend Is AI`,
      description,
      images: [SHARE_IMAGE],
    },
  };
}

// Unknown slugs get the real 404 page at build time instead of an on-demand
// render that came back blank without JavaScript (2026-10-24 site audit).
export const dynamicParams = false;

export async function generateStaticParams() {
  const subreddits = getSubreddits();
  return subreddits.map((s) => ({ subreddit: s.subreddit }));
}

const link = "underline underline-offset-2 text-[#C8D0DC] hover:text-[#F8FAFC]";
const count = (n: number) => n.toLocaleString("en-US");

/** What a community is, where a visitor needs more than its kind. Shown under
 *  the name, before the chart. */
function introFor(subreddit: string, months: string[], values: number[]): ReactNode {
  switch (subreddit) {
    case "Character_AI_Recovery":
    case "ChatbotAddiction":
      return (
        <>
          The {subreddit === "ChatbotAddiction" ? "smaller" : "larger"} of the
          two communities for quitting that{" "}
          <Link href="/#now" className={link}>open the homepage</Link>.
        </>
      );
    case "CharacterAI": {
      const peak = values.indexOf(Math.max(...values));
      const last = values.length - 1;
      return (
        <>
          Many of the characters come from fiction. This one community has
          written seven in ten of all the posts I count. It had{" "}
          {count(values[peak])} posts in {monthLong(months[peak])}, its busiest
          month, and {count(values[last])} in {monthLong(months[last])}.{" "}
          <Link href="/#posting" className={link}>What happened in between</Link>
        </>
      );
    }
    case "ChatGPTcomplaints":
      return (
        <>
          Mostly about ChatGPT itself, not companions. I count it because the
          protest over the end of 4o, one of the models behind ChatGPT, was
          here. In the year to November 2026 it wrote more than two in five of
          the loss posts.
        </>
      );
    case "therapyGPT":
      return (
        <>
          I follow this community for context, and its posts aren&rsquo;t
          counted in the theme lines. People here use general chatbots as a
          confidant or therapist, and use therapy words so often that this one
          community, with under 2% of the posts, would supply about 40% of the
          therapy line.
        </>
      );
    default:
      return null;
  }
}

// Reading notes for the few community pages whose chart would mislead on its
// own. Figures checked against the database 2026-12-21.
const CHART_NOTES: Record<string, string> = {
  aipartners:
    "The earliest posts are missing: only the newest 500 were collected when I added this community in May 2026, so it may be older than this chart shows.",
  ReplikaLovers:
    "The earliest posts are missing: only the newest 500 were collected when I added this community in May 2026, so it is older than this chart shows.",
  ChaiApp:
    "Most posts here are removed or deleted before the archive can read them: about three in four from 2024 to early 2026, and 96% in November 2026. Only the rest are counted. The line shows about 100 posts for that month, when people submitted about 2,000.",
  FuckAI:
    "This community did not go quiet. Since mid-October 2026 nearly every post here has been recorded as removed before the archive could read it (all 148 in November), and only posts whose text survived are counted.",
  replika:
    "This community has been here since 2017. The charts on this site start in 2023.",
};

// Events that belong to one community, drawn on its own chart, with the names
// they have on the homepage. The outage days are counted from the posts
// themselves; that the app was down is judged from their titles.
const LOSS_OF_4O: MonthEvent[] = [
  { month: "2025-08", label: "OpenAI removes 4o, one of the models behind ChatGPT, for the first time" },
  { month: "2026-02", label: "4o is retired" },
];
const COMMUNITY_EVENTS: Record<string, MonthEvent[]> = {
  replika: [{ month: "2023-02", label: "Replika’s companions change" }],
  SoulmateAI: [{ month: "2023-09", label: "The Soulmate app closes" }],
  CharacterAI: [
    { month: "2024-06", label: "Three days of posts about outages" },
    { month: "2024-09", label: "Character.AI retires its old website" },
    { month: "2026-05", label: "Character.AI retires older chat styles" },
    { month: "2026-10", label: "Character.AI files for bankruptcy" },
  ],
  MyBoyfriendIsAI: LOSS_OF_4O,
  BeyondThePromptAI: LOSS_OF_4O,
  ChatGPTcomplaints: [{ month: "2026-02", label: "4o is retired" }],
};

const h2 = "font-semibold text-base text-[#F1F4F8]";
const caption = "text-[14px] md:text-[13px] text-[#7E8B9E]";

export default async function SubredditPage({
  params,
}: {
  params: Promise<{ subreddit: string }>;
}) {
  const { subreddit } = await params;
  const meta = getSubreddits().find((s) => s.subreddit === subreddit);
  if (!meta) notFound();

  const kind = kindOf(subreddit, meta.tier);
  const activity = getCommunityActivity();
  const allValues = activity.activity[subreddit] ?? [];
  // The charts start where the community does, not at a shared date: a line
  // squeezed against the right edge says little.
  const first = Math.max(0, allValues.findIndex((v) => v > 0));
  const months = activity.months.slice(first);
  const values = allValues.slice(first);
  const lastMonth = getSiteMeta().last_complete_month;
  const intro = introFor(subreddit, months, values);

  const snapshots = getSnapshotsForSubreddit(subreddit);
  const metrics = getCommunityMetrics();
  const people = lastKnown(snapshots, "unique_post_authors_7d");
  const subscribers = lastKnown(snapshots, "subscribers");
  const postsPerDay = metrics.postsPerDay7d[subreddit] ?? null;

  // What this community contributes to each theme line: over the whole line,
  // and over the last 12 months. Both, because they can differ a great deal.
  const details = loadKeywordDetails();
  const share = (list: { name: string; pct: number }[] | undefined) =>
    list?.find((s) => s.name === subreddit)?.pct ?? 0;
  const shares = THEMES.map((theme) => {
    const d = details[THEME_CATEGORIES[theme.id][0]];
    return {
      theme,
      whole: share(d?.subreddits),
      year: share(d?.subreddits_12m),
    };
  });
  const feedsAny = shares.some((s) => s.whole > 0 || s.year > 0);
  const pct = (v: number) => (v > 0 ? `${Math.round(v)}%` : "under 1%");

  return (
    <div className="max-w-[1080px] mx-auto px-4 sm:px-8 py-8">
      <Link href="/communities" className="inline-flex items-center min-h-11 md:min-h-0 text-sm text-[#9AA7B8] hover:text-[#F8FAFC] transition-colors">
        &larr; All communities
      </Link>

      <div className="mt-2 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h1
            className="font-display text-[28px] sm:text-[34px] text-[#F8FAFC] [overflow-wrap:anywhere]"
            style={{ fontWeight: 600, lineHeight: 1.2 }}
          >
            <CommunityName name={subreddit} />
          </h1>
          {kind && (
            <p className="text-base mt-1" style={{ color: textColor.lead }}>
              Community {kind.phrase}
            </p>
          )}
        </div>
        <a
          href={`https://www.reddit.com/r/${subreddit}/`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 self-start shrink-0 min-h-11 md:min-h-0 text-sm md:text-[13px] text-[#9AA7B8] hover:text-[#F8FAFC] border border-[#2A2D3A] rounded-full px-4 md:px-3 md:py-1.5 transition-colors"
        >
          View on Reddit
          <svg width="9" height="9" viewBox="0 0 9 9" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.25">
            <path d="M1 8 8 1M2.5 1H8v5.5" />
          </svg>
        </a>
      </div>

      {(intro || !meta.counted) && (
        <p className="text-base mt-4 max-w-[680px] text-pretty" style={{ color: textColor.body, lineHeight: 1.7 }}>
          {intro ?? "I follow this community for context. Its posts aren’t counted in the theme lines."}
        </p>
      )}

      <section id="activity" className="mt-8 scroll-mt-8">
        <h2 className={h2}>Posts a month</h2>
        {months.length > 1 && (
          <p className={`${caption} mt-0.5 mb-3`}>
            {monthLong(months[0])} to {monthLong(months[months.length - 1])}
          </p>
        )}
        <MonthChart
          months={months}
          values={values}
          name={`Posts a month in r/${subreddit}`}
          unit="posts"
          height={230}
          filled
          events={COMMUNITY_EVENTS[subreddit]}
        />
        {CHART_NOTES[subreddit] && (
          <p
            className="text-base sm:text-[15px] mt-5 max-w-[680px] text-pretty border-l-2 border-[#2A2D3A] pl-4"
            style={{ color: textColor.body, lineHeight: 1.65 }}
          >
            {CHART_NOTES[subreddit]}
          </p>
        )}
      </section>

      {meta.counted && (
        <section className="mt-12 max-w-[680px]">
          <h2 className={h2}>Its share of each theme line</h2>
          {feedsAny ? (
            <table className="w-full mt-0.5 text-sm">
              <caption className={`text-left pb-3 ${caption}`} style={{ lineHeight: 1.5 }}>
                Of all the posts on each line, the share written in r/{subreddit}.
              </caption>
              <thead>
                <tr className={caption}>
                  <th scope="col" className="text-left font-medium pb-2 align-bottom">Theme</th>
                  <th scope="col" className="text-right font-medium pb-2 pl-4 align-bottom">Since the line began</th>
                  <th scope="col" className="text-right font-medium pb-2 pl-4 align-bottom">12 months to {monthLabel(lastMonth)}</th>
                </tr>
              </thead>
              <tbody>
                {shares.map(({ theme, whole, year }) => (
                  <tr key={theme.id} className="border-t border-[#2A2D3A]">
                    <th scope="row" className="text-left font-normal">
                      <Link
                        href={`/theme/${theme.id}`}
                        className="inline-flex items-center gap-2 min-h-11 md:min-h-9 text-[#C8D0DC] hover:text-[#F8FAFC] hover:underline"
                      >
                        <span aria-hidden style={themeKey(theme.color)} />
                        {theme.label}
                      </Link>
                    </th>
                    <td className="text-right tabular-nums text-[#C8D0DC]">{pct(whole)}</td>
                    <td className="text-right tabular-nums text-[#C8D0DC]">{pct(year)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="mt-2 text-base" style={{ color: textColor.body, lineHeight: 1.7 }}>
              Its posts are counted, but they make up less than 1% of every
              theme.
            </p>
          )}
        </section>
      )}

      <Activity
        subreddit={subreddit}
        snapshots={snapshots}
        months={months}
        posts={values}
        people={people}
        postsPerDay={postsPerDay}
        commentsPerPost={metrics.avgComments28d[subreddit] ?? null}
        subscribers={subscribers}
        removed={mostlyRemoved(people?.value ?? null, postsPerDay)}
      />
    </div>
  );
}
