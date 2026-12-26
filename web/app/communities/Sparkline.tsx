// ── Activity sparkline ───────────────────────────────────────────────────────
// A tiny inline trend line for the Communities table: one community's monthly
// post volume. Every row covers the same months, so a peak in one row lines up
// with the same month in the next, and a community founded later simply starts
// further right. Height starts at zero and is scaled to that community's own
// busiest month. Plain SVG, not Recharts: the table renders one per community.

import { fromFirstActiveMonth } from "@/lib/metrics";

// Below this monthly peak a community has too little volume for its shape to
// mean anything, so its line renders faint.
const LOW_VOLUME_PEAK = 10;

export default function Sparkline({
  values,
  width = 96,
  height = 24,
}: {
  /** Posts per month on the shared month axis, zeros before the first post. */
  values: number[];
  width?: number;
  height?: number;
}) {
  const months = values ?? [];
  const active = fromFirstActiveMonth(months);
  const peak = Math.max(0, ...months);
  const drawn = active
    .map((v, i) => ({ v, i }))
    .filter((p): p is { v: number; i: number } => p.v != null && Number.isFinite(p.v));

  if (drawn.length < 2 || peak === 0) {
    return (
      <span aria-hidden style={{ color: "#7E8B9E", fontSize: 12 }}>
        —
      </span>
    );
  }

  const lowVolume = peak < LOW_VOLUME_PEAK;
  const pad = 1.5;
  const x = (i: number) =>
    pad + (i / (months.length - 1)) * (width - pad * 2);
  const y = (v: number) => height - pad - (v / peak) * (height - pad * 2);
  const last = drawn[drawn.length - 1];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden
      // Narrower on a phone, which leaves the community's name room to fit.
      className="block overflow-visible w-[72px] h-[18px] sm:w-[96px] sm:h-[24px]"
    >
      <line
        x1={pad}
        x2={width - pad}
        y1={height - pad}
        y2={height - pad}
        stroke="#2A2D3A"
        strokeWidth={1}
      />
      <polyline
        points={drawn
          .map((p) => `${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`)
          .join(" ")}
        fill="none"
        stroke="#7C9CD0"
        strokeOpacity={lowVolume ? 0.3 : 1}
        strokeWidth={1.25}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {!lowVolume && (
        <circle cx={x(last.i)} cy={y(last.v)} r={1.7} fill="#7C9CD0" />
      )}
    </svg>
  );
}
