"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import type { ThemeData } from "./themeData";
import { useBreakpoint } from "./useBreakpoint";
import { measure } from "./styles";
import { RANGES, useView, viewQuery, type Scope } from "./useView";

// Lazy-loaded so the atlas is not in the homepage's initial JS bundle.
// The chart measures its container width on the client and cannot
// server-render at a real width anyway, so ssr:false loses nothing.
const TrendAtlas = dynamic(() => import("./TrendAtlas"), {
  ssr: false,
  // Holds the space of the default view (ALL, every event) so nothing below
  // jumps when the chunk lands. Heights measured from the rendered atlas: they
  // step down where a definition or an event label stops wrapping, and at 769px
  // where the labels move beside the strips.
  loading: () => (
    <div className="min-h-[1255px] min-[340px]:min-h-[1216px] min-[360px]:min-h-[1176px] min-[375px]:min-h-[1117px] min-[420px]:min-h-[1093px] min-[768px]:min-h-[996px] min-[769px]:min-h-[742px] min-[900px]:min-h-[717.5px]" />
  ),
});

type Props = {
  /** How many communities feed the lines. */
  counted: number;
  themeData: ThemeData;
  themeDataExclCai: ThemeData;
};

let firstLoad = true;

export default function TrendsExplorer({ themeData, themeDataExclCai, counted }: Props) {
  const [timeRange, scope, setView] = useView();

  // A link someone was sent (?range=6M) should open on the chart, not at the
  // top of a long page. Only on a fresh load: a reload or Back keeps the
  // reader where the browser puts them, and a link with a #section goes there.
  useEffect(() => {
    if (!firstLoad) return;
    firstLoad = false;
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (nav && nav.type !== "navigate") return;
    if (!window.location.search || window.location.hash || window.scrollY > 40) return;
    const params = new URLSearchParams(window.location.search);
    if (!params.has("range") && !params.has("without")) return;
    document.getElementById("themes")?.scrollIntoView();
  }, []);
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
              onClick={() => setView(timeRange, s)}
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
        {RANGES.map((range) => (
          <button
            key={range}
            onClick={() => setView(range, scope)}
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
          a figure/role="img": the theme names are links and must stay
          discoverable in the accessibility tree (role="img" would collapse
          them into one opaque image). */}
      <section aria-label="Six themes over time">
        <p className="sr-only">
          Six line charts stacked on one shared time axis, one per theme. Each
          shows how many posts in every 1,000 used that theme&rsquo;s words, by
          month, on its own scale. Each line begins where its theme can first
          be measured. Each theme&rsquo;s name links to its page, and the
          numbers are in the table below.
        </p>
        <TrendAtlas
          themeData={activeData}
          timeRange={timeRange}
          query={viewQuery(timeRange, scope)}
          isMobileStrip={isMobileStrip}
        />
      </section>

      <div
        style={{
          fontSize: isMobileStrip ? 14 : 13,
          color: "#9AA7B8",
          marginTop: 14,
          maxWidth: measure,
          lineHeight: 1.6,
        }}
      >
        <p>
          Read each line against itself, not against the others.
          &ldquo;Relapse&rdquo; is easy to count, but &ldquo;I love him&rdquo;
          could be about anyone.
        </p>
        <p style={{ marginTop: 8 }}>
          The word lists are strict, so each line shows when a theme rises or
          falls, not how big it is: they miss most of the posts on a theme, and
          some matches are wrong. Consciousness, therapy and Sex / ERP rest on
          few posts a month, so judge those over six months or more.{" "}
          <a
            href="/about#verification"
            style={{ color: "#C8D0DC", textDecoration: "underline", textUnderlineOffset: 2 }}
          >
            How to read the lines
          </a>
        </p>
      </div>
    </div>
  );
}
