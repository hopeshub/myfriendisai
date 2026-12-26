"use client";

import { Fragment } from "react";
import { useWidth } from "@/lib/useWidth";
import { ChartTip, Numbers, useSpot } from "./chartParts";
import { textColor } from "./styles";

// ── Weekly rate around one event ─────────────────────────────────────────────
// Posts per 1,000, by week, on either side of a dated event. Weeks are counted
// from the event itself, so no week mixes before and after. Data comes from
// data/event_weeks.json (scripts/homepage_figures.py --write), a fixed file:
// these weeks are in the past and do not change with the daily run.
//
// Hand-built SVG. Weekly counts here can be as small as one post, so the
// readout gives the count behind every rate, and the same numbers are in a
// table under the chart.

export type WeekRow = {
  week: string; // first day, YYYY-MM-DD
  values: { posts: number; of: number; rate: number }[]; // one per line
};
export type LineSpec = { label: string; color: string };
export type Marker = { date: string; label: string; side: "left" | "right" };
/** A small before-and-after table above the plot. */
export type RateSummary = {
  columns: [string, string];
  rows: { label: string; color: string; values: [string, string] }[];
};

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];
const DAY = 86400000;
const time = (d: string) => Date.parse(d + "T00:00:00Z");
const short = (d: string) => {
  const t = new Date(time(d));
  return `${MONTHS[t.getUTCMonth()]} ${t.getUTCDate()}`;
};
const weekLabel = (d: string) => {
  const end = new Date(time(d) + 6 * DAY).toISOString().slice(0, 10);
  return `${short(d)} to ${short(end)}`;
};

const TOP = 34;
const BOTTOM = 24;
const LEFT = 34;
const RULE = "#2A2D3A";
const EVENT = "#C2974D";
const EVENT_TEXT = "#D4A862";
const BG = "#0F1117";

export default function WeeklyRateChart({
  title,
  caption,
  description,
  rows,
  lines,
  markers,
  summary,
  height = 260,
}: {
  title: string;
  caption: string;
  /** What the chart shows, for people who can't see it. */
  description: string;
  rows: WeekRow[];
  lines: LineSpec[];
  markers: Marker[];
  summary?: RateSummary;
  height?: number;
}) {
  const [ref, width] = useWidth();
  const { spot, handlers } = useSpot();
  const hover = spot?.i ?? null;

  const n = rows.length;
  const wide = width >= 640;
  // Lines are named at their right ends when there is room, in a key above
  // the plot when there isn't.
  const endLabels = wide && lines.length > 1;
  // The summary's colour dots already name the lines.
  const named = summary && lines.every((l) => summary.rows.some((r) => r.color === l.color));
  const right = endLabels ? 164 : 10;
  const plotW = Math.max(0, width - LEFT - right);
  const plotH = height - TOP - BOTTOM;
  const max = Math.max(...rows.flatMap((r) => r.values.map((v) => v.rate)));
  const step = max > 100 ? 50 : max > 40 ? 20 : 10;
  const top = Math.ceil(max / step) * step;
  const t0 = time(rows[0].week);
  const span = n * 7 * DAY;
  const xOfTime = (t: number) => LEFT + ((t - t0) / span) * plotW;
  // A week's rate sits in the middle of its week.
  const x = (i: number) => LEFT + ((i + 0.5) / n) * plotW;
  const y = (v: number) => TOP + (1 - v / top) * plotH;

  const pick = (clientX: number, _y: number, el: Element) => {
    if (plotW <= 0) return null;
    const box = el.getBoundingClientRect();
    const i = Math.floor(((clientX - box.left - LEFT) / plotW) * n);
    return { i: Math.min(n - 1, Math.max(0, i)), row: 0 };
  };

  // End labels, pushed apart if the lines finish close together.
  const ends = lines
    .map((l, k) => ({
      l,
      y: y(rows[n - 1].values[k].rate),
      // Its height once wrapped, at about 6.6px a character and 16px a line.
      h: Math.ceil((l.label.length * 6.6) / (right - 20)) * 16 + 6,
    }))
    .sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) {
    ends[i].y = Math.max(ends[i].y, ends[i - 1].y + ends[i - 1].h);
  }
  const overflow = ends.length ? ends[ends.length - 1].y - (TOP + plotH - 4) : 0;
  if (overflow > 0) for (const e of ends) e.y -= overflow;

  return (
    <figure style={{ margin: 0 }}>
      <div style={{ fontSize: 14, fontWeight: 600, color: textColor.heading }}>
        {title}
      </div>
      <figcaption
        className="text-[14px] md:text-[13px]"
        style={{ color: textColor.caption, marginTop: 2, lineHeight: 1.5 }}
      >
        {caption}
      </figcaption>

      {summary && (
        <table
          className="tabular-nums text-[14px]"
          style={{ width: "100%", maxWidth: 580, marginTop: 10, borderCollapse: "collapse", lineHeight: 1.4 }}
        >
          <thead>
            <tr style={{ verticalAlign: "bottom", color: textColor.caption }}>
              <td />
              {summary.columns.map((c) => (
                <th
                  key={c}
                  scope="col"
                  style={{ padding: "0 0 5px 14px", minWidth: 70, fontWeight: 400, textAlign: "right", whiteSpace: wide ? "nowrap" : undefined }}
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {summary.rows.map((r) => (
              <tr key={r.label} style={{ borderTop: `1px solid ${RULE}`, verticalAlign: "baseline" }}>
                <th scope="row" style={{ width: "100%", padding: "6px 0", fontWeight: 400, textAlign: "left", color: textColor.body }}>
                  <span className="flex items-baseline" style={{ gap: 8 }}>
                    <span
                      aria-hidden
                      style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: r.color, flexShrink: 0 }}
                    />
                    <span>{r.label}</span>
                  </span>
                </th>
                <td style={{ padding: "6px 0 6px 14px", textAlign: "right", whiteSpace: "nowrap", color: textColor.lead }}>
                  {r.values[0]}
                </td>
                <td
                  style={{ padding: "6px 0 6px 14px", textAlign: "right", whiteSpace: "nowrap", fontWeight: 600, color: textColor.heading }}
                >
                  {r.values[1]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {lines.length > 1 && !endLabels && !named && (
        <ul
          className="flex flex-wrap gap-x-4 gap-y-1"
          style={{ listStyleType: "none", padding: 0, margin: "8px 0 0", fontSize: 14 }}
        >
          {lines.map((l) => (
            <li key={l.label} className="flex items-center gap-2" style={{ color: textColor.body }}>
              <span aria-hidden style={{ width: 14, height: 2, backgroundColor: l.color, flexShrink: 0 }} />
              {l.label}
            </li>
          ))}
        </ul>
      )}

      <div
        ref={ref}
        role="img"
        aria-label={description}
        data-chart
        style={{ position: "relative", height, marginTop: 8, WebkitTapHighlightColor: "transparent" }}
        {...handlers(pick)}
      >
        {width > 0 && (
          <svg width={width} height={height} aria-hidden style={{ display: "block", overflow: "visible" }}>
            {Array.from({ length: Math.round(top / step) + 1 }, (_, k) => k * step).map((v) => (
              <g key={v}>
                <line
                  x1={LEFT}
                  x2={LEFT + plotW}
                  y1={Math.round(y(v)) + 0.5}
                  y2={Math.round(y(v)) + 0.5}
                  stroke={v === 0 ? RULE : "#1C1F28"}
                />
                <text x={LEFT - 8} y={y(v)} textAnchor="end" dominantBaseline="central" fontSize={11} fill={textColor.caption}>
                  {v}
                </text>
              </g>
            ))}
            {rows.map((r, i) =>
              i % 4 === 0 ? (
                <g key={r.week}>
                  <line x1={xOfTime(time(r.week))} x2={xOfTime(time(r.week))} y1={TOP + plotH} y2={TOP + plotH + 4} stroke={RULE} />
                  <text x={xOfTime(time(r.week))} y={TOP + plotH + 16} textAnchor="middle" fontSize={11} fill={textColor.caption}>
                    {/* The first date carries its year. */}
                    {i === 0 ? `${short(r.week)}, ${r.week.slice(0, 4)}` : short(r.week)}
                  </text>
                </g>
              ) : null,
            )}
            {markers.map((m) => {
              const mx = Math.round(xOfTime(time(m.date))) + 0.5;
              return (
                <g key={m.date}>
                  <line x1={mx} x2={mx} y1={TOP - 14} y2={TOP + plotH} stroke={EVENT} strokeOpacity={0.75} strokeDasharray="4 3" />
                  <text
                    x={m.side === "left" ? mx - 6 : mx + 6}
                    y={TOP - 14}
                    textAnchor={m.side === "left" ? "end" : "start"}
                    dominantBaseline="central"
                    fontSize={12}
                    fill={EVENT_TEXT}
                  >
                    {m.label}
                  </text>
                </g>
              );
            })}
            {hover != null && (
              <line x1={x(hover)} x2={x(hover)} y1={TOP} y2={TOP + plotH} stroke="#475569" />
            )}
            {lines.map((l, k) => (
              <polyline
                key={l.label}
                points={rows.map((r, i) => `${x(i).toFixed(1)},${y(r.values[k].rate).toFixed(1)}`).join(" ")}
                fill="none"
                stroke={l.color}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}
            {hover != null &&
              lines.map((l, k) => (
                <circle key={l.label} cx={x(hover)} cy={y(rows[hover].values[k].rate)} r={4} fill={l.color} stroke={BG} strokeWidth={2} />
              ))}
          </svg>
        )}

        {endLabels &&
          ends.map(({ l, y: ly }) => (
            <div
              key={l.label}
              aria-hidden
              style={{
                position: "absolute",
                left: LEFT + plotW + 2,
                top: ly - 8,
                width: right - 4,
                display: "flex",
                gap: 6,
                fontSize: 12,
                lineHeight: "16px",
                color: textColor.body,
              }}
            >
              <span style={{ width: 10, height: 2, marginTop: 7, backgroundColor: l.color, flexShrink: 0 }} />
              <span>{l.label}</span>
            </div>
          ))}

        {hover != null && width > 0 && (
          <ChartTip x={x(hover)} width={width} top={TOP + 4} fontSize={wide ? 12 : 14}>
            <div style={{ color: textColor.lead }}>{weekLabel(rows[hover].week)}</div>
            {lines.map((l, k) => {
              const v = rows[hover].values[k];
              return (
                <div key={l.label} style={{ marginTop: 3 }}>
                  <span
                    aria-hidden
                    style={{ display: "inline-block", width: 10, height: 2, marginRight: 6, verticalAlign: "middle", backgroundColor: l.color }}
                  />
                  <span style={{ color: textColor.heading, fontWeight: 600 }}>{Math.round(v.rate)}</span>
                  <span style={{ color: textColor.lead }}>
                    {" "}per 1,000 ({v.posts} of {v.of.toLocaleString("en-US")} posts)
                  </span>
                </div>
              );
            })}
          </ChartTip>
        )}
      </div>

      <Numbers title="The numbers, week by week">
        <table className="tabular-nums" style={{ borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ textAlign: "right", verticalAlign: "bottom" }}>
              <th scope="col" style={{ padding: "2px 0 4px", fontWeight: 500, textAlign: "left" }}>Week</th>
              {lines.map((l) => (
                <th key={l.label} scope="col" colSpan={2} style={{ padding: "2px 0 4px 20px", fontWeight: 500, minWidth: 170, maxWidth: 220 }}>
                  {l.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.week} style={{ borderTop: `1px solid ${RULE}` }}>
                <th scope="row" style={{ padding: "3px 0", fontWeight: 400, textAlign: "left", whiteSpace: "nowrap" }}>
                  {weekLabel(r.week)}
                </th>
                {r.values.map((v, k) => (
                  <Fragment key={k}>
                    <td style={{ padding: "3px 0 3px 20px", textAlign: "right", color: textColor.body }}>
                      {v.rate.toFixed(1)}
                    </td>
                    <td style={{ padding: "3px 0 3px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                      {v.posts} of {v.of.toLocaleString("en-US")}
                    </td>
                  </Fragment>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Numbers>
    </figure>
  );
}
