"use client";

// Thin client wrapper: lazy-loads the Recharts implementation so Recharts is
// not in the initial JS bundle of the (Server Component) pages that render it.
// The chart measures its container width on the client, so it cannot
// server-render at a real width anyway — ssr:false loses nothing.
import dynamic from "next/dynamic";

const ThemeChart = dynamic(() => import("./ThemeChartImpl"), {
  ssr: false,
  // Caption, range selector, chart and event list. Heights measured for a line
  // with all seven events; taller on narrow screens, where the list is one
  // event to a line.
  loading: () => (
    <div className="min-h-[632px] sm:min-h-[493px] text-sm" style={{ color: "#7E8B9E" }}>
      Loading the chart
    </div>
  ),
});

export default ThemeChart;
