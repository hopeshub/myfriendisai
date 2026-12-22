import { textColor } from "./styles";

// ── How far the day counts go ────────────────────────────────────────────────
// People in the quitting communities post counts of days without the app in
// their titles. For each person, the furthest count they posted. Fixed figures
// from quitting.json (scripts/homepage_figures.py --write): totals only, and
// no group under 20. Plain HTML bars, so it needs no script to draw.

export type DayBin = { from: number; to: number | null; people: number };

const label = (b: DayBin) => (b.to == null ? `Day ${b.from} or later` : `Days ${b.from} to ${b.to}`);

export default function DayCountChart({
  bins,
  people,
  posts,
  color,
}: {
  bins: DayBin[];
  people: number;
  posts: number;
  color: string;
}) {
  if (!bins.length) return null;
  const max = Math.max(...bins.map((b) => b.people));
  return (
    <figure style={{ margin: 0, maxWidth: 680 }}>
      <div style={{ fontSize: 14, fontWeight: 600, color: textColor.heading }}>
        The furthest day count each person posted
      </div>
      <figcaption
        className="text-[14px] md:text-[13px]"
        style={{ color: textColor.caption, marginTop: 2, lineHeight: 1.5 }}
      >
        {people.toLocaleString("en-US")} people who put a count of days without
        the app in a post title, in {posts.toLocaleString("en-US")} posts.
      </figcaption>
      <ol style={{ listStyleType: "none", padding: 0, margin: "12px 0 0" }}>
        {bins.map((b) => (
          <li
            key={b.from}
            className="grid items-center gap-x-3"
            style={{ gridTemplateColumns: "112px 1fr", marginTop: 6 }}
          >
            <span className="text-[14px] md:text-[13px]" style={{ color: textColor.body }}>
              {label(b)}
            </span>
            <span className="flex items-center gap-2">
              <span
                aria-hidden
                style={{
                  width: `${(b.people / max) * 72}%`,
                  height: 16,
                  backgroundColor: color,
                  opacity: 0.85,
                  borderRadius: "0 3px 3px 0",
                }}
              />
              <span className="tabular-nums text-[14px] md:text-[13px]" style={{ color: textColor.lead, whiteSpace: "nowrap" }}>
                <span style={{ color: textColor.heading, fontWeight: 600 }}>{b.people}</span> people
              </span>
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}
