"use client";

import { useState } from "react";
import { useWidth } from "@/lib/useWidth";
import { textColor } from "./styles";
import { laneNote, type Lane, type LineageEvent } from "./lineageShared";

// ── Where each community's first people came from ────────────────────────────
// One row per community: its monthly posts, on its own scale, from its first
// post to the last complete month. A white line joins a new community to an
// older one when at least 20 of its first 100 posters had already posted
// there. Hand-built SVG, so every row shares one time axis and the lines can
// cross rows.
//
// Wide: names sit in a column on the left, and each white line drops from the
// older community's row at the date of the new one's first post. Narrow: each
// name sits above its row, and the white lines run down a margin on the left,
// so they never cross a name.
//
// One ink for every row. The name beside a row says which community it is, and
// white is kept for the lines between them.

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];
const monthName = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
const dayName = (d: string) => `${MONTHS[Number(d.slice(5, 7)) - 1]} ${Number(d.slice(8, 10))}, ${d.slice(0, 4)}`;
const time = (d: string) => Date.parse(`${d.length === 7 ? `${d}-01` : d}T00:00:00Z`);

const INK = "#9FB0CC";
const FILL = "#6E83A8";
const LINK = "#F1F4F8";
const RULE = "#2A2D3A";
const EVENT = "#C2974D";
const BG = "#0F1117";

const TOP = 30; // room for the event numbers
const AXIS = 22;
// `base` is how far a row's baseline sits below the top of its row.
const WIDE = { gutter: 286, pitch: 60, lane: 42, base: 52 };
const NARROW = { gutter: 30, pitch: 80, lane: 30, base: 72 };
// Narrow layout: where a community's dot sits in the margin. One step to the
// right for each community between it and the oldest one.
const nodeX = (depth: number) => 5.5 + depth * 8.5;

export default function LineageChart({
  months,
  lanes,
  events,
}: {
  months: string[];
  lanes: Lane[];
  events: LineageEvent[];
}) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState<{ lane: number; i: number } | null>(null);
  if (!months.length || !lanes.length) return null;

  // 705px is this box at a 769px window, the site's one breakpoint.
  const narrow = width < 705;
  const g = narrow ? NARROW : WIDE;
  const n = lanes.length;
  const height = TOP + n * g.pitch + AXIS;
  const plotW = Math.max(0, width - g.gutter - 8);
  const t0 = time(months[0]);
  const last = new Date(time(months[months.length - 1]));
  last.setUTCMonth(last.getUTCMonth() + 1);
  const span = last.getTime() - t0;
  const x = (t: number) => g.gutter + ((t - t0) / span) * plotW;
  const mid = (i: number) => x(time(months[i]) + 15 * 86400000);
  const rowTop = (k: number) => TOP + k * g.pitch;
  const base = (k: number) => rowTop(k) + g.base;
  const y = (k: number, v: number) => base(k) - (v / lanes[k].peak) * (g.lane - 3);
  const row = new Map(lanes.map((l, k) => [l.id, k]));
  // Narrow layout: the height of a row's name, where its white line arrives.
  const nameY = (k: number) => rowTop(k) + 9;
  const depth = (k: number): number => {
    const parent = lanes[k].source == null ? undefined : row.get(lanes[k].source!);
    return parent == null ? 0 : depth(parent) + 1;
  };

  const pick = (e: React.PointerEvent<HTMLDivElement>) => {
    if (plotW <= 0) return;
    const box = e.currentTarget.getBoundingClientRect();
    const k = Math.floor((e.clientY - box.top - TOP) / g.pitch);
    const t = t0 + ((e.clientX - box.left - g.gutter) / plotW) * span;
    if (k < 0 || k >= n || t < t0 || t > last.getTime()) return setHover(null);
    let i = months.length - 1;
    while (i > 0 && time(months[i]) > t) i--;
    setHover(i >= lanes[k].start ? { lane: k, i } : null);
  };

  const years = months.filter((m) => m.endsWith("-01"));
  const description =
    `${n} rows, one per community, showing monthly posts from ${monthName(months[0])} to ${monthName(months[months.length - 1])}, each on its own scale. ` +
    lanes
      .map((l) => `r/${l.id}: busiest in ${monthName(l.peakMonth)}, ${laneNote(l)}.`)
      .join(" ") +
    " The numbers are in the table below.";

  // Every line between two rows of the chart.
  const links = lanes.flatMap((l, k) =>
    l.from
      .filter((p) => row.has(p.id))
      .map((p) => ({ key: `${p.id}-${l.id}`, child: k, parent: row.get(p.id)!, main: p.id === l.source, at: l.firstPost })),
  );

  return (
    <figure style={{ margin: 0 }}>
      <div style={{ fontSize: 14, fontWeight: 600, color: textColor.heading }}>
        Where each community&rsquo;s first people came from
      </div>
      <figcaption
        className="text-[14px] md:text-[13px]"
        style={{ color: textColor.caption, marginTop: 2, lineHeight: 1.5, maxWidth: 680 }}
      >
        Monthly posts in ten of the communities, each on its own scale. A white
        line joins a new community to an older one when at least 20 of its
        first 100 posters had already posted there.
      </figcaption>

      <div
        ref={ref}
        role="img"
        aria-label={description}
        className="h-[852px] min-[769px]:h-[652px]"
        style={{ position: "relative", marginTop: 10, touchAction: "pan-y" }}
        onPointerMove={pick}
        onPointerDown={pick}
        onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}
      >
        {width > 0 && (
          <svg width={width} height={height} aria-hidden style={{ display: "block", overflow: "visible" }}>
            {years.map((m) => {
              const yx = Math.round(x(time(m))) + 0.5;
              return (
                <g key={m}>
                  {narrow ? (
                    lanes.map((l, k) => (
                      <line key={l.id} x1={yx} x2={yx} y1={base(k) - g.lane} y2={base(k)} stroke="#1C1F28" />
                    ))
                  ) : (
                    <line x1={yx} x2={yx} y1={TOP} y2={height - AXIS} stroke="#1C1F28" />
                  )}
                  <text x={yx} y={height - 6} textAnchor="middle" fontSize={11} fill={textColor.caption}>
                    {m.slice(0, 4)}
                  </text>
                </g>
              );
            })}
            {events.map((e, j) => {
              const ex = Math.round(x(time(e.date))) + 0.5;
              const dash = { stroke: EVENT, strokeOpacity: 0.6, strokeDasharray: "4 3" };
              return (
                <g key={e.date}>
                  {narrow ? (
                    // Only inside the rows, so no line runs through a name.
                    lanes.map((l, k) => (
                      <line key={l.id} x1={ex} x2={ex} y1={base(k) - g.lane} y2={base(k)} {...dash} />
                    ))
                  ) : (
                    <line x1={ex} x2={ex} y1={TOP - 6} y2={height - AXIS} {...dash} />
                  )}
                  <circle cx={ex} cy={TOP - 16} r={8.5} fill={EVENT} />
                  <text x={ex} y={TOP - 16} textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={700} fill={BG}>
                    {j + 1}
                  </text>
                </g>
              );
            })}
            {lanes.map((l, k) => {
              const pts = l.values.slice(l.start).map((v, j) => `${mid(l.start + j).toFixed(1)},${y(k, v).toFixed(1)}`);
              const x0 = x(time(months[l.start])).toFixed(1);
              const x1 = mid(l.values.length - 1).toFixed(1);
              const on = hover?.lane === k;
              return (
                <g key={l.id}>
                  <line x1={g.gutter} x2={g.gutter + plotW} y1={base(k) + 0.5} y2={base(k) + 0.5} stroke={RULE} />
                  <path d={`M${x0},${base(k)} L${pts.join(" L")} L${x1},${base(k)} Z`} fill={FILL} fillOpacity={on ? 0.55 : 0.4} />
                  <path d={`M${x0},${base(k)} L${pts.join(" L")}`} fill="none" stroke={on ? "#D5DEEC" : INK} strokeWidth={1.5} strokeLinejoin="round" />
                  {narrow && (
                    <>
                      <text x={g.gutter} y={rowTop(k) + 14} fontSize={14} fontWeight={600} fill={textColor.heading}>
                        r/{l.id}
                      </text>
                      <text x={g.gutter} y={rowTop(k) + 33} fontSize={14} fill={textColor.lead}>
                        {laneNote(l, true)}
                      </text>
                    </>
                  )}
                </g>
              );
            })}
            {narrow
              ? links
                  .filter((s) => s.main)
                  .map((s) => (
                    <g key={s.key}>
                      <path
                        d={`M${nodeX(depth(s.parent))},${nameY(s.parent)} V${nameY(s.child)} H${nodeX(depth(s.child))}`}
                        fill="none"
                        stroke={LINK}
                        strokeWidth={1.5}
                      />
                      <circle cx={nodeX(depth(s.parent))} cy={nameY(s.parent)} r={3} fill={LINK} />
                      <circle cx={nodeX(depth(s.child))} cy={nameY(s.child)} r={3} fill={LINK} />
                      {time(s.at) >= t0 && (
                        <circle cx={x(time(s.at))} cy={base(s.child)} r={3.5} fill={LINK} stroke={BG} strokeWidth={1.5} />
                      )}
                    </g>
                  ))
              : links.map((s) => {
                    // A community older than the chart gets its line at the left edge.
                    const lx = Math.max(x(time(s.at)), g.gutter + 1);
                    return (
                      <g key={s.key}>
                        <line x1={lx} x2={lx} y1={base(s.parent)} y2={base(s.child)} stroke={BG} strokeWidth={4.5} />
                        <line x1={lx} x2={lx} y1={base(s.parent)} y2={base(s.child)} stroke={LINK} strokeWidth={1.5} />
                        <circle cx={lx} cy={base(s.parent)} r={3} fill={LINK} stroke={BG} strokeWidth={1.5} />
                        <circle cx={lx} cy={base(s.child)} r={4} fill={LINK} stroke={BG} strokeWidth={1.5} />
                      </g>
                    );
                })}
            {hover && (
              <g>
                <line x1={mid(hover.i)} x2={mid(hover.i)} y1={base(hover.lane) - g.lane} y2={base(hover.lane)} stroke="#64748B" />
                <circle cx={mid(hover.i)} cy={y(hover.lane, lanes[hover.lane].values[hover.i])} r={4} fill="#D5DEEC" stroke={BG} strokeWidth={2} />
              </g>
            )}
          </svg>
        )}

        {!narrow &&
          width > 0 &&
          lanes.map((l, k) => (
            <div
              key={l.id}
              aria-hidden
              style={{ position: "absolute", left: 0, top: base(k) - 46, width: WIDE.gutter - 14, lineHeight: "16px" }}
            >
              <div style={{ fontSize: 14, fontWeight: 600, color: textColor.heading }}>r/{l.id}</div>
              <div style={{ fontSize: 12, color: textColor.lead }}>{laneNote(l)}</div>
              <div style={{ fontSize: 12, color: textColor.caption }}>
                top of scale: {l.peak.toLocaleString("en-US")} posts a month
              </div>
            </div>
          ))}

        {hover && width > 0 && (
          <div
            style={{
              position: "absolute",
              top: Math.max(0, base(hover.lane) - g.lane - (narrow ? 62 : 50)),
              ...(mid(hover.i) > g.gutter + plotW / 2
                ? { right: width - mid(hover.i) + 10 }
                : { left: mid(hover.i) + 10 }),
              backgroundColor: BG,
              border: `1px solid ${RULE}`,
              borderRadius: 6,
              padding: "6px 10px",
              fontSize: narrow ? 14 : 12,
              lineHeight: 1.5,
              pointerEvents: "none",
              zIndex: 10,
              maxWidth: 240,
            }}
          >
            <div style={{ color: textColor.heading, fontWeight: 600 }}>r/{lanes[hover.lane].id}</div>
            <div style={{ color: textColor.lead }}>
              {monthName(months[hover.i])}:{" "}
              <span style={{ color: textColor.heading, fontWeight: 600 }}>
                {lanes[hover.lane].values[hover.i].toLocaleString("en-US")}
              </span>{" "}
              posts
            </div>
          </div>
        )}
      </div>

      <ol
        className="text-[14px] md:text-[13px] flex flex-col md:flex-row md:flex-wrap gap-x-5 gap-y-1"
        style={{ listStyleType: "none", padding: 0, margin: "10px 0 0", color: textColor.lead, lineHeight: 1.5 }}
      >
        {events.map((e, k) => (
          <li key={e.date}>
            <span style={{ color: "#D4A862", fontWeight: 600, marginRight: 6 }}>{k + 1}</span>
            {e.label}, {monthName(e.date.slice(0, 7))}
          </li>
        ))}
      </ol>

      <details className="text-[14px] md:text-[12px]" style={{ color: textColor.caption, marginTop: 6 }}>
        <summary className="cursor-pointer py-2.5 md:py-1 hover:text-[#C8D0DC]">
          The numbers, community by community
        </summary>
        <div style={{ overflowX: "auto" }}>
          <table className="tabular-nums" style={{ marginTop: 6, borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ textAlign: "left", verticalAlign: "bottom" }}>
                {["Community", "First post counted", "Busiest month", `Posts in ${monthName(months[months.length - 1])}`, "Its first 100 posters"].map((h) => (
                  <th key={h} scope="col" style={{ padding: "2px 16px 4px 0", fontWeight: 500 }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lanes.map((l) => (
                <tr key={l.id} style={{ borderTop: `1px solid ${RULE}` }}>
                  <th scope="row" style={{ padding: "3px 16px 3px 0", fontWeight: 400, textAlign: "left", whiteSpace: "nowrap", color: textColor.body }}>
                    r/{l.id}
                  </th>
                  <td style={{ padding: "3px 16px 3px 0", whiteSpace: "nowrap" }}>{dayName(l.firstPost)}</td>
                  <td style={{ padding: "3px 16px 3px 0", whiteSpace: "nowrap" }}>
                    {monthName(l.peakMonth)}, {l.peak.toLocaleString("en-US")}
                  </td>
                  <td style={{ padding: "3px 16px 3px 0" }}>{l.values[l.values.length - 1].toLocaleString("en-US")}</td>
                  <td style={{ padding: "3px 0", minWidth: 220 }}>
                    {l.from.length > 1
                      ? l.from.map((p) => `${p.count} from r/${p.id}`).join(", ")
                      : laneNote(l)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
