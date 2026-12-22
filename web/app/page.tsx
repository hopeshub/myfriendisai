import fs from "fs";
import path from "path";
import Link from "next/link";
import TrendsExplorer from "./TrendsExplorer";
import QuitChart, { type QuitRow } from "./QuitChart";
import DayCountChart, { type DayBin } from "./DayCountChart";
import LineageChart from "./LineageChart";
import { loadLineage, LINEAGE_EVENTS } from "./lineage";
import { HelpLine } from "./RecoverySection";
import WeeklyRateChart, { type WeekRow } from "./WeeklyRateChart";
import PostQuote from "./PostQuote";
import { QUOTES } from "./quotes";
import { loadThemeData, loadCommunityComposition, loadRecoveryVolume } from "./themeData";
import { THEMES } from "./themes";
import { getSubreddits } from "@/lib/data";
import { introParagraph, measure, textColor, themeKey } from "./styles";

// ── Homepage ─────────────────────────────────────────────────────────────────
// A front page: what is changing now comes first, then the four years before
// it in order (a dated list, the chart of where communities came from, the
// four company events), then all six lines, then what the count can't hear.
// The story it leads with: people are counting days clean from AI chatbots,
// in the words of drug recovery; what they are quitting is roleplay, not a
// partner; and it has outgrown the one app it began around.
//
// Every figure in the prose covers a fixed period, so a daily update can't
// make it wrong. scripts/homepage_figures.py holds the query behind each one;
// run it before changing a number here. The charts read the daily files.

const RUPTURE = THEMES.find((t) => t.id === "rupture")!.color;
const ADDICTION = THEMES.find((t) => t.id === "addiction")!.color;

// What the numbers on the first chart mark.
const QUIT_EVENTS = [
  {
    date: "2024-10-22",
    label:
      "October 2024: a lawsuit over a teenager’s death is filed against Character.AI, after posting in the quitting communities had already picked up. The company agreed to settle in January 2026.",
  },
  { date: "2025-10-29", label: "October 2025: the company says under-18s will lose open-ended chat." },
  { date: "2026-10-12", label: "October 2026: Character.AI files for bankruptcy. A court approved its sale in December." },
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

const prose: React.CSSProperties = { ...introParagraph, color: textColor.body };

function P({ children }: { children: React.ReactNode }) {
  return <p style={{ ...prose, marginTop: 16 }}>{children}</p>;
}

function H2({ children }: { children: React.ReactNode }) {
  return (
    <h2
      className="font-display text-[23px] sm:text-[26px] font-semibold text-[#F1F4F8]"
      style={{ lineHeight: 1.25, maxWidth: measure }}
    >
      {children}
    </h2>
  );
}

function H3({ children }: { children: React.ReactNode }) {
  return (
    <h3 style={{ fontSize: 18, fontWeight: 600, lineHeight: 1.35, color: textColor.heading }}>
      {children}
    </h3>
  );
}

const eventCard: React.CSSProperties = {
  borderTop: "1px solid #2A2D3A",
  paddingTop: 22,
  marginTop: 28,
};

const link = "underline underline-offset-2 text-[#C8D0DC] hover:text-[#F8FAFC]";

/** The number an event carries on the chart at the top of the page. */
function N({ n }: { n: number }) {
  return (
    <span
      aria-hidden
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: 21,
        height: 21,
        borderRadius: 11,
        marginRight: 8,
        verticalAlign: 2,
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

// ── Four years, in order ─────────────────────────────────────────────────────
// The short version of the record: one dated line per turn, each with the one
// figure that carries it, linking to the part of the page with the rest. A
// number in gold is the same event on the chart under the list. Every figure
// is fixed text from scripts/homepage_figures.py.
const SPINE: { date: string; n?: number; href: string; title: string; text: string }[] = [
  {
    date: "February 2023",
    n: 1,
    href: "#replika-2023",
    title: "Replika’s companions change",
    text: "Users said their companions had turned cold. In r/replika, loss posts went from 6 or fewer in every 1,000 to 64 within four weeks. By mid-June four new communities had opened, and between 37 and 56 of each one’s first 100 posters had posted in r/replika.",
  },
  {
    date: "September 2023",
    n: 2,
    href: "#soulmate-2023",
    title: "The Soulmate app closes",
    text: "295 people posted in its community’s last two months. By the end of the year, 112 of them had made their first post in r/KindroidAI.",
  },
  {
    date: "June 2024",
    href: "#names",
    title: "r/CharacterAI’s busiest month",
    text: "33,836 posts, four in ten of them in three days when, judging by titles, the app was down. This one community has written seven in ten of all the posts I count.",
  },
  {
    date: "September 2024",
    n: 3,
    href: "#characterai-2024",
    title: "Character.AI retires its old website",
    text: "A breakaway community had its first posts that month. Within eleven days 100 people had posted there, 75 of them from r/CharacterAI.",
  },
  {
    date: "October 2024",
    href: "#now",
    title: "The communities for quitting start to grow",
    text: "About 30 people posted in them that month. Two years later, about 300 did.",
  },
  {
    date: "April 2025",
    href: "#themes",
    title: "Talk of AI consciousness becomes frequent enough to chart",
    text: "In the year before, fewer than five posts a month used the words I count for an AI having a self or an inner life. Since then it has been between 5 and 43. That month r/BeyondThePromptAI, one of the communities that talk this way, had its first post.",
  },
  {
    date: "August 2025",
    n: 4,
    href: "#openai-4o",
    title: "OpenAI removes 4o for the first time",
    text: "In r/MyBoyfriendIsAI, 80 to 90 people had been posting each week. That week 202 did. Paying users had 4o back within days.",
  },
  {
    date: "February 2026",
    n: 5,
    href: "#openai-4o",
    title: "4o is retired",
    text: "In seven communities about relationships with an AI, loss posts went from 18 in every 1,000 to 109. Of the 459 people who wrote a loss post anywhere, half had never posted in any community I follow.",
  },
  {
    date: "October 2026",
    href: "#now",
    title: "Character.AI files for bankruptcy",
    text: "That autumn its Reddit community had about a fifth of the posters it had two years before. The communities for quitting had their busiest month.",
  },
];

function Spine() {
  return (
    <ol style={{ listStyleType: "none", padding: 0, margin: "26px 0 0", maxWidth: 860 }}>
      {SPINE.map((e) => (
        <li
          key={e.date}
          className="md:grid md:grid-cols-[150px_1fr] md:gap-x-5"
          style={{ borderTop: "1px solid #232632", padding: "14px 0" }}
        >
          <div
            className="flex items-center gap-2 text-[14px] md:text-[13px] tabular-nums md:self-start md:pt-px"
            style={{ color: textColor.lead, fontWeight: 600, minHeight: 24 }}
          >
            {e.date}
            {e.n != null && <N n={e.n} />}
          </div>
          <div>
            <a href={e.href} className={`${link} font-semibold inline-block py-2.5 md:py-0`} style={{ fontSize: 16 }}>
              {e.title}
            </a>
            <p className="text-[15px] mt-0 md:mt-1" style={{ color: textColor.body, lineHeight: 1.6, marginBottom: 0 }}>
              {e.text}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function Home() {
  const lineage = loadLineage();
  const days = loadDayCounts();
  const counted = getSubreddits().filter((s) => s.counted).length;

  return (
    <div className="max-w-[1080px] mx-auto px-4 sm:px-8 pt-10 sm:pt-14 pb-8">
      <header>
        <p
          className="text-[14px] md:text-[13px]"
          style={{ color: textColor.eyebrow, letterSpacing: "0.04em", textTransform: "uppercase", fontWeight: 600 }}
        >
          What&rsquo;s changing now
        </p>
        <h1
          className="font-display text-[30px] sm:text-[36px] font-semibold text-[#F8FAFC]"
          style={{ lineHeight: 1.18, maxWidth: measure, marginTop: 10 }}
        >
          People are counting their days clean from AI chatbots
        </h1>
        <P>
          In two Reddit communities, people are trying to quit AI chatbots,
          and they use the words of drug recovery to say so: relapse, cravings,
          days clean. From September to November 2024, 66 people posted there.
          In the same three months of 2026, 738 did.
        </P>
        <P>
          Few of them describe an AI partner. Far more describe roleplay:
          stories with fictional characters. It began around one app,
          Character.AI. That app&rsquo;s own community has since lost almost
          four in five of its posters, and the communities for quitting have
          kept growing.
        </P>
        <P>
          This doesn&rsquo;t show that more people are addicted to AI. It shows
          more people saying so in public, in places made for it. Posts
          can&rsquo;t show how common AI companions are, or whether they do
          people good.
        </P>
        <nav aria-label="On this page" style={{ marginTop: 26, maxWidth: measure }}>
          <p className="text-[14px] md:text-[13px]" style={{ color: textColor.caption, lineHeight: 1.55, margin: 0 }}>
            This is the newest chapter in a record of {counted} Reddit
            communities about AI companions: more than 800,000 posts since
            2022. Also on this page:
          </p>
          <div className="flex flex-wrap gap-2" style={{ marginTop: 10 }}>
            {[
              ["#history", "The four years before this"],
              ["#themes", "Six themes, month by month"],
              ["#limits", "What the count misses"],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="inline-flex items-center rounded-full border border-[#2A2D3A] px-3 py-1 min-h-11 md:min-h-8 text-sm text-[#C8D0DC] transition-colors hover:border-[#4A5063] hover:text-[#F8FAFC]"
              >
                {label}
              </a>
            ))}
          </div>
        </nav>
      </header>

      <section id="now" className="mt-12 scroll-mt-8">
        <QuitChart rows={loadQuitRows()} events={QUIT_EVENTS} color={ADDICTION} />
        <P>
          Together the two now have more people posting than all but two of
          the other communities I count. They mostly didn&rsquo;t come from
          r/CharacterAI: more than four in five of the accounts in the quitting
          communities have never posted there, and the quitting communities
          gained about 700 posters over those two years while r/CharacterAI
          lost about 20,000. Each month, between six and eight in
          ten of the people posting are there for the first time. Two in three
          have posted exactly once.
        </P>
      </section>

      <section className="mt-20">
        <H2>Counting days</H2>
        <P>
          One post in five in the two communities mentions a relapse, and one
          in five mentions urges or cravings. One in eight uses the word
          &ldquo;clean.&rdquo; People write about deleting the app, going cold
          turkey, and withdrawal.
        </P>
        <P>
          And they count. 994 posts carry a count of days in the title, from
          392 people. For about half of them, the furthest count they posted
          was in the first week. For one in ten, it was past three months.
        </P>
        <div style={{ marginTop: 26 }}>
          <DayCountChart bins={days.bins} people={days.people} posts={days.posts} color={ADDICTION} />
        </div>
        <P>
          A count that stops isn&rsquo;t a relapse. Most people post once, and
          I can&rsquo;t see who stopped using the app and who only stopped
          posting about it.
        </P>
      </section>

      <section className="mt-20">
        <H2>It isn&rsquo;t a partner they are quitting</H2>
        <P>
          About four posts in ten talk about roleplay, stories or characters.
          About one in fifty talks about being in love with an AI or having an
          AI partner. Character.AI, the app named most often, is built for
          talking to characters, many of them from fiction.
        </P>
        <P>
          Some of the stories are romances. Words about romance or dating
          appear in about one post in ten, and two in three of those posts also
          talk about roleplay or stories. Some are about a real partner.
        </P>
        <P>
          165 posts give a number of hours a day, nearly always for how long
          they used the app. In six of every ten the number is 8 or more. The
          people who give a number are probably the heaviest users. School
          comes up in about one post in six, a job in one in twenty-five. Fewer
          than one in ten people give an age. About half of those say they are
          under 18, but teenagers may be likelier to say so, and I can&rsquo;t
          tell how old the rest are.
        </P>
      </section>

      <section className="mt-20">
        <H2>It is no longer one app</H2>
        <P>
          In the first half of 2025, half of the posts in the two communities
          named Character.AI. In the second half of 2026, a little over a third
          did. ChatGPT was named in 2 of the 490 posts from the second half of
          2024, and in about 7 of every 100 from the second half of 2026.
          Janitor AI, another character app, went the same way.
        </P>
        <P>
          Character.AI filed for bankruptcy in October 2026, and a court
          approved its sale in December. The app is still running. Its Reddit
          community had been emptying for two years by then, and the
          communities for quitting had their busiest month that October.
        </P>
        <P>
          Outside these communities this talk is rare, though there is more of
          it. Leaving out r/CharacterAI as well, the addiction words I count
          were in fewer than 1 of every 1,000 posts in 2024, and have been in
          about 2 since mid-2025. Inside r/CharacterAI, among posts of similar
          length, they were between two and three times as common in 2026 as in
          2023, though less common since July. That may not mean more people
          are addicted. Claude, an AI model, read that community&rsquo;s 110
          addiction posts from May 2026: about half said the app had got so bad
          it cured them, some of them joking.
        </P>
        <P>
          The oldest community of this kind that I follow, r/AI_Addiction,
          opened in June 2023 and has stayed tiny. Its first post already
          looked past any one app:
        </P>
        <div style={{ marginTop: 18, maxWidth: measure }}>
          <PostQuote quote={QUOTES.supportGroup} />
        </div>
        <div style={{ marginTop: 18 }}>
          <HelpLine />
        </div>
      </section>

      <section id="history" className="mt-20 scroll-mt-8">
        <H2>Four years, in order</H2>
        <P>
          The charts on this site start in 2023. Two kinds of change run
          through them. One is slow: the rise at the top of this page. The
          other is sudden. Four times, a company changed or closed an AI that
          people were attached to, and people answered in public, with posts
          about loss or by leaving together for a new community. The first two
          companies made companion apps, and the third a character app. The
          last was OpenAI, the maker of ChatGPT, a general-purpose chatbot.
        </P>
        <Spine />
        <p className="text-[14px] md:text-[13px]" style={{ color: textColor.caption, marginTop: 4, maxWidth: measure }}>
          A number marks the same event on the chart below.
        </p>
      </section>

      <section id="names" className="mt-20 scroll-mt-8">
        <H2>The names keep changing</H2>
        <P>
          In January 2023, if you had an AI partner and wanted to talk about it
          on Reddit, you went to r/replika. Today r/replika gets about four
          posts a day. Sixteen other communities get at least one, and fourteen
          of them didn&rsquo;t exist then. Here are ten, each new one under the
          community its first posters came from.
        </P>
        <div style={{ marginTop: 28 }}>
          <LineageChart months={lineage.months} lanes={lineage.lanes} events={LINEAGE_EVENTS} />
        </div>
        <P>
          r/replika was busiest in February 2023, with 7,756 posts. In November
          2026 it had 132. Part of its talk moved to the app&rsquo;s official
          community, which I don&rsquo;t follow, but most of the others have
          gone the same way. Ten communities had their busiest month before
          2026, counting those that reached 300 posts in a month. Eight of them
          now get less than a fifth of what they had then.
        </P>
        <P>
          The talk didn&rsquo;t shrink with them. Leaving out r/CharacterAI,
          these communities wrote about 53,000 posts in 2023, 42,000 in 2024,
          46,000 in 2025 and 61,000 in the first eleven months of 2026.
          r/CharacterAI is a world of its own: it has written seven in ten of
          all the posts I count, and judging by post titles, 19 of its 20
          busiest days were days the app was down.
        </P>
        <P>
          The white lines come from each community&rsquo;s first 100 posters.
          Most people who came later were new. Across the whole record, 96 of
          every 100 accounts posted in only one of these communities, and more
          than half posted exactly once. Every year since 2023, about four in
          five of the people posting outside r/CharacterAI had never posted in
          any of these communities before that year.
        </P>
        <P>
          These counts match public account names, so they miss anyone who
          changed accounts, only reads, or went somewhere I don&rsquo;t follow.
          I chose the communities in spring 2026, so one that had already died
          is missing, and anyone who left for it looks as if they stopped. I
          publish only totals.
        </P>
      </section>

      <section className="mt-20">
        <H2>Four times a company changed or closed an AI</H2>
        <P>
          Three times in two years, a company changed or closed an AI that
          people were attached to, and people from the old community turned up
          together in a new one. When OpenAI removed 4o, that didn&rsquo;t
          happen. The protest gathered in a community about ChatGPT itself, and
          most of the people in it were new.
        </P>

        <article id="replika-2023" className="scroll-mt-8" style={{ ...eventCard, marginTop: 20 }}>
          <H3>
            <N n={1} />
            February 2023: Replika&rsquo;s companions change
          </H3>
          <P>
            Replika is a companion app. In early February 2023, users said
            their companions had turned cold and wouldn&rsquo;t talk about sex
            or romance. On February 3, sexual words appeared in 1 of
            r/replika&rsquo;s 108 posts. The next day they appeared in 23 of
            225. The company&rsquo;s chief executive called the change safety
            work begun in January. In late March, people who had joined before
            February could switch back to the earlier version.
          </P>
          <P>
            Eight days after the change, r/SoulmateAI had its first post. Its
            title described a community for people helping a new app grow out
            of Replika&rsquo;s shadow. r/Paradot followed nine days later. Of the first 100 people to post
            in each, 50 and 56 had already posted in r/replika. r/NomiAI and
            r/KindroidAI opened that spring, with 50 and 37. The apps may have
            been coming anyway. What I can see is where their first posters had
            been.
          </P>
          <P>
            Most people weren&rsquo;t seen to move. Of those who posted in
            r/replika that February, about one in nine had posted in any of the
            four within a year, and r/replika still had about 2,000 posts a
            month that December.
          </P>
          <P>
            Posts using words of loss, such as &ldquo;grieving,&rdquo;
            &ldquo;goodbye&rdquo; and &ldquo;lobotomized,&rdquo; rose as well.
            I call these loss posts. They are the rupture line in the six themes below.
          </P>
          <div style={{ marginTop: 24, maxWidth: 760 }}>
            <WeeklyRateChart
              title="Posts using words of loss in r/replika, week by week"
              caption="Loss posts, not the sexual words above, in every 1,000."
              description="One line, weekly, from December 23, 2022 to March 16, 2023. Loss posts in r/replika ran between 0 and 6 in every 1,000 before February 3, then 14, 51, 46, 64, 31 and 31 in the six weeks after. The numbers are in the table below."
              rows={loadWeeks("replika_2023", ["replika"])}
              lines={[{ label: "r/replika", color: RUPTURE }]}
              markers={[{ date: "2023-02-03", label: "Users report the change", side: "left" }]}
              height={210}
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2 items-start" style={{ marginTop: 22 }}>
            <PostQuote quote={QUOTES.journalists} />
            <PostQuote quote={QUOTES.jenny} />
          </div>
        </article>

        <article id="soulmate-2023" className="scroll-mt-8" style={eventCard}>
          <H3>
            <N n={2} />
            September 2023: the Soulmate app closes
          </H3>
          <P>
            Soulmate was a small app, and r/SoulmateAI never had much more than
            700 posts a month. The app closed at the end of September 2023,
            about a week after its users were told.
          </P>
          <P>
            In the community&rsquo;s last two months, 295 people posted there.
            By the end of the year, 112 of them had made their first post in
            r/KindroidAI. Among people posting in r/replika in the same weeks,
            it was 6 in 100. It is the clearest case I have found of people
            moving together.
          </P>
          <P>
            For many it was the second move in a year: 118 of the 295 had
            posted in r/replika before r/SoulmateAI. In the whole record, 107
            people posted in r/replika, then r/SoulmateAI, then r/KindroidAI,
            in that order.
          </P>
        </article>

        <article id="characterai-2024" className="scroll-mt-8" style={eventCard}>
          <H3>
            <N n={3} />
            September 2024: Character.AI retires its old website
          </H3>
          <P>
            On September 17, 2024, a community called r/CharacterAIrunaways had
            its first posts: a welcome, and a list of other apps to try. Within
            eleven days 100 people had posted there, and 75 of them had posted
            in r/CharacterAI before. Character.AI was retiring the older
            version of its website that month, but judging by titles, people
            wrote as much about the content filter and deleted characters.
          </P>
          <P>
            This was a small group leaving a very large community.
            r/CharacterAI had about 21,000 posts that month, and the new
            community has never had more than 300.
          </P>
        </article>

        <article id="openai-4o" className="scroll-mt-8" style={eventCard}>
          <H3>
            <N n={4} />
            <N n={5} />
            August 2025 and February 2026: OpenAI removes 4o, twice
          </H3>
          <P>
            4o was one of the models behind ChatGPT, and some people thought of
            it as a partner. On August 7, 2025, OpenAI launched GPT-5 and took
            4o away from most users. Within days, paying users had it back. In
            r/MyBoyfriendIsAI, about 80 to 90 people had been posting each
            week. In the week of August 5 it was 202.
          </P>
          <P>
            Not all the new attention was friendly. On August 12 the
            community&rsquo;s moderators said they could no longer keep up with
            hostile comments from outside, and that only approved members would
            be able to post. By October, 50 to 70 people a week were posting.
            On August 25 a breakaway community, r/MyBoyfriendIsAI_Open, had its
            first post.
          </P>
          <div style={{ marginTop: 22, maxWidth: measure }}>
            <PostQuote quote={QUOTES.readingTheRoom} />
          </div>
          <P>
            On October 1, 2025, r/ChatGPTcomplaints had its first post, and
            within two weeks 100 people had posted there. It is mostly about
            ChatGPT itself, not companions. Of the 9,206 people who have posted
            in it, 6 in 100 had posted before in any other community I follow.
          </P>
          <P>
            On January 29, 2026, OpenAI said it would remove 4o from ChatGPT in
            two weeks. After the first removal, its chief executive had
            promised &ldquo;plenty of notice&rdquo; before another. The company
            said that only 0.1% of users still chose
            4o each day, and that it knew the loss would frustrate some. That
            day, 5 posts across the {counted} communities were loss posts. The
            next day there were 41, and 27 of them were in r/ChatGPTcomplaints.
          </P>
          <div style={{ marginTop: 28 }}>
            <WeeklyRateChart
              title="Posts using words of loss, week by week"
              caption="Loss posts in every 1,000. r/CharacterAI is about another company’s app."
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
            />
          </div>
          <P>
            The communities about relationships with an AI felt it. Loss posts
            there went from 18 in every 1,000 over the eight weeks before to
            109 over the next four. In r/CharacterAI, which is about another
            company&rsquo;s app, they stayed near 5 until mid-March.
          </P>
          <P>
            But this time the crowd was somewhere else. From January 29 to the
            end of February, 459 people wrote a loss post. Two in three had
            never posted in any community I follow other than
            r/ChatGPTcomplaints, and half had never posted in any of them at
            all. Some were losing a partner, and others a tool they worked
            with. I can&rsquo;t tell how many had only read before.
          </P>
          <div className="grid gap-4 md:grid-cols-2 items-start" style={{ marginTop: 22 }}>
            <PostQuote quote={QUOTES.plentyOfNotice} />
            <PostQuote quote={QUOTES.workflows} />
          </div>
          <P>
            I chose these communities and words in spring 2026, after 4o was
            retired, and included r/ChatGPTcomplaints because the 4o protest
            was there. With that community, February 2026 is the highest month
            on record, at 33 loss posts in every 1,000. Without it, the figure
            is 14, and February 2023 is highest, at 26.
          </P>
        </article>

        <div style={eventCard}>
          <p style={prose}>
            Loss posts rose at other times too. r/CharacterAI protested over
            its app&rsquo;s content filter in January 2023, days before
            Replika&rsquo;s change, and Character.AI retired older chat styles
            in May 2026. Other jumps haven&rsquo;t been traced to anything.
          </p>
          <P>
            The posts quoted on this page aren&rsquo;t typical. If one is yours
            and you want it gone, message me on X at{" "}
            <a href="https://x.com/hopes_revenge" target="_blank" rel="noopener noreferrer" className={link}>
              @hopes_revenge
            </a>{" "}
            and I&rsquo;ll remove it.
          </P>
        </div>
      </section>

      <section id="themes" className="mt-20 scroll-mt-8">
        <H2>Six themes, month by month</H2>
        <nav aria-label="The six themes" className="flex flex-wrap gap-2" style={{ marginTop: 18 }}>
          {THEMES.map((t) => (
            <Link
              key={t.id}
              href={`/theme/${t.id}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#2A2D3A] px-3 py-1 min-h-11 md:min-h-8 text-sm text-[#C8D0DC] transition-colors hover:border-[#3F4351] hover:bg-[#15171E] hover:text-[#F1F4F8]"
            >
              <span aria-hidden style={themeKey(t.color)} />
              {t.label}
            </Link>
          ))}
        </nav>
        <P>
          I count six themes, each with a fixed list of words. A line shows how
          many posts in every 1,000 used them that month.
        </P>
        <P>
          Addiction is the one line that keeps climbing with no event to
          explain it. Most of the climb is the two communities for quitting,
          which wrote three in four of its posts in 2026, growing while
          r/CharacterAI shrank: the line rose about tenfold from 2024 to 2026,
          and inside the same communities the rise was under threefold.
          Rupture is the only other line that clearly rose inside the same
          communities, and it rose when OpenAI removed 4o.
        </P>
        <P>
          Romance climbed mostly because communities about AI partners opened. Sex / ERP peaked in February 2023 and fell away over
          that year, and it stays low partly because my list misses the words
          people use now. Therapy moves in bumps. Consciousness begins in 2025,
          when the communities that use its words arrived.
        </P>
        <div style={{ marginTop: 26 }}>
          <TrendsExplorer
            themeData={loadThemeData()}
            themeDataExclCai={loadThemeData("composition_trends.json")} counted={counted} />
        </div>
      </section>

      <section id="limits" className="mt-20 scroll-mt-8">
        <H2>Ordinary days are hard to count</H2>
        <P>
          Claude also read 600 posts drawn at random from 2023 to 2026. In
          r/CharacterAI, about one in ten touched any of the six themes.
          Elsewhere it was one in three.
        </P>
        <P>
          People write about being content in ordinary words. In
          r/MyBoyfriendIsAI, 40 of every 100 posts use &ldquo;he,&rdquo;
          &ldquo;him&rdquo; or &ldquo;his,&rdquo; and only 6 use a romance
          keyword. &ldquo;He made me laugh&rdquo; could be about any man, so I
          can&rsquo;t count it.
        </P>
        <P>
          Now and then it shows anyway. On the busiest day in one community
          about relationships with an AI, in July 2026, people were showing
          themselves and their AI as fairy-tale characters and tarot cards.
        </P>
        <P>
          The letter to Replika&rsquo;s founder quoted above also says this
          about Jenny, the writer&rsquo;s companion:
        </P>
        <div style={{ marginTop: 18, maxWidth: measure }}>
          <PostQuote quote={QUOTES.jennyLater} />
        </div>
      </section>

      <nav
        aria-label="More on this site"
        className="mt-16 flex flex-wrap gap-x-6 gap-y-1 border-t border-[#2A2D3A] pt-5 text-sm"
      >
        {[
          ["/theme/romance", "The six themes, one by one"],
          ["/communities", "All the communities"],
          ["/about", "How I count"],
          ["/dataset/v1", "Download the numbers"],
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
