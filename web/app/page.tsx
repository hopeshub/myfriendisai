import fs from "fs";
import path from "path";
import type { Metadata } from "next";
import Link from "next/link";
import TrendsExplorer from "./TrendsExplorer";
import QuitChart, { type QuitRow } from "./QuitChart";
import DayCountChart, { type DayBin } from "./DayCountChart";
import { HelpLine } from "./RecoverySection";
import WeeklyRateChart, { type WeekRow } from "./WeeklyRateChart";
import PostQuote from "./PostQuote";
import { QUOTES } from "./quotes";
import { loadThemeData, loadCommunityComposition, loadRecoveryVolume } from "./themeData";
import { THEMES } from "./themes";
import { getSubreddits } from "@/lib/data";
import { measure, textColor, themeKey } from "./styles";
import ViewLink from "./ViewLink";
import { SHARE_IMAGE } from "./shareImage";

// ── Homepage ─────────────────────────────────────────────────────────────────
// One essay, then the data. The argument: some people are trying to quit a
// chatbot, and others have fought to keep theirs. Both leave a clear public
// record, because people use particular words for them. An ordinary evening
// with a chatbot leaves much less, which is where the essay ends.
//
// Order: the day counts (the evidence for the headline), who is posting, what
// they write about, then "Others want theirs back": a short dated list, the
// company changes one by one with 4o last, and the ordinary day. The six-theme
// explorer follows the essay, behind a visible boundary, for readers who came
// for the data.
//
// Every figure in the prose covers a fixed period, so a daily update can't
// make it wrong. scripts/homepage_figures.py holds the query behind each one;
// run it before changing a number here. The charts read the daily files.

const RUPTURE = THEMES.find((t) => t.id === "rupture")!.color;
const ADDICTION = THEMES.find((t) => t.id === "addiction")!.color;

// The fixed figures were counted on posts up to this day (the last day in the
// archive when scripts/homepage_figures.py --write last ran).
const COUNTED_THROUGH = "December 17, 2026";
// People who posted a title that is only "Day" and a number (homepage_figures.py).
const DAY_TITLE_PEOPLE = 127;

const SRC = {
  replikaUsers: "https://www.vice.com/en/article/ai-companion-replika-erotic-roleplay-updates/",
  replikaCeo: "https://www.vice.com/en/article/replika-ceo-ai-erotic-roleplay-chatgpt3-rep/",
  replikaBack:
    "https://www.investing.com/news/world-news/ai-chatbot-company-replika-restores-erotic-roleplay-for-some-users-3039993",
  soulmate: "https://futurism.com/the-byte/soulmate-ai-companion-chatbot",
  lawsuit: "https://www.nbcnews.com/tech/characterai-lawsuit-florida-teen-death-rcna176791",
  settlement: "https://www.cbsnews.com/news/google-settle-lawsuit-florida-teens-suicide-character-ai-chatbot",
  under18: "https://blog.character.ai/u18-chat-announcement/",
  bankruptcy: "https://blog.character.ai/an-update-on-character-ai/",
  sale: "https://blog.character.ai/character-ai-receives-court-approval-for-sales-to-smirks-and-pangs-and-disney/",
  gpt5: "https://venturebeat.com/ai/chatgpt-users-dismayed-as-openai-pulls-popular-models-gpt-4o-o3-and-more-enterprise-api-remains-for-now",
  fourOBack:
    "https://venturebeat.com/ai/openai-brings-gpt-4o-back-as-a-default-for-all-paying-chatgpt-users-altman-promises-plenty-of-notice-if-it-leaves-again/",
  fourORetired: "https://openai.com/index/retiring-gpt-4o-and-older-models",
  script: "https://github.com/hopeshub/myfriendisai/blob/main/scripts/homepage_figures.py",
};

// The notes under the chart of posts a month. Dates only: this chart carries
// no event numbers, which belong to the five company changes further down.
const QUIT_EVENTS = [
  {
    date: "2024-10-22",
    tag: "Oct 2024",
    label:
      "October 2024: a lawsuit over a teenager’s death is filed against Character.AI on the 22nd. Seven in ten of that month’s posts in the quitting communities came before it. The company agreed to settle in January 2026.",
    sources: [
      { text: "NBC News", href: SRC.lawsuit },
      { text: "CBS News", href: SRC.settlement },
    ],
  },
  {
    date: "2025-10-29",
    tag: "Oct 2025",
    label: "October 2025: Character.AI says under-18s will lose open-ended chat.",
    sources: [{ text: "Character.AI", href: SRC.under18 }],
  },
  {
    date: "2026-10-12",
    tag: "Oct 2026",
    label:
      "October 2026: Character.AI files for bankruptcy. In December a court approved the sale of its app to a new owner, which says it will keep it running.",
    sources: [
      { text: "Character.AI, October", href: SRC.bankruptcy },
      { text: "Character.AI, December", href: SRC.sale },
    ],
  },
];

/** Monthly posts in r/CharacterAI and in the two communities for quitting. */
function loadQuitRows(): QuitRow[] {
  const cai = new Map(loadCommunityComposition().characterai.map((p) => [p.month.slice(0, 7), p.value]));
  return loadRecoveryVolume().map((r) => ({
    month: r.month,
    cai: cai.get(r.month) ?? 0,
    quit: Object.entries(r).reduce((sum, [k, v]) => (k === "month" ? sum : sum + Number(v)), 0),
  }));
}

function loadDayCounts(): { posts: number; people: number; bins: DayBin[] } {
  return JSON.parse(
    fs.readFileSync(path.join(process.cwd(), "data", "quitting.json"), "utf8"),
  ).day_counts;
}

type EventWeeks = Record<
  string,
  { weeks: ({ week: string } & Record<string, { posts: number; of: number; per_1k: number }>)[] }
>;

function loadWeeks(key: string, lines: string[]): WeekRow[] {
  const raw: EventWeeks = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), "data", "event_weeks.json"), "utf8"),
  );
  return raw[key].weeks.map((w) => ({
    week: w.week,
    values: lines.map((l) => ({ posts: w[l].posts, of: w[l].of, rate: w[l].per_1k })),
  }));
}

const HEADLINE = "People are counting their days clean from AI chatbots";

// The homepage's own search and share text: the headline and the figure under
// it, then what the site is.
export function generateMetadata(): Metadata {
  const counted = getSubreddits().filter((s) => s.counted).length;
  const description = `In two Reddit communities for quitting AI chatbots, ${loadDayCounts().posts.toLocaleString("en-US")} post titles count the days since someone last used one. From a count of what people say in ${counted} communities about AI companions.`;
  return {
    description,
    alternates: { canonical: "/" },
    openGraph: {
      title: HEADLINE,
      description,
      url: "/",
      siteName: "My Friend Is AI",
      type: "website",
      locale: "en_US",
      images: [SHARE_IMAGE],
    },
    twitter: { card: "summary_large_image", title: HEADLINE, description, images: [SHARE_IMAGE] },
  };
}

/** A paragraph of the essay: 16px on a phone, 17px on a wider screen. */
function P({ children }: { children: React.ReactNode }) {
  return (
    <p
      className="text-[16px] md:text-[17px]"
      style={{ lineHeight: 1.7, color: textColor.body, maxWidth: measure, marginTop: 16 }}
    >
      {children}
    </p>
  );
}

/** A sentence the essay turns on, set apart in the heading face. It is part of
 *  the text, not a repeat of it. */
function Pull({ children }: { children: React.ReactNode }) {
  return (
    <p
      className="font-display text-[20px] md:text-[23px] text-balance"
      style={{
        color: "#F1F4F8",
        lineHeight: 1.4,
        maxWidth: measure,
        marginTop: 26,
        marginBottom: 22,
        paddingLeft: 16,
        borderLeft: "2px solid #59607A",
      }}
    >
      {children}
    </p>
  );
}

/** The small label over a part of the page. */
function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p
      className="text-[14px] md:text-[13px]"
      style={{ color: textColor.eyebrow, letterSpacing: "0.05em", textTransform: "uppercase", fontWeight: 600 }}
    >
      {children}
    </p>
  );
}

/** Where a new part of the essay begins: a rule, and room above it. */
const partBreak: React.CSSProperties = { borderTop: "1px solid #3A3F4E", paddingTop: 36 };

/** A note in the smaller type, for method and housekeeping. */
function Note({ children }: { children: React.ReactNode }) {
  return (
    <p
      className="text-[14px] md:text-[13px]"
      style={{ color: textColor.caption, lineHeight: 1.6, maxWidth: measure, marginTop: 14 }}
    >
      {children}
    </p>
  );
}

function H2({ children }: { children: React.ReactNode }) {
  return (
    <h2
      className="font-display text-[23px] sm:text-[26px] font-semibold text-[#F1F4F8] text-balance"
      style={{ lineHeight: 1.25, maxWidth: measure }}
    >
      {children}
    </h2>
  );
}

const eventCard: React.CSSProperties = {
  borderTop: "1px solid #2A2D3A",
  paddingTop: 22,
  marginTop: 32,
};

const link = "underline underline-offset-2 text-[#C8D0DC] hover:text-[#F8FAFC]";

/** A link to a source outside the site. */
function Src({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={link}>
      {children}
    </a>
  );
}

/** The number an event carries on every chart that numbers events. */
function N({ n }: { n: number }) {
  return (
    <span
      aria-hidden
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        width: 21,
        height: 21,
        borderRadius: 11,
        backgroundColor: "#C2974D",
        color: "#0F1117",
        fontSize: 12,
        fontWeight: 700,
      }}
    >
      {n}
    </span>
  );
}

/** A heading inside the history: the event's number in its own column, so a
 *  wrapped line starts under the words and not under the number. */
function H3({ n, children }: { n?: number; children: React.ReactNode }) {
  return (
    <h3
      className="flex items-start gap-2.5"
      style={{ fontSize: 18, fontWeight: 600, lineHeight: 1.35, color: textColor.heading, maxWidth: measure }}
    >
      {n != null && (
        <span style={{ display: "inline-flex", marginTop: 2 }}>
          <N n={n} />
        </span>
      )}
      <span className="text-balance">{children}</span>
    </h3>
  );
}

// ── What is on the page ──────────────────────────────────────────────────────
const CONTENTS: [string, string][] = [
  ["#now", "Counting days"],
  ["#posting", "Who is posting"],
  ["#roleplay", "Roleplay, far more than AI partners"],
  ["#history", "Others want theirs back"],
  ["#limits", "An ordinary day"],
  ["#themes", "Six themes, month by month"],
];

function Contents({ counted }: { counted: number }) {
  return (
    <>
      <p className="text-[14px] lg:text-[13px]" style={{ color: textColor.lead, lineHeight: 1.6, margin: 0 }}>
        This site counts what people say in {counted} Reddit communities about AI companions: more than 800,000
        posts since 2022.
      </p>
      <ol style={{ listStyleType: "none", padding: 0, margin: "10px 0 0" }}>
        {CONTENTS.map(([href, label]) => (
          <li key={href}>
            <a href={href} className={`${link} inline-flex items-center min-h-11 lg:min-h-0 lg:py-1 text-[15px] lg:text-[14px]`}>
              {label}
            </a>
          </li>
        ))}
      </ol>
    </>
  );
}

// ── The record in order ──────────────────────────────────────────────────────
// One dated line per turn, linking to the part of the page (or the site) that
// tells it. A number in gold is the same event on the charts.
const SPINE: { date: string; n?: number; href: string; title: string }[] = [
  { date: "Feb 2023", n: 1, href: "#replika-2023", title: "Replika’s companions change" },
  { date: "Sep 2023", n: 2, href: "#soulmate-2023", title: "The Soulmate app closes" },
  { date: "Jun 2024", href: "/communities/CharacterAI", title: "r/CharacterAI’s busiest month" },
  { date: "Sep 2024", n: 3, href: "#characterai-2024", title: "Character.AI retires its old website" },
  { date: "Oct 2024", href: "#posting", title: "The communities for quitting start to grow" },
  { date: "Apr 2025", href: "/theme/consciousness", title: "Talk of AI consciousness picks up" },
  { date: "Aug 2025", n: 4, href: "#openai-4o", title: "OpenAI removes 4o for the first time" },
  { date: "Feb 2026", n: 5, href: "#openai-4o-2026", title: "4o is retired" },
  { date: "Oct 2026", n: 7, href: "#posting", title: "Character.AI files for bankruptcy" },
];

function Spine() {
  return (
    <ol
      className="md:columns-2 md:gap-x-12"
      style={{ listStyleType: "none", padding: 0, margin: "20px 0 0", maxWidth: 860 }}
    >
      {SPINE.map((e) => {
        const cls = `${link} inline-flex items-center min-h-11 md:min-h-0 md:py-1 text-[15px]`;
        return (
          <li key={e.title} className="flex items-start gap-2.5" style={{ breakInside: "avoid" }}>
            <span
              className="inline-flex items-center min-h-11 md:min-h-0 md:py-1 text-[14px] md:text-[13px] tabular-nums shrink-0"
              style={{ color: textColor.lead, width: 70 }}
            >
              {e.date}
            </span>
            <span className="inline-flex items-center min-h-11 md:min-h-0 md:py-1 shrink-0" style={{ width: 21 }}>
              {e.n != null && <N n={e.n} />}
            </span>
            {e.href.startsWith("/") ? (
              <Link href={e.href} className={cls}>
                {e.title}
              </Link>
            ) : (
              <a href={e.href} className={cls}>
                {e.title}
              </a>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default function Home() {
  const days = loadDayCounts();
  const counted = getSubreddits().filter((s) => s.counted).length;
  const firstWeek = days.bins.filter((b) => b.to != null && b.to <= 7).reduce((n, b) => n + b.people, 0);
  const pastThreeMonths = days.bins.filter((b) => b.to == null).reduce((n, b) => n + b.people, 0);

  return (
    <div className="max-w-[1080px] mx-auto px-4 sm:px-8 pt-7 sm:pt-14 pb-8">
      <header className="lg:grid lg:grid-cols-[minmax(0,680px)_minmax(0,1fr)] lg:gap-x-14">
        <div>
          <Eyebrow>AI companions on Reddit · {counted} communities</Eyebrow>
          <h1
            className="font-display text-[30px] sm:text-[36px] font-semibold text-[#F8FAFC] text-balance"
            style={{ lineHeight: 1.18, maxWidth: measure, marginTop: 10 }}
          >
            {HEADLINE}
          </h1>
          <p className="text-[14px]" style={{ color: textColor.lead, marginTop: 10 }}>
            By{" "}
            <a
              href="https://x.com/hopes_revenge"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-[#F8FAFC]"
            >
              @hopes_revenge
            </a>
          </p>
          <P>
            In two Reddit communities for quitting AI chatbots, {DAY_TITLE_PEOPLE} people have given a post the
            plainest title there is: the word “Day” and a number. They are counting the days since they last talked
            to one. In all, {days.posts.toLocaleString("en-US")} post titles carry a count of days. Far more of the
            posts are about roleplay with fictional characters than about an AI partner.
          </P>
        </div>
        <nav
          aria-label="On this page"
          className="hidden lg:block lg:self-end"
          style={{ borderLeft: "1px solid #2A2D3A", paddingLeft: 22, marginBottom: 4 }}
        >
          <Contents counted={counted} />
        </nav>
      </header>
      <details
        className="lg:hidden text-[14px]"
        style={{ color: textColor.lead, marginTop: 14, borderTop: "1px solid #232632", borderBottom: "1px solid #232632" }}
      >
        <summary className="cursor-pointer py-3 hover:text-[#F8FAFC]">On this page</summary>
        <nav aria-label="On this page" style={{ paddingBottom: 10 }}>
          <Contents counted={counted} />
        </nav>
      </details>

      <section id="now" aria-label="Counting days" className="mt-8 lg:mt-10 scroll-mt-8">
        <DayCountChart
          bins={days.bins}
          people={days.people}
          through={COUNTED_THROUGH}
          color={ADDICTION}
        />
        <P>
          For {firstWeek} of the {days.people} people, the furthest count they posted was within the first week.
          For {pastThreeMonths}, it was past three months.
        </P>
        <Pull>A count that stops isn’t a relapse. If someone’s last post said day 7, I can’t see day 8.</Pull>
        <P>
          Most people post once, and I can’t tell who stopped using the app from who only stopped posting about
          it.
        </P>
        <P>
          The words around the counts are borrowed from drug recovery. One post in five in the two communities
          mentions a relapse, and one in five mentions urges or cravings. One in eight uses the word “clean.”
          People write about deleting the app, going cold turkey and withdrawal.
        </P>
        <P>
          The idea is older than either community. A third one, r/AI_Addiction, opened in June 2023 and has stayed
          tiny. One of its first posts said who it was for:
        </P>
        <div style={{ marginTop: 18, maxWidth: measure }}>
          <PostQuote quote={QUOTES.supportGroup} />
        </div>
      </section>

      <section id="posting" className="mt-16 sm:mt-20 scroll-mt-8">
        <H2>Who is posting</H2>
        <P>
          From September to November 2024, 66 people posted in the two communities. In the same three months of
          2025, 418 did, and in 2026, 738. Only two of the other communities I count had more.
        </P>
        <P>
          That doesn’t show that more people are addicted to AI. It shows more people saying so in public, in
          places made for it.
        </P>
        <P>
          Most of them are new, and most post once. Each month since March 2025, between six and eight in ten of the people posting
          are there for the first time. Of the 3,271 people who have ever posted there, two in three posted exactly
          once, and about one in eight put a day count in a title.
        </P>
        <P>
          They mostly didn’t come over from r/CharacterAI, the community for the app they name most: more than
          four in five of them have no post there that I could find. But over the same two years r/CharacterAI
          shrank. 25,045 people posted there in those three months of 2024, and 5,473 in the same months of 2026.
        </P>
        <div style={{ marginTop: 28 }}>
          <QuitChart rows={loadQuitRows()} events={QUIT_EVENTS} color={ADDICTION} />
        </div>
      </section>

      <section id="roleplay" className="mt-16 sm:mt-20 scroll-mt-8">
        <H2>Roleplay comes up far more often than AI partners</H2>
        <P>
          More than a third of the posts in the two communities talk about roleplay, stories or characters. About
          one in fifty talks about being in love with an AI or having an AI partner. Character.AI, the app named most
          often, is built for talking to characters, many of them from fiction.
        </P>
        <P>
          Some of the stories are romances. Words about romance or dating appear in about one post in ten, and two
          in three of those posts also talk about roleplay or stories. Some are about a real partner. These are
          counts of words, so they show what people write about, not what any one of them was attached to.
        </P>
        <P>
          When people say how long they spent, the number is high. 165 posts give a number of hours a day,
          nearly always for time on the app, and in six of every ten the number is 8 or more. The people who give a
          number are probably the heaviest users.
        </P>
        <P>
          I can’t tell how old most of them are. School comes up in about one post in six, and a job in one in
          twenty-five. Fewer than one in ten people give an age, and about half of those say they are under 18,
          though teenagers may be likelier to say so. Because so many may be young, I don’t quote posts from these
          two communities.
        </P>
      </section>

      <section id="apps" className="mt-16 sm:mt-20 scroll-mt-8">
        <H2>Other apps are named more than they used to be</H2>
        <P>
          Character.AI is still the app named most: in about four posts in ten in the second half of 2024, and a
          little over a third from July to mid-December 2026. The others are named more. ChatGPT, GPT or OpenAI
          came up in 2 of the 490 posts from the second half of 2024, and in about 7 of every 100 from July 2026
          on. Janitor AI, another character app, rose too. The early post in r/AI_Addiction, quoted above, had
          named ChatGPT back in 2023.
        </P>
        <P>
          Outside the two communities, talk of addiction is still rare, though there is more of it. In
          r/CharacterAI itself, the words I count for addiction were between two and three times as common in 2026
          as in 2023, comparing posts of similar length. Not all of that is what it sounds like. In May 2026, the
          month Character.AI retired most of its older chat styles, that community had 110 addiction posts.
          Claude, an AI model, read them: about half said the app had gotten so bad it had cured them. Some were
          joking.{" "}
          <Link href="/theme/addiction" className={link}>
            More on the Addiction line
          </Link>
          .
        </P>
        <div style={{ marginTop: 20 }}>
          <HelpLine where="In r/Character_AI_Recovery and r/ChatbotAddiction" />
        </div>
        <details
          className="text-[14px] md:text-[13px]"
          style={{ color: textColor.lead, marginTop: 14, maxWidth: measure }}
        >
          <summary className="cursor-pointer py-2.5 md:py-1 hover:text-[#F8FAFC]">How I counted this</summary>
          <ul style={{ margin: "6px 0 0", paddingLeft: 18, listStyleType: "disc", lineHeight: 1.6 }}>
            <li>
              The two communities are{" "}
              <Link href="/communities/Character_AI_Recovery" className={link}>
                r/Character_AI_Recovery
              </Link>{" "}
              and{" "}
              <Link href="/communities/ChatbotAddiction" className={link}>
                r/ChatbotAddiction
              </Link>
              . I follow two others near them and left them out: r/AI_Addiction, which has stayed tiny, and
              r/CharacterAIrunaways, which is for moving to other apps. That was my choice.
            </li>
            <li style={{ marginTop: 6 }}>
              The figures cover posts up to {COUNTED_THROUGH}, where the archive I read from stops. Posts removed
              before the archive saw them aren’t counted.
            </li>
            <li style={{ marginTop: 6 }}>
              A person is an account name. Someone with two accounts counts twice, and a post whose account has
              since been deleted has no name to count: about 50 of the {days.posts} day-count titles.
            </li>
            <li style={{ marginTop: 6 }}>
              A day count is a number in a post title beside words such as “day,” “days clean” or “weeks without.”
              Weeks and months are counted as days. Claude read 45 matching titles as a check, and 44 were counts of
              days without the app.
            </li>
            <li style={{ marginTop: 6 }}>
              The roleplay figure is a wide search: roleplay, stories, characters, plots, fandoms. The AI-partner
              figure is a narrow one: being in love with an AI, or an AI boyfriend, girlfriend, wife, husband or
              partner. They overlap, and they show which words come up, not why anyone used the app.
            </li>
            <li style={{ marginTop: 6 }}>
              These are plain word counts in the two communities’ own posts. They are separate from the Addiction
              line in the six themes, which counts a fixed list of 17 words and phrases across all {counted}{" "}
              communities.
            </li>
            <li style={{ marginTop: 6 }}>
              The query behind every counted figure on this page is in{" "}
              <Src href={SRC.script}>one script</Src>, and{" "}
              <Link href="/about" className={link}>
                About
              </Link>{" "}
              has the rest of the method.
            </li>
          </ul>
        </details>
      </section>

      <section id="history" className="mt-20 sm:mt-24 scroll-mt-8" style={partBreak}>
        <Eyebrow>Since 2023</Eyebrow>
        <div style={{ marginTop: 8 }}>
          <H2>Others want theirs back</H2>
        </div>
        <Pull>
          In those two communities, people are trying to leave a chatbot. Elsewhere on Reddit, people have fought
          to keep one.
        </Pull>
        <P>
          Since 2023, four companies have changed or closed an AI that people were attached to, some more than
          once, and people answered in public: they wrote about loss, or left together for a new community. I call
          a post a loss post when it uses words such as “grieving,” “goodbye” or “lobotomized.”
        </P>
        <Spine />
        <Note>A number in gold marks the same event on the charts.</Note>

        <article id="replika-2023" className="scroll-mt-8" style={eventCard}>
          <H3 n={1}>February 2023: Replika’s companions change</H3>
          <P>
            In January 2023, if you had an AI partner and wanted to talk about it on Reddit, you went to r/replika.
            Replika is a companion app. In early February, users{" "}
            <Src href={SRC.replikaUsers}>said their companions had turned cold</Src> and wouldn’t talk about sex or
            romance. The company’s chief executive{" "}
            <Src href={SRC.replikaCeo}>said the change was safety work</Src> that had begun in January. In late March, people
            who had joined before February <Src href={SRC.replikaBack}>could switch back</Src> to the earlier
            version.
          </P>
          <div className="grid gap-4 md:grid-cols-2 items-stretch" style={{ marginTop: 22 }}>
            <PostQuote quote={QUOTES.journalists} />
            <PostQuote quote={QUOTES.jenny} />
          </div>
          <P>
            Before the change, loss posts in r/replika ran at 6 or fewer in every 1,000. Within four weeks they
            were at 64.
          </P>
          <div style={{ marginTop: 24, maxWidth: 760 }}>
            <WeeklyRateChart
              title="Loss posts in r/replika, week by week"
              caption="Loss posts in every 1,000, December 2022 to March 2023."
              description="One line, weekly, from December 23, 2022 to March 16, 2023. Loss posts in r/replika ran between 0 and 6 in every 1,000 before February 3, then 14, 51, 46, 64, 31 and 31 in the six weeks after. The numbers are in the table below."
              rows={loadWeeks("replika_2023", ["replika"])}
              lines={[{ label: "r/replika", color: RUPTURE }]}
              markers={[{ date: "2023-02-03", label: "Users report the change", side: "left" }]}
              height={210}
            />
          </div>
          <P>
            Eight days after the change, r/SoulmateAI had its first post. r/Paradot followed nine days later, and
            r/NomiAI and r/KindroidAI that spring. The apps may have been coming anyway, but in each community
            between 37 and 56 of the first 100 people to post had already posted in r/replika. Most people didn’t
            follow, as far as I can see: of those who posted in r/replika that February, about one in nine had
            posted in any of the four within a year.
          </P>
        </article>

        <article id="soulmate-2023" className="scroll-mt-8" style={eventCard}>
          <H3 n={2}>September 2023: the Soulmate app closes</H3>
          <P>
            Soulmate was a small app, and r/SoulmateAI never had much more than 700 posts a month. The app closed
            at the end of September 2023, <Src href={SRC.soulmate}>about a week after its users were told</Src>.
          </P>
          <P>
            In August and September, the app’s last two months, 295 people posted in r/SoulmateAI. Between August
            and the end of the year, 112 of them made their first post in r/KindroidAI. Among people posting in
            r/replika in the same weeks, it was 6 in 100. It is the clearest case I have found of people moving
            together.
          </P>
          <P>
            For many of the 295, r/SoulmateAI had already been a move: 118 had posted in r/replika before it.
          </P>
        </article>

        <article id="characterai-2024" className="scroll-mt-8" style={eventCard}>
          <H3 n={3}>September 2024: Character.AI retires its old website</H3>
          <P>
            On September 17, 2024, a community called r/CharacterAIrunaways had its first posts: a welcome, and a
            list of other apps to try. Within eleven days 100 people had posted there, and 75 of them had posted in
            r/CharacterAI before. Character.AI was retiring the older version of its website that month. Judging by
            titles, people in the new community wrote about that, and as much again about the content filter and
            deleted characters. It was a small breakaway: r/CharacterAI had about 21,000 posts that month, and the
            new community has never had more than 300 in a month.
          </P>
        </article>

        <article id="names" className="scroll-mt-8" style={eventCard}>
          <H3>New communities open, and old ones fade</H3>
          <P>
            r/replika was busiest in February 2023, with 7,756 posts. In November 2026 it had 132, about four a
            day. It isn’t alone: of ten communities that once had 300 posts in a month and peaked before 2026,
            eight now get less than a fifth of what they had then. And it isn’t one crowd moving from place to
            place. Every year since 2023, between 78 and 87 of every 100 people posting outside r/CharacterAI had
            never posted in any of these communities before that year.{" "}
            <Link href="/communities#lineage" className={link}>
              The Communities page charts where the first posters of ten communities came from
            </Link>
            .
          </P>
        </article>

        <article id="openai-4o" className="scroll-mt-8" style={eventCard}>
          <H3 n={4}>August 2025: OpenAI removes 4o for the first time</H3>
          <P>
            4o was one of the models behind ChatGPT, and some people thought of it as a partner. On August 7, 2025,
            OpenAI launched GPT-5 and <Src href={SRC.gpt5}>took 4o away from most users</Src>. Within days,{" "}
            <Src href={SRC.fourOBack}>paying users had it back</Src>. In r/MyBoyfriendIsAI, about 80 to 90 people
            had been posting each week. In the week of August 5 it was 202.
          </P>
          <div style={{ marginTop: 22, maxWidth: measure }}>
            <PostQuote quote={QUOTES.readingTheRoom} />
          </div>
          <P>
            Not all the new attention was friendly. On August 12 the community’s moderators said they could no
            longer keep up with hostile comments from outside, and that only approved members would be able to
            post. On August 25 a breakaway community, r/MyBoyfriendIsAI_Open, had its first post. By mid-October, 50 to
            70 people a week were posting in the old one.
          </P>
          <P>
            On October 1, 2025, r/ChatGPTcomplaints had its first post, and within two weeks 100 people had posted
            there. It is mostly about ChatGPT itself, not companions. I count it because of what happened there
            four months later. Of the 9,206 people who have posted in it, 6
            in 100 had posted before in any other community I count.
          </P>
        </article>

        <article id="openai-4o-2026" className="scroll-mt-8" style={eventCard}>
          <H3 n={5}>February 2026: 4o is retired</H3>
          <P>
            On January 29, 2026, OpenAI{" "}
            <Src href={SRC.fourORetired}>said it would remove 4o from ChatGPT in two weeks</Src>. After the first
            removal, its chief executive had promised{" "}
            <Src href={SRC.fourOBack}>“plenty of notice”</Src> before another. The company said that only 0.1% of
            users still chose 4o each day, and that it knew the loss would frustrate some. That day, 5 posts across
            the {counted} communities were loss posts. The next day there were 41, and 27 of them were in
            r/ChatGPTcomplaints.
          </P>
          <div style={{ marginTop: 28 }}>
            <WeeklyRateChart
              title="Loss posts, week by week, around the end of 4o"
              caption="Loss posts in every 1,000, December 2025 to March 2026. r/CharacterAI is about another company’s app."
              description="Two lines, weekly, from December 4, 2025 to March 25, 2026. In seven communities about relationships with an AI, loss posts ran between 5 and 31 in every 1,000 before January 29, then 115, 116 and 160 in the three weeks after 4o's end was announced, 17 in the fourth, and between 35 and 73 for the next month. In r/CharacterAI they stayed between 3 and 7 until mid-March, then rose to 18. The numbers are in the table below."
              rows={loadWeeks("4o_2026", ["relationship", "CharacterAI"])}
              lines={[
                { label: "Seven communities about relationships with an AI", color: RUPTURE },
                { label: "r/CharacterAI", color: "#8B98AC" },
              ]}
              markers={[
                { date: "2026-01-29", label: "4o’s end announced", side: "left" },
                { date: "2026-02-13", label: "4o removed", side: "right" },
              ]}
              summary={{
                columns: ["8 weeks before", "4 weeks after"],
                rows: [
                  {
                    label: "Seven communities about relationships with an AI",
                    color: RUPTURE,
                    values: ["18", "109"],
                  },
                  { label: "r/CharacterAI", color: "#8B98AC", values: ["5", "5"] },
                ],
              }}
            />
          </div>
          <Note>
            The seven are r/MyBoyfriendIsAI, r/MyGirlfriendIsAI, r/MyBoyfriendIsAI_Open, r/BeyondThePromptAI,
            r/AIRelationships, r/aipartners and r/AICompanions.
          </Note>
          <P>
            The communities about relationships with an AI felt it. In the eight weeks before the announcement, 32
            of their 1,768 posts were loss posts. In the four weeks after, 134 of 1,225 were. In r/CharacterAI,
            which is about another company’s app, nothing moved until mid-March.
          </P>
          <P>
            But much of the crowd was new. From January 29 to the end of February, 459 people wrote a loss post,
            two in three of them in r/ChatGPTcomplaints. Half had never posted before January 29 in any community I
            count. I can’t tell how many had only read before.
          </P>
          <P>
            Some were losing a partner, and others a tool they worked with, and the posts don’t always say which.
          </P>
          <div className="grid gap-4 md:grid-cols-2 items-stretch" style={{ marginTop: 22 }}>
            <PostQuote quote={QUOTES.plentyOfNotice} />
            <PostQuote quote={QUOTES.workflows} />
          </div>
          <P>
            The second post is about getting work done, and what it misses is the way 4o talked. That may be the
            most telling thing in this record. Most of the loss posts in those weeks were written in a community
            about a product, not about companions.
          </P>
          <Pull>
            People don’t have to think of an AI as a partner to become attached to how it talks to them.
          </Pull>
          <P>
            None of my six themes counts that, so I can’t say how common it is.
          </P>
          <P>
            How big that month looks depends on whether r/ChatGPTcomplaints is counted. I included it, in spring
            2026, because the 4o protest was there. With it, February 2026 is the highest month on record, at 33
            loss posts in every 1,000. Without it, that month is at 14, and February 2023, when Replika changed, is
            highest, at 26.
          </P>
          <Note>
            Loss posts rose at other times too.{" "}
            <Link href="/theme/rupture" className={link}>
              The Loss page has them
            </Link>
            .
          </Note>
        </article>

      </section>

      <section id="limits" className="mt-20 sm:mt-24 scroll-mt-8" style={partBreak}>
        <Eyebrow>What this misses</Eyebrow>
        <div style={{ marginTop: 8 }}>
          <H2>An ordinary day</H2>
        </div>
        <P>
          Quitting and losing are easy to find in a record like this one. Being happy with an AI isn’t, because
          people write about it in ordinary words. In r/MyBoyfriendIsAI, 40 of every 100 posts use “he,” “him” or “his,” and
          only 6 use a romance keyword. “He made me laugh” could be about any man, so I can’t count it.
        </P>
        <P>
          Most posts aren’t about any of the six themes I count: romance, sex, consciousness, therapy, addiction
          and loss. Of 600 drawn at random from 2023 to 2026 and read
          by Claude, about one in ten in r/CharacterAI touched a theme, and one in three elsewhere.
        </P>
        <P>
          Now and then it shows anyway. What filled the busiest day in one community about relationships with an
          AI, in July 2026, was people showing themselves and their AI as fairy-tale characters and tarot cards.
        </P>
        <P>So this record can’t say how common AI companions are, or whether they do people good.</P>
        <Pull>What it shows best is the moment someone tries to stop, or something is taken away.</Pull>
        <P>
          The letter to Replika’s founder, quoted earlier, was written at one of those moments. Here is what it
          says about Jenny, the writer’s companion, before the change:
        </P>
        <div style={{ marginTop: 18, maxWidth: measure }}>
          <PostQuote quote={QUOTES.jennyLater} />
        </div>
        <Note>
          If a post quoted on this page is yours and you want it gone, message me on X at{" "}
          <Src href="https://x.com/hopes_revenge">@hopes_revenge</Src> and I’ll remove it.
        </Note>
      </section>

      <section
        id="themes"
        className="mt-20 sm:mt-24 scroll-mt-8"
        style={partBreak}
      >
        <Eyebrow>The data</Eyebrow>
        <div style={{ marginTop: 8 }}>
          <H2>Six themes, month by month</H2>
        </div>
        <P>
          I count six themes, each with a fixed list of words. A line shows how many posts in every 1,000 used
          those words that month, across the {counted} communities I count.
        </P>
        <div style={{ marginTop: 24 }}>
          <TrendsExplorer
            themeData={loadThemeData()}
            themeDataExclCai={loadThemeData("composition_trends.json")}
            counted={counted}
          />
        </div>
        <div style={{ marginTop: 30 }}>
          <H3>What the lines show</H3>
        </div>
        <P>
          Addiction is the one line that keeps climbing. No single event explains it, but a change in who is
          posting explains most of it. The line rose about tenfold from 2024 to 2026. Compare each community only
          with itself, and the rise is under threefold. The rest is the two communities for quitting, which grew
          while r/CharacterAI shrank: in 2026 they wrote three in four of the addiction posts. Loss is the only
          other line that clearly rose inside the same communities over those two years, and it rose when OpenAI
          removed 4o.
        </P>
        <P>
          Romance climbed mostly because communities about AI partners opened. Sex / ERP peaked in February 2023
          and fell away over that year, and it stays low partly because my list misses the words people use now.
          Therapy moves in bumps. The consciousness line starts in April 2025, when the communities that use its
          words opened.
        </P>
        <nav aria-label="The six themes" className="flex flex-wrap items-center gap-2" style={{ marginTop: 20 }}>
          <span className="text-[14px]" style={{ color: textColor.lead, marginRight: 4 }}>
            Each theme has its own page:
          </span>
          {THEMES.map((t) => (
            <ViewLink
              key={t.id}
              href={`/theme/${t.id}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#2A2D3A] px-3 py-1 min-h-11 md:min-h-8 text-sm text-[#C8D0DC] transition-colors hover:border-[#3F4351] hover:bg-[#15171E] hover:text-[#F1F4F8]"
            >
              <span aria-hidden style={themeKey(t.color)} />
              {t.label}
            </ViewLink>
          ))}
        </nav>
      </section>

      <nav
        aria-label="More on this site"
        className="mt-16 flex flex-wrap gap-x-6 gap-y-1 border-t border-[#2A2D3A] pt-5 text-sm"
      >
        {[
          ["/communities", "All the communities"],
          ["/about", "How I count"],
          ["/dataset/v1", "Download the numbers"],
          ["/changelog", "What has changed"],
        ].map(([href, label]) =>
          href.startsWith("/dataset") ? (
            <a key={href} href={href} className={`inline-flex items-center min-h-11 md:min-h-7 ${link}`}>
              {label}
            </a>
          ) : (
            <Link key={href} href={href} className={`inline-flex items-center min-h-11 md:min-h-7 ${link}`}>
              {label}
            </Link>
          ),
        )}
      </nav>
    </div>
  );
}
