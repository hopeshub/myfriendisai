"use client";

import { useMemo } from "react";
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
import { fontSize, textColor } from "../../styles";
import { useBreakpoint } from "../../useBreakpoint";
import { axisTicks, monthSpan } from "@/lib/metrics";
import { useView, type TimeRange } from "../../useView";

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

const RANGES: { id: TimeRange; months: number; says: string }[] = [
  { id: "6M", months: 6, says: "the last 6 months" },
  { id: "1Y", months: 12, says: "the last year" },
  { id: "2Y", months: 24, says: "the last 2 years" },
  { id: "ALL", months: 0, says: "the whole record" },
];

const EVENT = "#C2974D";
const Y_AXIS = 44;
const LIFT = 22; // the height of a second row of event numbers

/** Up to `max` evenly spaced months that include the first and the last; three
 *  when nothing divides the span evenly. */
function spacedTicks(dates: string[], max: number): string[] {
  const span = dates.length - 1;
  if (span < 2) return dates;
  for (let step = Math.ceil(span / (max - 1)); step <= span / 2; step++) {
    if (span % step === 0) return dates.filter((_, i) => i % step === 0);
  }
  return [dates[0], dates[Math.floor(span / 2)], dates[span]];
}

/** An event's number in a filled circle above the plot, as in the list below
 *  the chart. `lift` raises it a row, clear of the one before it. */
function EventMark({
  viewBox,
  num,
  mobile,
  lift,
}: {
  viewBox?: { x?: number; y?: number };
  num: number;
  mobile: boolean;
  lift: boolean;
}) {
  const r = mobile ? 10 : 8;
  const x = viewBox?.x ?? 0;
  const y = (viewBox?.y ?? 0) - r - 7 - (lift ? LIFT : 0);
  return (
    <g>
      {lift && (
        <line
          x1={x}
          x2={x}
          y1={y + r}
          y2={viewBox?.y ?? 0}
          stroke={EVENT}
          strokeOpacity={0.7}
          strokeDasharray="5 3"
        />
      )}
      <circle cx={x} cy={y} r={r} fill={EVENT} />
      <text
        x={x}
        y={y}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={mobile ? 12 : 11}
        fontWeight={700}
        fill="#0F1117"
      >
        {num}
      </text>
    </g>
  );
}

type Point = { date: string; hitsPerK: number; value: number };

export default function ThemeChart({
  series,
  seriesExclCai,
  counted,
  color,
  label,
  explain4o,
}: {
  series: Point[];
  /** The same line with r/CharacterAI left out of the posts counted. */
  seriesExclCai: Point[];
  /** How many communities feed the line. */
  counted: number;
  color: string;
  label: string;
  /** Say what 4o is under the events, for pages whose text never does. */
  explain4o: boolean;
}) {
  // The months shown and whether r/CharacterAI is counted come from the
  // address, the same way as on the homepage chart, so opening a theme keeps
  // the view the reader had there and going back keeps it too.
  const [asked, scope, setView] = useView();
  const active = scope === "excl-cai" && seriesExclCai.length ? seriesExclCai : series;
  // loadThemeData already emits one point per month.
  const monthly = useMemo(
    () => active.map((p) => ({ date: p.date, value: p.hitsPerK, posts: p.value })),
    [active],
  );
  // ≤768px: lift non-axis text to the 14px mobile font floor. Desktop unchanged.
  const mobile = useBreakpoint().isMobileStrip === true;
  const fs = (desktop: number) => (mobile ? fontSize.base : desktop);

  // A range as long as the line would draw the same chart as ALL.
  const ranges = RANGES.filter((r) => r.months < monthly.length);
  const range: TimeRange = ranges.find((r) => r.id === asked)?.id ?? "ALL";

  // Apply the selected time window: 6M is the last six months, not seven.
  const data =
    range === "ALL"
      ? monthly
      : monthly.slice(-RANGES.find((r) => r.id === range)!.months);

  // Events that fall inside the visible window. An event keeps its own number
  // (its place in EVENTS) whatever the window, here and on every other chart.
  const events = useMemo(() => {
    if (!data.length) return [];
    const first = data[0].date;
    const last = data[data.length - 1].date;
    // Month-granularity compare: the axis holds "YYYY-MM-01" values, so a
    // full-date compare drops events after the 1st of the latest month.
    return EVENTS.map((e, i) => ({ ...e, num: i + 1 })).filter(
      (e) =>
        e.date.slice(0, 7) >= first.slice(0, 7) &&
        e.date.slice(0, 7) <= last.slice(0, 7),
    );
  }, [data]);

  if (!monthly.length) {
    return (
      <div className="h-[240px] flex items-center justify-center text-sm text-[#7E8B9E]">
        No data yet.
      </div>
    );
  }

  // January ticks for the longer views, so each label sits at the start of the
  // year it names; the shorter views label evenly spaced months.
  // A month left out for missing days stays on the axis as a gap in the line.
  const byDate = new Map(data.map((d) => [d.date, d]));
  const rows = monthSpan(data.map((d) => d.date)).map(
    (date) => byDate.get(date) ?? { date, value: null, posts: 0 },
  );
  const years = rows.filter((d) => d.date.slice(5, 7) === "01").map((d) => d.date);
  const peak = data.reduce((a, b) => (b.value > a.value ? b : a), data[0]);
  const yTicks = axisTicks(peak.value);
  const byYear = (range === "ALL" || range === "2Y") && years.length > 1;
  const xTicks = byYear ? years : spacedTicks(rows.map((d) => d.date), mobile ? 3 : 7);

  return (
    <div>
      {/* Which communities are counted: the same switch as on the homepage chart. */}
      {seriesExclCai.length > 0 && (
        <div className="flex items-center gap-2.5 mb-3 flex-wrap">
          <span style={{ fontSize: fs(12), color: "#7E8B9E" }}>Communities:</span>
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
              ] as const
            ).map(([s, text]) => (
              <button
                key={s}
                onClick={() => setView(asked, s)}
                aria-pressed={scope === s}
                className="min-h-11 md:min-h-0 px-3 py-1.5 text-sm md:text-xs font-medium rounded-md transition-colors"
                style={{
                  backgroundColor: scope === s ? "#252834" : "transparent",
                  color: scope === s ? "#F1F4F8" : "#9AA7B8",
                }}
              >
                {text}
              </button>
            ))}
          </div>
          {scope === "excl-cai" && (
            <span style={{ fontSize: fs(12), color: "#7E8B9E" }}>
              The rest of this page describes the line with all {counted}.
            </span>
          )}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 mb-3">
        <p style={{ fontSize: fs(13), lineHeight: 1.5, color: textColor.lead, margin: 0 }}>
          Posts using this theme&rsquo;s words, in every 1,000 posts that month
          {scope === "excl-cai" && seriesExclCai.length > 0 ? ", leaving out r/CharacterAI" : ""}
        </p>
        {/* Time range selector */}
        <div className="flex gap-1">
          {ranges.map((r) => (
            <button
              key={r.id}
              onClick={() => setView(r.id, scope)}
              aria-pressed={range === r.id}
              aria-label={`Show ${r.says}`}
              className="px-3 h-11 md:h-8 text-sm md:text-xs font-medium rounded-md transition-colors"
              style={{
                backgroundColor: range === r.id ? "#0F1117" : "transparent",
                color: range === r.id ? "#F8FAFC" : "#9AA7B8",
                border: `1px solid ${range === r.id ? "#2A2D3A" : "transparent"}`,
              }}
            >
              {r.id}
            </button>
          ))}
        </div>
      </div>

      <MeasuredChart
        className="h-[240px] sm:h-[300px] w-full"
        role="img"
        ariaLabel={`${label}: posts using this theme's words in every 1,000, by month, ${fmtMonth(data[0].date)} to ${fmtMonth(data[data.length - 1].date)}. Latest: ${data[data.length - 1].value.toFixed(1)}. Highest: ${peak.value.toFixed(1)} in ${fmtMonth(peak.date)}.`}
      >
        {({ width, height }) => {
          const right = byYear ? 14 : 30;
          // Two events so close that their circles would touch get two rows.
          const perMonth = (width - Y_AXIS - right) / Math.max(1, rows.length - 1);
          const at = (date: string) => rows.findIndex((d) => d.date.slice(0, 7) === date.slice(0, 7));
          const lifted = new Set<string>();
          events.forEach((e, i) => {
            const prev = events[i - 1];
            if (prev && !lifted.has(prev.date) && (at(e.date) - at(prev.date)) * perMonth < (mobile ? 22 : 18))
              lifted.add(e.date);
          });
          return (
            <LineChart
              width={width}
              height={height}
              data={rows}
              margin={{ top: 32 + (lifted.size ? LIFT : 0), right, bottom: 4, left: 0 }}
              accessibilityLayer={false}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#2A2D3A"
                vertical={false}
              />
              <XAxis
                dataKey="date"
                ticks={xTicks}
                interval={0}
                tickFormatter={byYear ? (d: string) => d.slice(0, 4) : fmtMonth}
                stroke="#2A2D3A"
                tick={{ fill: "#7E8B9E", fontSize: 12 }}
                tickLine={false}
                axisLine={{ stroke: "#2A2D3A" }}
              />
              <YAxis
                width={Y_AXIS}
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
                  stroke={EVENT}
                  strokeOpacity={0.7}
                  strokeDasharray="5 3"
                  strokeWidth={1}
                  label={<EventMark num={e.num} mobile={mobile} lift={lifted.has(e.date)} />}
                />
              ))}
              <Tooltip
                cursor={{ stroke: "#475569", strokeWidth: 1 }}
                animationDuration={140}
                animationEasing="ease-out"
                // On a phone the box is nearly as wide as the plot, so it stays
                // at the top instead of covering the point being read.
                position={mobile ? { y: 0 } : undefined}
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
          );
        }}
      </MeasuredChart>

      {/* Events, written out: one to a line on a phone, in columns above that */}
      {events.length > 0 && (
        <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid #1E293B" }}>
          <div style={{ fontSize: fs(12), color: textColor.caption }}>Events</div>
          <ul
            className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5"
            style={{ marginTop: 8, padding: 0, listStyleType: "none" }}
          >
            {events.map((e) => (
              <li key={e.date} className="flex items-baseline gap-2" style={{ fontSize: fs(13), lineHeight: 1.5 }}>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: mobile ? 20 : 16,
                    height: mobile ? 20 : 16,
                    borderRadius: 999,
                    fontSize: mobile ? 12 : 11,
                    fontWeight: 700,
                    flexShrink: 0,
                    color: "#0F1117",
                    backgroundColor: EVENT,
                  }}
                >
                  {e.num}
                </span>
                <span style={{ color: textColor.body }}>
                  {e.label}{" "}
                  <span style={{ color: textColor.caption, whiteSpace: "nowrap" }}>{fmtMonth(e.date)}</span>
                </span>
              </li>
            ))}
          </ul>
          {explain4o && events.some((e) => e.label.includes("4o")) && (
            <p style={{ fontSize: fs(13), lineHeight: 1.5, color: textColor.caption, marginTop: 8 }}>
              4o was one of the models behind ChatGPT.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
