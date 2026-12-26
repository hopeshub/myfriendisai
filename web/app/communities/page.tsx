import type { Metadata } from "next";
import Link from "next/link";
import {
  getSubreddits,
  getCommunityActivity,
  getCommunityMetrics,
  getSiteMeta,
  getSnapshots,
} from "@/lib/data";
import { lastKnown } from "@/lib/communityCharts";
import AmbientSection from "../AmbientSection";
import LineageSection from "./LineageSection";
import { SHARE_IMAGE } from "../shareImage";
import { textColor } from "../styles";
import CommunitiesTable from "./CommunitiesTable";
import { dayShort } from "./dates";

// Derived at build time so the count never drifts from the data.
const communityCount = getSubreddits().length;

const DESCRIPTION = `The ${communityCount} Reddit communities this site follows, and how busy each one is, month by month since 2023.`;

export const metadata: Metadata = {
  title: "Communities",
  description: DESCRIPTION,
  alternates: { canonical: "/communities" },
  // Repeat the card image + url/siteName/type: an openGraph/twitter block here replaces the
  // inherited one wholesale, so without this the route ships none of them.
  openGraph: {
    title: "Communities — My Friend Is AI",
    description: DESCRIPTION,
    url: "/communities",
    siteName: "My Friend Is AI",
    type: "website",
    locale: "en_US",
    images: [SHARE_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "Communities — My Friend Is AI",
    description: DESCRIPTION,
    images: [SHARE_IMAGE],
  },
};

const link = "underline underline-offset-2 text-[#C8D0DC] hover:text-[#F8FAFC]";
const paragraph: React.CSSProperties = {
  fontSize: 16,
  lineHeight: 1.7,
  color: textColor.body,
  maxWidth: 680,
};

export default function Communities() {
  const subreddits = getSubreddits();
  const activity = getCommunityActivity();
  const metrics = getCommunityMetrics();
  const counted = subreddits.filter((s) => s.counted).length;
  const peopleDate =
    lastKnown(getSnapshots(), "unique_post_authors_7d")?.date ?? getSiteMeta().date_end;

  return (
    <div className="max-w-[1080px] mx-auto px-4 sm:px-8 py-8">
      <h1
        className="font-display text-[28px] sm:text-[34px] text-[#F8FAFC]"
        style={{ fontWeight: 600, lineHeight: 1.2, textWrap: "balance" }}
      >
        {subreddits.length} communities, and how busy each one is
      </h1>
      <p className="mt-4 text-pretty" style={paragraph}>
        I follow {subreddits.length} communities on Reddit. The{" "}
        <Link href="/#themes" className={link}>
          theme charts
        </Link>{" "}
        count posts from {counted} of them: communities about AI companions,
        about one companion app, or about quitting, plus r/ChatGPTcomplaints,
        which is mostly about ChatGPT itself.
      </p>
      <p className="mt-4 mb-8 text-pretty" style={paragraph}>
        The other {subreddits.length - counted} are here for context: general
        AI communities, communities that argue for or against AI, two that are
        mostly spam or bot listings, one about writing erotica, and
        r/therapyGPT, which would swamp the therapy line. The ones that argue
        about AI went from about 17,000 posts in 2024 to about 147,000 in the
        first eleven months of 2026.{" "}
        <Link href="#arguing-about-ai" className={link}>
          Their charts are below the table
        </Link>
        , after a chart of{" "}
        <Link href="#lineage" className={link}>
          where the newer communities’ first posters came from
        </Link>
        .
      </p>
      <CommunitiesTable
        subreddits={subreddits}
        activity={activity}
        metrics={metrics}
        peopleWeek={dayShort(peopleDate)}
      />
      <LineageSection />
      <AmbientSection />
    </div>
  );
}
