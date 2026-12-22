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
import { axisTicks, fromFirstActiveMonth, shortCount } from "@/lib/metrics";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

// ── Community activity chart ─────────────────────────────────────────────────
// The full-size version of the Communities-table sparkline: one community's
// monthly post volume, Jan 2023 to the last complete month. It is counted
// from the posts themselves; the metric charts below it are monthly means of
// the daily snapshots, a separate series with its own start date.
//
// Months before the community's first post are drawn as gaps rather than as
// zeros, so the line starts where the community does.

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function fmtMonth(m: string): string {
  const [y, mo] = m.split("-");
  return `${MONTH_NAMES[parseInt(mo, 10) - 1]} ${y}`;
}

export default function CommunityActivityChart({
  months,
  values,
  events,
}: {
  months: string[];
  values: number[];
  /** This community's own events, oldest first; numbered on the chart. */
  events: { month: string; label: string }[];
}) {
  // No time-range toggle on this chart — it animates once on mount only.
  const reducedMotion = usePrefersReducedMotion();

  const { rows, yearTicks } = useMemo(() => {
    const active = fromFirstActiveMonth(values ?? []);
    const rows = months.map((m, i) => ({
      month: m,
      value: active[i] ?? null,
    }));
    const seen = new Set<string>();
    const yearTicks: string[] = [];
    for (const m of months) {
      const y = m.slice(0, 4);
      if (!seen.has(y)) {
        seen.add(y);
        yearTicks.push(m);
      }
    }
    return { rows, yearTicks };
  }, [months, values]);

  if (rows.length === 0 || values.every((v) => !v)) {
    return (
      <div
        style={{ height: 200 }}
        className="flex items-center justify-center text-sm text-[#7E8B9E]"
      >
        No monthly post data for this community yet.
      </div>
    );
  }

  const yTicks = axisTicks(Math.max(0, ...values));
  const marked = events.filter((e) => months.includes(e.month));

  return (
    <>
    <MeasuredChart
      style={{ height: 220 }}
      role="img"
      ariaLabel="Chart: this community's monthly post volume from 2023 to the latest complete month."
    >
      {({ width, height }) => (
        <AreaChart
          width={width}
          height={height}
          data={rows}
          margin={{ top: marked.length ? 20 : 8, right: 8, bottom: 2, left: 0 }}
          accessibilityLayer={false}
        >
          <defs>
            <linearGradient id="community-activity" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7C9CD0" stopOpacity={0.5} />
              <stop offset="100%" stopColor="#7C9CD0" stopOpacity={0.04} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#2A2D3A" vertical={false} />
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
            width={44}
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
            animationEasing="ease-out"
            content={({ active, payload, label }) => {
              if (!active || !payload?.length || payload[0].value == null) {
                return null;
              }
              return (
                <div
                  style={{
                    backgroundColor: "#0F1117",
                    border: "1px solid #2A2D3A",
                    borderRadius: 6,
                    padding: "4px 8px",
                    fontSize: 11,
                    whiteSpace: "nowrap",
                  }}
                >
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
            stroke="#7C9CD0"
            strokeWidth={2}
            fill="url(#community-activity)"
            activeDot={{ r: 4, fill: "#7C9CD0", stroke: "#7C9CD0" }}
            isAnimationActive={!reducedMotion}
            animationDuration={700}
            animationEasing="ease-out"
          />
          {marked.map((e, i) => (
            <ReferenceLine
              key={e.month}
              x={e.month}
              stroke="#D4A862"
              strokeOpacity={0.55}
              strokeDasharray="3 3"
              label={{
                value: String(i + 1),
                position: "top",
                fill: "#D4A862",
                fontSize: 12,
                fontWeight: 600,
              }}
            />
          ))}
        </AreaChart>
      )}
    </MeasuredChart>
    {marked.length > 0 && (
      <ol className="flex flex-wrap gap-x-5 gap-y-1 mt-2 text-sm md:text-xs text-[#9AA7B8]">
        {marked.map((e, i) => (
          <li key={e.month}>
            <span className="font-semibold text-[#D4A862]">{i + 1}</span>{" "}
            {e.label}, {fmtMonth(e.month)}
          </li>
        ))}
      </ol>
    )}
    </>
  );
}
