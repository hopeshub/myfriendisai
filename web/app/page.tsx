import fs from "fs";
import path from "path";
import Link from "next/link";
import TrendsExplorer from "./TrendsExplorer";
import { OthersVolume } from "./PostVolumeChart";
import LineageChart from "./LineageChart";
import { loadLineage, LINEAGE_EVENTS } from "./lineage";
import RecoverySection, { HelpLine } from "./RecoverySection";
import WeeklyRateChart, { type WeekRow } from "./WeeklyRateChart";
import PostQuote from "./PostQuote";
import { QUOTES } from "./quotes";
import { loadThemeData, loadCommunityComposition, loadRecoveryVolume } from "./themeData";
import { THEMES } from "./themes";
import { getSubreddits } from "@/lib/data";
import { introParagraph, measure, textColor, themeKey } from "./styles";

// ── Homepage ─────────────────────────────────────────────────────────────────
// One page, read top to bottom: the communities keep being replaced; the four
// times a company changed or closed an AI, and who turned up where afterwards;
// most people are new; the people trying to quit; all six lines; and what the
// count can't hear.
//
// Every figure in the prose covers a fixed period, so a daily update can't
// make it wrong. scripts/homepage_figures.py holds the query behind each one;
// run it before changing a number here.

const RUPTURE = THEMES.find((t) => t.id === "rupture")!.color;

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

export default function Home() {
  const volume = loadCommunityComposition();
  const lineage = loadLineage();
  const counted = getSubreddits().filter((s) => s.counted).length;

  return (
    <div className="max-w-[1080px] mx-auto px-4 sm:px-8 pt-10 sm:pt-14 pb-8">
      <header>
        <h1
          className="font-display text-[30px] sm:text-[36px] font-semibold text-[#F8FAFC]"
          style={{ lineHeight: 1.18, maxWidth: measure }}
        >
          When the AI is the relationship, not the tool
        </h1>
        <P>
          In January 2023, if you had an AI partner and wanted to talk about it
          on Reddit, you went to r/replika. Today r/replika gets about four
          posts a day. Sixteen other communities get at least one, and fourteen
          of them didn&rsquo;t exist then.
        </P>
        <P>
          Three times in two years, a company changed or closed an AI that
          people were attached to, and people from the old community turned up
          together in a new one. When OpenAI removed 4o, the pattern broke. The
          protest gathered in a community about ChatGPT itself, and two in
          three of the people who wrote about the loss had never posted in any
          of the other communities I follow.
        </P>
        <P>
          These are public posts. They can&rsquo;t show how common AI
          companions are, or whether they do people good.
        </P>
        <nav aria-label="The six themes" className="flex flex-wrap gap-2" style={{ marginTop: 24 }}>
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
      </header>

      <section className="mt-16">
        <H2>The names keep changing</H2>
        <P>
          I follow {counted} communities. Here are ten of them, each new one
          under the community its first posters came from.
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
          46,000 in 2025 and 61,000 in the first eleven months of 2026. In
          January 2023, r/replika wrote 96 of every 100. In November 2026 the
          largest community, r/ChatGPTcomplaints, wrote 37.
        </P>
        <P>
          r/CharacterAI is a world of its own. Character.AI is an app for
          talking to characters, many of them from fiction, and its community
          has written seven in ten of all the posts I count. Judging by post
          titles, 19 of its 20 busiest days were days the app was down. It has
          shrunk as well, from 33,836 posts in June 2024 to 2,323 in November
          2026.
        </P>
      </section>

      <section className="mt-20">
        <H2>Four times a company changed or closed an AI</H2>

        <article style={{ ...eventCard, marginTop: 20 }}>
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
            I call these loss posts.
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

        <article style={eventCard}>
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

        <article style={eventCard}>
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

        <article style={eventCard}>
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

      <section className="mt-20">
        <H2>Most people are new</H2>
        <P>
          The white lines on the chart come from each community&rsquo;s first
          100 posters. The people who came later were different. In the small
          communities that opened in early 2023, about four in ten later
          posters had posted somewhere else I follow first. In the larger ones
          it was far fewer: 15 in 100 in r/NomiAI, 21 in r/KindroidAI and 6 in
          r/ChatGPTcomplaints.
        </P>
        <P>
          Across the whole record, 96 of every 100 accounts posted in only one
          of these communities, and more than half posted exactly once. Leave
          out the accounts seen only in r/CharacterAI and it is still 87 in
          100. Every year since 2023, about four in five of the people posting
          outside r/CharacterAI had never posted in any of these communities
          before that year.
        </P>
        <P>
          So the people who can be seen moving are a minority. They started
          the new communities. Most of those who made them busy were arriving
          for the first time, and most of those who stopped posting in an old
          one never turned up in another.
        </P>
        <P>
          These counts match public account names, so they miss anyone who
          changed accounts, only reads, or went somewhere I don&rsquo;t follow.
          I chose the communities in spring 2026, so one that had already died
          is missing, and anyone who left for it looks as if they stopped. I
          publish only totals.
        </P>
        <div style={{ marginTop: 28 }}>
          <OthersVolume composition={volume.composition} />
        </div>
      </section>

      <section className="mt-20">
        <H2>Places to quit</H2>
        <div style={{ marginTop: 18, maxWidth: measure }}>
          <PostQuote quote={QUOTES.supportGroup} />
        </div>
        <P>
          Two larger communities, r/ChatbotAddiction and
          r/Character_AI_Recovery, had opened by the end of 2023 and stayed
          almost silent until autumn 2024. About 30 people posted in them in
          October 2024, 180 in October 2025 and 300 in October 2026. Of the
          first 100 people to post in each, 21 and 24 had posted in
          r/CharacterAI. Among those who came later, about four in five had no
          earlier post in the other communities I follow. Fewer than one in
          ten people give an age. About half of those say they are under 18,
          but teenagers may be likelier to say so, and I can&rsquo;t tell how
          old the rest are.
        </P>
        <P>
          In 2026 these communities wrote three in four of the posts on the
          addiction line below. Addiction words have spread inside
          r/CharacterAI too. Among posts of similar length, they were between
          two and three times as common in 2026 as in 2023, though less common
          since July. That may not mean more people are addicted. Claude, an AI
          model, read that community&rsquo;s 110 addiction posts from May 2026:
          about half said the app had got so bad it cured them, some of them
          joking.
        </P>
        <div style={{ marginTop: 28 }}>
          <RecoverySection data={loadRecoveryVolume()} />
        </div>
        <div style={{ marginTop: 18 }}>
          <HelpLine />
        </div>
      </section>

      <section id="themes" className="mt-20 scroll-mt-8">
        <H2>Six themes, month by month</H2>
        <P>
          I count six themes, each with a fixed list of words. A line shows how
          many posts in every 1,000 used them that month. The loss posts above
          are the rupture line.
        </P>
        <P>
          Within the same communities, only addiction and rupture have clearly
          risen since 2024. Romance climbed mostly because communities about AI
          partners opened. Sex / ERP peaked in February 2023 and fell away over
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

      <section className="mt-20">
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
