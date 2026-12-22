"use client";

import { useMemo, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  ReferenceLine,
  Tooltip,
  CartesianGrid,
} from "recharts";
import MeasuredChart from "@/app/MeasuredChart";
import { EVENTS } from "../../themes";
import { fontSize } from "../../styles";
import { useBreakpoint } from "../../useBreakpoint";
import { axisTicks, monthSpan } from "@/lib/metrics";

// A single line chart for one theme's page. Same honest series as the homepage
// atlas strip (posts per 1,000 using the theme's words, pooled by month), with
// a time-range selector so a reader can zoom in. Events are marked with
// numbered ticks and written out in full below the chart.

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function fmtMonth(d: string): string {
  const dt = new Date(d + "T00:00:00Z");
  return `${MONTH_NAMES[dt.getUTCMonth()]} ${dt.getUTCFullYear()}`;
}

function fmtMonthShort(d: string): string {
  const dt = new Date(d + "T00:00:00Z");
  return `${MONTH_NAMES[dt.getUTCMonth()]} '${String(dt.getUTCFullYear()).slice(2)}`;
}

type TimeRange = "6M" | "1Y" | "2Y" | "ALL";
const RANGES: TimeRange[] = ["6M", "1Y", "2Y", "ALL"];

export default function ThemeChart({
  series,
  color,
  label,
}: {
  series: { date: string; hitsPerK: number; value: number }[];
  color: string;
  label: string;
}) {
  // Opens on the full record, like the homepage chart, so opening a theme
  // doesn't change the time window the reader was looking at.
  const [range, setRange] = useState<TimeRange>("ALL");
  // loadThemeData already emits one point per month.
  const monthly = useMemo(
    () => series.map((p) => ({ date: p.date, value: p.hitsPerK, posts: p.value })),
    [series],
  );
  // ≤768px: lift non-axis text to the 14px mobile font floor. Desktop unchanged.
  const mobile = useBreakpoint().isMobileStrip === true;
  const fs = (desktop: number) => (mobile ? fontSize.base : desktop);

  // Apply the selected time window.
  const data = useMemo(() => {
    if (range === "ALL" || !monthly.length) return monthly;
    const back = range === "2Y" ? 24 : range === "1Y" ? 12 : 6;
    const last = new Date(monthly[monthly.length - 1].date + "T00:00:00Z");
    last.setUTCMonth(last.getUTCMonth() - back);
    const cutoff = last.toISOString().slice(0, 10);
    return monthly.filter((m) => m.date >= cutoff);
  }, [monthly, range]);

  // Events that fall inside the visible window, numbered in order.
  const events = useMemo(() => {
    if (!data.length) return [];
    const first = data[0].date;
    const last = data[data.length - 1].date;
    // Month-granularity compare: the axis holds "YYYY-MM-01" values, so a
    // full-date compare drops events after the 1st of the latest month.
    return EVENTS.filter(
      (e) =>
        e.date.slice(0, 7) >= first.slice(0, 7) &&
        e.date.slice(0, 7) <= last.slice(0, 7),
    ).map((e, i) => ({ ...e, num: i + 1 }));
  }, [data]);

  if (!monthly.length) {
    return (
      <div className="h-[240px] flex items-center justify-center text-sm text-[#7E8B9E]">
        No data yet.
      </div>
    );
  }

  // January ticks for the longer views, so each label sits at the start of the
  // year it names; the shorter views label months.
  // A month left out for missing days stays on the axis as a gap in the line.
  const byDate = new Map(data.map((d) => [d.date, d]));
  const rows = monthSpan(data.map((d) => d.date)).map(
    (date) => byDate.get(date) ?? { date, value: null, posts: 0 },
  );
  const years = rows.filter((d) => d.date.slice(5, 7) === "01").map((d) => d.date);
  const peak = data.reduce((a, b) => (b.value > a.value ? b : a), data[0]);
  const yTicks = axisTicks(peak.value);
  const byYear = (range === "ALL" || range === "2Y") && years.length > 1;

  return (
    <div>
      {/* Time range selector */}
      <div className="flex gap-1 mb-3">
        {RANGES.map((r) => (
          <button
            key={r}
            onClick={() => setRange(r)}
            aria-pressed={range === r}
            aria-label={`Show ${r === "ALL" ? "all time" : `last ${r}`}`}
            className="px-3 h-11 md:h-8 text-sm md:text-xs font-medium rounded-md transition-colors"
            style={{
              backgroundColor: range === r ? "#0F1117" : "transparent",
              color: range === r ? "#F8FAFC" : "#9AA7B8",
              border: `1px solid ${range === r ? "#2A2D3A" : "transparent"}`,
            }}
          >
            {r}
          </button>
        ))}
      </div>

      <MeasuredChart
        className="h-[240px] sm:h-[300px] w-full"
        role="img"
        ariaLabel={`${label}: posts using this theme's words in every 1,000, by month, ${fmtMonth(data[0].date)} to ${fmtMonth(data[data.length - 1].date)}. Latest: ${data[data.length - 1].value.toFixed(1)}. Highest: ${peak.value.toFixed(1)} in ${fmtMonth(peak.date)}.`}
      >
        {({ width, height }) => (
          <LineChart
            width={width}
            height={height}
            data={rows}
            margin={{ top: 30, right: 14, bottom: 4, left: 0 }}
            accessibilityLayer={false}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#2A2D3A"
              vertical={false}
            />
            <XAxis
              dataKey="date"
              ticks={byYear ? years : undefined}
              interval={byYear ? 0 : undefined}
              tickFormatter={byYear ? (d: string) => d.slice(0, 4) : fmtMonthShort}
              stroke="#2A2D3A"
              tick={{ fill: "#7E8B9E", fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: "#2A2D3A" }}
              minTickGap={48}
            />
            <YAxis
              width={44}
              stroke="transparent"
              tick={{ fill: "#7E8B9E", fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              ticks={yTicks}
              domain={[0, yTicks[yTicks.length - 1]]}
            />
            {events.map((e) => (
              <ReferenceLine
                key={e.date}
                x={`${e.date.slice(0, 7)}-01`}
                stroke="#C2974D"
                strokeOpacity={0.7}
                strokeDasharray="5 3"
                strokeWidth={1}
                label={{
                  value: String(e.num),
                  position: "top",
                  fill: "#D4A862",
                  fontSize: fs(12),
                }}
              />
            ))}
            <Tooltip
              cursor={{ stroke: "#475569", strokeWidth: 1 }}
              animationDuration={140}
              animationEasing="ease-out"
              content={({ active, payload, label }) => {
                if (!active || !payload?.length || payload[0].value == null) {
                  return null;
                }
                return (
                  <div
                    style={{
                      backgroundColor: "#0F1117",
                      border: "1px solid #2A2D3A",
                      borderRadius: 6,
                      padding: "4px 8px",
                      fontSize: fs(12),
                      whiteSpace: "nowrap",
                    }}
                  >
                    <span style={{ color: "#9AA7B8" }}>
                      {fmtMonth(label as string)}
                    </span>
                    <span style={{ color: "#9AA7B8" }}>{"  ·  "}</span>
                    <span style={{ color: "#F1F4F8", fontWeight: 600 }}>
                      {(payload[0].value as number).toFixed(1)}
                    </span>
                    <span style={{ color: "#9AA7B8" }}>
                      {" "}per 1,000 ({(payload[0].payload.posts as number).toLocaleString("en-US")} posts)
                    </span>
                  </div>
                );
              }}
            />
            <Line
              type="linear"
              dataKey="value"
              stroke={color}
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 4, fill: color, stroke: color }}
              isAnimationActive={false}
              connectNulls={false}
            />
          </LineChart>
        )}
      </MeasuredChart>

      <div style={{ fontSize: fs(11), color: "#7E8B9E", marginTop: 8 }}>
        Posts using this theme&rsquo;s words, in every 1,000 posts that month
      </div>

      {/* Events — written out, one compact row */}
      {events.length > 0 && (
        <div
          style={{
            marginTop: 12,
            paddingTop: 10,
            borderTop: "1px solid #1E293B",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "6px 14px",
              alignItems: "center",
            }}
          >
            <span
              style={{
                fontSize: fs(11),
                color: "#7E8B9E",
              }}
            >
              Events
            </span>
            {events.map((e) => (
              <span
                key={e.date}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: fs(13),
                }}
              >
                <span
                  aria-hidden
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: mobile ? 20 : 16,
                    height: mobile ? 20 : 16,
                    borderRadius: 999,
                    fontSize: fs(11),
                    fontWeight: 700,
                    flexShrink: 0,
                    color: "#0F1117",
                    backgroundColor: "#C2974D",
                  }}
                >
                  {e.num}
                </span>
                <span style={{ color: "#C8D0DC" }}>{e.label}</span>
                <span style={{ color: "#7E8B9E" }}>{fmtMonthShort(e.date)}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
