"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { isStale } from "@/lib/metrics";

// Shown when the newest post in the record is old. It reads the date of the
// newest POST; it used to read the date the pipeline last ran, which stays
// fresh through an archive outage because the pipeline still runs every day.
//
// Prerendered when the data is already stale at build time, then re-checked
// against the reader's clock, so it also appears if the site stops rebuilding.

export default function StaleDataBanner({
  dataThrough,
  dataThroughLabel,
  chartsThroughLabel,
  staleAtBuild,
}: {
  /** UTC date of the newest post, "YYYY-MM-DD". */
  dataThrough: string;
  dataThroughLabel: string;
  chartsThroughLabel: string;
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
        style={{ color: "#D4A862", lineHeight: 1.6 }}
      >
        Data paused since {dataThroughLabel}. The charts are complete through{" "}
        {chartsThroughLabel}.{" "}
        <Link href="/about#data" className="underline underline-offset-2">
          What happened
        </Link>
      </p>
    </div>
  );
}
