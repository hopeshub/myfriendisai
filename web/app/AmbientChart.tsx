"use client";

import { useState } from "react";
import { useWidth } from "@/lib/useWidth";
import { axisTicks, monthLabel, monthLong, shortCount } from "@/lib/metrics";
import type { AmbientTopPoint, AmbientStackPoint } from "./themeData";
import { ChartTip, useSpot } from "./chartParts";
import MonthChart, { axisLabels } from "./communities/MonthChart";
import { measure, textColor } from "./styles";
import { useBreakpoint } from "./useBreakpoint";

// ── Communities that argue about AI: posts a month ───────────────────────────
// Two charts, each on its own scale. Top: r/aiwars, which hosts both sides.
// Bottom: the seven largest one-sided communities, stacked, r/antiAI at the
// base because it is the largest. Choosing one in the key redraws it alone
// from zero: highlighted where it sat in the stack, r/AIDangers ran along the
// top of the others from 2023, two years before it existed.
// Colours identify a community; they never encode which side it takes. The
// bands carry no names, because the key does and names did not fit in them.

type StackKey = keyof Omit<AmbientStackPoint, "month">;
const BANDS: { key: StackKey; color: string }[] = [
  { key: "antiAI", color: "#C99B5A" }, // tan
  { key: "Ai_art_is_not_art", color: "#56A9C9" }, // sky blue
  { key: "ArtistHate", color: "#CC7E72" }, // coral
  { key: "DefendingAIArt", color: "#7BA98D" }, // sage
  { key: "BetterOffline", color: "#C77FA3" }, // pink
  { key: "FuckAI", color: "#8E8FE0" }, // periwinkle
  { key: "AIDangers", color: "#D9CF7A" }, // pale yellow
];

const RULE = "#2A2D3A";
const GRID = "#1C1F28";
const BG = "#0F1117";

const HEIGHT = 240;
const TOP = 8;
const LEFT = 38; // as in MonthChart, so the two charts' months line up
const RIGHT = 8;
const AXIS = 22;

const count = (n: number) => n.toLocaleString("en-US");
const total = (p: AmbientStackPoint) => BANDS.reduce((sum, b) => sum + p[b.key], 0);

function Swatch({ color }: { color: string }) {
  return (
    <span
      aria-hidden
      style={{ display: "inline-block", width: 9, height: 9, borderRadius: 2, flexShrink: 0, backgroundColor: color }}
    />
  );
}

function StackChart({ stack }: { stack: AmbientStackPoint[] }) {
  const [ref, width] = useWidth();
  const { spot, handlers } = useSpot();
  const mobile = useBreakpoint().isMobileStrip === true;

  const n = stack.length;
  const plotW = Math.max(0, width - LEFT - RIGHT);
  const step = plotW / (n - 1);
  const base = HEIGHT - AXIS;
  const totals = stack.map(total);
  const ticks = axisTicks(Math.max(...totals));
  const x = (i: number) => LEFT + i * step;
  const y = (v: number) => base - (v / ticks[ticks.length - 1]) * (base - TOP);

  // The running total under each band, month by month.
  const floors: number[][] = [stack.map(() => 0)];
  for (const b of BANDS) {
    const below = floors[floors.length - 1];
    floors.push(stack.map((p, i) => below[i] + p[b.key]));
  }
  const edge = (values: number[]) => values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);

  const pick = (clientX: number, _y: number, el: Element) => {
    if (step <= 0) return null;
    const i = Math.round((clientX - el.getBoundingClientRect().left - LEFT) / step);
    return { i: Math.min(n - 1, Math.max(0, i)), row: 0 };
  };
  const at = spot ? stack[spot.i] : null;

  const busiest = totals.indexOf(Math.max(...totals));
  const last = stack[n - 1];
  const description =
    `Posts a month in the seven largest communities that take a side on AI, stacked, ` +
    `${monthLong(stack[0].month)} to ${monthLong(last.month)}. ` +
    `Highest: ${count(totals[busiest])} in ${monthLong(stack[busiest].month)}. ` +
    `Latest: ${count(totals[n - 1])} in ${monthLong(last.month)}, ` +
    `made up of ${BANDS.map((b) => `r/${b.key} ${count(last[b.key])}`).join(", ")}.`;

  return (
    <div
      ref={ref}
      role="img"
      aria-label={description}
      data-chart
      style={{ position: "relative", height: HEIGHT, WebkitTapHighlightColor: "transparent" }}
      {...handlers(pick)}
    >
      {width > 0 && (
        <svg width={width} height={HEIGHT} aria-hidden style={{ display: "block", overflow: "visible" }}>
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
          {/* Drawn from the top band down, each reaching the axis, so every
              band's dark edge shows and keeps neighbours apart. */}
          {BANDS.map((b, k) => ({ ...b, upper: floors[k + 1], lower: floors[k] }))
            .reverse()
            .map((b) => {
              const from = Math.max(0, stack.findIndex((p) => p[b.key] > 0) - 1);
              const upper = edge(b.upper).slice(from);
              return (
                <g key={b.key}>
                  <path
                    d={`M${upper.join(" L")} L${edge(b.lower).slice(from).reverse().join(" L")} Z`}
                    fill={b.color}
                    fillOpacity={0.85}
                  />
                  <polyline points={upper.join(" ")} fill="none" stroke={BG} strokeWidth={1} strokeLinejoin="round" />
                </g>
              );
            })}
          {spot && <line x1={x(spot.i)} x2={x(spot.i)} y1={TOP} y2={base} stroke="#F1F4F8" strokeOpacity={0.6} />}
          {axisLabels(stack.map((p) => p.month), x).map((l) => (
            <text key={l.i} x={x(l.i)} y={HEIGHT - 6} textAnchor={l.anchor} fontSize={11} fill={textColor.caption}>
              {l.text}
            </text>
          ))}
        </svg>
      )}
      {spot && at && width > 0 && (
        <ChartTip x={x(spot.i)} width={width} top={0} fontSize={mobile ? 14 : 12}>
          <div style={{ color: textColor.lead }}>{monthLabel(at.month)}, posts</div>
          {[...BANDS].reverse().map((b) => (
            <div key={b.key} className="flex items-center gap-1.5" style={{ color: textColor.body }}>
              <Swatch color={b.color} />
              r/{b.key}
              <span className="ml-auto pl-3 tabular-nums" style={{ color: textColor.heading, fontWeight: 600 }}>
                {count(at[b.key])}
              </span>
            </div>
          ))}
          <div
            className="flex justify-between"
            style={{ borderTop: `1px solid ${RULE}`, marginTop: 3, paddingTop: 3, color: textColor.lead }}
          >
            All seven <span className="tabular-nums">{count(total(at))}</span>
          </div>
        </ChartTip>
      )}
    </div>
  );
}

const title = "text-[14px] font-semibold text-[#F1F4F8]";
const caption = "text-[14px] md:text-[13px] mt-0.5 mb-3";
const captionStyle = { color: textColor.caption, lineHeight: 1.5, maxWidth: measure };

export default function AmbientChart({
  top,
  stack,
}: {
  top: AmbientTopPoint[];
  stack: AmbientStackPoint[];
}) {
  const [selected, setSelected] = useState<StackKey | null>(null);
  if (stack.length < 2 || top.length < 2) return null;

  const months = stack.map((p) => p.month);
  const alone = selected && BANDS.find((b) => b.key === selected);
  // Blank before the community's first post, so its line starts where it does.
  const start = selected ? stack.findIndex((p) => p[selected] > 0) : 0;

  return (
    <div>
      <h3 className={title}>r/aiwars, where both sides argue</h3>
      <p className={caption} style={captionStyle}>Posts a month</p>
      <MonthChart
        months={top.map((p) => p.month)}
        values={top.map((p) => p.aiwars)}
        name="Posts a month in r/aiwars"
        unit="posts"
        color="#6E9BC4"
        height={200}
        filled
      />

      <h3 className={`${title} mt-9`}>
        {alone ? `r/${alone.key} on its own` : "The seven largest that take a side"}
      </h3>
      {/* As tall as its longer text, so the key doesn't move when one is chosen. */}
      <p className={`${caption} min-h-[63px] sm:min-h-[42px] md:min-h-[39px]`} style={captionStyle}>
        {alone
          ? "Posts a month, on a scale of its own."
          : "Posts a month, stacked. r/DefendingAIArt is for AI; the other six are against it. Choose a name to see that community alone."}
      </p>
      {alone ? (
        <MonthChart
          key={alone.key}
          months={months}
          values={stack.map((p, i) => (i < start ? null : p[alone.key]))}
          name={`Posts a month in r/${alone.key}`}
          unit="posts"
          color={alone.color}
          height={HEIGHT}
          filled
        />
      ) : (
        <StackChart stack={stack} />
      )}

      <div role="group" aria-label="Show one community" className="flex flex-wrap items-center gap-x-4 md:gap-y-1 mt-3">
        {BANDS.map((b) => (
          <button
            key={b.key}
            type="button"
            onClick={() => setSelected((s) => (s === b.key ? null : b.key))}
            aria-pressed={selected === b.key}
            className="inline-flex items-center gap-1.5 min-h-11 md:min-h-6 text-[14px] md:text-[13px] hover:text-[#F8FAFC] transition-colors"
            style={{
              color: selected === b.key ? textColor.title : textColor.lead,
              fontWeight: selected === b.key ? 600 : 400,
              opacity: selected && selected !== b.key ? 0.6 : 1,
            }}
          >
            <Swatch color={b.color} />
            r/{b.key}
          </button>
        ))}
        {selected && (
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="inline-flex items-center min-h-11 md:min-h-6 text-[14px] md:text-[13px] underline underline-offset-2 text-[#C8D0DC] hover:text-[#F8FAFC]"
          >
            Show all seven
          </button>
        )}
      </div>

      <p className="text-[14px] md:text-[13px] mt-3" style={{ ...captionStyle, lineHeight: 1.6 }}>
        r/FuckAI drops to nothing in November 2026 because every post there
        that month was recorded as removed, not because people stopped posting.
        Not shown: r/trueantiAI, which has grown fast and by November 2026 had
        passed three of these seven, and the much smaller r/ProAI and
        r/cogsuckers.
      </p>
    </div>
  );
}
