"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { isStale } from "@/lib/metrics";
import { textColor } from "./styles";

// Shown when the newest post in the record is old. It reads the date of the
// newest POST; it used to read the date the pipeline last ran, which stays
// fresh through an archive outage because the pipeline still runs every day.
//
// Prerendered when the data is already stale at build time, then re-checked
// against the reader's clock, so it also appears if the site stops rebuilding.

export default function StaleDataBanner({
  dataThrough,
  chartsThrough,
  staleAtBuild,
}: {
  /** UTC date of the newest post, "YYYY-MM-DD". */
  dataThrough: string;
  /** The last month on the charts, written out: "November 2026". */
  chartsThrough: string;
  staleAtBuild: boolean;
}) {
  const [stale, setStale] = useState(staleAtBuild);

  useEffect(() => {
    // Needs the reader's clock, which the prerendered page can't know.
    const id = requestAnimationFrame(() => setStale(isStale(dataThrough)));
    return () => cancelAnimationFrame(id);
  }, [dataThrough]);

  if (!stale) return null;

  return (
    <div role="status" className="border-b border-border">
      <p
        className="max-w-[1080px] mx-auto px-4 sm:px-8 py-2 text-sm"
        style={{ color: textColor.caption, lineHeight: 1.6 }}
      >
        <span
          aria-hidden="true"
          className="inline-block rounded-full align-middle"
          style={{ width: 6, height: 6, marginRight: 8, marginTop: -2, backgroundColor: "#D4A862" }}
        />
        {/* The shorter wording keeps it to one line on a phone. */}
        <span className="sm:hidden">Charts stop at {chartsThrough} for now.</span>
        <span className="hidden sm:inline">
          Charts run through {chartsThrough}. Updates are paused.
        </span>{" "}
        <Link
          href="/about#data"
          className="inline-block py-2.5 -my-2.5 underline underline-offset-2 hover:text-foreground transition-colors"
        >
          Why
        </Link>
      </p>
    </div>
  );
}
