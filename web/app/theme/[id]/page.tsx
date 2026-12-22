import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { THEMES } from "../../themes";
import {
  loadThemeData,
  loadKeywordDetails,
  type CategoryDetail,
  type SubredditEntry,
} from "../../themeData";
import ThemeChart from "./ThemeChart";
import ThemeBackdrop from "./ThemeBackdrop";
import { HelpLine } from "../../RecoverySection";
import { getSiteMeta } from "@/lib/data";
import { monthLabel } from "@/lib/metrics";
import { fontSize, themeKey } from "../../styles";

// ── Theme page ───────────────────────────────────────────────────────────────
// One theme: what it counts, its line, how much of the subject the words
// catch, the story, which communities the posts come from, and the words.
// No posts are listed. A post a keyword matched is not one anybody has read,
// and this page once linked some that should never have been shown.

function ShareList({ label, list }: { label: string; list: SubredditEntry[] }) {
  return (
    <p style={{ fontSize: fontSize.base, lineHeight: 1.7, color: "#9AA7B8", marginTop: 8 }}>
      {label}:{" "}
      {list.slice(0, 4).map((s, i) => (
        <span key={s.name}>
          {i > 0 && ", "}
          <Link
            href={`/communities/${s.name}`}
            className="underline underline-offset-2 hover:text-[#F8FAFC]"
            style={{ color: "#C8D0DC" }}
          >
            r/{s.name}
          </Link>{" "}
          {Math.round(s.pct)}%
        </span>
      ))}
      .
    </p>
  );
}

const h2: React.CSSProperties = {
  fontSize: fontSize.md,
  fontWeight: 600,
  color: "#F1F4F8",
};

// Unknown slugs get the real 404 page at build time instead of an on-demand
// render that came back blank without JavaScript (2026-10-24 site audit).
export const dynamicParams = false;

export function generateStaticParams() {
  return THEMES.map((t) => ({ id: t.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const theme = THEMES.find((t) => t.id === id);
  if (!theme) return { title: "Theme not found" };
  const description = `${theme.label}: ${theme.definition}. How often it comes up in Reddit's AI-companion communities, month by month.`;
  return {
    title: theme.label,
    description,
    alternates: { canonical: `/theme/${theme.id}` },
    // Repeat the card image + url/siteName/type: an openGraph/twitter block here replaces
    // the inherited one wholesale, so without this the route ships none of them.
    openGraph: {
      title: `${theme.label} — My Friend Is AI`,
      description,
      url: `/theme/${theme.id}`,
      siteName: "My Friend Is AI",
      type: "website",
      locale: "en_US",
      images: ["/opengraph-image"],
    },
    twitter: {
      card: "summary_large_image",
      title: `${theme.label} — My Friend Is AI`,
      description,
      images: ["/opengraph-image"],
    },
  };
}

export default async function ThemePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const theme = THEMES.find((t) => t.id === id);
  if (!theme) notFound();

  const series = loadThemeData()[id] ?? [];
  const details: CategoryDetail | undefined = loadKeywordDetails()[id];
  const last = getSiteMeta().last_complete_month;
  const { about, caught, subject, more } = theme.recall;

  return (
    <ThemeBackdrop>
      <Link
        href="/#themes"
        className="inline-flex items-center min-h-11 md:min-h-0 text-sm transition-colors text-[#9AA7B8] hover:text-[#F8FAFC]"
      >
        &larr; All six themes
      </Link>

      <h1
        className="font-display font-semibold mt-3"
        style={{ fontSize: fontSize.xxxl, lineHeight: 1.2, color: theme.color }}
      >
        {theme.label}
      </h1>
      <p style={{ fontSize: fontSize.md, color: "#C8D0DC", marginTop: 6 }}>
        {theme.definition.charAt(0).toUpperCase() + theme.definition.slice(1)}
      </p>

      {/* The chart — breaks out wider than the text column on desktop */}
      <div
        className="mt-5 rounded-xl theme-chart-breakout px-3 py-4 sm:px-5"
        style={{ backgroundColor: "#15171E", border: "1px solid #2A2D3A" }}
      >
        <ThemeChart series={series} color={theme.color} label={theme.label} />
      </div>

      <p
        className="text-[14px]"
        style={{ lineHeight: 1.65, color: "#9AA7B8", marginTop: 16 }}
      >
        Claude, an AI model, read 600 posts drawn at random. It found {about}{" "}
        about {subject}, and the keywords had caught {caught} of those {about}.
        {more && <> {more}</>}
      </p>

      <div style={{ marginTop: 24 }}>
        {theme.story.map((p, i) => (
          <p
            key={i}
            style={{ fontSize: fontSize.md, lineHeight: 1.7, color: "#C8D0DC", marginTop: i ? 16 : 0 }}
          >
            {p}
          </p>
        ))}
      </div>

      {theme.id === "addiction" && (
        <div style={{ marginTop: 20 }}>
          <HelpLine where="In r/ChatbotAddiction and r/Character_AI_Recovery" />
        </div>
      )}

      {details && details.subreddits.length > 0 && (
        <section style={{ marginTop: 32 }}>
          <h2 style={h2}>Where these posts come from</h2>
          <ShareList label="Since the line began" list={details.subreddits} />
          {details.subreddits_12m && (
            <ShareList
              label={`In the 12 months to ${monthLabel(last)}`}
              list={details.subreddits_12m}
            />
          )}
        </section>
      )}

      {details && details.keywords.length > 0 && (
        <section style={{ marginTop: 32 }}>
          <h2 style={h2}>The {details.keywords.length} keywords</h2>
          <p style={{ fontSize: fontSize.base, lineHeight: 1.65, color: "#9AA7B8", marginTop: 8 }}>
            A post counts when its title or text contains one of these. The
            percentage is the share of a keyword&rsquo;s matches that were about
            the theme, in a sample of up to 100 posts read by Claude against
            written definitions.{" "}
            {details.keywords.some((k) => k.drifting) && (
              <>
                <span style={{ color: "#D4A862" }}>Drifting</span> means it
                fell below 60% in a recent monthly re-check. It keeps counting
                until the next full revision of the list.{" "}
              </>
            )}
            {details.keywords.some((k) => k.status === "low-volume") && (
              <>
                <em>Few matches</em> means too few to score well.{" "}
              </>
            )}
            {details.keywords.some((k) => k.status === "researcher-accepted") && (
              <>
                <em>Kept anyway</em> means it scored between 60% and 80% and I
                decided to keep it.{" "}
              </>
            )}
            {details.keywords.some((k) => k.status === "audit-gate-fail") && (
              <>
                <em>Disputed</em> means a second reading disagreed with the
                first.{" "}
              </>
            )}
            <a href="/about#verification" className="underline underline-offset-2 hover:text-[#F8FAFC]" style={{ color: "#C8D0DC" }}>
              How to read the lines
            </a>
          </p>
          <ul style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 14, padding: 0, listStyleType: "none" }}>
            {[...details.keywords]
              .sort((a, b) => b.hits - a.hits)
              .map((kw) => (
                <li
                  key={kw.term}
                  className="text-[14px] md:text-[13px]"
                  style={{
                    display: "inline-flex",
                    flexWrap: "wrap",
                    alignItems: "baseline",
                    gap: "0 6px",
                    backgroundColor: "#15171E",
                    border: "1px solid #2A2D3A",
                    borderRadius: 6,
                    padding: "3px 9px",
                  }}
                >
                  <span style={{ color: "#C8D0DC" }}>{kw.term}</span>
                  {kw.precision != null && (
                    <span style={{ color: "#8A93A3" }}>{Math.round(kw.precision)}%</span>
                  )}
                  {kw.status && (
                    <span style={{ color: "#8A93A3", fontStyle: "italic" }}>
                      {kw.status === "audit-gate-fail"
                        ? "disputed"
                        : kw.status === "researcher-accepted"
                        ? "kept anyway"
                        : "few matches"}
                    </span>
                  )}
                  {kw.drifting && kw.drift_precision != null && (
                    <span style={{ color: "#D4A862" }}>
                      drifting, {Math.round(kw.drift_precision)}% on re-check
                    </span>
                  )}
                </li>
              ))}
          </ul>
        </section>
      )}

      {/* Other themes */}
      <nav
        aria-label="Other themes"
        style={{
          marginTop: 40,
          paddingTop: 12,
          borderTop: "1px solid #1E293B",
          display: "flex",
          flexWrap: "wrap",
          gap: "0 18px",
        }}
      >
        {THEMES.map((t) =>
          t.id === id ? (
            <span
              key={t.id}
              aria-current="page"
              className="inline-flex items-center gap-1.5 min-h-11 md:min-h-7 text-sm"
              style={{ fontWeight: 600, color: t.color }}
            >
              <span aria-hidden style={themeKey(t.color)} />
              {t.label}
            </span>
          ) : (
            <Link
              key={t.id}
              href={`/theme/${t.id}`}
              className="inline-flex items-center gap-1.5 min-h-11 md:min-h-7 text-sm text-[#9AA7B8] hover:text-[#F8FAFC]"
            >
              <span aria-hidden style={themeKey(t.color)} />
              {t.label}
            </Link>
          ),
        )}
      </nav>
    </ThemeBackdrop>
  );
}
