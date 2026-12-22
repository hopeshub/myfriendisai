"use client";

import { useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from "recharts";
import MeasuredChart from "@/app/MeasuredChart";
import type { RecoveryVolumePoint } from "./themeData";
import { RECOVERY_COMMUNITIES, RECOVERY_EVENTS } from "./recoveryData";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

// Stacked monthly posts in the two communities for quitting, with two marked
// months. What they mark is written out in RecoverySection's caption.

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function fmtMonth(m: string): string {
  const [y, mo] = m.split("-");
  return `${MONTH_NAMES[parseInt(mo, 10) - 1]} ${y}`;
}

function Swatch({ color }: { color: string }) {
  return (
    <span
      aria-hidden
      style={{
        display: "inline-block",
        width: 9,
        height: 9,
        borderRadius: 2,
        backgroundColor: color,
        marginRight: 5,
        verticalAlign: "middle",
      }}
    />
  );
}

export default function RecoveryChart({
  data,
}: {
  data: RecoveryVolumePoint[];
}) {
  const reducedMotion = usePrefersReducedMotion();

  const yearTicks = useMemo(() => {
    const seen = new Set<string>();
    const ticks: string[] = [];
    for (const d of data) {
      const y = d.month.slice(0, 4);
      if (!seen.has(y)) {
        seen.add(y);
        ticks.push(d.month);
      }
    }
    // Drop a leading partial-year tick — if the data ever starts mid-year,
    // the first tick would otherwise label that year most of the way along.
    if (ticks.length && !ticks[0].endsWith("-01")) ticks.shift();
    return ticks;
  }, [data]);

  if (data.length === 0) {
    return (
      <div
        style={{ height: 220 }}
        className="flex items-center justify-center text-sm text-[#7E8B9E]"
      >
        No recovery-community data yet.
      </div>
    );
  }

  // Tooltip lists communities top-band-first, matching the visual stack order.
  const tooltipOrder = [...RECOVERY_COMMUNITIES].reverse();

  return (
    <div>
      <div
        className="flex flex-wrap gap-x-4 gap-y-1 text-[14px] md:text-[12px]"
        style={{ color: "#C8D0DC", marginBottom: 8 }}
      >
        {RECOVERY_COMMUNITIES.map((rc) => (
          <span key={rc.sub}>
            <Swatch color={rc.color} />
            {rc.label}
          </span>
        ))}
      </div>

      <MeasuredChart
        style={{ height: 240 }}
        role="img"
        ariaLabel="Monthly posts in r/ChatbotAddiction and r/Character_AI_Recovery, stacked: almost none until autumn 2024, then rising to between 340 and 490 a month in 2026."
      >
        {({ width, height }) => (
          <AreaChart
            width={width}
            height={height}
            data={data}
            margin={{ top: 24, right: 8, bottom: 2, left: 0 }}
            accessibilityLayer={false}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#2A2D3A"
              vertical={false}
            />
            <XAxis
              dataKey="month"
              ticks={yearTicks}
              interval={0}
              tickFormatter={(m: string) => m.slice(0, 4)}
              stroke="#2A2D3A"
              tick={{ fill: "#7E8B9E", fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: "#2A2D3A" }}
            />
            <YAxis
              width={36}
              stroke="transparent"
              tick={{ fill: "#7E8B9E", fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
            />
            <Tooltip
              animationDuration={140}
              animationEasing="ease-out"
              cursor={{ stroke: "#475569", strokeWidth: 1 }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                const total = payload.reduce(
                  (s, p) => s + ((p.value as number) ?? 0),
                  0,
                );
                if (total === 0) return null;
                return (
                  <div
                    style={{
                      backgroundColor: "#0F1117",
                      border: "1px solid #2A2D3A",
                      borderRadius: 6,
                      padding: "6px 9px",
                      fontSize: 11,
                      lineHeight: 1.6,
                    }}
                  >
                    <div style={{ color: "#94A3B8", marginBottom: 2 }}>
                      {fmtMonth(label as string)}
                    </div>
                    {tooltipOrder.map((rc) => {
                      const v =
                        (payload.find((p) => p.dataKey === rc.sub)
                          ?.value as number) ?? 0;
                      return (
                        <div key={rc.sub} style={{ color: "#CBD5E1" }}>
                          <Swatch color={rc.color} />
                          {rc.label}&nbsp;&nbsp;
                          <span style={{ color: "#F8FAFC", fontWeight: 600 }}>
                            {v.toLocaleString()}
                          </span>
                        </div>
                      );
                    })}
                    <div style={{ color: "#7E8B9E", marginTop: 2 }}>
                      total {total.toLocaleString()} posts
                    </div>
                  </div>
                );
              }}
            />
            {RECOVERY_COMMUNITIES.map((rc) => (
              <Area
                key={rc.sub}
                type="monotone"
                dataKey={rc.sub}
                stackId="recovery"
                stroke={rc.color}
                strokeWidth={1.5}
                fill={rc.color}
                fillOpacity={0.45}
                dot={false}
                activeDot={false}
                isAnimationActive={!reducedMotion}
                animationDuration={700}
                animationEasing="ease-out"
              />
            ))}
            {RECOVERY_EVENTS.map((ev, i) => (
              <ReferenceLine
                key={ev}
                x={ev}
                stroke="#C2974D"
                strokeOpacity={0.55}
                strokeDasharray="4 3"
                strokeWidth={1}
                label={{
                  value: String(i + 1),
                  position: "top",
                  fill: "#D4A862",
                  fontSize: 11,
                  fontWeight: 700,
                }}
              />
            ))}
          </AreaChart>
        )}
      </MeasuredChart>
    </div>
  );
}
