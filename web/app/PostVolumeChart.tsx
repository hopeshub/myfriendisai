"use client";

// Thin client wrappers: lazy-load the Recharts implementation so Recharts is
// not in the initial JS bundle of the (Server Component) page that renders it.
// The charts measure their container width on the client, so they cannot
// server-render at a real width anyway; ssr:false loses nothing.
// Placeholder heights are measured in the production build at 390, 640, 768
// and 1280 px, so the page doesn't move when a chart arrives.
import dynamic from "next/dynamic";

export const CharacterAIVolume = dynamic(
  () => import("./PostVolumeChartImpl").then((m) => m.CharacterAIVolume),
  { ssr: false, loading: () => <div className="min-h-[342px] sm:min-h-[298px] md:min-h-[278px]" /> },
);

export const OthersVolume = dynamic(
  () => import("./PostVolumeChartImpl").then((m) => m.OthersVolume),
  { ssr: false, loading: () => <div className="min-h-[510px] sm:min-h-[420px] md:min-h-[350px]" /> },
);
