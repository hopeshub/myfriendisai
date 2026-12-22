"use client";

import { useLayoutEffect, useState } from "react";

/** Measure an element's width (sub-pixel) before first paint and keep it in
 *  sync. The same approach as MeasuredChart, for a box whose height is set by
 *  its own content. */
export function useWidth(): [(el: HTMLDivElement | null) => void, number] {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    if (!el) return;
    const measure = () => {
      const w = el.getBoundingClientRect().width;
      setWidth((prev) => (Math.abs(prev - w) < 0.01 ? prev : w));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [el]);
  return [setEl, width];
}
