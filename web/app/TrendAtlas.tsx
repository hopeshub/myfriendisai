"use client";

import { Fragment, useMemo, type KeyboardEvent } from "react";
import Link from "next/link";
import type { ThemeData } from "./themeData";
import { THEMES, EVENTS, type ThemeEvent, type ThemeMeta } from "./themes";
import { ChartTip, EventKey, Numbers, useSpot, type Spot } from "./chartParts";
import { textColor } from "./styles";
import { monthLabel, monthSpan } from "@/lib/metrics";
import { useWidth } from "@/lib/useWidth";

// ── Trend Atlas: six channels ────────────────────────────────────────────────
// The six themes as six wide, short strips stacked on ONE shared time axis,
// like the channels of a chart recorder. Each strip has its own gain: it is
// scaled to its own range in the current view, and its gutter states that
// range ("top of scale: N in 1,000") instead of carrying y-axis ticks. Detection
// sensitivity differs ~10x between themes, so a line's height is never
// comparable with another strip's; its shape and timing against the shared
// axis are.
//
// Platform events are vertical marks cutting through all six strips at the
// same x, numbered once above the stack and written out in the legend.
// THEMES order is fixed and intentional — strips are never sorted by value
// (sorting by value would itself imply the cross-theme ranking we forbid).
//
// Reading a month: pointing at a strip, tapping one, or moving along the time
// axis with the arrow keys marks that month on all six and shows every
// theme's figures for it. A theme's name links to its page (/theme/[id]).
//
// Hand-built SVG, not Recharts: every strip, the event band and the axis are
// drawn in the same grid column from one measured width and one x-scale, so
// x positions agree to the pixel at every viewport width.

type TimeRange = "6M" | "1Y" | "2Y" | "ALL";
type NumberedEvent = ThemeEvent & { num: number; idx: number };
/** `year` is set on a month that needs one: the first tick of the view. */
type Tick = { idx: number; label: string; year?: string; major: boolean };

// ── Geometry (px) ────────────────────────────────────────────────────────────
const GUTTER = 224; // desktop left gutter: theme name, definition, full scale
const VALUE_COL = 108; // desktop right column: the month's figures
const ROW_H = 92; // desktop strip row, including its 1px top rule
const STRIP_H_MOBILE = 60; // mobile strip, under its own header line
const AXIS_H = 26;
const AXIS_H_MOBILE = 36; // the first label takes two lines
const PAD_X = 6; // first/last month sit this far in from the plot edges
const PAD_TOP = 8; // headroom above full scale, so a peak is never clipped
const PAD_BOTTOM = 1.5; // zero sits on the rule that closes the strip

// ── Colours — the site's existing dark palette ──────────────────────────────
const RULE = "#2A2D3A"; // strip rules (also each strip's zero line)
const GUIDE = "#1C1F28"; // very light chart-paper guides
const EVENT = "#C2974D";
const CURSOR = "#475569";
const BG = "#0F1117";

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// Full scale is the visible maximum rounded up to a round number, so the
// gutter reads "top of scale: 9", not "8.37".
const NICE_STEPS = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
function niceCeil(v: number): number {
  if (!(v > 0)) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const step = NICE_STEPS.find((s) => s >= v / p - 1e-9) ?? 10;
  return Number((step * p).toPrecision(3));
}

function fmtScale(v: number): string {
  return v >= 10 ? Math.round(v).toLocaleString("en-US") : String(v);
}

/** The one x-scale every strip, the event band and the axis share: month i
 *  of n across a plot `plotW` px wide. */
function xScale(n: number, plotW: number): (i: number) => number {
  return (i) => (n > 1 ? PAD_X + (i * (plotW - 2 * PAD_X)) / (n - 1) : plotW / 2);
}

/** Rough advance width of a label, for collision checks only. */
function textWidth(s: string, px: number): number {
  return s.length * px * 0.58;
}

/** Axis ticks for the view: years for ALL, quarters for 2Y/1Y, months for
 *  6M. A January tick is labelled with its year. The first tick carries its
 *  year too when it isn't a January, and ALL labels its first month, which is
 *  where the earliest line starts. */
function buildTicks(months: string[], range: TimeRange): Tick[] {
  const every = range === "ALL" ? 12 : range === "6M" ? 1 : 3;
  const out: Tick[] = [];
  months.forEach((m, idx) => {
    const mm = Number(m.slice(5, 7));
    if ((mm - 1) % every !== 0 && !(range === "ALL" && idx === 0)) return;
    const major = mm === 1;
    const year = m.slice(0, 4);
    out.push({
      idx,
      label: major ? year : MONTH_NAMES[mm - 1],
      year: !major && out.length === 0 ? year : undefined,
      major,
    });
  });
  return out;
}

// ── Event marker band ────────────────────────────────────────────────────────
// One numbered marker per event, above the stack, at the exact x of its mark.
// Markers that would touch are lifted to a second row, so numbers never
// collide even on a phone showing the whole record.
function EventBand({
  events,
  xOf,
  plotW,
  mobile,
}: {
  events: NumberedEvent[];
  xOf: (i: number) => number;
  plotW: number;
  mobile: boolean;
}) {
  const size = mobile ? 20 : 16;
  const stem = 6;
  const r = size / 2;
  const placed: { e: NumberedEvent; x: number; cx: number; row: number }[] = [];
  const lastRight = [-Infinity, -Infinity];
  for (const e of events) {
    const x = Math.round(xOf(e.idx)) + 0.5;
    // Keep the whole marker inside the plot; the stem stays on the true x.
    const cx = Math.min(Math.max(x, r), plotW - r);
    const row = cx - r >= lastRight[0] + 3 ? 0 : cx - r >= lastRight[1] + 3 ? 1 : 0;
    lastRight[row] = cx + r;
    placed.push({ e, x, cx, row });
  }
  const rows = placed.some((p) => p.row === 1) ? 2 : 1;
  const height = rows * (size + 4) + stem;
  if (!plotW) return <div style={{ height }} />;
  return (
    <svg
      width={plotW}
      height={height}
      style={{ display: "block", overflow: "visible" }}
      aria-hidden
    >
      {placed.map(({ e, x, cx, row }) => {
        const cy = height - stem - r - 2 - row * (size + 4);
        return (
          <g key={e.date}>
            <line
              x1={x}
              x2={x}
              y1={cy + r}
              y2={height}
              stroke={EVENT}
              strokeOpacity={0.7}
              strokeDasharray="5 3"
            />
            <circle
              cx={cx}
              cy={cy}
              r={r}
              fill={EVENT}
            />
            <text
              x={cx}
              y={cy}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={mobile ? 12 : 11}
              fontWeight={700}
              fill={BG}
            >
              {e.num}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ── Shared time axis ─────────────────────────────────────────────────────────
function TimeAxis({
  ticks,
  xOf,
  plotW,
  mobile,
}: {
  ticks: Tick[];
  xOf: (i: number) => number;
  plotW: number;
  /** Puts the first label's year on a second line, to leave room beside it. */
  mobile: boolean;
}) {
  if (!plotW) return null;
  const fs = 11;
  // Every label is centred on its tick, except a first one with a year close
  // behind it ("Aug" beside "2023" would read as one date), which goes whole on
  // the second line. Then drop any that would collide, letting a year win over
  // a month.
  const laid = ticks.map((t) => {
    const x = Math.round(xOf(t.idx)) + 0.5;
    const full = t.year ? `${t.label} ${t.year}` : t.label;
    const below = mobile && !!t.year && ticks.length > 1 && xOf(ticks[1].idx) - xOf(t.idx) < 45;
    const lines = below ? ["", full] : mobile && t.year ? [t.label, t.year] : [full];
    const half = textWidth(lines[0], fs) / 2; // the second line has no neighbours
    return { ...t, x, lines, below, left: x - half, right: x + half };
  });
  const shown: typeof laid = [];
  for (const t of laid) {
    const prev = shown[shown.length - 1];
    if (prev && t.left < prev.right + 5) {
      if (t.major && !prev.major) shown[shown.length - 1] = t;
      continue;
    }
    shown.push(t);
  }
  return (
    <svg
      width={plotW}
      height={mobile ? AXIS_H_MOBILE : AXIS_H}
      style={{ display: "block", overflow: "visible" }}
      aria-hidden
    >
      {laid.map((t) => (
        <line key={t.idx} x1={t.x} x2={t.x} y1={0} y2={4} stroke={RULE} />
      ))}
      {shown.map((t) =>
        t.lines.map((line, k) => (
          <text
            key={`${t.idx}-${k}`}
            x={t.below ? t.x - PAD_X : t.x}
            y={16 + k * 13}
            textAnchor={t.below ? "start" : "middle"}
            fontSize={fs}
            fill={textColor.caption}
          >
            {line}
          </text>
        )),
      )}
    </svg>
  );
}

// ── One channel ──────────────────────────────────────────────────────────────
type StripModel = {
  theme: ThemeMeta;
  values: (number | null)[];
  /** Posts behind each month's rate, aligned with `values`. */
  posts: number[];
  /** Every post counted that month, aligned with `values`. */
  totals: number[];
  /** First month index the theme is measurable in this view (n if none). */
  startIdx: number;
  fullScale: number;
};

function StripPlot({
  model,
  months,
  events,
  ticks,
  xOf,
  plotW,
  height,
  read,
  tip,
}: {
  model: StripModel;
  months: string[];
  events: NumberedEvent[];
  ticks: Tick[];
  xOf: (i: number) => number;
  plotW: number;
  height: number;
  /** The month being read, marked on every strip, or null. */
  read: number | null;
  /** Whether to show the box beside the point: on the strip under the mouse. */
  tip: boolean;
}) {
  const { theme, values, posts, totals, startIdx, fullScale } = model;
  const n = months.length;
  const yOf = (v: number) =>
    PAD_TOP + (1 - v / fullScale) * (height - PAD_TOP - PAD_BOTTOM);

  // The trace: a path broken at every missing month (a hole in the record is
  // not a quiet month), with a dot for any month that stands alone.
  const { d, dots } = useMemo(() => {
    const scaleX = xScale(n, plotW);
    const scaleY = (v: number) =>
      PAD_TOP + (1 - v / fullScale) * (height - PAD_TOP - PAD_BOTTOM);
    let path = "";
    const lone: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const v = values[i];
      if (v == null) continue;
      const prevNull = i === 0 || values[i - 1] == null;
      const nextNull = i === n - 1 || values[i + 1] == null;
      const x = scaleX(i);
      const y = scaleY(v);
      if (prevNull && nextNull) lone.push([x, y]);
      path += `${prevNull ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
    }
    return { d: path, dots: lone };
  }, [values, n, plotW, height, fullScale]);

  if (!plotW) return <div style={{ height }} />;

  const startX = startIdx < n ? xOf(startIdx) : plotW;
  const snap = (x: number) => Math.round(x) + 0.5;
  const plotH = height - PAD_TOP - PAD_BOTTOM;

  // The blank before a theme becomes measurable is left blank — no guides, no
  // zero line — with a note at its edge when there is room for one.
  let blankLabel: string | null = null;
  if (startIdx > 0 && startIdx < n) {
    const room = startX - PAD_X - 8;
    for (const s of [
      `measurable from ${monthLabel(months[startIdx])}`,
      `from ${monthLabel(months[startIdx])}`,
    ]) {
      if (textWidth(s, 11) <= room) {
        blankLabel = s;
        break;
      }
    }
  }

  const hv = read != null ? values[read] : null;
  // Above or below the point, so the box never sits on it.
  const pointHigh = hv != null && yOf(hv) < height / 2;

  return (
    <div style={{ position: "relative", height }}>
      <svg
        width={plotW}
        height={height}
        style={{ display: "block", overflow: "visible" }}
        aria-hidden
      >
        {/* Chart paper: quarter guides across the measured part only. */}
        {startIdx < n &&
          [0.25, 0.5, 0.75].map((f) => (
            <line
              key={f}
              x1={startX}
              x2={plotW}
              y1={Math.round(PAD_TOP + (1 - f) * plotH) + 0.5}
              y2={Math.round(PAD_TOP + (1 - f) * plotH) + 0.5}
              stroke={GUIDE}
            />
          ))}
        {ticks
          .filter((t) => t.idx >= startIdx)
          .map((t) => (
            <line
              key={t.idx}
              x1={snap(xOf(t.idx))}
              x2={snap(xOf(t.idx))}
              y1={0}
              y2={height}
              stroke={GUIDE}
            />
          ))}
        {startIdx > 0 && startIdx < n && (
          <line
            x1={snap(startX)}
            x2={snap(startX)}
            y1={0}
            y2={height}
            stroke={RULE}
            strokeDasharray="1 3"
          />
        )}
        {/* Events cut through every strip at the same x. */}
        {events.map((e) => (
          <line
            key={e.date}
            x1={snap(xOf(e.idx))}
            x2={snap(xOf(e.idx))}
            y1={0}
            y2={height}
            stroke={EVENT}
            strokeOpacity={0.7}
            strokeDasharray="5 3"
          />
        ))}
        {/* Over the event marks, on a halo of background, so a mark that
            crosses the blank never strikes through the note. */}
        {blankLabel && (
          <text
            x={startX - 6}
            y={height / 2}
            textAnchor="end"
            dominantBaseline="central"
            fontSize={11}
            fill={textColor.caption}
            strokeWidth={4}
            strokeLinejoin="round"
            paintOrder="stroke"
            stroke={BG}
          >
            {blankLabel}
          </text>
        )}
        {read != null && (
          <line
            x1={snap(xOf(read))}
            x2={snap(xOf(read))}
            y1={0}
            y2={height}
            stroke={CURSOR}
          />
        )}
        <path
          d={d}
          fill="none"
          stroke={theme.color}
          strokeWidth={1.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {dots.map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r={1.75} fill={theme.color} />
        ))}
        {read != null && hv != null && (
          <circle
            cx={xOf(read)}
            cy={yOf(hv)}
            r={3.5}
            fill={theme.color}
            strokeWidth={1.5}
            stroke={BG}
          />
        )}
      </svg>
      {tip && read != null && (
        <ChartTip
          x={xOf(read)}
          width={plotW}
          top={pointHigh ? undefined : 2}
          bottom={pointHigh ? 2 : undefined}
          fontSize={12}
        >
          <span style={{ color: textColor.lead }}>{monthLabel(months[read])}: </span>
          {hv != null ? (
            <>
              <span style={{ color: textColor.heading, fontWeight: 600 }}>{hv.toFixed(1)}</span>
              <span style={{ color: textColor.lead }}>
                {" "}per 1,000 ({countOf(posts[read], totals[read])})
              </span>
            </>
          ) : (
            <span style={{ color: textColor.lead }}>
              {read < startIdx ? "not yet measurable" : "no record this month"}
            </span>
          )}
        </ChartTip>
      )}
    </div>
  );
}

/** "236 of 28,812 posts" */
function countOf(posts: number, total: number): string {
  return `${posts.toLocaleString("en-US")} of ${total.toLocaleString("en-US")} posts`;
}

export default function TrendAtlas({
  themeData,
  timeRange,
  query,
  isMobileStrip: mobile,
}: {
  themeData: ThemeData;
  timeRange: TimeRange;
  /** The reader's view as a query string, carried into each theme's page. */
  query: string;
  /** ≤768px — gutter stacks above each strip; 14px mobile font floor. */
  isMobileStrip: boolean;
}) {
  const [measureRef, plotW] = useWidth();

  // The shared month domain for the view: the last 6, 12 or 24 months drawn,
  // or all of them. It holds every month in the span, so one left out for
  // missing days shows as a gap.
  const months = useMemo(() => {
    const dates = new Set(THEMES.flatMap((t) => (themeData[t.id] ?? []).map((p) => p.date)));
    const all = monthSpan([...dates].sort());
    return timeRange === "ALL" ? all : all.slice(-{ "6M": 6, "1Y": 12, "2Y": 24 }[timeRange]);
  }, [themeData, timeRange]);

  const n = months.length;

  // Per-strip model: values aligned to the shared months, where the theme
  // becomes measurable, and the strip's own full scale for this view.
  const strips: StripModel[] = useMemo(
    () =>
      THEMES.map((theme) => {
        const series = themeData[theme.id] ?? [];
        const byDate = new Map(series.map((p) => [p.date, p]));
        const startIdx = series.length ? months.findIndex((m) => m >= series[0].date) : -1;
        const values = months.map((m) => byDate.get(m)?.hitsPerK ?? null);
        return {
          theme,
          values,
          posts: months.map((m) => byDate.get(m)?.value ?? 0),
          totals: months.map((m) => byDate.get(m)?.total ?? 0),
          startIdx: startIdx < 0 ? n : startIdx,
          fullScale: niceCeil(Math.max(0, ...values.map((v) => v ?? 0))),
        };
      }),
    [themeData, months, n],
  );

  // Events inside the visible window. An event's number is its position in
  // EVENTS, the same in every view and on every chart that numbers events.
  // Matched by month, because the axis holds "YYYY-MM-01" values.
  const events: NumberedEvent[] = useMemo(
    () =>
      EVENTS.map((e, i) => ({
        ...e,
        num: i + 1,
        idx: months.indexOf(`${e.date.slice(0, 7)}-01`),
      })).filter((e) => e.idx >= 0),
    [months],
  );

  const ticks = useMemo(() => buildTicks(months, timeRange), [months, timeRange]);

  const xOf = xScale(n, plotW);

  // The month being read. Changing the range or the communities changes the
  // domain, which drops it. It stays through a scroll, because on a phone the
  // six strips are taller than the screen and the figures cover nothing.
  const domain = n ? `${months[0]}|${months[n - 1]}|${n}` : "";
  const { spot, setSpot, handlers } = useSpot({ domain, keepOnScroll: true });
  const pick = (row: number) => (clientX: number, _y: number, el: Element): Spot | null => {
    if (!n || !plotW) return null;
    const step = n > 1 ? (plotW - 2 * PAD_X) / (n - 1) : 1;
    const i = Math.round((clientX - el.getBoundingClientRect().left - PAD_X) / step);
    return { i: Math.min(n - 1, Math.max(0, i)), row };
  };

  // Every theme's figures are for the month being read, or the latest one.
  const readIdx = spot?.i ?? n - 1;
  const readMonth = n ? monthLabel(months[readIdx]) : "";
  const readColor = spot ? textColor.body : textColor.caption;
  const fmtValue = (v: number | null) => (v == null ? "–" : v.toFixed(1));

  const onKey = (e: KeyboardEvent) => {
    const to: Record<string, number> = {
      ArrowRight: readIdx + 1,
      ArrowUp: readIdx + 1,
      ArrowLeft: readIdx - 1,
      ArrowDown: readIdx - 1,
      PageUp: readIdx + 12,
      PageDown: readIdx - 12,
      Home: 0,
      End: n - 1,
    };
    if (e.key === "Escape") setSpot(null);
    if (!(e.key in to)) return;
    e.preventDefault();
    setSpot({ i: Math.min(n - 1, Math.max(0, to[e.key])), row: -1 });
  };

  const describe = (s: StripModel) => {
    if (s.startIdx >= n) return `${s.theme.definition}. Not measurable in this time range.`;
    const latest = s.values[n - 1];
    return (
      `${s.theme.definition}. Posts using these words in every 1,000, by month, ` +
      `${monthLabel(months[s.startIdx])} to ${monthLabel(months[n - 1])}, on a scale of 0 to ${fmtScale(s.fullScale)}. ` +
      `${monthLabel(months[n - 1])}: ${latest == null ? "no record" : latest.toFixed(1)}.`
    );
  };

  const themeHref = (id: string) => `/theme/${id}${query}`;

  const grid = `${GUTTER}px minmax(0, 1fr) ${VALUE_COL}px`;

  return (
    <div>
      <div data-chart style={{ WebkitTapHighlightColor: "transparent" }}>
        {!mobile && events.length > 0 && <EventKey events={events} className="mb-3.5" />}

        {/* Marker band: event numbers once, above the stack. On desktop the
            right column heads the figures below it with their month. */}
        <div
          style={
            mobile
              ? undefined
              : { display: "grid", gridTemplateColumns: grid, alignItems: "end" }
          }
        >
          {!mobile && <div />}
          <div>
            <EventBand events={events} xOf={xOf} plotW={plotW} mobile={mobile} />
          </div>
          {!mobile && (
            <div
              style={{
                paddingLeft: 14,
                paddingBottom: 4,
                fontSize: 12,
                lineHeight: "16px",
                color: readColor,
                whiteSpace: "nowrap",
              }}
            >
              {readMonth}
            </div>
          )}
        </div>

        {strips.map((s, row) => {
          const value = s.values[readIdx] ?? null;
          const counts = value == null ? "" : countOf(s.posts[readIdx], s.totals[readIdx]);
          const scaleText =
            s.startIdx < n
              ? `top of scale: ${fmtScale(s.fullScale)} in 1,000`
              : "not measurable in this range";
          const descId = `atlas-strip-${s.theme.id}`;
          const name = (
            <>
              <Link
                href={themeHref(s.theme.id)}
                aria-describedby={descId}
                className="group relative inline-block hover:underline underline-offset-4 before:absolute before:inset-x-0 before:-inset-y-2.5 md:before:inset-y-0"
                style={{
                  fontSize: 16,
                  fontWeight: 600,
                  lineHeight: "24px",
                  color: s.theme.color,
                  whiteSpace: "nowrap",
                }}
              >
                {s.theme.label}
                <span
                  aria-hidden
                  className="transition-colors group-hover:text-[#C8D0DC]"
                  style={{ display: "inline-block", marginLeft: 6, fontSize: 14, fontWeight: 400, color: textColor.caption }}
                >
                  &rarr;
                </span>
              </Link>
              <span id={descId} className="sr-only">
                {describe(s)}
              </span>
            </>
          );
          const plot = (
            <div {...handlers(pick(row))}>
              <StripPlot
                model={s}
                months={months}
                events={events}
                ticks={ticks}
                xOf={xOf}
                plotW={plotW}
                height={mobile ? STRIP_H_MOBILE : ROW_H - 1}
                read={spot?.i ?? null}
                tip={!mobile && spot?.row === row}
              />
            </div>
          );

          if (mobile) {
            return (
              <div key={s.theme.id} style={{ borderTop: `1px solid ${RULE}`, fontSize: 14, lineHeight: "20px" }}>
                <div
                  className="flex items-baseline justify-between"
                  style={{ gap: 8, paddingTop: 6 }}
                >
                  {name}
                  <span className="tabular-nums" style={{ whiteSpace: "nowrap", color: readColor }}>
                    {readMonth}{" "}
                    <span style={{ fontWeight: 600, color: textColor.heading }}>{fmtValue(value)}</span>
                  </span>
                </div>
                <div style={{ color: textColor.lead }}>{s.theme.definition}</div>
                <div
                  className="tabular-nums flex justify-between"
                  style={{ gap: 8, color: textColor.caption, whiteSpace: "nowrap" }}
                >
                  <span>{scaleText}</span>
                  <span style={{ color: readColor }}>
                    {plotW < 325 ? counts.replace(" posts", "") : counts}
                  </span>
                </div>
                {plot}
              </div>
            );
          }

          return (
            <div
              key={s.theme.id}
              className="grid"
              style={{
                gridTemplateColumns: grid,
                height: ROW_H,
                borderTop: `1px solid ${RULE}`,
              }}
            >
              <div style={{ padding: "8px 16px 0 0", minWidth: 0, fontSize: 12, lineHeight: "16px" }}>
                {name}
                <div style={{ color: textColor.lead }}>{s.theme.definition}</div>
                <div style={{ marginTop: 2, color: textColor.caption, whiteSpace: "nowrap" }}>
                  {scaleText}
                </div>
              </div>
              {plot}
              <div
                className="tabular-nums"
                style={{ paddingLeft: 14, paddingTop: 10, fontSize: 12, lineHeight: "16px", color: readColor }}
              >
                <div style={{ fontSize: 16, lineHeight: "20px", fontWeight: 500, color: textColor.heading }}>
                  {fmtValue(value)}
                </div>
                {counts}
              </div>
            </div>
          );
        })}

        {/* Shared time axis, drawn once. Its plot cell is the one measured: it
            sits in the same column as every strip, so they share its width.
            It is also the keyboard's way to read a month. */}
        <div
          style={{
            borderTop: `1px solid ${RULE}`,
            ...(mobile ? {} : { display: "grid", gridTemplateColumns: grid }),
          }}
        >
          {!mobile && <div />}
          <div
            ref={measureRef}
            role="slider"
            tabIndex={0}
            aria-label="Month to read"
            aria-valuemin={0}
            aria-valuemax={Math.max(0, n - 1)}
            aria-valuenow={Math.max(0, readIdx)}
            aria-valuetext={`${readMonth}. ${strips.map((s) => `${s.theme.label}: ${s.values[readIdx] == null ? "no figure" : `${fmtValue(s.values[readIdx])} per 1,000`}`).join(", ")}`}
            className="focus-visible:outline-2 focus-visible:outline-[#F8FAFC] focus-visible:outline-offset-4"
            style={{ height: mobile ? AXIS_H_MOBILE : AXIS_H, minWidth: 0, borderRadius: 2 }}
            onKeyDown={onKey}
            onFocus={(e) => {
              if (e.currentTarget.matches(":focus-visible")) setSpot({ i: readIdx, row: -1 });
            }}
            onBlur={() => setSpot(null)}
            {...handlers(pick(-1))}
          >
            <TimeAxis ticks={ticks} xOf={xOf} plotW={plotW} mobile={mobile} />
          </div>
          {!mobile && <div />}
        </div>

        {mobile && events.length > 0 && <EventKey events={events} className="mt-3.5" />}
      </div>

      <Numbers
        title="The numbers, month by month"
        note="For each theme, posts in every 1,000, then the number of posts."
      >
        <table className="tabular-nums" style={{ borderCollapse: "collapse", whiteSpace: "nowrap" }}>
          <thead>
            <tr style={{ textAlign: "right" }}>
              <th scope="col" style={{ padding: "2px 0 4px", fontWeight: 500, textAlign: "left" }}>Month</th>
              <th scope="col" style={{ padding: "2px 0 4px 20px", fontWeight: 500 }}>All posts</th>
              {strips.map((s) => (
                <th key={s.theme.id} scope="col" colSpan={2} style={{ padding: "2px 0 4px 24px", fontWeight: 500, color: s.theme.color }}>
                  {s.theme.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {months.map((m, i) => (
              <tr key={m} style={{ borderTop: `1px solid ${RULE}`, textAlign: "right" }}>
                <th scope="row" style={{ padding: "3px 0", fontWeight: 400, textAlign: "left" }}>
                  {monthLabel(m)}
                </th>
                <td style={{ padding: "3px 0 3px 20px" }}>
                  {Math.max(...strips.map((s) => s.totals[i])).toLocaleString("en-US").replace(/^0$/, "–")}
                </td>
                {strips.map((s) =>
                  s.values[i] == null ? (
                    <td key={s.theme.id} colSpan={2} style={{ padding: "3px 0 3px 24px" }}>
                      –
                    </td>
                  ) : (
                    <Fragment key={s.theme.id}>
                      <td style={{ padding: "3px 0 3px 24px", color: textColor.body }}>{fmtValue(s.values[i])}</td>
                      <td style={{ padding: "3px 0 3px 8px" }}>{s.posts[i].toLocaleString("en-US")}</td>
                    </Fragment>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </Numbers>
    </div>
  );
}
