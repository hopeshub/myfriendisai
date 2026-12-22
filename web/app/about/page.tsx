import type { Metadata } from "next";
import Link from "next/link";
import { getSiteMeta, getSubreddits } from "@/lib/data";
import { dayLabel, isStale, monthLabel } from "@/lib/metrics";
import { measure, textColor } from "../styles";
import { CHANGELOG } from "../changelog";

const DESCRIPTION =
  "What this site counts, how the words were chosen and checked, and what the charts can't tell you.";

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
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "About — My Friend Is AI",
    description: DESCRIPTION,
    images: ["/opengraph-image"],
  },
};

const link = "text-foreground underline underline-offset-2 hover:opacity-80 transition-opacity";

const CONTENTS = [
  ["who", "Who makes it"],
  ["limits", "What it can’t tell you"],
  ["words", "How the words were checked"],
  ["communities", "Which communities"],
  ["verification", "How to read the lines"],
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
  // The archive outage that began on this date. The note leaves the page by
  // itself once newer posts arrive.
  const paused = date_end === "2026-12-17" && isStale(date_end);

  return (
    <div
      className="mx-auto px-4 sm:px-6 py-10 sm:py-14"
      style={{ maxWidth: measure + 48, fontSize: 16, lineHeight: 1.7, color: textColor.body }}
    >
      <h1
        className="font-display text-foreground text-[28px] sm:text-[34px]"
        style={{ fontWeight: 600, lineHeight: 1.2 }}
      >
        What this site counts, and what it can&rsquo;t tell you
      </h1>
      <p style={{ marginTop: 16 }}>
        I follow {counted} Reddit communities, most of them about AI companions,
        and count how often six themes come up: romance, sex, consciousness,
        therapy, addiction and losing an AI. A post counts toward a theme if its
        title or text contains one of that theme&rsquo;s words. When a line
        rises, a larger share of posts is using them.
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
          helped build the site, analyze the numbers and draft the text.
          Anthropic competes with OpenAI, whose products feature here, so judge
          what I say about them with that in mind. I&rsquo;m on X at{" "}
          <a href="https://x.com/hopes_revenge" target="_blank" rel="noopener noreferrer" className={link}>
            @hopes_revenge
          </a>
          .
        </p>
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
              "People write about addiction in words I can count, and about losing an AI within the same few weeks. They write about being content in ordinary words, at any time, so the count misses most of it.",
            ],
            [
              "What people in general think.",
              "I chose these communities, and they lean toward people for whom an AI matters a lot.",
            ],
            [
              "Where everyone went.",
              "When I say people moved from one community to another, a computer matched public account names. I publish only totals, never for groups under 20. Anyone who changed accounts, or only reads, is missed.",
            ],
          ]}
        />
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
          The six themes are my choice, and they lean toward the parts that carry
          weight. Most of what people post is more ordinary: bug reports, tips,
          which app to use.
        </p>
      </Section>

      <Section id="communities" title="Which communities">
        <p>
          In r/ChatGPT, &ldquo;my boyfriend&rdquo; usually means a person. In
          r/MyBoyfriendIsAI it usually means the AI. The words are the same, so I
          count only in communities where an AI companion is the usual subject.
        </p>
        <p>
          One of the largest, r/ChatGPTcomplaints, is mostly about ChatGPT
          itself. I included it because the protest over 4o was there, and it now
          weighs heavily on several lines. I chose the communities and the words
          in spring 2026, after most of the events the charts show.
        </p>
        <p>
          I follow {all.length - counted} more for context and leave them out of
          the theme lines: large general AI communities, communities that argue
          for or against AI, two that are mostly spam or bot listings, one about
          writing erotica, and r/therapyGPT, which would supply about 40% of the
          therapy line from under 2% of the posts.{" "}
          <Link href="/communities" className={link}>
            All the communities
          </Link>
          .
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
              "Claude read 600 posts drawn at random. Depending on the theme, the words had caught from about one in twenty to just over one in three of the posts about it. Each theme page gives its own figure.",
            ],
            [
              "Some matches are wrong.",
              "About one in three for therapy, nearly one in four for rupture, fewer for the rest.",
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
      </Section>

      <Section id="data" title="Data and code">
        {paused && (
          <div
            id="paused"
            className="space-y-3 rounded-lg scroll-mt-6"
            style={{ border: "1px solid #2A2D3A", backgroundColor: "#15171E", padding: "14px 18px" }}
          >
            <p>
              <strong style={{ color: textColor.heading, fontWeight: 600 }}>
                Data paused since {dayLabel(date_end)}.
              </strong>{" "}
              Since June 2026 every post here has come from Arctic Shift, a
              volunteer-run archive, and it stopped receiving posts that day. I
              don&rsquo;t know when it will start again. If it
              comes back with the missing days, I&rsquo;ll collect them.
            </p>
            <p>
              Until then nothing later is counted. OpenAI set December 23 for
              retiring GPT-5.6 from ChatGPT, and these charts can&rsquo;t show how
              people take it. The charts stop at {monthLabel(last_complete_month)};
              December won&rsquo;t be drawn unless every day of it comes in.
            </p>
          </div>
        )}
        <p>
          Posts up to early 2026 come from two public archives, PullPush and
          Arctic Shift. From March to May 2026 I collected them from Reddit
          directly. Reddit closed that route at the end of May, and since then
          everything has come from Arctic Shift. When it stops, or my own
          collection does, a line at the top of every page says so. The missing
          days are asked for again for 90 days, and any month that still has
          missing days is left out of the charts.
        </p>
        <p>
          The monthly numbers behind the charts are free to download at{" "}
          <a href="/dataset/v1" className={link}>
            /dataset/v1
          </a>{" "}
          as CSV and JSON, under CC BY 4.0. They contain no post text and no
          account names. The full method is in{" "}
          <a href="/dataset/v1/METHODOLOGY.md" className={link}>
            METHODOLOGY.md
          </a>
          , and the code and keyword lists are on{" "}
          <a href="https://github.com/hopeshub/myfriendisai" target="_blank" rel="noopener noreferrer" className={link}>
            GitHub
          </a>
          .
        </p>
        <p>
          To cite it: <em>My Friend Is AI</em> (2026), myfriendisai.com. Page
          views are counted with Vercel&rsquo;s analytics, which sets no cookies.
        </p>
      </Section>

      <p id="changelog" className="scroll-mt-6" style={{ marginTop: 44, borderTop: "1px solid #2A2D3A", paddingTop: 18 }}>
        Latest change, {CHANGELOG[0].date}: {CHANGELOG[0].title}.{" "}
        <Link href="/changelog" className={link}>
          All changes
        </Link>
      </p>
    </div>
  );
}
