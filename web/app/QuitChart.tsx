"use client";

import { Fragment } from "react";
import { useWidth } from "@/lib/useWidth";
import { axisTicks, monthLong, shortCount } from "@/lib/metrics";
import { ChartTip, Numbers, useSpot } from "./chartParts";
import { textColor } from "./styles";

// ── r/CharacterAI and the communities for quitting, month by month ───────────
// Two rows on one time axis, each on its own scale, because one is still
// several times the size of the other. Posts come from
// community_activity.json, rebuilt every day, so this chart is never older
// than the last complete month. Hand-built SVG.

export type QuitRow = { month: string; cai: number; quit: number };
/** `tag` is written at the top of the event's line, `label` under the chart,
 *  followed by links to its `sources`. */
export type QuitEvent = {
  date: string;
  tag: string;
  label: string;
  sources?: { text: string; href: string }[];
};

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];
const monthName = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
const time = (d: string) => Date.parse(`${d.length === 7 ? `${d}-01` : d}T00:00:00Z`);
const count = (n: number) => n.toLocaleString("en-US");

const INK = "#9FB0CC";
const FILL = "#6E83A8";
const RULE = "#2A2D3A";
const EVENT = "#C2974D";
const BG = "#0F1117";

const EVENT_TEXT = "#D4A862";
const TAG = 12; // font size of an event's tag

const TAG_ROW = 14; // room for one row of event tags
const AXIS = 22;
const LEFT = 40;
const HEAD = 46; // a row's name and its two-year change
const GAP = 18;

export default function QuitChart({
  rows,
  events,
  color,
}: {
  rows: QuitRow[];
  events: QuitEvent[];
  /** The addiction theme's colour, for the quitting row. */
  color: string;
}) {
  const [ref, width] = useWidth();
  const { spot, handlers } = useSpot();
  if (rows.length < 25) return null;

  const narrow = width < 705;
  const laneH = narrow ? 104 : 128;
  const plotW = Math.max(0, width - LEFT - 8);
  const n = rows.length;
  const t0 = time(rows[0].month);
  const end = new Date(time(rows[n - 1].month));
  end.setUTCMonth(end.getUTCMonth() + 1);
  const span = end.getTime() - t0;
  const x = (t: number) => LEFT + ((t - t0) / span) * plotW;
  const mid = (i: number) => x(time(rows[i].month) + 15 * 86400000);

  // Each tag is centred on its line, held inside the chart, and moved to an
  // upper row where it would touch the one before it.
  const tags: { e: QuitEvent; x: number; left: number; right: number; upper: boolean }[] = [];
  for (const e of events) {
    const ex = Math.round(x(time(e.date))) + 0.5;
    const half = e.tag.length * TAG * 0.29;
    const left = Math.min(Math.max(ex - half, 0), width - 2 * half);
    const prev = tags[tags.length - 1];
    const upper = !!prev && !prev.upper && left < prev.right + 6;
    tags.push({ e, x: ex, left, right: left + 2 * half, upper });
  }
  const TOP = 4 + TAG_ROW * (tags.some((t) => t.upper) ? 2 : 1);
  const height = TOP + 2 * (HEAD + laneH) + GAP + AXIS;

  const last = rows[n - 1];
  const before = rows[n - 25]; // the same month two years earlier
  const lanes = [
    {
      key: "cai" as const,
      name: "r/CharacterAI",
      stroke: INK,
      fill: FILL,
    },
    {
      key: "quit" as const,
      name: "The two communities for quitting",
      stroke: color,
      fill: color,
    },
  ].map((l, k) => {
    const ticks = axisTicks(Math.max(...rows.map((r) => r[l.key])));
    const top = ticks[ticks.length - 1];
    const y0 = TOP + k * (HEAD + laneH + GAP) + HEAD; // top of the plot area
    return { ...l, ticks, y0, base: y0 + laneH, y: (v: number) => y0 + laneH - (v / top) * laneH };
  });

  const pick = (clientX: number, _y: number, el: Element) => {
    if (plotW <= 0) return null;
    const t = t0 + ((clientX - el.getBoundingClientRect().left - LEFT) / plotW) * span;
    let i = n - 1;
    while (i > 0 && time(rows[i].month) > t) i--;
    return { i, row: 0 };
  };
  const hover = spot?.i ?? null;


  const inMonth = width < 312 ? "" : "in "; // the smallest phones have no room for it
  const years = rows.map((r) => r.month).filter((m) => m.endsWith("-01"));
  const times = Math.round(last.cai / Math.max(1, last.quit));
  const description =
    `Two rows of monthly posts from ${monthName(rows[0].month)} to ${monthName(last.month)}, each on its own scale. ` +
    `r/CharacterAI had ${count(before.cai)} posts in ${monthName(before.month)} and ${count(last.cai)} in ${monthName(last.month)}. ` +
    `The two communities for quitting had ${count(before.quit)} and ${count(last.quit)}. The numbers are in the table below.`;

  return (
    <figure style={{ margin: 0 }}>
      <div style={{ fontSize: 14, fontWeight: 600, color: textColor.heading }}>
        Posts a month in r/CharacterAI, and in the two communities for quitting
      </div>
      <figcaption
        className="text-[14px] md:text-[13px]"
        style={{ color: textColor.caption, marginTop: 2, lineHeight: 1.5, maxWidth: 680 }}
      >
        This chart counts posts. Each row has its own scale: in{" "}
        {monthLong(last.month)} r/CharacterAI still had about {times} times as
        many posts.
      </figcaption>

      <div
        ref={ref}
        role="img"
        aria-label={description}
        data-chart
        className="min-h-[358px] min-[769px]:min-h-[406px]"
        style={{ position: "relative", marginTop: 10, WebkitTapHighlightColor: "transparent" }}
        {...handlers(pick)}
      >
        {width > 0 && (
          <svg width={width} height={height} aria-hidden style={{ display: "block", overflow: "visible" }}>
            {lanes.map((l) => (
              <g key={l.key}>
                {l.ticks.map((v) => (
                  <g key={v}>
                    <line
                      x1={LEFT}
                      x2={LEFT + plotW}
                      y1={Math.round(l.y(v)) + 0.5}
                      y2={Math.round(l.y(v)) + 0.5}
                      stroke={v === 0 ? RULE : "#1C1F28"}
                    />
                    {(v === 0 || v === l.ticks[l.ticks.length - 1] || l.ticks.length <= 4 || l.ticks.indexOf(v) % 2 === 0) && (
                      <text x={LEFT - 8} y={l.y(v)} textAnchor="end" dominantBaseline="central" fontSize={11} fill={textColor.caption}>
                        {shortCount(v)}
                      </text>
                    )}
                  </g>
                ))}
                {events.map((e) => {
                  const ex = Math.round(x(time(e.date))) + 0.5;
                  return <line key={e.date} x1={ex} x2={ex} y1={l.y0} y2={l.base} stroke={EVENT} strokeOpacity={0.6} strokeDasharray="4 3" />;
                })}
                <path
                  d={`M${mid(0).toFixed(1)},${l.base} L${rows.map((r, i) => `${mid(i).toFixed(1)},${l.y(r[l.key]).toFixed(1)}`).join(" L")} L${mid(n - 1).toFixed(1)},${l.base} Z`}
                  fill={l.fill}
                  fillOpacity={0.3}
                />
                <polyline
                  points={rows.map((r, i) => `${mid(i).toFixed(1)},${l.y(r[l.key]).toFixed(1)}`).join(" ")}
                  fill="none"
                  stroke={l.stroke}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                <circle cx={mid(n - 1)} cy={l.y(last[l.key])} r={3.5} fill={l.stroke} stroke={BG} strokeWidth={1.5} />
                {hover != null && (
                  <>
                    <line x1={mid(hover)} x2={mid(hover)} y1={l.y0} y2={l.base} stroke="#64748B" />
                    <circle cx={mid(hover)} cy={l.y(rows[hover][l.key])} r={4} fill={l.stroke} stroke={BG} strokeWidth={2} />
                  </>
                )}
              </g>
            ))}
            {tags.map((t) => (
              <g key={t.e.date}>
                <line
                  x1={t.x}
                  x2={t.x}
                  y1={t.upper ? 14 : TOP - 3}
                  y2={TOP + 2}
                  stroke={EVENT}
                  strokeOpacity={0.6}
                />
                <text x={(t.left + t.right) / 2} y={t.upper ? 6 : TOP - 11} textAnchor="middle" dominantBaseline="central" fontSize={TAG} fill={EVENT_TEXT}>
                  {t.e.tag}
                </text>
              </g>
            ))}
            {years.map((m) => (
              <text key={m} x={x(time(m))} y={height - 6} textAnchor="middle" fontSize={11} fill={textColor.caption}>
                {m.slice(0, 4)}
              </text>
            ))}
          </svg>
        )}

        {width > 0 &&
          lanes.map((l) => (
            <div
              key={l.key}
              aria-hidden
              style={{ position: "absolute", left: 0, right: 0, top: l.y0 - HEAD + 2, lineHeight: "18px" }}
              className="flex flex-wrap items-baseline justify-between gap-x-4"
            >
              <div style={{ fontSize: 14, fontWeight: 600, color: textColor.heading }}>
                <span
                  style={{ display: "inline-block", width: 12, height: 2, marginRight: 7, verticalAlign: "middle", backgroundColor: l.stroke }}
                />
                {l.name}
              </div>
              <div className="tabular-nums" style={{ fontSize: narrow ? 14 : 13, color: textColor.lead }}>
                {count(before[l.key])} posts {inMonth}
                {monthName(before.month)},{" "}
                <span style={{ color: textColor.heading, fontWeight: 600 }}>{count(last[l.key])}</span> {inMonth}
                {monthName(last.month)}
              </div>
            </div>
          ))}

        {hover != null && width > 0 && (
          <ChartTip x={mid(hover)} width={width} top={TOP + HEAD + 6} fontSize={narrow ? 14 : 12}>
            <div style={{ color: textColor.lead }}>{monthName(rows[hover].month)}</div>
            {lanes.map((l) => (
              <div key={l.key}>
                <span
                  aria-hidden
                  style={{ display: "inline-block", width: 10, height: 2, marginRight: 6, verticalAlign: "middle", backgroundColor: l.stroke }}
                />
                <span style={{ color: textColor.heading, fontWeight: 600 }}>{count(rows[hover][l.key])}</span>
                <span style={{ color: textColor.lead }}> {l.key === "cai" ? "in r/CharacterAI" : narrow ? "for quitting" : "in the two for quitting"}</span>
              </div>
            ))}
          </ChartTip>
        )}
      </div>

      <ol
        className="text-[14px] md:text-[13px] flex flex-col gap-y-1.5"
        style={{ listStyleType: "none", padding: 0, margin: "10px 0 0", color: textColor.lead, lineHeight: 1.5, maxWidth: 680 }}
      >
        {events.map((e) => (
          <li key={e.date}>
            {e.label}
            {e.sources && e.sources.length > 0 && (
              <>
                {" "}
                {e.sources.length > 1 ? "Sources" : "Source"}:{" "}
                {e.sources.map((s, k) => (
                  <Fragment key={s.href}>
                    {k > 0 && ", "}
                    {/* Padding on an inline link widens the tap area without
                        moving the lines of the note apart. */}
                    <a
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-3 md:py-1 hover:text-[#F1F4F8]"
                      style={{ color: textColor.body, textDecoration: "underline", textUnderlineOffset: 2 }}
                    >
                      {s.text}
                    </a>
                  </Fragment>
                ))}
                .
              </>
            )}
          </li>
        ))}
      </ol>

      <Numbers title="The numbers, month by month">
        <table className="tabular-nums" style={{ borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ textAlign: "right", verticalAlign: "bottom" }}>
              <th scope="col" style={{ padding: "2px 0 4px", fontWeight: 500, textAlign: "left" }}>Month</th>
              <th scope="col" style={{ padding: "2px 0 4px 20px", fontWeight: 500 }}>r/CharacterAI</th>
              <th scope="col" style={{ padding: "2px 0 4px 20px", fontWeight: 500 }}>The two for quitting</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.month} style={{ borderTop: `1px solid ${RULE}` }}>
                <th scope="row" style={{ padding: "3px 0", fontWeight: 400, textAlign: "left", whiteSpace: "nowrap" }}>
                  {monthName(r.month)}
                </th>
                <td style={{ padding: "3px 0 3px 20px", textAlign: "right", color: textColor.body }}>{count(r.cai)}</td>
                <td style={{ padding: "3px 0 3px 20px", textAlign: "right", color: textColor.body }}>{count(r.quit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Numbers>
    </figure>
  );
}
