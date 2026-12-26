// ── Where each community's first people came from ────────────────────────────
// Shown on /communities. The homepage tells the three times people left one
// community for a new one; this is the same count for ten communities, with
// what happened to the old ones. Every figure is fixed text from
// scripts/homepage_figures.py.

import Link from "next/link";
import LineageChart from "../LineageChart";
import { loadLineage, LINEAGE_EVENTS } from "../lineage";
import { textColor } from "../styles";

const link = "underline underline-offset-2 text-[#C8D0DC] hover:text-[#F8FAFC]";
const p: React.CSSProperties = {
  fontSize: 16,
  lineHeight: 1.7,
  color: textColor.body,
  maxWidth: 680,
  marginTop: 12,
};

export default function LineageSection() {
  const lineage = loadLineage();
  return (
    <section id="lineage" className="mt-20 scroll-mt-8">
      <h2 className="font-display text-[23px] sm:text-[26px] font-semibold text-[#F1F4F8]" style={{ lineHeight: 1.25 }}>
        New communities open, and old ones fade
      </h2>
      <p className="text-pretty" style={p}>
        When a company changed or closed an AI, some of the people using it left together for a new community.{" "}
        <Link href="/#history" className={link}>
          The homepage tells three of those stories
        </Link>
        . Here is the count behind them for ten communities: where the first 100 people to post in each had posted
        before.
      </p>
      <div style={{ marginTop: 28 }}>
        <LineageChart months={lineage.months} lanes={lineage.lanes} events={LINEAGE_EVENTS} />
      </div>
      <p className="text-pretty" style={{ ...p, marginTop: 20 }}>
        This isn’t one crowd moving from place to place. The white lines show only each community’s first 100
        posters, and most people who came later were new. Across the whole record, 96 of every 100 accounts posted
        in only one of these communities, or 87 of 100 leaving out people seen only in r/CharacterAI. Every year
        since 2023, between 78 and 87 of every 100 people posting outside r/CharacterAI had never posted in any of
        them before that year.
      </p>
      <p className="text-pretty" style={p}>
        Old communities fade. r/replika was busiest in February 2023, with 7,756 posts. In November 2026 it had 132,
        about four a day. Some of its talk may have moved to the app’s official community, which I don’t follow,
        but most of the others have declined too: of ten communities that once had 300 posts in a month and peaked
        before 2026, eight now get less than a fifth of what they had then.
      </p>
      <p className="text-pretty" style={p}>
        The total has held up only because of one newcomer, r/ChatGPTcomplaints, which opened in October 2025 and
        is mostly about ChatGPT itself. Leaving out r/CharacterAI, the communities I count wrote about 53,000 posts
        in 2023, 42,000 in 2024, 46,000 in 2025 and 61,000 in the first eleven months of 2026. Leave out the
        newcomer too, and the last two figures are both about 43,000.
      </p>
      <p className="text-pretty" style={p}>
        r/CharacterAI is a world of its own. It has written seven in ten of all the posts I count. Its busiest
        month was June 2024, and judging by post titles, 19 of its 20 busiest days were days the app was down.
      </p>
      <p
        className="text-[14px] md:text-[13px]"
        style={{ color: textColor.caption, lineHeight: 1.6, maxWidth: 680, marginTop: 14 }}
      >
        These counts match public account names, so they miss anyone who changed accounts, only reads, or went
        somewhere I don’t follow. A community that had already died when I chose these is missing, and anyone who
        left for it looks as if they stopped.
      </p>
    </section>
  );
}
