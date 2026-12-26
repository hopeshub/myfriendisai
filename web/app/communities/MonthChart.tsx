"use client";

import { useWidth } from "@/lib/useWidth";
import { axisTicks, monthLabel, monthLong, shortCount } from "@/lib/metrics";
import { ChartTip, useSpot } from "../chartParts";
import { useBreakpoint } from "../useBreakpoint";
import { textColor } from "../styles";

// ── One value a month ────────────────────────────────────────────────────────
// Every single-line chart on /communities and on a community's own page.
// Hand-built SVG, drawn like the homepage's charts: straight lines between
// months, a height that starts at zero, and event lines tagged with their date.
//
// `months` is an unbroken run. A null is a month with nothing to show, and
// leaves a gap; a month with a gap on both sides is drawn as a dot.

const RULE = "#2A2D3A";
const GRID = "#1C1F28";
const EVENT = "#C2974D";
const EVENT_TEXT = "#D4A862";
const BG = "#0F1117";

const LEFT = 38;
const RIGHT = 8;
const AXIS = 22;
const TAG = 12;

export type MonthEvent = { month: string; label: string };

type AxisLabel = { i: number; text: string; left: number; anchor: "start" | "middle" | "end" };

/**
 * Labels for the months under a chart: each January, as its year. A run with
 * fewer than two Januaries is labelled by its first and last month instead.
 * Whatever else fits without touching is added after that.
 */
export function axisLabels(months: string[], x: (i: number) => number): AxisLabel[] {
  const last = months.length - 1;
  const label = (i: number): AxisLabel & { right: number } => {
    const january = months[i].endsWith("-01");
    const text = january ? months[i].slice(0, 4) : monthLabel(months[i]);
    const w = text.length * 6;
    // The ends are held inside the plot; a year on the axis line is centred.
    const anchor = january ? "middle" : i === 0 ? "start" : i === last ? "end" : "middle";
    const left = x(i) - (anchor === "start" ? 0 : anchor === "end" ? w : w / 2);
    return { i, text, anchor, left, right: left + w };
  };
  const years = months.flatMap((m, i) => (m.endsWith("-01") ? [i] : []));
  const middle = last > 3 && last % 2 === 0 ? [last / 2] : [];
  const wanted = years.length > 1 ? [...years, 0] : [0, last, ...years, ...middle];
  const placed: (AxisLabel & { right: number })[] = [];
  for (const i of wanted) {
    if (placed.some((p) => p.i === i)) continue;
    const l = label(i);
    if (placed.every((p) => l.left > p.right + 10 || l.right < p.left - 10)) placed.push(l);
  }
  return placed.sort((a, b) => a.i - b.i);
}

const amount = (n: number, decimals: number) =>
  n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

export default function MonthChart({
  months,
  values,
  name,
  unit,
  decimals = 0,
  color = "#7C9CD0",
  height,
  filled = false,
  events = [],
  band,
}: {
  months: string[];
  values: (number | null)[];
  /** What is drawn, for the text alternative: "Posts a month in r/replika". */
  name: string;
  /** Follows the number in the readout: "posts". */
  unit: string;
  decimals?: number;
  color?: string;
  height: number;
  filled?: boolean;
  /** Oldest first. Written out under the chart. */
  events?: MonthEvent[];
  /** First and last month to shade. */
  band?: { from: string; to: string };
}) {
  const [ref, width] = useWidth();
  const { spot, handlers } = useSpot();
  const mobile = useBreakpoint().isMobileStrip === true;

  const n = months.length;
  const known = values.flatMap((v, i) => (v == null ? [] : [{ v, i }]));
  if (n < 2 || known.length === 0) return null;

  const peak = known.reduce((a, b) => (b.v > a.v ? b : a));
  const latest = known[known.length - 1];
  const description =
    `${name}, ${monthLong(months[known[0].i])} to ${monthLong(months[latest.i])}. ` +
    `Highest: ${amount(peak.v, decimals)} in ${monthLong(months[peak.i])}. ` +
    `Latest: ${amount(latest.v, decimals)} in ${monthLong(months[latest.i])}.`;

  const marked = events.filter((e) => months.includes(e.month));
  const top = marked.length ? 32 : 8;
  const base = height - AXIS;
  const plotW = Math.max(0, width - LEFT - RIGHT);
  const step = plotW / (n - 1);
  const ticks = axisTicks(peak.v);
  const ceiling = ticks[ticks.length - 1];
  const x = (i: number) => LEFT + i * step;
  const y = (v: number) => base - (v / ceiling) * (base - top);
  const at = (p: { v: number; i: number }) => `${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`;

  // Runs of months with a value, so a missing month breaks the line.
  const runs: { v: number; i: number }[][] = [];
  for (const p of known) {
    const run = runs[runs.length - 1];
    if (run && run[run.length - 1].i === p.i - 1) run.push(p);
    else runs.push([p]);
  }

  const from = band ? months.indexOf(band.from) : -1;
  const to = band ? months.indexOf(band.to) : -1;

  // Each tag is centred on its line, held inside the chart, and moved to the
  // upper row where it would touch the one before it.
  const tags: { text: string; x: number; mid: number; right: number; upper: boolean }[] = [];
  for (const e of marked) {
    const text = monthLabel(e.month);
    const ex = Math.round(x(months.indexOf(e.month))) + 0.5;
    const half = text.length * TAG * 0.29;
    const mid = Math.min(Math.max(ex, half), width - half);
    const prev = tags[tags.length - 1];
    const upper = !!prev && !prev.upper && mid - half < prev.right + 6;
    // The lower of two crowded tags steps left of the taller line beside it.
    if (upper && prev.right > ex - 4) prev.mid -= prev.right - (ex - 4);
    tags.push({ text, x: ex, mid, right: mid + half, upper });
  }

  const pick = (clientX: number, _y: number, el: Element) => {
    if (step <= 0) return null;
    const i = Math.round((clientX - el.getBoundingClientRect().left - LEFT) / step);
    const near = Math.min(n - 1, Math.max(0, i));
    return values[near] == null ? null : { i: near, row: 0 };
  };
  const read = spot && values[spot.i] != null ? { v: values[spot.i] as number, i: spot.i } : null;

  return (
    <>
      <div
        ref={ref}
        role="img"
        aria-label={description}
        data-chart
        style={{ position: "relative", height, WebkitTapHighlightColor: "transparent" }}
        {...handlers(pick)}
      >
        {width > 0 && (
          <svg width={width} height={height} aria-hidden style={{ display: "block", overflow: "visible" }}>
            {from >= 0 && to >= 0 && (
              <rect
                x={Math.max(LEFT, x(from) - step / 2)}
                width={Math.min(LEFT + plotW, x(to) + step / 2) - Math.max(LEFT, x(from) - step / 2)}
                y={top}
                height={base - top}
                fill="#94A3B8"
                fillOpacity={0.16}
              />
            )}
            {ticks.map((v) => (
              <g key={v}>
                <line
                  x1={LEFT}
                  x2={LEFT + plotW}
                  y1={Math.round(y(v)) + 0.5}
                  y2={Math.round(y(v)) + 0.5}
                  stroke={v === 0 ? RULE : GRID}
                />
                <text x={LEFT - 8} y={y(v)} textAnchor="end" dominantBaseline="central" fontSize={11} fill={textColor.caption}>
                  {shortCount(v)}
                </text>
              </g>
            ))}
            {tags.map((t) => (
              <g key={t.x}>
                <line x1={t.x} x2={t.x} y1={top} y2={base} stroke={EVENT} strokeOpacity={0.6} strokeDasharray="4 3" />
                <line x1={t.x} x2={t.x} y1={t.upper ? 14 : 28} y2={top} stroke={EVENT} strokeOpacity={0.6} />
                <text x={t.mid} y={t.upper ? 6 : 20} textAnchor="middle" dominantBaseline="central" fontSize={TAG} fill={EVENT_TEXT}>
                  {t.text}
                </text>
              </g>
            ))}
            {runs.map((run) =>
              run.length === 1 ? (
                <circle key={run[0].i} cx={x(run[0].i)} cy={y(run[0].v)} r={1.75} fill={color} />
              ) : (
                <g key={run[0].i}>
                  {filled && (
                    <path
                      d={`M${x(run[0].i).toFixed(1)},${base} L${run.map(at).join(" L")} L${x(run[run.length - 1].i).toFixed(1)},${base} Z`}
                      fill={color}
                      fillOpacity={0.22}
                    />
                  )}
                  <polyline
                    points={run.map(at).join(" ")}
                    fill="none"
                    stroke={color}
                    strokeWidth={filled ? 2 : 1.5}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                </g>
              ),
            )}
            <circle cx={x(latest.i)} cy={y(latest.v)} r={filled ? 3.5 : 2.5} fill={color} stroke={BG} strokeWidth={1} />
            {read && (
              <>
                <line x1={x(read.i)} x2={x(read.i)} y1={top} y2={base} stroke="#64748B" />
                <circle cx={x(read.i)} cy={y(read.v)} r={4} fill={color} stroke={BG} strokeWidth={2} />
              </>
            )}
            {axisLabels(months, x).map((l) => (
              <text key={l.i} x={x(l.i)} y={height - 6} textAnchor={l.anchor} fontSize={11} fill={textColor.caption}>
                {l.text}
              </text>
            ))}
          </svg>
        )}
        {read && width > 0 && (
          <ChartTip x={x(read.i)} width={width} top={top + 4} fontSize={mobile ? 14 : 13}>
            <span style={{ color: textColor.lead }}>{monthLabel(months[read.i])}: </span>
            <span style={{ color: textColor.heading, fontWeight: 600 }}>{amount(read.v, decimals)}</span>
            <span style={{ color: textColor.lead }}> {unit}</span>
          </ChartTip>
        )}
      </div>
      {marked.length > 0 && (
        <ol
          aria-label="Events marked on the chart"
          className="flex flex-col md:flex-row md:flex-wrap gap-x-6 gap-y-1.5 mt-3 text-[14px] md:text-[13px]"
          style={{ color: textColor.body, lineHeight: 1.45 }}
        >
          {marked.map((e) => (
            <li key={e.month} className="flex gap-2">
              <span className="shrink-0 w-[4.6em] md:w-auto" style={{ color: EVENT_TEXT }}>
                {monthLabel(e.month)}
              </span>
              <span>{e.label}</span>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
