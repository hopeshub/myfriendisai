import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { THEMES } from "../../themes";
import {
  loadThemeData,
  loadKeywordDetails,
  type CategoryDetail,
  type KeywordEntry,
  type SubredditEntry,
} from "../../themeData";
import ThemeChart from "./ThemeChart";
import ThemeBackdrop from "./ThemeBackdrop";
import ViewLink from "../../ViewLink";
import { HelpLine } from "../../RecoverySection";
import { getSiteMeta, getSubreddits } from "@/lib/data";
import { monthLong } from "@/lib/metrics";
import { fontSize, textColor, themeKey } from "../../styles";

// ── Theme page ───────────────────────────────────────────────────────────────
// One theme: what it counts, its line, the story, which communities the posts
// come from, and the words, with how much they miss and get wrong.
// No posts are listed. A post a keyword matched is not one anybody has read,
// and this page once linked some that should never have been shown.

function ShareList({ label, list }: { label: string; list: SubredditEntry[] }) {
  return (
    <div>
      {/* Two lines tall where the lists sit side by side, so their rows line up. */}
      <h3
        className="sm:flex sm:items-end sm:min-h-[42px]"
        style={{ fontSize: fontSize.base, lineHeight: 1.5, color: textColor.lead }}
      >
        {label}
      </h3>
      <ul style={{ marginTop: 6, padding: 0, listStyleType: "none" }}>
        {list.slice(0, 4).map((s) => (
          <li key={s.name} style={{ borderTop: "1px solid #232632" }}>
            <Link
              href={`/communities/${s.name}`}
              className="flex items-center justify-between gap-4 min-h-11 md:min-h-8 text-sm text-[#C8D0DC] hover:text-[#F8FAFC]"
            >
              <span className="underline underline-offset-2">r/{s.name}</span>
              <span className="tabular-nums">{Math.round(s.pct)}%</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Story text, with [text](/path) as a link. */
function linked(text: string): React.ReactNode[] {
  return text.split(/(\[[^\]]+\]\([^)]+\))/).map((part, i) => {
    const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    return m ? (
      <Link key={i} href={m[2]} className={link}>
        {m[1]}
      </Link>
    ) : (
      part
    );
  });
}

const link = "underline underline-offset-2 text-[#C8D0DC] hover:text-[#F8FAFC]";

const h2: React.CSSProperties = {
  fontSize: fontSize.md,
  fontWeight: 600,
  color: textColor.heading,
};

// The notes under the keywords' heading.
const note: React.CSSProperties = {
  fontSize: fontSize.base,
  lineHeight: 1.65,
  color: textColor.lead,
  marginTop: 10,
  textWrap: "pretty",
};

const AMBER = "#D4A862";

/** What a chip says after a keyword's score. "Disputed" words (a second
 *  reading scored them much lower) show the later figure instead of the word. */
function chipNotes(kw: KeywordEntry): { text: string; color: string }[] {
  const notes: { text: string; color: string }[] = [];
  const later = kw.drift_precision != null ? `${Math.round(kw.drift_precision)}%` : null;
  if (kw.status === "researcher-accepted") notes.push({ text: "borderline", color: "#8A93A3" });
  if (kw.status === "low-volume") notes.push({ text: "few matches", color: "#8A93A3" });
  if (kw.drifting && later) notes.push({ text: `drifting, ${later}`, color: AMBER });
  else if (kw.status === "audit-gate-fail")
    notes.push({ text: later ? `later ${later}` : "disputed", color: AMBER });
  return notes;
}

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
  const { title, description } = theme;
  // Drawn by opengraph-image.tsx beside this file.
  const image = {
    url: `/theme/${theme.id}/opengraph-image`,
    width: 1200,
    height: 630,
    alt: `My Friend Is AI. ${theme.label}: ${theme.definition}, with its line month by month.`,
  };
  return {
    title,
    description,
    alternates: { canonical: `/theme/${theme.id}` },
    // An openGraph/twitter block here replaces the inherited one wholesale, so
    // url, siteName and type are repeated.
    openGraph: {
      title: `${title} — My Friend Is AI`,
      description,
      url: `/theme/${theme.id}`,
      siteName: "My Friend Is AI",
      type: "website",
      locale: "en_US",
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} — My Friend Is AI`,
      description,
      images: [image],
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
  const seriesExclCai = loadThemeData("composition_trends.json")[id] ?? [];
  const counted = getSubreddits().filter((s) => s.counted).length;
  const details: CategoryDetail | undefined = loadKeywordDetails()[id];
  const last = getSiteMeta().last_complete_month;
  const { about, caught, subject, tooFew, more } = theme.recall;
  const keywords = [...(details?.keywords ?? [])].sort((a, b) => b.hits - a.hits);
  const has = (status: string) => keywords.some((k) => k.status === status);

  return (
    <ThemeBackdrop>
      <ViewLink
        href="/"
        hash="#themes"
        className="inline-flex items-center min-h-11 md:min-h-0 text-sm transition-colors text-[#9AA7B8] hover:text-[#F8FAFC]"
      >
        &larr; All six themes
      </ViewLink>

      <h1
        className="font-display font-semibold mt-3"
        style={{ fontSize: fontSize.xxxl, lineHeight: 1.2, color: theme.color }}
      >
        {theme.label}
      </h1>
      <p style={{ fontSize: fontSize.md, color: textColor.body, marginTop: 6, textWrap: "balance" }}>
        {theme.definition.charAt(0).toUpperCase() + theme.definition.slice(1)}
      </p>

      {/* The chart — breaks out wider than the text column on desktop */}
      <div
        className="mt-5 rounded-xl theme-chart-breakout px-3 py-4 sm:px-5"
        style={{ backgroundColor: "#15171E", border: "1px solid #2A2D3A" }}
      >
        <ThemeChart
          series={series}
          seriesExclCai={seriesExclCai}
          counted={counted}
          color={theme.color}
          label={theme.label}
          explain4o={!theme.story.some((p) => p.includes("4o"))}
        />
      </div>

      <div style={{ marginTop: 24 }}>
        {theme.story.map((p, i) => (
          <p
            key={i}
            style={{ fontSize: fontSize.md, lineHeight: 1.7, color: textColor.body, marginTop: i ? 16 : 0, textWrap: "pretty" }}
          >
            {linked(p)}
          </p>
        ))}
      </div>

      {theme.id === "addiction" && (
        <div style={{ marginTop: 20 }}>
          <HelpLine where="In r/ChatbotAddiction and r/Character_AI_Recovery" />
        </div>
      )}

      {details && details.subreddits.length > 0 && (
        <section style={{ marginTop: 36 }}>
          <h2 style={h2}>Where these posts come from</h2>
          <div className="grid sm:grid-cols-2 gap-x-10 gap-y-6" style={{ marginTop: 10 }}>
            <ShareList label="The four largest, since the line began" list={details.subreddits} />
            {details.subreddits_12m && (
              <ShareList
                label={`The four largest, in the 12 months to ${monthLong(last)}`}
                list={details.subreddits_12m}
              />
            )}
          </div>
        </section>
      )}

      {keywords.length > 0 && (
        <section style={{ marginTop: 36 }}>
          <h2 style={h2}>The {keywords.length} keywords</h2>
          <p style={note}>
            A post counts when its title or text contains one of these.{" "}
            {tooFew
              ? "They miss posts on the subject, though the sample was too small to say how many:"
              : "They miss most posts on the subject:"}{" "}
            of 600 drawn at random, {about} were about {subject}, and the
            keywords had caught {caught} of those {about}.{more && <> {more}</>}
          </p>
          <p style={note}>
            The percentage beside each keyword is from its first test: the
            share of its matches that were about the theme, in a sample of up
            to 100.{theme.listNote && <> {theme.listNote}</>} Claude, an AI
            model, did the reading for all of these
            {theme.alsoRead && <>, and for {theme.alsoRead}</>}.{" "}
            <Link href="/about#words" className={`${link} whitespace-nowrap`}>
              How the words were checked
            </Link>
          </p>
          <ul style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 16, padding: 0, listStyleType: "none" }}>
            {keywords.map((kw) => (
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
                <span style={{ color: textColor.body }}>{kw.term}</span>
                {kw.precision != null && (
                  <span style={{ color: "#8A93A3" }}>{Math.round(kw.precision)}%</span>
                )}
                {chipNotes(kw).map((n) => (
                  <span key={n.text} style={{ color: n.color, whiteSpace: "nowrap" }}>
                    · {n.text}
                  </span>
                ))}
              </li>
            ))}
          </ul>
          <p style={note}>
            The most common come first.
            {has("researcher-accepted") && (
              <>
                {" "}
                <em>Borderline</em> means 60% to 80% of its matches were about
                the theme, and I judged it worth keeping.
              </>
            )}
            {has("low-volume") && (
              <>
                {" "}
                <em>Few matches</em> means there were too few to give a
                reliable score.
              </>
            )}
            {has("audit-gate-fail") && (
              <>
                {" "}
                <em>Later</em> marks a word that a second reading scored much
                lower, with its figure from the latest monthly re-check.
              </>
            )}
            {keywords.some((k) => k.drifting) && (
              <>
                {" "}
                <em>Drifting</em> means a word fell below 60% in a recent
                monthly re-check, and gives the new figure. It keeps counting
                until the next full revision of the list.
              </>
            )}
          </p>
        </section>
      )}

      <nav aria-labelledby="other-themes" style={{ marginTop: 40, paddingTop: 18, borderTop: "1px solid #1E293B" }}>
        <h2 id="other-themes" style={h2}>
          The other themes
        </h2>
        <div className="flex flex-wrap gap-2" style={{ marginTop: 12 }}>
          {THEMES.filter((t) => t.id !== id).map((t) => (
            <ViewLink
              key={t.id}
              href={`/theme/${t.id}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#2A2D3A] px-3 py-1 min-h-11 md:min-h-8 text-sm text-[#C8D0DC] transition-colors hover:border-[#3F4351] hover:bg-[#15171E] hover:text-[#F1F4F8]"
            >
              <span aria-hidden style={themeKey(t.color)} />
              {t.label}
            </ViewLink>
          ))}
        </div>
      </nav>
    </ThemeBackdrop>
  );
}
