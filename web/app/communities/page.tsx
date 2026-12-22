import type { Metadata } from "next";
import Link from "next/link";
import {
  getSubreddits,
  getCommunityActivity,
  getCommunityMetrics,
  getSiteMeta,
} from "@/lib/data";
import { dayLabel } from "@/lib/metrics";
import AmbientSection from "../AmbientSection";
import CommunitiesTable from "./CommunitiesTable";

// Derived at build time so the count never drifts from the data.
const communityCount = getSubreddits().length;

const COMMUNITIES_OG_DESCRIPTION = `The ${communityCount} Reddit communities this site follows, and how busy each one is.`;

export const metadata: Metadata = {
  title: "Communities",
  description: `The ${communityCount} Reddit communities this site follows, and how busy each one is, month by month since 2023.`,
  alternates: { canonical: "/communities" },
  // Repeat the card image + url/siteName/type: an openGraph/twitter block here replaces the
  // inherited one wholesale, so without this the route ships none of them.
  openGraph: {
    title: "Communities — My Friend Is AI",
    description: COMMUNITIES_OG_DESCRIPTION,
    url: "/communities",
    siteName: "My Friend Is AI",
    type: "website",
    locale: "en_US",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Communities — My Friend Is AI",
    description: COMMUNITIES_OG_DESCRIPTION,
    images: ["/opengraph-image"],
  },
};

export default function Communities() {
  const subreddits = getSubreddits();
  const activity = getCommunityActivity();
  const metrics = getCommunityMetrics();
  const { date_end } = getSiteMeta();
  const counted = subreddits.filter((s) => s.counted).length;

  return (
    <div className="max-w-[1080px] mx-auto px-4 sm:px-8 py-8">
      <h1 className="font-display text-3xl font-semibold tracking-tight mb-2 text-[#F8FAFC]">Communities</h1>
      <p className="text-[#9AA7B8] text-sm mb-2">
        {subreddits.length} communities tracked.
        {date_end && <> Newest post: {dayLabel(date_end)}.</>}
      </p>
      <p className="text-[#9AA7B8] text-sm mb-8 max-w-2xl" style={{ lineHeight: 1.6 }}>
        The{" "}
        <Link
          href="/#themes"
          className="underline underline-offset-2 text-[#C8D0DC] hover:text-[#F8FAFC]"
        >
          theme charts
        </Link>{" "}
        count posts from {counted} of these: communities about AI companions,
        about one companion app, or about quitting, plus r/ChatGPTcomplaints,
        which is mostly about ChatGPT itself. The other{" "}
        {subreddits.length - counted} are here for context. They are general AI
        communities, communities that argue for or against AI, and a few whose
        subject would swamp a theme line or isn&rsquo;t companionship.
      </p>
      <CommunitiesTable
        subreddits={subreddits}
        activity={activity}
        metrics={metrics}
      />
      <AmbientSection />
    </div>
  );
}
