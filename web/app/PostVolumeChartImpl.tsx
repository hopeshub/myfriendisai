"use client";

import { useMemo, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  LabelList,
} from "recharts";
import MeasuredChart from "@/app/MeasuredChart";
import type { CaiPoint, CompositionPoint } from "./themeData";
import { fontSize, measure } from "./styles";
import { axisTicks, shortCount } from "@/lib/metrics";
import { useBreakpoint } from "./useBreakpoint";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

// ── Post-volume charts ───────────────────────────────────────────────────────
// Two charts, shown in different sections of the homepage. CharacterAIVolume:
// r/CharacterAI alone, because it wrote over half of all posts for three years
// and would flatten everything else on a shared scale. OthersVolume: every
// other counted community, stacked, each band labelled at its widest month and
// clickable to isolate.

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function fmtMonth(m: string): string {
  const [y, mo] = m.split("-");
  return `${MONTH_NAMES[parseInt(mo, 10) - 1]} ${y}`;
}

// Stacked bands, declared bottom → top. r/replika sits at the bottom so its
// collapse reads against a clean baseline; "Other" is the catch-all on top.
type BandKey = keyof Omit<CompositionPoint, "month">;
type Band = { key: BandKey; label: string; color: string };
const BANDS: Band[] = [
  { key: "replika", label: "r/replika", color: "#C99B5A" },
  { key: "nomi", label: "r/NomiAI", color: "#7BA98D" },
  { key: "kindroid", label: "r/KindroidAI", color: "#A98FC4" },
  { key: "chai", label: "r/ChaiApp", color: "#6E9BC4" },
  { key: "chatgptcomplaints", label: "r/ChatGPTcomplaints", color: "#CC7E72" },
  { key: "myboyfriendisai", label: "r/MyBoyfriendIsAI", color: "#C77FA3" },
  { key: "other", label: "Other communities", color: "#525A6B" },
];
const BAND_LABEL: Record<string, string> = Object.fromEntries(
  BANDS.map((b) => [b.key, b.label]),
);

// Three things worth finding on r/CharacterAI's chart. What each one was is in
// the caption below the chart.
const CAI_EVENTS = [
  { month: "2024-06", n: 1 },
  { month: "2025-10", n: 2 },
  { month: "2026-10", n: 3 },
];

/** The first month of each calendar year — used for sparse x-axis ticks. */
function yearTicks(months: string[]): string[] {
  const seen = new Set<string>();
  const ticks: string[] = [];
  for (const m of months) {
    const y = m.slice(0, 4);
    if (!seen.has(y)) {
      seen.add(y);
      ticks.push(m);
    }
  }
  return ticks;
}

const tooltipBox: React.CSSProperties = {
  backgroundColor: "#0F1117",
  border: "1px solid #2A2D3A",
  borderRadius: 6,
  padding: "6px 9px",
  fontSize: 11,
};

export function CharacterAIVolume({ characterai }: { characterai: CaiPoint[] }) {
  const animate = !usePrefersReducedMotion();
  const mobile = useBreakpoint().isMobileStrip === true;
  const fs = (desktop: number) => (mobile ? fontSize.base : desktop);
  const ticks = useMemo(
    () => yearTicks(characterai.map((d) => d.month)),
    [characterai],
  );
  const yTicks = axisTicks(Math.max(0, ...characterai.map((d) => d.value)));

  const axisProps = {
    stroke: "#2A2D3A",
    tick: { fill: "#7E8B9E", fontSize: 11 },
    tickLine: false,
  };

  return (
    <div>
      <div style={{ fontSize: 14, fontWeight: 600, color: "#F1F4F8" }}>
        Monthly posts in r/CharacterAI
      </div>
      <MeasuredChart
        style={{ height: 180, marginTop: 6 }}
        role="img"
        ariaLabel="Monthly posts in r/CharacterAI from 2023: rising to nearly 34,000 in June 2024, then falling to a few thousand a month by late 2026."
      >
        {({ width, height }) => (
          <AreaChart
            width={width}
            height={height}
            data={characterai}
            margin={{ top: 14, right: 8, bottom: 2, left: 0 }}
            accessibilityLayer={false}
          >
            <defs>
              <linearGradient id="pv-cai" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#566173" stopOpacity={0.45} />
                <stop offset="100%" stopColor="#566173" stopOpacity={0.04} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#2A2D3A" vertical={false} />
            <XAxis
              dataKey="month"
              ticks={ticks}
              interval={0}
              tickFormatter={(m: string) => m.slice(0, 4)}
              axisLine={{ stroke: "#2A2D3A" }}
              {...axisProps}
            />
            <YAxis
              width={40}
              stroke="transparent"
              tick={{ fill: "#7E8B9E", fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={shortCount}
              ticks={yTicks}
              domain={[0, yTicks[yTicks.length - 1]]}
            />
            <Tooltip
              cursor={{ stroke: "#475569", strokeWidth: 1 }}
              animationDuration={140}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length || payload[0].value == null) {
                  return null;
                }
                return (
                  <div style={{ ...tooltipBox, fontSize: fs(11), whiteSpace: "nowrap" }}>
                    <span style={{ color: "#9AA7B8" }}>
                      {fmtMonth(label as string)}
                    </span>
                    <span style={{ color: "#9AA7B8" }}>{"  ·  "}</span>
                    <span style={{ color: "#F1F4F8", fontWeight: 600 }}>
                      {(payload[0].value as number).toLocaleString()}
                    </span>
                    <span style={{ color: "#9AA7B8" }}> posts</span>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke="#566173"
              strokeWidth={2}
              fill="url(#pv-cai)"
              isAnimationActive={animate}
              animationDuration={700}
              animationEasing="ease-out"
            />
            {/* Numbered platform-event markers — keyed below the panel. */}
            {CAI_EVENTS.map((e) => (
              <ReferenceLine
                key={e.month}
                x={e.month}
                stroke="#C2974D"
                strokeOpacity={0.5}
                strokeDasharray="4 3"
                strokeWidth={1}
                label={{
                  value: String(e.n),
                  position: "top",
                  fill: "#D4A862",
                  fontSize: fs(11),
                  fontWeight: 700,
                }}
              />
            ))}
          </AreaChart>
        )}
      </MeasuredChart>
      <ol
        style={{
          fontSize: fs(13),
          color: "#9AA7B8",
          margin: "8px 0 0",
          padding: 0,
          listStyleType: "none",
          lineHeight: 1.6,
          maxWidth: measure,
        }}
      >
        <li>
          <span style={{ color: "#D4A862", fontWeight: 600 }}>1</span> Outages,
          June 9 to 11, 2024: four in ten of that month&rsquo;s posts.
        </li>
        <li>
          <span style={{ color: "#D4A862", fontWeight: 600 }}>2</span> The
          company says under-18s will lose open-ended chat, October 2025.
        </li>
        <li>
          <span style={{ color: "#D4A862", fontWeight: 600 }}>3</span> The
          company files for bankruptcy, October 2026. The app kept running.
        </li>
      </ol>
    </div>
  );
}

export function OthersVolume({ composition }: { composition: CompositionPoint[] }) {
  // Static chart — animates once on mount only.
  const reducedMotion = usePrefersReducedMotion();
  const animate = !reducedMotion;

  // ≤768px: lift every non-axis label to the 14px mobile font floor and give
  // the legend buttons 44px touch targets. Desktop sizes are unchanged.
  const mobile = useBreakpoint().isMobileStrip === true;
  const fs = (desktop: number) => (mobile ? fontSize.base : desktop);

  // Click a band (or its legend entry) to isolate it; click again to clear.
  const [selected, setSelected] = useState<BandKey | null>(null);
  const toggle = (k: BandKey) => setSelected((s) => (s === k ? null : k));

  const ticks = useMemo(
    () => yearTicks(composition.map((d) => d.month)),
    [composition],
  );
  const yTicks = axisTicks(
    Math.max(0, ...composition.map((p) => BANDS.reduce((s, b) => s + p[b.key], 0))),
  );

  // The month index where each band is thickest — where its direct label sits.
  const widest = useMemo(() => {
    const w: Record<string, number> = {};
    for (const b of BANDS) {
      let bestIdx = 0;
      let bestVal = -1;
      composition.forEach((p, i) => {
        const v = p[b.key];
        if (v > bestVal) {
          bestVal = v;
          bestIdx = i;
        }
      });
      w[b.key] = bestIdx;
    }
    return w;
  }, [composition]);

  if (composition.length === 0) {
    return (
      <div
        style={{ height: 300 }}
        className="flex items-center justify-center text-sm text-[#7E8B9E]"
      >
        No post-volume data yet.
      </div>
    );
  }

  const axisProps = {
    stroke: "#2A2D3A",
    tick: { fill: "#7E8B9E", fontSize: 11 },
    tickLine: false,
  };

  // Direct in-band label: rendered once, at the band's widest month, by
  // Recharts' per-point label callback.
  const bandLabel =
    (b: Band, dimmed: boolean) =>
    // eslint-disable-next-line react/display-name -- a Recharts <LabelList content> render callback, not a component
    (props: {
      x?: number | string;
      y?: number | string;
      index?: number;
      value?: number | string;
    }) => {
      if (props.index !== widest[b.key] || Number(props.value ?? 0) <= 0) {
        return <g />;
      }
      return (
        <text
          x={props.x ?? 0}
          y={Number(props.y ?? 0) + 12}
          textAnchor="middle"
          fontSize={fs(10)}
          fontWeight={700}
          fill="#F8FAFC"
          stroke="#0F1117"
          strokeWidth={3}
          paintOrder="stroke"
          opacity={dimmed ? 0.15 : 0.95}
          style={{ pointerEvents: "none" }}
        >
          {b.label}
        </text>
      );
    };

  return (
    <div>
      <div style={{ fontSize: 14, fontWeight: 600, color: "#F1F4F8" }}>
        Every community except r/CharacterAI
      </div>
      <div style={{ fontSize: fs(13), color: "#7E8B9E", marginBottom: 6 }}>
        Monthly posts. Choose a community to pick it out.
      </div>
      <MeasuredChart
        style={{ height: 272 }}
        role="img"
        ariaLabel="Monthly posts in every counted community except r/CharacterAI, stacked. r/replika is nearly all of it in early 2023; by 2024 r/NomiAI and r/KindroidAI are larger, and from November 2025 r/ChatGPTcomplaints is usually the largest."
      >
        {({ width, height }) => (
          <AreaChart
            width={width}
            height={height}
            data={composition}
            margin={{ top: 6, right: 8, bottom: 2, left: 0 }}
            accessibilityLayer={false}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#2A2D3A" vertical={false} />
            <XAxis
              dataKey="month"
              ticks={ticks}
              interval={0}
              tickFormatter={(m: string) => m.slice(0, 4)}
              axisLine={{ stroke: "#2A2D3A" }}
              {...axisProps}
            />
            <YAxis
              width={40}
              stroke="transparent"
              tick={{ fill: "#7E8B9E", fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={shortCount}
              ticks={yTicks}
              domain={[0, yTicks[yTicks.length - 1]]}
            />
            <Tooltip
              cursor={{ stroke: "#475569", strokeWidth: 1 }}
              animationDuration={140}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                const total = payload.reduce(
                  (s, p) => s + ((p.value as number) ?? 0),
                  0,
                );
                return (
                  <div style={{ ...tooltipBox, fontSize: fs(11) }}>
                    <div style={{ color: "#9AA7B8", marginBottom: 4 }}>
                      {fmtMonth(label as string)}
                    </div>
                    {[...payload].reverse().map((p) => {
                      const isSel = p.dataKey === selected;
                      return (
                        <div
                          key={p.dataKey as string}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            gap: 14,
                            color: isSel ? "#F1F4F8" : "#C8D0DC",
                            fontWeight: isSel ? 600 : 400,
                            opacity: selected !== null && !isSel ? 0.5 : 1,
                            lineHeight: 1.5,
                          }}
                        >
                          <span>
                            <span
                              style={{
                                display: "inline-block",
                                width: 8,
                                height: 8,
                                borderRadius: 2,
                                backgroundColor: p.color,
                                marginRight: 5,
                              }}
                            />
                            {BAND_LABEL[p.dataKey as string] ?? p.dataKey}
                          </span>
                          <span style={{ fontWeight: 600 }}>
                            {((p.value as number) ?? 0).toLocaleString()}
                          </span>
                        </div>
                      );
                    })}
                    <div
                      style={{
                        borderTop: "1px solid #2A2D3A",
                        marginTop: 4,
                        paddingTop: 4,
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 14,
                        color: "#9AA7B8",
                      }}
                    >
                      <span>Total</span>
                      <span>{total.toLocaleString()}</span>
                    </div>
                  </div>
                );
              }}
            />
            {BANDS.map((b) => {
              const dimmed = selected !== null && selected !== b.key;
              return (
                <Area
                  key={b.key}
                  type="monotone"
                  dataKey={b.key}
                  stackId="composition"
                  stroke={b.color}
                  strokeWidth={selected === b.key ? 1.75 : 1}
                  strokeOpacity={dimmed ? 0.3 : 1}
                  fill={b.color}
                  fillOpacity={dimmed ? 0.08 : 0.82}
                  activeDot={false}
                  onClick={() => toggle(b.key)}
                  cursor="pointer"
                  isAnimationActive={animate}
                  animationDuration={700}
                  animationEasing="ease-out"
                >
                  {b.key !== "other" && width >= 500 && (
                    <LabelList
                      dataKey={b.key}
                      content={
                        bandLabel(b, dimmed) as React.ComponentProps<
                          typeof LabelList
                        >["content"]
                      }
                    />
                  )}
                </Area>
              );
            })}
          </AreaChart>
        )}
      </MeasuredChart>

      {/* Legend — click an entry (or a band) to isolate that community */}
      <div
        style={{
          marginTop: 10,
          display: "flex",
          flexWrap: "wrap",
          gap: "2px 8px",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        {BANDS.map((b) => {
          const dimmed = selected !== null && selected !== b.key;
          return (
            <button
              key={b.key}
              type="button"
              onClick={() => toggle(b.key)}
              aria-pressed={selected === b.key}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                fontSize: fs(11),
                minHeight: mobile ? 44 : undefined,
                color: "#9AA7B8",
                background: "none",
                border: "none",
                padding: "3px 4px",
                cursor: "pointer",
                opacity: dimmed ? 0.4 : 1,
                fontWeight: selected === b.key ? 600 : 400,
              }}
            >
              <span
                aria-hidden
                style={{
                  display: "inline-block",
                  width: 9,
                  height: 9,
                  borderRadius: 2,
                  backgroundColor: b.color,
                }}
              />
              {b.label}
            </button>
          );
        })}
      </div>
      {selected !== null && (
        <div
          style={{
            marginTop: 2,
            textAlign: "center",
            fontSize: fs(11),
            color: "#7E8B9E",
          }}
        >
          Showing {BAND_LABEL[selected]} &mdash;{" "}
          <button
            type="button"
            onClick={() => setSelected(null)}
            style={{
              background: "none",
              border: "none",
              color: "#9AA7B8",
              textDecoration: "underline",
              cursor: "pointer",
              fontSize: fs(11),
              padding: 0,
              ...(mobile && {
                display: "inline-flex",
                alignItems: "center",
                minHeight: 44,
              }),
            }}
          >
            show all
          </button>
        </div>
      )}

    </div>
  );
}
