import type { Metadata } from "next";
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
import { themeKey } from "@/app/styles";
import { buildCommunityChartData } from "@/lib/communityCharts";
import Charts from "./Charts";
import CommunityActivityChart from "./CommunityActivityChart";

const TIER_LABELS: Record<number, string> = {
  0: "General AI community",
  1: "Companionship community",
  2: "Companion-app community",
  3: "Community about quitting",
  4: "Community that argues about AI",
};

/** Grouped with the companionship communities, but not one. */
const KIND_OVERRIDES: Record<string, string> = {
  ChatGPTcomplaints: "Community about ChatGPT",
};

function kindOf(subreddit: string, tier: number | null | undefined): string {
  return KIND_OVERRIDES[subreddit] ?? (tier != null ? TIER_LABELS[tier] : "");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ subreddit: string }>;
}): Promise<Metadata> {
  const { subreddit } = await params;
  const all = getSubreddits();
  const meta = all.find((s) => s.subreddit === subreddit);
  // The page itself 404s on an unknown slug — don't emit real-looking
  // metadata for it.
  if (!meta) return { title: "Community not found" };
  const tierLabel = kindOf(subreddit, meta.tier);
  const ogDescription = `How many people post in r/${subreddit}, month by month, and which themes its posts feed.`;
  return {
    title: `r/${subreddit}`,
    description: `${tierLabel ? `${tierLabel} on Reddit. ` : ""}Posts in r/${subreddit} month by month, and which of the six themes its posts feed.`,
    alternates: { canonical: `/communities/${subreddit}` },
    // Repeat the card image + url/siteName/type: an openGraph/twitter block here replaces
    // the inherited one wholesale, so without this the route ships none of them.
    openGraph: {
      title: `r/${subreddit} — My Friend Is AI`,
      description: ogDescription,
      url: `/communities/${subreddit}`,
      siteName: "My Friend Is AI",
      type: "website",
      locale: "en_US",
      images: ["/opengraph-image"],
    },
    twitter: {
      card: "summary_large_image",
      title: `r/${subreddit} — My Friend Is AI`,
      description: ogDescription,
      images: ["/opengraph-image"],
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

// Reading notes for the few community pages whose chart would mislead on its
// own. Figures checked against the database 2026-12-21.
const COMMUNITY_NOTES: Record<string, string> = {
    ChatGPTcomplaints:
    "Mostly about ChatGPT itself, not companions. It is counted because the protest over the end of 4o was here, and it now supplies more than two in five of the past year’s rupture posts.",
  aipartners:
    "The earliest posts are missing: only the newest 500 were collected when this community was added in May 2026, so it may be older than this chart shows.",
  ReplikaLovers:
    "The earliest posts are missing: only the newest 500 were collected when this community was added in May 2026, so it is older than this chart shows.",
  ILoveMyReplika:
    "The earliest posts are missing: only the newest 500 were collected when this community was added in May 2026.",
  ChaiApp:
    "Read this chart with care. Most posts here are recorded as removed or deleted before the archive can read them: about three in four from 2024 to early 2026, and more than 80% every month since May 2026 (96% in November). This site counts only posts whose text survived, so the line shows a few hundred posts a month, about 100 in November, while people still submit about 2,000. Since late 2026 the community is close to unmeasurable here.",
  FuckAI:
    "This community did not go quiet. Since mid-October 2026 nearly every post here has been recorded as removed before the archive could read it (all 148 in November), and this site counts only posts whose text survived.",
  replika:
    "The record for this community goes back to 2017. The chart starts in 2023, where the monthly counts for every community begin.",
  therapyGPT:
    "Tracked as context only. People here use general chatbots as a confidant or therapist, and therapy language is so dense that this one community, under 2% of the posts, would supply about 40% of the therapy line. It is kept out of the theme lines so that line does not follow one community's posting volume.",
};

// Events that belong to one community, drawn on its own chart. Dates as on the
// homepage; the outage days are counted from the posts themselves.
const COMMUNITY_EVENTS: Record<string, { month: string; label: string }[]> = {
  replika: [{ month: "2023-02", label: "Erotic roleplay removed" }],
  SoulmateAI: [{ month: "2023-09", label: "App shuts down" }],
  CharacterAI: [
    { month: "2024-06", label: "Three days of outages" },
    { month: "2024-09", label: "Old site closes" },
    { month: "2026-05", label: "Older chat styles retired" },
    { month: "2026-10", label: "Company files for bankruptcy" },
  ],
  MyBoyfriendIsAI: [
    { month: "2025-08", label: "GPT-5 replaces 4o" },
    { month: "2026-02", label: "4o retired" },
  ],
  BeyondThePromptAI: [
    { month: "2025-08", label: "GPT-5 replaces 4o" },
    { month: "2026-02", label: "4o retired" },
  ],
  ChatGPTcomplaints: [{ month: "2026-02", label: "4o retired" }],
};

export default async function SubredditPage({
  params,
}: {
  params: Promise<{ subreddit: string }>;
}) {
  const { subreddit } = await params;
  const all = getSubreddits();
  const meta = all.find((s) => s.subreddit === subreddit);
  if (!meta) notFound();

  const kind = kindOf(subreddit, meta.tier);
  const activity = getCommunityActivity();
  const activitySeries = activity.activity[subreddit] ?? [];
  // Loaded and aggregated server-side, then passed to Charts as a prop. Only
  // the monthly means and latest-known card values the client renders are
  // baked into this statically-generated page — not the ~1,300 daily rows
  // (which made each page ~400 KB) — and there's no client-side fetch.
  const chartData = buildCommunityChartData(
    getSnapshotsForSubreddit(subreddit),
    getSiteMeta().last_complete_month,
  );
  const metrics = getCommunityMetrics();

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
      <div className="mb-2">
        <Link href="/communities" className="inline-flex items-center min-h-11 md:min-h-0 text-sm text-[#9AA7B8] hover:text-[#F8FAFC] transition-colors">
          ← Communities
        </Link>
      </div>

      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#F8FAFC]">r/{subreddit}</h1>
          {kind && <p className="text-[#9AA7B8] text-sm mt-1">{kind}</p>}
        </div>
        <a
          href={`https://reddit.com/r/${subreddit}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-[#9AA7B8] hover:text-[#F8FAFC] border border-[#2A2D3A] rounded-full px-3 py-1.5 transition-colors"
        >
          View on Reddit ↗
        </a>
      </div>

      {!meta.counted && (
        <p className="text-[#9AA7B8] text-sm mt-3 max-w-2xl">
          Tracked for context. Posts here are not counted in the theme lines.
        </p>
      )}

      <section id="activity" className="mt-8 scroll-mt-8">
        <p className="text-xs text-[#7E8B9E] mb-3">
          Posts per month
        </p>
        <CommunityActivityChart
          months={activity.months}
          values={activitySeries}
          events={COMMUNITY_EVENTS[subreddit] ?? []}
        />
        <p className="text-xs text-[#7E8B9E] mt-2 max-w-2xl">
          Posts per month from January 2023, or from the first month there are posts
          for, to the last complete month.
        </p>
        {COMMUNITY_NOTES[subreddit] && (
          <p className="text-sm text-[#C8D0DC] mt-4 max-w-2xl border-l-2 border-[#2A2D3A] pl-3">
            {COMMUNITY_NOTES[subreddit]}
          </p>
        )}
      </section>

      {meta.counted && (
        <section className="mt-10 max-w-[680px]">
          <h2 className="text-sm font-semibold text-[#F1F4F8]">
            What it adds to the theme lines
          </h2>
          {feedsAny ? (
            <table className="w-full mt-3 text-sm">
              <caption className="text-left text-xs text-[#7E8B9E] pb-3" style={{ lineHeight: 1.6 }}>
                Share of each theme&rsquo;s counted posts that were written in r/{subreddit}.
              </caption>
              <thead>
                <tr className="text-xs text-[#7E8B9E]">
                  <th scope="col" className="text-left font-medium pb-2">Theme</th>
                  <th scope="col" className="text-right font-medium pb-2">Whole line</th>
                  <th scope="col" className="text-right font-medium pb-2">Last 12 months</th>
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
            <p className="mt-2 text-sm text-[#9AA7B8]">
              Its posts are counted, but they make up less than 1% of every
              theme.
            </p>
          )}
        </section>
      )}

      <Charts
        data={chartData}
        postsPerDay={metrics.postsPerDay7d[subreddit] ?? null}
        avgComments={metrics.avgComments28d[subreddit] ?? null}
        subscribersAsOf={metrics.subscribersAsOf[subreddit] ?? null}
      />

      <div
        className="mt-10 text-xs text-[#7E8B9E] border-t border-[#2A2D3A] pt-4 max-w-[680px] space-y-2"
        style={{ lineHeight: 1.6 }}
      >
        <p>
          <strong>Posts a day</strong> is the average of the last seven
          complete days. <strong>People posting</strong> counts accounts that
          posted in the last seven days, including those whose posts were
          removed; removed posts are left out of posts a day, and people who
          only comment are left out of both. <strong>Comments per post</strong> averages the last 28
          days measured.
        </p>
        <p>
          <strong>Subscribers</strong> and <strong>score</strong> stop in
          mid-2026, when Reddit closed the access this project used.
        </p>
        <p>
          Where a chart has shaded months, they are March to May 2026, when posts
          came from Reddit&rsquo;s own listing, which leaves removed posts out. Since June 2026 comments
          have been collected more completely. So compare comments and scores
          within a period, not across those breaks.
        </p>
      </div>
    </div>
  );
}
