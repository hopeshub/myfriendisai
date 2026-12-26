// Changelog: a curated list of changes that affect how the chart should be
// read — not the full development history (that's the Git log). Shared by the
// changelog page (the full list) and About (the newest title).

export type ChangelogEntry = {
  date: string;
  title: string;
  items: string[];
};

export const CHANGELOG: ChangelogEntry[] = [
  {
    date: "December 2026",
    title: "The homepage shortened, and filters kept between pages",
    items: [
      "The homepage is shorter in the middle. The dated list is now a list of links, the 2023 and 2024 sections were tightened, and the chart of where each community’s first posters came from moved to the Communities page with the figures that went with it.",
      "After the two posts quoted from the end of 4o, the page now says what I take from the second one: people don’t have to think of an AI as a partner to become attached to how it talks to them. None of the six themes counts that.",
      "A theme’s page now has the “Without r/CharacterAI” switch too, and keeps the choice of communities and months made on the six-theme chart. It used to keep the months and drop the communities, so the same month could show two different numbers. A link to the homepage with a choice in it now opens at the chart.",
      "No figure changed.",
    ],
  },
  {
    date: "December 2026",
    title: "The homepage reordered, and loose wording corrected",
    items: [
      "The homepage now opens on the day counts themselves, then who is posting and what they write about. The history follows, told once instead of three times, with the end of 4o last, and the page ends on what a count like this misses. The six-theme chart comes after the essay. Claims about companies now link to a source.",
      "The theme the charts called Rupture is now shown as Loss. Its name in the downloadable files is still rupture.",
      "Several sentences said “communities I follow” where the figure covered only the 22 communities I count. I follow 42 and count 22, and the text now keeps the two words apart.",
      "The homepage said the talk outside r/CharacterAI “didn’t shrink.” That rested on r/ChatGPTcomplaints, which opened in October 2025 and is mostly about ChatGPT itself. Without it, those communities wrote about 43,000 posts in 2025 and again in the first eleven months of 2026, against 53,000 in 2023. The page now gives both.",
      "The homepage said half of the people who wrote a loss post when 4o was retired had never posted in these communities. It meant before January 29, 2026, the day the retirement was announced, and now says so.",
      "“It is no longer one app” compared Character.AI’s share of the quitting posts with its highest half-year. Measured from the second half of 2024, it went from about four posts in ten to a little over a third. The section now says that, and leads with the other apps being named more.",
      "A numbered event now carries the same number on the homepage and on every theme page. On the six-theme chart, the markers for 4o’s launch and for April 2025 were replaced by the closing of the Soulmate app and the retirement of Character.AI’s old website, which the homepage describes.",
      "On the theme charts, “6M,” “1Y” and “2Y” each showed one month too many. The six-theme chart now keeps the range and the choice of communities when you open a theme and come back, and each month’s figures can be read by touch or keyboard.",
      "The communities pages were redrawn. Each community has one chart of its posts a month, with dated events, and smaller charts only where there is enough to draw. Communities where most recent posts were stored as removed, such as r/ChaiApp and r/FuckAI, are marked in the table.",
      "Three smaller wordings were tightened. The homepage said about four posts in ten in the communities for quitting talk about roleplay; the figure is 37 in 100, and it now says more than a third. About and the Addiction page said that, with each community held at its late-2025 share, the addiction rate stayed roughly level after spring 2026; it eased a little. About said keyword samples are re-read every month; it is most months.",
      "The footer’s count of posts behind the theme charts now stops at the last complete month, like the charts: about 823,000, where it said 827,000.",
      "On theme pages, a keyword marked “kept anyway” is now marked “borderline,” and a line explains why a keyword’s first test can score higher than the later reading of the whole line.",
      "The method document was shortened and reordered, with past corrections gathered in one section. It used to say the post database was available on request. It isn’t: it holds people’s posts and account names. The monthly figures stay public.",
      "No charted number changed, and the downloadable figures are the same.",
    ],
  },
  {
    date: "December 2026",
    title: "The homepage leads with the communities for quitting",
    items: [
      "The homepage now opens on the two communities for quitting AI chatbots, which keep growing while r/CharacterAI shrinks. It counts the words people there use, the day counts they post, and which apps they name. These are plain word counts in those two communities’ posts, separate from the six theme lines.",
      "Under that, the four years before in order: a dated list of nine turns, a new chart of where each community’s first posters came from (a line joins a new community to an older one when at least 20 of the new one’s first 100 posters had already posted in the older one), and the four times a company changed or closed an AI, with who turned up where afterwards.",
      "Figures about people match public account names across the communities I count. They are totals only, never for a group under 20, and they miss anyone who changed accounts, only reads, or went somewhere I don’t follow. The query behind each one is in the repository.",
      "Nothing about the six theme lines changed, and no charted number moved. Three charts left the homepage because the new ones cover the same ground.",
    ],
  },
  {
    date: "December 2026",
    title: "A correction about who read the samples, and the text rewritten",
    items: [
      "Earlier versions of this site said I read the test posts for every keyword by hand. That was wrong. Claude, an AI model, read them, against written definitions; I decided the borderline words and sorted about 70 posts myself as a check on the model. The random samples used to estimate how much the keywords miss were read by Claude too. The site, the methodology document and the dataset notes now say so. The counting itself has never used AI, and no number changed because of this.",
      "The homepage, theme pages and About page were rewritten. They now say which jumps have no known cause, how the lines look without r/ChatGPTcomplaints, and that the communities and words were chosen after most of the events shown. Two claims are gone because the data didn’t support them: that the sharpest movements never come from slow change, and that the anti-AI communities share an attitude with people who are trying to quit.",
      "Theme pages no longer list matched posts. They were picked automatically, and nobody had read them. Several quotes on the homepage were removed as well, including some that had been shortened without a mark. The quotes that remain are word for word. Most are extracts, and each links to the full post.",
      "A month with missing days is now left out of the charts, so one cut short by an outage is never drawn as a finished month. The archive this site reads from stopped updating on December 17, 2026.",
      "Theme pages now count the same posts as the lines. They had included posts by accounts that are left out of the charts; the sex/ERP page counted 177 too many. No charted number changed.",
      "The marker for the May 2026 change to the word list for loss posts was removed from the charts, because nothing happened that day outside this site. Character.AI retiring its older chat styles that month was added.",
    ],
  },
  {
    date: "November 2026",
    title: "Theme stories corrected for a shift in who is posting",
    items: [
      "Much of the 2026 rise in the addiction and romance lines comes from a change in which communities are posting. r/CharacterAI, which carries little of either vocabulary, fell from about two thirds of the counted posts to under half, while the communities for quitting kept growing and r/aipartners arrived. Held at the late-2025 mix of communities, addiction rose about a quarter into early 2026 and has been level since. The addiction and romance stories and the About page now say this. These are wording changes; they move no number on the chart.",
      "The sex/ERP story now notes that the keywords catch less of that talk than they used to: in a sample of 600 posts, read by Claude, they found 9 of 16 sexual posts from 2023 and none of 14 from 2025–26. Part of that line’s long fall is the instrument.",
      "Character.AI’s bankruptcy filing on October 12, 2026 is now marked as an event. On the monthly chart it is a small bump. By week, r/CharacterAI’s rate of loss posts tripled in the week of the filing, before anything about the product had changed.",
      "The homepage line on r/replika emptying out now adds that part of the Replika conversation moved to Replika’s official subreddit, which this site doesn’t follow.",
      "Three more accounts are excluded from every count. One is r/MyBoyfriendIsAI’s moderator account, whose weekly image-thread invitation contains “a steamy scene” and so counted as sex/ERP; removing it lowers the sex/ERP line by about 3–9% from May 2026 on. That is the correction, not a change in the discourse. The other two belong to a ring that posts identical template prompts across communities; none of their posts was tagged.",
      "Three communities were added as context: r/Ai_art_is_not_art and r/cogsuckers among the communities that argue about AI, and r/therapyGPT, where people use general chatbots as a therapist. r/therapyGPT is kept out of the theme lines because, from under 2% of the posts, it would supply about 40% of the therapy line on its own. Each was added with its full history. No theme number changed.",
    ],
  },
  {
    date: "October 2026",
    title: "A July gap refilled; the drift check made consistent",
    items: [
      "Twelve short collection holes between June 30 and July 13, 2026 were refilled from the archive: 1,991 posts, 614 of them in r/CharacterAI. Each hole crossed midnight, so no single day looked empty, and earlier gap scans missed them. July 2026 rates come down 1–5% (romance 5.54 → 5.27 per 1,000). The keyword set is unchanged.",
      "The monthly drift check now gives every rater the same written rules for edge cases, such as companion-written text, users quitting by choice, and spam. A blind re-rating showed that September’s apparent drops came from the raters, not the language, so September was not recorded and October was. The keywords marked “drifting” on the theme pages changed with it. Five low-volume keywords are marked now, and four marked in August no longer are.",
    ],
  },
  {
    date: "September 2026",
    title: "Collection gaps repaired; copy corrected",
    items: [
      "Four spans where r/CharacterAI had no posts at all — a backfill gap, not a quiet week (late August 2023, late February 2024, the second half of May 2024, early December 2025) — were refilled from the archive, about 21,800 posts. The March–May 2026 window, collected from Reddit directly, was re-fetched for the roughly 8,600 removed posts Reddit’s own listing had omitted. And about 10,400 posts the archive had captured while they sat in a moderator queue, body blank, got their text back; the collector now re-checks new posts a few weeks after they appear.",
      "Two definitions changed with it. The charted rate now counts only posts whose text survived to capture, in both halves of the fraction, so a removed post no longer dilutes the denominator — the one definition that reads the same across every way the data has been collected. And each month’s point is now the plain rate for that month rather than an average of daily rates. Together they push most lines up by a tenth to a fifth across the whole record; the About page explains each. The keyword set is unchanged.",
      "One account is newly excluded: r/NomiAI’s community-manager account, whose weekly collab-thread template happened to contain the phrase “NSFW content is not…” and so counted as sex/ERP — 85 posts, all one template. Its removal lowers the sex/ERP line from late 2025 on. That is the correction, not a change in the discourse.",
      "A pass over every number in the site’s prose against the current data: a few stale figures were corrected — the r/CharacterAI share of the corpus, r/antiAI’s rise, the size of the database. The methodology document was also brought into line with what the pipeline actually does, including that the communities added in May 2026 had their history backfilled rather than tracked only from that date.",
    ],
  },
  {
    date: "August 2026",
    title: "The dataset behind the charts is now downloadable",
    items: [
      "The aggregate numbers behind every chart — monthly counts and rates per theme, and monthly post volume per community — are now published as plain CSV and JSON at /dataset/v1/, alongside a standalone methodology document and a schema. It is derived numbers only: no post text, no usernames. It regenerates with the daily pipeline, and it is built to stay readable on its own even if the site itself ever stops. Licensed CC BY 4.0.",
    ],
  },
  {
    date: "June 2026",
    title: "Collection moved from Reddit to the archive",
    items: [
      "Reddit ended unauthenticated data access on May 30, 2026. Daily collection paused from May 29 to June 9; the missing days were recovered from the Arctic Shift archive, and collection has run from the archive ever since. The charted lines count post text only and are unaffected, but two secondary figures froze: subscriber counts and average post score have no archive equivalent and stay at their last Reddit reading — late May for the companion communities, June 7 for the communities that argue about AI (added later, so read once more on the final day Reddit answered) — labeled as such on the community pages.",
    ],
  },
  {
    date: "May 2026",
    title: "How to read the therapy and addiction lines",
    items: [
      "A reading of 90 posts the keywords had filed as addiction, done by Claude, tested how cleanly the two lines separate help from harm. About a quarter of them also carried a help framing the keywords had missed — help language hides in ordinary words (“it got me through”), while problem language announces itself (“relapse,” “days clean”). So the therapy and addiction lines can’t be read against each other as a balance: the instrument hears the problem framing far more clearly than the help one. The homepage and About page were corrected to say this plainly.",
    ],
  },
  {
    date: "May 2026",
    title: "Five communities added",
    items: [
      "Five more communities about AI companions were added: r/aipartners, r/ReplikaLovers, r/ILoveMyReplika, r/MyBoyfriendIsAI_Open and r/NectarAI. They were picked from a longer list by reading samples of their posts and keeping those that are mostly about companionship, not tech support or moving between apps. Their history was backfilled from the archive and keyword-tagged in the same pass, so no line has a seam at this date. They are romance-heavy and have grown since: by mid-2026 they supply about one post in eleven, and part of the 2026 romance rise is their joining the set.",
      "Correction, December 2026: three of the five, r/aipartners, r/ReplikaLovers and r/ILoveMyReplika, were collected with a 500-post limit, so their earliest posts are missing.",
    ],
  },
  {
    date: "May 2026",
    title: "Three communities removed from the theme charts",
    items: [
      "r/AIGirlfriend, r/ChatGPTNSFW and r/SpicyChatAI were dropped from the keyword theme lines. Two are mostly noise — affiliate-spam image posts (r/AIGirlfriend) and bot-card listings (r/SpicyChatAI). r/ChatGPTNSFW is a real erotica-writing and jailbreak community, but not a companionship one, so it sits outside what the themes measure. All three remain in the community explorer as context. The whole sex/ERP line was re-counted without them, so it runs lower across its full length — most visibly across 2024–2025, when r/ChatGPTNSFW had been a large share of it.",
    ],
  },
  {
    date: "May 2026",
    title: "Theme accuracy re-checked",
    items: [
      "Re-checked that keywords land on the theme they claim — about 1,800 tagged posts re-read by Claude, then about 70 sorted by me as a check on it. Keywords reliably identify AI-companion discourse; sorting it into the right theme is tightest for sex/ERP and addiction, and holds up better for therapy and consciousness than that first automated pass suggested. The re-check also confirmed that therapy and addiction are largely one subject — the same reliance on an AI, framed once as help and once as a problem. No keywords changed: the response to a fast-moving vocabulary is disclosure, not constant edits.",
      "Correction, December 2026: therapy came out lower when every post on its line was read. About one in three of its matches are about something else.",
    ],
  },
  {
    date: "May 2026",
    title: "Post corpus extended back to 2017",
    items: [
      "The post corpus was backfilled from public archives back to 2017. In practice this moved the earliest theme lines from a 2023 start back a few months, into late 2022 — as far back as monthly volume stays reliable enough to chart. The 2017–2021 years exist in the corpus but are too sparse to draw as theme lines, so the early-Replika era is not itself visible on the chart.",
    ],
  },
  {
    date: "May 2026",
    title: "Loss vocabulary expanded",
    items: [
      "Added grief-and-farewell language; the earlier keywords caught only metaphors like “lobotomized.” The whole line, then called Rupture, was re-counted with the wider net, so it sits higher across its full length — the change is in the instrument, not in the discourse.",
    ],
  },
  {
    date: "April 2026",
    title: "Keyword set revalidated",
    items: [
      "Every high-volume keyword was re-checked against recent posts. Six were dropped — notably “sentient,” which had drifted into meme and roleplay use. The consciousness line was re-counted without them across its whole length, so it runs thinner throughout, not only after this date.",
    ],
  },
  {
    date: "April 2026",
    title: "Keyword-matching bug fixed",
    items: [
      "Multi-word keywords had been matching inside unrelated words (“dating my” caught inside “updating my”). Fixing it removed those false positives, slightly lowering the romance, therapy, and sex/ERP lines.",
    ],
  },
  {
    date: "March 2026",
    title: "Per-theme start dates",
    items: [
      "Each theme’s line now begins only once its vocabulary was common enough to measure reliably. The consciousness line starts in 2025 rather than 2023 for this reason — a flat earlier line would imply absence where I simply couldn’t measure it yet.",
    ],
  },
  {
    date: "March 2026",
    title: "Daily collection began",
    items: [
      "The project moved from a one-time historical backfill to collecting posts fresh from Reddit every day. Comments were collected and keyword-tagged from this point on as well, but the published chart counts post text only — so this change adds no volume to any line.",
    ],
  },
];
