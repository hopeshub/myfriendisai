"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import type { ThemeData } from "./themeData";
import { useBreakpoint } from "./useBreakpoint";
import { measure } from "./styles";

// Lazy-loaded so the atlas is not in the homepage's initial JS bundle.
// The chart measures its container width on the client and cannot
// server-render at a real width anyway, so ssr:false loses nothing.
const TrendAtlas = dynamic(() => import("./TrendAtlas"), {
  ssr: false,
  // Holds the space of the default view (1Y, three events) so nothing below
  // jumps when the chunk lands: six strips + marker band + axis, with the
  // event legend above the stack on desktop and below it at ≤768px. Heights
  // measured from the rendered atlas: the legend wraps an extra line below
  // 360px and between 769 and 800px.
  loading: () => (
    <div className="min-h-[815px] min-[360px]:min-h-[773px] min-[540px]:min-h-[725px] min-[769px]:min-h-[580px] min-[801px]:min-h-[563.5px]" />
  ),
});

type TimeRange = "6M" | "1Y" | "2Y" | "ALL";

type Props = {
  /** How many communities feed the lines. */
  counted: number; themeData: ThemeData; themeDataExclCai: ThemeData };
type Scope = "all" | "excl-cai";

export default function TrendsExplorer({ themeData, themeDataExclCai, counted }: Props) {
  const [timeRange, setTimeRange] = useState<TimeRange>("ALL");
  const [scope, setScope] = useState<Scope>("all");
  const { isMobileStrip: rawMobileStrip } = useBreakpoint();
  // Default to desktop during SSR/hydration to avoid layout flash
  const isMobileStrip = rawMobileStrip ?? false;

  const activeData = scope === "all" ? themeData : themeDataExclCai;

  return (
    <div>
      {/* Section header — the eyebrow, heading, and intro now live in
          page.tsx §3, matching §1/§2/§4. This component starts at the
          community-scope toggle. */}

      {/* Community-scope toggle — CharacterAI dominates the post denominator
          and swings on its own platform lifecycle, which mechanically moves
          every theme rate. Excluding it shows the rate within the dedicated
          communities. See docs/characterai_composition_fault_2026-05-16.md. */}
      {/* Community scope — a segmented control, deliberately styled as a
          mode switch (not a loose filter like the time range below it):
          toggling r/CharacterAI is a core methodological choice, not a
          cosmetic option. */}
      <div className="flex items-center gap-2.5 mb-2 flex-wrap">
        <span style={{ fontSize: isMobileStrip ? 14 : 12, color: "#7E8B9E" }}>
          Communities:
        </span>
        <div
          role="group"
          aria-label="Community scope"
          style={{
            display: "inline-flex",
            padding: 2,
            borderRadius: 8,
            border: "1px solid #2A2D3A",
            backgroundColor: "#13151C",
          }}
        >
          {(
            [
              ["all", `All ${counted}`],
              ["excl-cai", "Without r/CharacterAI"],
            ] as [Scope, string][]
          ).map(([s, label]) => (
            <button
              key={s}
              onClick={() => setScope(s)}
              aria-pressed={scope === s}
              className="min-h-11 md:min-h-0 px-3 py-1.5 text-sm md:text-xs font-medium rounded-md transition-colors"
              style={{
                backgroundColor: scope === s ? "#252834" : "transparent",
                color: scope === s ? "#F1F4F8" : "#9AA7B8",
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <p
        className="mb-3"
        style={{ fontSize: isMobileStrip ? 14 : 12, color: "#7E8B9E", maxWidth: measure }}
      >
        {scope === "all"
          ? "From March 2023 to June 2026 r/CharacterAI wrote most of the posts counted, so it moves every line."
          : "From October 2025 r/ChatGPTcomplaints weighs heavily here. Therapy and addiction start later, because their early months are too thin to chart."}
      </p>

      {/* Time range selector */}
      <div className="flex gap-1 mb-3">
        {(["6M", "1Y", "2Y", "ALL"] as TimeRange[]).map((range) => (
          <button
            key={range}
            onClick={() => setTimeRange(range)}
            aria-pressed={timeRange === range}
            aria-label={`Show ${range === "ALL" ? "all time" : `last ${range}`}`}
            className="flex-1 sm:flex-none h-11 md:h-auto px-3 py-1 text-sm md:text-xs font-medium rounded-md transition-colors"
            style={{
              backgroundColor: timeRange === range ? "#1A1D27" : "transparent",
              color: timeRange === range ? "#F1F4F8" : "#9AA7B8",
              border: `1px solid ${timeRange === range ? "#2A2D3A" : "transparent"}`,
            }}
          >
            {range}
          </button>
        ))}
      </div>

      {/* Trend Atlas — six channels on one time axis. A plain section, not
          a figure/role="img": the strips are links and must stay
          discoverable in the accessibility tree (role="img" would collapse
          them into one opaque image). */}
      <section aria-label="Six themes over time">
        <p className="sr-only">
          Six line charts stacked on one shared time axis, one per theme. Each
          shows how many posts in every 1,000 used that theme&rsquo;s words, by
          month, on its own scale. Each line begins where its theme can first
          be measured, and links to that theme&rsquo;s page.
        </p>
        <TrendAtlas
          themeData={activeData}
          timeRange={timeRange}
          isMobileStrip={isMobileStrip}
        />
      </section>

      <ul
        style={{
          fontSize: isMobileStrip ? 14 : 13,
          color: "#9AA7B8",
          marginTop: 18,
          marginBottom: 0,
          maxWidth: measure,
          lineHeight: 1.6,
          listStyleType: "disc",
          paddingLeft: 18,
        }}
      >
        <li>
          Don&rsquo;t compare one line&rsquo;s height with another&rsquo;s.
          &ldquo;Relapse&rdquo; is easy to count, but &ldquo;I love him&rdquo;
          could be about anyone.
        </li>
        <li style={{ marginTop: 6 }}>
          The words miss most posts on every theme. Some matches are wrong too:
          about one in three for therapy, nearly one in four for rupture.
        </li>
        <li style={{ marginTop: 6 }}>
          Consciousness and therapy rest on few posts a month, and Sex / ERP
          has thinned to a few dozen, so judge those over six months or more.
        </li>
        <li style={{ marginTop: 6 }}>
          An event being marked doesn&rsquo;t mean a line moved.{" "}
          <a
            href="/about#verification"
            style={{ color: "#C8D0DC", textDecoration: "underline", textUnderlineOffset: 2 }}
          >
            How to read the lines
          </a>
        </li>
      </ul>
    </div>
  );
}
