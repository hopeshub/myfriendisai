"use client";

import { useState } from "react";
import { useWidth } from "@/lib/useWidth";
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
  height = 260,
}: {
  title: string;
  caption: string;
  /** What the chart shows, for people who can't see it. */
  description: string;
  rows: WeekRow[];
  lines: LineSpec[];
  markers: Marker[];
  height?: number;
}) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState<number | null>(null);

  const n = rows.length;
  const wide = width >= 640;
  // Lines are named at their right ends when there is room, in a key above
  // the plot when there isn't.
  const endLabels = wide && lines.length > 1;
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

  const pick = (clientX: number, el: Element) => {
    const box = el.getBoundingClientRect();
    const i = Math.floor(((clientX - box.left - LEFT) / plotW) * n);
    setHover(Math.min(n - 1, Math.max(0, i)));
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

      {lines.length > 1 && !endLabels && (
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
        style={{ position: "relative", height, marginTop: 8, touchAction: "pan-y" }}
        onPointerMove={(e) => plotW > 0 && pick(e.clientX, e.currentTarget)}
        onPointerDown={(e) => plotW > 0 && pick(e.clientX, e.currentTarget)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}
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
                  <text x={xOfTime(time(r.week))} y={TOP + plotH + 16} textAnchor={i === 0 ? "start" : "middle"} fontSize={11} fill={textColor.caption}>
                    {short(r.week)}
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
          <div
            style={{
              position: "absolute",
              top: TOP + 4,
              ...(x(hover) > LEFT + plotW / 2
                ? { right: width - x(hover) + 10 }
                : { left: x(hover) + 10 }),
              backgroundColor: BG,
              border: `1px solid ${RULE}`,
              borderRadius: 6,
              padding: "6px 10px",
              fontSize: wide ? 12 : 13,
              lineHeight: 1.5,
              pointerEvents: "none",
              zIndex: 10,
              maxWidth: 230,
            }}
          >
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
          </div>
        )}
      </div>

      <details className="text-[14px] md:text-[12px]" style={{ color: textColor.caption, marginTop: 6 }}>
        <summary className="cursor-pointer py-2.5 md:py-1 hover:text-[#C8D0DC]">
          The numbers, week by week
        </summary>
        <div style={{ overflowX: "auto" }}>
          <table className="tabular-nums" style={{ marginTop: 6, borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ textAlign: "left", verticalAlign: "bottom" }}>
                <th scope="col" style={{ padding: "2px 16px 4px 0", fontWeight: 500 }}>Week</th>
                {lines.map((l) => (
                  <th key={l.label} scope="col" style={{ padding: "2px 16px 4px 0", fontWeight: 500, maxWidth: 190 }}>
                    {l.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.week} style={{ borderTop: `1px solid ${RULE}` }}>
                  <th scope="row" style={{ padding: "3px 16px 3px 0", fontWeight: 400, textAlign: "left", whiteSpace: "nowrap" }}>
                    {weekLabel(r.week)}
                  </th>
                  {r.values.map((v, k) => (
                    <td key={k} style={{ padding: "3px 16px 3px 0", whiteSpace: "nowrap" }}>
                      <span style={{ color: textColor.body }}>{v.rate}</span> ({v.posts} of{" "}
                      {v.of.toLocaleString("en-US")})
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
