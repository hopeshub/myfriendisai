import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { ImageResponse } from "next/og";
import { monthLong, monthSpan } from "@/lib/metrics";
import { textColor } from "../../styles";
import { loadThemeData } from "../../themeData";
import { THEMES } from "../../themes";

// The card people see when a theme page is shared: the theme's name, what it
// counts, and its line. Same frame and fonts as app/opengraph-image.tsx.

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Drawn once per theme, at build time.
export function generateStaticParams() {
  return THEMES.map((t) => ({ id: t.id }));
}

const font = (file: string) => readFile(join(process.cwd(), "app", "fonts", file));

const W = 1056;
const H = 190;

/** The monthly line as SVG paths, one per unbroken run of months. */
function linePaths(series: { date: string; hitsPerK: number }[], peak: number): string[] {
  const byDate = new Map(series.map((p) => [p.date, p.hitsPerK]));
  const months = monthSpan(series.map((p) => p.date));
  const runs: string[][] = [[]];
  months.forEach((m, i) => {
    const v = byDate.get(m);
    if (v == null) return runs.push([]);
    const x = (i / Math.max(1, months.length - 1)) * (W - 8) + 4;
    const y = H - 4 - (v / peak) * (H - 8);
    runs[runs.length - 1].push(`${x.toFixed(1)} ${y.toFixed(1)}`);
  });
  return runs.filter((r) => r.length > 1).map((r) => `M${r.join("L")}`);
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const theme = THEMES.find((t) => t.id === id);
  if (!theme) notFound();

  const [regular, semibold, inter] = await Promise.all([
    font("newsreader-latin-400-normal.ttf"),
    font("newsreader-latin-600-normal.ttf"),
    font("inter-latin-400-normal.ttf"),
  ]);
  const series = loadThemeData()[id] ?? [];
  const peak = Math.max(...series.map((p) => p.hitsPerK), 1);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 72px 52px",
          backgroundColor: "#0F1117",
          fontFamily: "Inter",
          color: textColor.lead,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", fontFamily: "Newsreader", fontSize: 40 }}>
            <span>My Friend Is</span>
            <span style={{ marginLeft: 10, fontWeight: 600, color: textColor.title }}>AI</span>
          </div>
          <span style={{ fontSize: 26 }}>myfriendisai.com</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <span
            style={{ fontFamily: "Newsreader", fontWeight: 600, fontSize: 96, lineHeight: 1.05, color: theme.color }}
          >
            {theme.label}
          </span>
          <span style={{ marginTop: 10, fontSize: 34, lineHeight: 1.35, color: textColor.body }}>
            {theme.definition.charAt(0).toUpperCase() + theme.definition.slice(1)}
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
            {linePaths(series, peak).map((d) => (
              <path key={d} d={d} fill="none" stroke={theme.color} strokeWidth={5} strokeLinejoin="round" />
            ))}
          </svg>
          <div style={{ display: "flex", borderTop: "2px solid #2A2D3A", paddingTop: 18, fontSize: 26 }}>
            {series.length > 0 &&
              `Reddit posts using its words, in every 1,000, ${monthLong(series[0].date)} to ${monthLong(series[series.length - 1].date)}`}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Newsreader", data: regular, weight: 400, style: "normal" },
        { name: "Newsreader", data: semibold, weight: 600, style: "normal" },
        { name: "Inter", data: inter, weight: 400, style: "normal" },
      ],
    },
  );
}
