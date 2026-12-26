import type { Metadata } from "next";
import Link from "next/link";
import { getSiteMeta, getSubreddits } from "@/lib/data";
import { dayLabel, isStale, monthLong } from "@/lib/metrics";
import { SHARE_IMAGE } from "../shareImage";
import { measure, textColor } from "../styles";

const DESCRIPTION =
  "What this site counts, how the words were chosen and checked, and what the charts can’t tell you.";

export const metadata: Metadata = {
  title: "About",
  description: DESCRIPTION,
  alternates: { canonical: "/about" },
  // A page-level openGraph replaces the layout's wholesale, so url / siteName /
  // type are restated here.
  openGraph: {
    title: "About — My Friend Is AI",
    description: DESCRIPTION,
    url: "/about",
    siteName: "My Friend Is AI",
    type: "website",
    locale: "en_US",
    images: [SHARE_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "About — My Friend Is AI",
    description: DESCRIPTION,
    images: [SHARE_IMAGE],
  },
};

const link = "text-foreground underline underline-offset-2 hover:opacity-80 transition-opacity";

const CONTENTS = [
  ["who", "Who makes it"],
  ["communities", "Which communities"],
  ["words", "How the words were checked"],
  ["verification", "How to read the lines"],
  ["limits", "What it can’t tell you"],
  ["quoted", "If you’re quoted here"],
  ["data", "Data and code"],
] as const;

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6" style={{ marginTop: 44 }}>
      <h2
        className="font-display"
        style={{ fontSize: 22, fontWeight: 600, lineHeight: 1.3, color: textColor.heading }}
      >
        {title}
      </h2>
      <div className="space-y-4" style={{ marginTop: 12 }}>
        {children}
      </div>
    </section>
  );
}

function Points({ items, ordered = false }: { items: [string, React.ReactNode][]; ordered?: boolean }) {
  const List = ordered ? "ol" : "ul";
  return (
    <List className="space-y-3" style={{ listStyleType: ordered ? "decimal" : "disc", paddingLeft: 20 }}>
      {items.map(([lead, rest]) => (
        <li key={lead}>
          <strong style={{ color: textColor.heading, fontWeight: 600 }}>{lead}</strong> {rest}
        </li>
      ))}
    </List>
  );
}

export default function About() {
  const { date_end, last_complete_month } = getSiteMeta();
  const all = getSubreddits();
  const counted = all.filter((s) => s.counted).length;
  // The banner's "Why" lands on this note, so it shows whenever the banner
  // does. It leaves the page by itself once newer posts arrive.
  const paused = isStale(date_end);
  // The archive outage that began on this date.
  const archiveDown = date_end === "2026-12-17";

  return (
    <div
      className="mx-auto px-4 sm:px-6 py-10 sm:py-14"
      style={{ maxWidth: measure + 48, fontSize: 16, lineHeight: 1.7, color: textColor.body }}
    >
      <h1
        className="font-display text-foreground text-balance text-[28px] sm:text-[34px]"
        style={{ fontWeight: 600, lineHeight: 1.2 }}
      >
        What this site counts, and what it can&rsquo;t tell you
      </h1>
      <p style={{ marginTop: 16 }}>
        I count posts in {counted} Reddit communities, most of them about AI
        companions, to see how often six themes come up: romance, sex and erotic
        roleplay (Sex / ERP on the charts), consciousness, therapy, addiction,
        and losing an AI (Loss on the charts). A post counts toward a theme if
        its title or text contains one of that theme&rsquo;s words. When a line
        rises, a larger share of posts is using those words.
      </p>

      <nav aria-label="On this page" className="text-sm" style={{ marginTop: 20 }}>
        <ul className="flex flex-wrap gap-x-5" style={{ listStyleType: "none", padding: 0 }}>
          {CONTENTS.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`} className={`inline-flex items-center min-h-11 md:min-h-7 ${link}`}>
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <Section id="who" title="Who makes it">
        <p>
          One person, working with Claude, an AI model made by Anthropic. Claude
          helped build the site, analyze the numbers and draft the text. Wherever
          this site says a sample of posts was read, Claude read it. I&rsquo;m on
          X at{" "}
          <a href="https://x.com/hopes_revenge" target="_blank" rel="noopener noreferrer" className={link}>
            @hopes_revenge
          </a>
          .
        </p>
      </Section>

      <Section id="communities" title="Which communities">
        <p>
          In r/ChatGPT, &ldquo;my boyfriend&rdquo; usually means a person. In
          r/MyBoyfriendIsAI it usually means the AI. The words are the same, so I
          count only in communities where an AI companion is the usual subject.
        </p>
        <p>
          One of the largest is an exception. r/ChatGPTcomplaints is mostly about
          ChatGPT itself. I included it because the protest over the end of 4o,
          one of the models behind ChatGPT, was there, and it now weighs heavily
          on several lines. I chose the communities and the words in spring 2026,
          after most of the events the charts show.
        </p>
        <p>
          I follow {all.length - counted} more for context and leave them out of
          the theme lines: large general AI communities, communities that argue
          for or against AI, two that are mostly spam or bot listings, one about
          writing erotica, and r/therapyGPT, which would supply about 40% of the
          therapy line from under 2% of the posts. The{" "}
          <Link href="/communities" className={link}>
            communities page
          </Link>{" "}
          lists all {all.length}.
        </p>
      </Section>

      <Section id="words" title="How the words were checked">
        <p>
          Each theme has a fixed list of words, 92 in all. To test each one,
          Claude read up to 100 posts containing it and judged whether they were
          about the theme, against written definitions. Under 60%, the word was
          dropped. Between 60% and 80%, I decided. To check the model, I sorted
          about 70 posts on therapy and consciousness myself, without seeing its
          answers. We agreed on 56 of 69.
        </p>
        <p>
          So AI helped choose the words. It does none of the counting: a post
          contains the word or it doesn&rsquo;t. The same posts always give the
          same number, and a line can&rsquo;t move because a model changed.
        </p>
        <p>
          Meanings shift, so a new random sample of each word&rsquo;s matches, from
          the whole record, is read again every month. Words that have slipped are
          marked &ldquo;drifting&rdquo; on the theme pages, if there were at least
          15 matches to judge by. They keep counting until the
          next full revision, so no line is changed quietly.
        </p>
        <p>
          Six themes don&rsquo;t cover everything. Most of what people post is more
          ordinary: bug reports, tips, which app to use.
        </p>
      </Section>

      <Section id="verification" title="How to read the lines">
        <Points
          ordered
          items={[
            [
              "They count words, not people.",
              "A rising addiction line means more posts use addiction words. It doesn’t show that more people are addicted.",
            ],
            [
              "Compare a line only with itself.",
              "“Relapse” is easy to count. “I love him” could be about anyone. So one line can sit above another even when its theme is less common.",
            ],
            [
              "Every line runs low.",
              "Claude read 600 posts drawn at random. Depending on the theme, the words had caught from about one in twenty to just over one in three of the posts about it. The theme pages give the figures.",
            ],
            [
              "Some matches are wrong.",
              "About one in three for therapy, nearly one in four for loss, fewer for the rest.",
            ],
            [
              "The mix of communities changes.",
              "r/CharacterAI wrote about two thirds of the counted posts at the end of 2025 and under half by autumn 2026. That pushed the addiction and romance lines up even where nothing changed inside the communities. If each community had kept its late-2025 share, addiction would have risen about a quarter by spring 2026 and stayed roughly level since.",
            ],
            [
              "Older posts carried less text.",
              "About one counted post in five had a written body in 2022, and about three in four do in 2026. The rest are images and links, where only the title can match, so early months run lower than they should. Romance is affected most: much of its climb since 2023 goes away when only posts with text are counted.",
            ],
            [
              "Removed posts aren’t counted.",
              "If a post was removed or deleted before the archive saved its text, there is nothing to match, so it is left out of both the matches and the total. In a few communities, such as r/ChaiApp, that is most posts.",
            ],
            [
              "Therapy and addiction overlap more than the chart shows.",
              "Only about 1 in 50 of the posts on either line is on both. When Claude read 90 addiction posts, about a quarter also described the AI as a help. Don’t read the gap between the two lines as a balance of help and harm.",
            ],
            [
              "Thin lines jump around.",
              "Consciousness and therapy often rest on 15 to 50 posts a month, and Sex / ERP now does too. Read those over half a year or more.",
            ],
          ]}
        />
      </Section>

      <Section id="limits" title="What it can’t tell you">
        <Points
          items={[
            [
              "How many people have an AI companion,",
              "or whether they are better or worse off for it. It counts posts.",
            ],
            [
              "How people are doing on an ordinary day.",
              "People write about addiction in words I can count. When an AI is lost, many write about it in the same few weeks, so it shows. They write about being content in ordinary words, at any time, so the count misses most of it.",
            ],
            [
              "What people in general think.",
              "These communities lean toward people for whom an AI matters a lot.",
            ],
            [
              "Where everyone went.",
              "When I say people moved from one community to another, I matched public account names and counted. Anyone who changed accounts, or only reads, is missed. I publish those matches as totals, never as names, and never for a group under 20.",
            ],
          ]}
        />
      </Section>

      <Section id="quoted" title="If you’re quoted here">
        <p>
          I don&rsquo;t name the writers, but each quote links to the public post,
          which shows the account name. If a quote is yours and you want it gone,
          message me on X at{" "}
          <a href="https://x.com/hopes_revenge" target="_blank" rel="noopener noreferrer" className={link}>
            @hopes_revenge
          </a>{" "}
          and I&rsquo;ll remove it. You don&rsquo;t have to give a reason.
        </p>
        <p>
          I don&rsquo;t quote posts from the two communities for quitting,
          r/Character_AI_Recovery and r/ChatbotAddiction. Many of the people
          writing there may be young, and some are having a hard time. That
          part of the site is told with totals.
        </p>
      </Section>

      <Section id="data" title="Data and code">
        {paused && (
          <div
            id="paused"
            className="rounded-lg scroll-mt-6"
            style={{ border: "1px solid #2A2D3A", backgroundColor: "#15171E", padding: "14px 18px" }}
          >
            <p>
              <strong style={{ color: textColor.heading, fontWeight: 600 }}>
                Data paused since {dayLabel(date_end)}.
              </strong>{" "}
              All new posts here come from Arctic Shift, a volunteer-run archive of
              Reddit, and{" "}
              {archiveDown
                ? "it stopped receiving posts that day."
                : "none have reached me since that day."}{" "}
              I don&rsquo;t know when it will start again. If the missing days come
              back, I&rsquo;ll add them. Until then the charts stop at{" "}
              {monthLong(last_complete_month)}.
            </p>
          </div>
        )}
        <p>
          Posts up to early 2026 come from two public archives, PullPush and
          Arctic Shift. From March to May 2026 I collected them from Reddit
          directly, until Reddit closed that route. Since then all new posts have
          come from Arctic Shift. A month with missing days is left out of the
          charts.
        </p>
        <p>
          The monthly numbers behind the charts are free to download at{" "}
          <a href="/dataset/v1" className={link}>
            /dataset/v1
          </a>{" "}
          as CSV and JSON, under CC BY 4.0. They contain no post text and no
          account names.{" "}
          <a
            href="https://github.com/hopeshub/myfriendisai/blob/main/docs/METHODOLOGY.md"
            target="_blank"
            rel="noopener noreferrer"
            className={link}
          >
            The full method
          </a>{" "}
          is written up on GitHub, next to{" "}
          <a href="https://github.com/hopeshub/myfriendisai" target="_blank" rel="noopener noreferrer" className={link}>
            the code and the keyword lists
          </a>
          .
        </p>
        <p>
          To cite it: <em>My Friend Is AI</em> (2026), myfriendisai.com.
        </p>
        <p>
          Page views are counted with Vercel&rsquo;s analytics, which sets no
          cookies.
        </p>
      </Section>

      <p id="changelog" className="scroll-mt-6" style={{ marginTop: 44, borderTop: "1px solid #2A2D3A", paddingTop: 18 }}>
        The{" "}
        <Link href="/changelog" className={link}>
          list of changes
        </Link>{" "}
        covers everything that affects how the charts should be read.
      </p>
    </div>
  );
}
