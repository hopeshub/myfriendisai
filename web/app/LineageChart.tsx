"use client";

import { useWidth } from "@/lib/useWidth";
import { ChartTip, EventKey, Numbers, useSpot } from "./chartParts";
import { textColor } from "./styles";
import { laneNote, openedBefore, type Lane, type LineageEvent } from "./lineageShared";

// ── Where each community's first people came from ────────────────────────────
// One row per community: its monthly posts, on its own scale, from its first
// post to the last complete month. A white line joins a new community to the
// one older community that supplied the most of its first 100 posters, when
// that was at least 20; the table lists any others. Hand-built SVG, so every
// row shares one time axis and the lines can cross rows.
//
// Wide: names sit in a column on the left, and each white line drops from the
// older community's row at the date of the new one's first post, ending in a
// dot. Narrow: each name sits above its row, and the white lines run down a
// margin on the left, so they never cross a name.
//
// A community that opened before the first charted month starts at that
// month's real height, with no dot, because the left edge isn't its opening.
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

const AXIS = 22;
// `top` is the room for the event numbers and, when narrow, a second year
// scale, because the rows are taller than a phone screen. `base` is how far a
// row's baseline sits below the top of its row.
const WIDE = { top: 30, gutter: 286, pitch: 60, lane: 42, base: 52 };
const NARROW = { top: 50, gutter: 30, pitch: 80, lane: 30, base: 72 };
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
  const { spot, handlers } = useSpot();
  if (!months.length || !lanes.length) return null;

  // 705px is this box at a 769px window, the site's one breakpoint.
  const narrow = width < 705;
  const g = narrow ? NARROW : WIDE;
  const n = lanes.length;
  const height = g.top + n * g.pitch + AXIS;
  const plotW = Math.max(0, width - g.gutter - 8);
  const t0 = time(months[0]);
  const last = new Date(time(months[months.length - 1]));
  last.setUTCMonth(last.getUTCMonth() + 1);
  const span = last.getTime() - t0;
  const x = (t: number) => g.gutter + ((t - t0) / span) * plotW;
  const mid = (i: number) => x(time(months[i]) + 15 * 86400000);
  const rowTop = (k: number) => g.top + k * g.pitch;
  const base = (k: number) => rowTop(k) + g.base;
  const y = (k: number, v: number) => base(k) - (v / lanes[k].peak) * (g.lane - 3);
  const row = new Map(lanes.map((l, k) => [l.id, k]));
  // Narrow layout: the height of a row's name, where its white line arrives.
  const nameY = (k: number) => rowTop(k) + 9;
  const depth = (k: number): number => {
    const parent = lanes[k].source == null ? undefined : row.get(lanes[k].source!);
    return parent == null ? 0 : depth(parent) + 1;
  };

  const pick = (clientX: number, clientY: number, el: Element) => {
    if (plotW <= 0) return null;
    const box = el.getBoundingClientRect();
    const k = Math.floor((clientY - box.top - g.top) / g.pitch);
    const t = t0 + ((clientX - box.left - g.gutter) / plotW) * span;
    if (k < 0 || k >= n || t < t0 || t > last.getTime()) return null;
    let i = months.length - 1;
    while (i > 0 && time(months[i]) > t) i--;
    return i >= lanes[k].start ? { i, row: k } : null;
  };

  // The line under a name. A community that opened before the chart begins
  // says when, unless it is the oldest, whose note already does.
  const opened = (l: Lane, end = "; ") =>
    !l.oldest && openedBefore(l, months[0]) ? `opened ${monthName(l.firstPost)}${end}` : "";
  const shortNote = (l: Lane) =>
    opened(l) && l.source && width < 345
      ? `${opened(l)}${l.count} from r/${l.source}`
      : opened(l) + laneNote(l, true);
  const peakNote = (l: Lane) => `peak ${l.peak.toLocaleString("en-US")}${width < 345 ? "" : " a month"}`;

  const years = months.filter((m) => m.endsWith("-01"));
  const description =
    `${n} rows, one per community, showing monthly posts from ${monthName(months[0])} to ${monthName(months[months.length - 1])}, each on its own scale. ` +
    lanes
      .map((l) => `r/${l.id}: busiest in ${monthName(l.peakMonth)}, ${opened(l)}${laneNote(l)}.`)
      .join(" ") +
    " The numbers are in the table below.";

  // One line per row, to the older community that supplied the most.
  const links = lanes.flatMap((l, k) => {
    const parent = l.source == null ? undefined : row.get(l.source);
    return parent == null ? [] : [{ id: l.id, child: k, parent, before: openedBefore(l, months[0]), at: l.firstPost }];
  });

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
        line joins a new community to the older one that supplied the most of
        its first 100 posters, when that was at least 20.
      </figcaption>

      <div
        ref={ref}
        role="img"
        aria-label={description}
        data-chart
        className="h-[872px] min-[769px]:h-[652px]"
        style={{ position: "relative", marginTop: 10, WebkitTapHighlightColor: "transparent" }}
        {...handlers(pick)}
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
                    <line x1={yx} x2={yx} y1={g.top} y2={height - AXIS} stroke="#1C1F28" />
                  )}
                  {narrow && (
                    <text x={yx} y={42} textAnchor="middle" fontSize={11} fill={textColor.caption}>
                      {m.slice(0, 4)}
                    </text>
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
                    <line x1={ex} x2={ex} y1={g.top - 6} y2={height - AXIS} {...dash} />
                  )}
                  <circle cx={ex} cy={14} r={8.5} fill={EVENT} />
                  <text x={ex} y={14} textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={700} fill={BG}>
                    {j + 1}
                  </text>
                </g>
              );
            })}
            {lanes.map((l, k) => {
              const pts = l.values.slice(l.start).map((v, j) => `${mid(l.start + j).toFixed(1)},${y(k, v).toFixed(1)}`);
              // A community opens at zero at the start of its first month; one
              // that was already open starts at its first month's height.
              const y0 = openedBefore(l, months[0]) ? y(k, l.values[0]).toFixed(1) : base(k);
              const x0 = x(time(months[l.start])).toFixed(1);
              const x1 = mid(l.values.length - 1).toFixed(1);
              const on = spot?.row === k;
              return (
                <g key={l.id}>
                  <line x1={g.gutter} x2={g.gutter + plotW} y1={base(k) + 0.5} y2={base(k) + 0.5} stroke={RULE} />
                  <path d={`M${x0},${base(k)} L${x0},${y0} L${pts.join(" L")} L${x1},${base(k)} Z`} fill={FILL} fillOpacity={on ? 0.55 : 0.4} />
                  <path d={`M${x0},${y0} L${pts.join(" L")}`} fill="none" stroke={on ? "#D5DEEC" : INK} strokeWidth={1.5} strokeLinejoin="round" />
                  {narrow && (
                    <>
                      <text x={g.gutter} y={rowTop(k) + 14} fontSize={14} fontWeight={600} fill={textColor.heading}>
                        r/{l.id}
                      </text>
                      <text x={width} y={rowTop(k) + 14} textAnchor="end" fontSize={14} fill={textColor.caption}>
                        {peakNote(l)}
                      </text>
                      <text x={g.gutter} y={rowTop(k) + 33} fontSize={14} fill={textColor.lead}>
                        {shortNote(l)}
                      </text>
                    </>
                  )}
                </g>
              );
            })}
            {links.map((s) => {
              if (narrow) {
                return (
                  <g key={s.id}>
                    <path
                      d={`M${nodeX(depth(s.parent))},${nameY(s.parent)} V${nameY(s.child)} H${nodeX(depth(s.child))}`}
                      fill="none"
                      stroke={LINK}
                      strokeWidth={1.5}
                    />
                    <circle cx={nodeX(depth(s.parent))} cy={nameY(s.parent)} r={3} fill={LINK} />
                    <circle cx={nodeX(depth(s.child))} cy={nameY(s.child)} r={3} fill={LINK} />
                  </g>
                );
              }
              // A community older than the chart gets its line at the left edge.
              const lx = s.before ? g.gutter + 1 : x(time(s.at));
              return (
                <g key={s.id}>
                  <line x1={lx} x2={lx} y1={base(s.parent)} y2={base(s.child)} stroke={BG} strokeWidth={4.5} />
                  <line x1={lx} x2={lx} y1={base(s.parent)} y2={base(s.child)} stroke={LINK} strokeWidth={1.5} />
                  {!s.before && <circle cx={lx} cy={base(s.child)} r={4} fill={LINK} stroke={BG} strokeWidth={1.5} />}
                </g>
              );
            })}
            {spot && (
              <g>
                <line x1={mid(spot.i)} x2={mid(spot.i)} y1={base(spot.row) - g.lane} y2={base(spot.row)} stroke="#64748B" />
                <circle cx={mid(spot.i)} cy={y(spot.row, lanes[spot.row].values[spot.i])} r={4} fill="#D5DEEC" stroke={BG} strokeWidth={2} />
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
              style={{ position: "absolute", left: 0, top: base(k) - 46, width: WIDE.gutter - 8, lineHeight: "16px" }}
            >
              <div className="flex items-baseline justify-between" style={{ gap: 8, whiteSpace: "nowrap" }}>
                <span style={{ fontSize: 14, fontWeight: 600, color: textColor.heading }}>r/{l.id}</span>
                <span className="tabular-nums" style={{ fontSize: 12, color: textColor.caption }}>{peakNote(l)}</span>
              </div>
              <div style={{ fontSize: 12, color: textColor.lead, marginTop: 1 }}>
                {opened(l, "") && <div>{opened(l, "")}</div>}
                {laneNote(l)}
              </div>
            </div>
          ))}

        {spot && width > 0 && (
          <ChartTip
            x={mid(spot.i)}
            width={width}
            top={Math.max(0, base(spot.row) - g.lane - (narrow ? 62 : 50))}
            fontSize={narrow ? 14 : 12}
          >
            <div style={{ color: textColor.heading, fontWeight: 600 }}>r/{lanes[spot.row].id}</div>
            <div style={{ color: textColor.lead }}>
              {monthName(months[spot.i])}:{" "}
              <span style={{ color: textColor.heading, fontWeight: 600 }}>
                {lanes[spot.row].values[spot.i].toLocaleString("en-US")}
              </span>{" "}
              posts
            </div>
          </ChartTip>
        )}
      </div>

      <EventKey events={events.map((e, k) => ({ ...e, num: k + 1 }))} className="mt-2.5" />

      <Numbers title="The numbers, community by community">
        <table className="tabular-nums" style={{ borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ textAlign: "left", verticalAlign: "bottom" }}>
              {["Community", "First post counted", "Busiest month"].map((h) => (
                <th key={h} scope="col" style={{ padding: "2px 20px 4px 0", fontWeight: 500 }}>
                  {h}
                </th>
              ))}
              {["Posts that month", `Posts in ${monthName(months[months.length - 1])}`].map((h) => (
                <th key={h} scope="col" style={{ padding: "2px 20px 4px 0", fontWeight: 500, textAlign: "right" }}>
                  {h}
                </th>
              ))}
              <th scope="col" style={{ padding: "2px 0 4px", fontWeight: 500 }}>Its first 100 posters</th>
            </tr>
          </thead>
          <tbody>
            {lanes.map((l) => (
              <tr key={l.id} style={{ borderTop: `1px solid ${RULE}`, whiteSpace: "nowrap" }}>
                <th scope="row" style={{ padding: "3px 20px 3px 0", fontWeight: 400, textAlign: "left", color: textColor.body }}>
                  r/{l.id}
                </th>
                <td style={{ padding: "3px 20px 3px 0" }}>{dayName(l.firstPost)}</td>
                <td style={{ padding: "3px 20px 3px 0" }}>{monthName(l.peakMonth)}</td>
                <td style={{ padding: "3px 20px 3px 0", textAlign: "right" }}>{l.peak.toLocaleString("en-US")}</td>
                <td style={{ padding: "3px 20px 3px 0", textAlign: "right" }}>
                  {l.values[l.values.length - 1].toLocaleString("en-US")}
                </td>
                <td style={{ padding: "3px 0" }}>
                  {l.oldest
                    ? "–"
                    : l.from.length > 1
                      ? l.from.map((p) => `${p.count} from r/${p.id}`).join(", ")
                      : laneNote(l)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Numbers>
    </figure>
  );
}
