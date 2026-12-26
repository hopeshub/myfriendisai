"use client";

import { useEffect, useState, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { monthLabel } from "@/lib/metrics";
import { textColor } from "./styles";

// ── Parts shared by the homepage's hand-built charts ─────────────────────────
// Reading a value off a chart, the box that shows it, the numbered event list,
// and the table of numbers under each chart. Used by QuitChart, LineageChart, WeeklyRateChart and TrendAtlas.

/** A point being read: `i` is the month or week, `row` the row of the chart
 *  (0 in a chart with one). */
export type Spot = { i: number; row: number };

/**
 * Which point of a chart is being read.
 *
 * A mouse reads as it moves. A finger reads on a completed tap, so scrolling
 * the page with a thumb on a chart opens nothing. A second tap on the same
 * point closes it, as does a tap anywhere outside the element marked
 * `data-chart`, and so does scrolling, unless
 * `keepOnScroll` is set (for a chart taller than a phone screen whose readout
 * covers nothing).
 *
 * `domain` names the set of points on show. A spot set in one domain is
 * dropped in another, so an index can never point past the end of the data.
 */
export function useSpot({ domain = "", keepOnScroll = false } = {}) {
  const [state, setState] = useState<{
    spot: Spot;
    domain: string;
    /** Set when the spot was opened by a tap or a click. */
    tapped: { chart: Element; scrollY: number } | null;
  } | null>(null);

  const setSpot = (spot: Spot | null, chart: Element | null = null) =>
    setState((prev) => {
      if (!spot) return null;
      const same =
        prev && prev.domain === domain && prev.spot.i === spot.i && prev.spot.row === spot.row;
      if (same && !chart && !prev.tapped) return prev;
      if (same && chart && prev.tapped) return null; // a second tap closes it
      return { spot, domain, tapped: chart && { chart, scrollY: window.scrollY } };
    });

  const tapped = state?.tapped ?? null;
  useEffect(() => {
    if (!tapped) return;
    // pointerup, not pointerdown: a finger that goes on to scroll never lifts
    // as a tap, it is cancelled.
    const outside = (e: Event) => {
      if (!tapped.chart.contains(e.target as Node)) setState(null);
    };
    const scrolled = () => {
      if (Math.abs(window.scrollY - tapped.scrollY) > 4) setState(null);
    };
    document.addEventListener("pointerup", outside);
    if (!keepOnScroll) window.addEventListener("scroll", scrolled, { passive: true });
    return () => {
      document.removeEventListener("pointerup", outside);
      window.removeEventListener("scroll", scrolled);
    };
  }, [tapped, keepOnScroll]);

  /** Handlers for the plot. `pick` turns a position into a spot, or null where
   *  there is nothing to read. */
  const handlers = (pick: (clientX: number, clientY: number, el: Element) => Spot | null) => ({
    onPointerMove: (e: PointerEvent) => {
      if (e.pointerType === "mouse") setSpot(pick(e.clientX, e.clientY, e.currentTarget));
    },
    onPointerLeave: (e: PointerEvent) => {
      if (e.pointerType === "mouse") setSpot(null);
    },
    onPointerCancel: () => setSpot(null),
    onClick: (e: MouseEvent) =>
      setSpot(
        pick(e.clientX, e.clientY, e.currentTarget),
        e.currentTarget.closest("[data-chart]") ?? e.currentTarget,
      ),
  });

  return { spot: state?.domain === domain ? state.spot : null, setSpot, handlers };
}

/**
 * The box beside the point being read. It sits to the right of `x`, or to the
 * left past the middle, and is held inside the chart's `width` at any size. A
 * percentage in a transform is of the box's own width, so nothing is measured.
 */
export function ChartTip({
  x,
  width,
  top,
  bottom,
  fontSize,
  children,
}: {
  x: number;
  width: number;
  top?: number;
  bottom?: number;
  fontSize: number;
  children: ReactNode;
}) {
  const left =
    x > width / 2
      ? `max(0px, calc(${(x - 10).toFixed(1)}px - 100%))`
      : `min(${(x + 10).toFixed(1)}px, calc(${width.toFixed(1)}px - 100%))`;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top,
        bottom,
        width: "max-content",
        maxWidth: Math.min(width, 340),
        transform: `translateX(${left})`,
        backgroundColor: "#0F1117",
        border: "1px solid #2A2D3A",
        borderRadius: 6,
        padding: "5px 10px",
        fontSize,
        lineHeight: 1.5,
        pointerEvents: "none",
        zIndex: 10,
      }}
    >
      {children}
    </div>
  );
}

/** The events a chart marks, written out beside the numbers it marks them
 *  with. One to a line on a phone, in a row on a wider screen. */
export function EventKey({
  events,
  className = "",
}: {
  events: { num: number; date: string; label: string }[];
  className?: string;
}) {
  return (
    <ol
      aria-label="Events marked on the chart"
      className={`flex flex-col md:flex-row md:flex-wrap gap-x-5 gap-y-1.5 text-[14px] md:text-[13px] ${className}`}
      style={{ listStyleType: "none", padding: 0, lineHeight: 1.4 }}
    >
      {events.map((e) => (
        <li key={e.date} className="flex" style={{ gap: 7 }}>
          <span
            className="inline-flex items-center justify-center shrink-0 w-[18px] h-[18px] text-[12px] md:w-[17px] md:h-[17px] md:text-[11px]"
            style={{
              marginTop: 1,
              borderRadius: 999,
              fontWeight: 700,
              lineHeight: 1,
              color: "#0F1117",
              backgroundColor: "#C2974D",
            }}
          >
            {e.num}
          </span>
          <span style={{ color: textColor.body }}>
            {e.label}
            <span style={{ color: textColor.caption }}>, {monthLabel(e.date)}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** The numbers behind a chart, folded away under it. `children` is a table. A
 *  wide one scrolls sideways, so the box around it takes keyboard focus. */
export function Numbers({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <details className="text-[14px] md:text-[12px]" style={{ color: textColor.caption, marginTop: 6 }}>
      <summary className="cursor-pointer py-2.5 md:py-1 hover:text-[#C8D0DC]">{title}</summary>
      {note && <p style={{ marginTop: 4 }}>{note}</p>}
      <div role="group" aria-label={title} tabIndex={0} style={{ overflowX: "auto", marginTop: 6 }}>
        {children}
      </div>
    </details>
  );
}
