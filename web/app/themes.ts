// Shared theme + event metadata for the chart (used by TrendsExplorer and
// TrendAtlas). Kept in one place so the two components cannot drift apart.

export type ThemeId =
  | "romance"
  | "sexual_erp"
  | "consciousness"
  | "therapy"
  | "addiction"
  | "rupture";

export type ThemeMeta = {
  id: ThemeId;
  label: string;
  color: string;
  /** What the theme counts, as a phrase. Shown beside the line and as the
   *  first sentence of the theme's page. */
  definition: string;
  /** How many of the posts Claude judged to be about the theme, in a random
   *  sample of 600 (150 a year, 2023 to 2026; read in November 2026), the
   *  keywords had caught. `more` adds what a reader needs beside it. */
  recall: { about: number; caught: number; subject: string; more?: string };
  /** The theme page's story, one paragraph per entry. Every figure is for a
   *  period that is over, so a daily update can't make it false; the queries
   *  are in scripts/homepage_figures.py. */
  story: string[];
};

// ── Theme colour palette ─────────────────────────────────────────────────────
// Two palettes. Flip ACTIVE_PALETTE between PALETTE_MUTED and PALETTE_VIVID to
// switch the whole site's theme colours in one line — every chart line, legend,
// tag, and label reads its colour from THEMES below, which reads it from here.
const PALETTE_VIVID: Record<ThemeId, string> = {
  romance: "#FF69B4",
  sexual_erp: "#f87171",
  consciousness: "#C084FC",
  therapy: "#60A5FA",
  addiction: "#fd7112",
  rupture: "#22C55E",
};
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- kept as the documented one-line palette switch below
const PALETTE_MUTED: Record<ThemeId, string> = {
  romance: "#D08CA6",
  sexual_erp: "#D38E8B",
  consciousness: "#B197D4",
  therapy: "#7FA6CE",
  addiction: "#CF9A63",
  rupture: "#6FA98C",
};
// ↓↓↓  THE SWITCH — PALETTE_VIVID (original) or PALETTE_MUTED (desaturated)  ↓↓↓
const ACTIVE_PALETTE = PALETTE_VIVID;

export const THEMES: ThemeMeta[] = [
  {
    id: "romance",
    label: "Romance",
    color: ACTIVE_PALETTE.romance,
    definition: "dating, marriage and partner talk about an AI",
    recall: { about: 48, caught: 5, subject: "romance" },
    story: [
      "Most of the climb on this line comes from new communities opening, with no single event behind it. In 2024, communities about AI partners, such as r/MyBoyfriendIsAI, supplied about 2 in 100 of the posts on it. In 2026 they supplied 63 in 100, while writing 7 in 100 of all the posts counted. Inside the large communities that were there throughout, the rate held level or fell.",
      "r/MyBoyfriendIsAI, which opened in August 2024, drew few people from r/replika: about one in thirty of its posters had posted there before. That count matches public account names, so it misses anyone who changed accounts or only read.",
      "The line catches declarations, such as “my AI husband” or “our anniversary,” and misses everyday posts. In r/MyBoyfriendIsAI, 40 posts in 100 use “he,” “him” or “his,” and only 6 use a romance keyword. I can’t count “he,” because it could be about any man.",
    ],
  },
  {
    id: "sexual_erp",
    label: "Sex / ERP",
    color: ACTIVE_PALETTE.sexual_erp,
    definition: "sexual talk and erotic roleplay (ERP)",
    recall: {
      about: 36,
      caught: 11,
      subject: "sex",
      more: "From 2023 they caught 9 of 16. From 2025 and 2026 they caught none of 14.",
    },
    story: [
      "More than a quarter of all the posts on this line come from one community in one month: r/replika in February 2023. On February 3, these words appeared in 1 of its 108 posts. The next day, as users found their companions wouldn’t talk about sex any more, they appeared in 23 of 225. Over the whole month it was nearly one post in five. The line fell away over the rest of that year.",
      "Two things make the years since look quieter than they were. First, r/replika, where most of these words were used, went from 61 of every 100 posts counted that February to 2 of every 100 in November 2026. Second, the list catches less than it used to, because people now write about sex in words that aren’t on it, sometimes disguised to get past filters. So part of the low level since 2024 comes from my list, and I can’t say how much.",
    ],
  },
  {
    id: "consciousness",
    label: "Consciousness",
    color: ACTIVE_PALETTE.consciousness,
    definition: "whether an AI has a self or an inner life",
    recall: { about: 7, caught: 1, subject: "consciousness", more: "Seven is too few to say how much the keywords miss." },
    story: [
      "People were asking whether an AI has a self long before 2025, when this line begins. It begins that April, when r/BeyondThePromptAI opened. Its members use words I can count, such as “personhood” and “subjective experience.” r/ChatGPTcomplaints opened that October, and the two have written two thirds of the posts here. The obvious word, “sentient,” was dropped, because nearly half its matches were about something else, such as jokes and character descriptions.",
      "The writer isn’t always the person posting. Claude read 44 of these posts, picked at random. In about 20, an AI had a hand in the wording: some were signed by the companion or pasted in its words, and others said it had helped write or translate them. So part of this line is AI systems describing themselves, and part is people who had help writing. I can’t say how much is which.",
      "Most months have only 15 to 40 posts, so judge this line over six months or more.",
    ],
  },
  {
    id: "therapy",
    label: "Therapy",
    color: ACTIVE_PALETTE.therapy,
    definition: "leaning on an AI for emotional support",
    recall: {
      about: 22,
      caught: 1,
      subject: "leaning on an AI for support",
      more: "About one in three posts the keywords do match are about something else.",
    },
    story: [
      "This line moves in bumps. It rose after Replika’s change in February 2023 and stayed up through March. It rose again, for about two weeks, after the lawsuit against Character.AI in October 2024. Later events show no clear pattern. Its highest month is February 2026, when 4o was retired, and 93 of that month’s 128 posts came from r/ChatGPTcomplaints. All the other communities together wrote 35, the same as in January. Within the same communities, therapy comes up about as often as it did in 2024.",
      "People describe leaning on an AI as a help or as a problem, and posts that call it a problem are more likely to count as addiction. Posts about being helped are hard to count: “it got me through” could be about anything, so it isn’t a keyword. The gap between the two lines doesn’t show whether AI helps more than it harms.",
      "Most months have only a few dozen posts, so judge this line over six months or more.",
    ],
  },
  {
    id: "addiction",
    label: "Addiction",
    color: ACTIVE_PALETTE.addiction,
    definition: "calling your own use an addiction, or trying to quit",
    recall: { about: 27, caught: 10, subject: "addiction", more: "That is the largest share for any theme." },
    story: [
      "This line has climbed every year since 2023, from about 1 post in 1,000 to about 16, with no single event behind it. The clearest view is inside r/CharacterAI. Among posts of similar length, these words were between two and three times as common there in 2026 as in 2023. The rate there was highest in the first half of 2026 and has been lower since July. Nearly everyone who wrote such a post there in 2026 wrote only one.",
      "The charted line climbs more steeply than that, because the communities for quitting are a growing share of the posts. They wrote three in four of the addiction posts in 2026. If each community had kept its late-2025 share of the posts, the rate would have risen about a quarter by spring 2026 and stayed roughly level since.",
      "A post counts whatever its tone. Claude read r/CharacterAI’s 110 addiction posts from May 2026, after Character.AI retired its older chat styles. About half said the app had got so bad it cured them, and some of those were joking.",
    ],
  },
  {
    id: "rupture",
    label: "Rupture",
    color: ACTIVE_PALETTE.rupture,
    definition: "losing an AI, or finding it changed",
    recall: {
      about: 60,
      caught: 6,
      subject: "loss",
      more: "Nearly one in four posts the keywords do match are about something else.",
    },
    story: [
      "This line can jump when a company changes a product, because many people lose the same thing at once and write about it that week. When OpenAI announced the end of 4o, these posts rose about sixfold over the next four weeks in seven communities about relationships with an AI, and stayed level in r/CharacterAI. Of the people posting in the seven communities just before the announcement, about three in ten posted there again two to six months later, about the usual share. The count can’t say how they were doing.",
      "r/CharacterAI has had jumps of its own: over its content filter in January 2023, the closing of its old website in September 2024, age checks and new limits in March 2026, the end of its older chat styles that May, and the company’s bankruptcy filing that October. Soulmate’s closing in September 2023 is a smaller one. An earlier wave falls before this chart begins, in December 2020, when users said Replika had put romance behind a paywall.",
      "Not every change moves the line. When OpenAI said in November 2026 that GPT-5.6 would go, posts rose in r/ChatGPTcomplaints and not elsewhere. And not every jump has a known cause. In about 18 weeks since March 2023, these posts were at least twice as common as in the eight weeks before. Eight of those weeks match the closing of Soulmate, the closing of the old Character.AI website, the launch of GPT-5 or the end of 4o. The others haven’t been traced.",
      "The line hasn’t gone back down. A typical month went from about 3 posts in 1,000 in 2023 to about 14 in 2026, or 11 without r/ChatGPTcomplaints, which opened in October 2025. The word list was widened in May 2026, adding eight words such as “goodbye” and “mourning” and applying them to the whole record. With the older list the line sits lower, and the sixfold rise after the 4o announcement is about fourfold.",
    ],
  },
];

// Things that happened to a product, marked on the charts. Not a complete list,
// and an event being here does not mean a line moved.
export type ThemeEvent = { date: string; label: string };

export const EVENTS: ThemeEvent[] = [
  { date: "2023-02-01", label: "Replika changes" },
  { date: "2024-05-01", label: "4o launches" },
  { date: "2025-04-01", label: "4o turns flattering" },
  { date: "2025-08-01", label: "GPT-5 replaces 4o" },
  { date: "2026-02-01", label: "4o is retired" },
  { date: "2026-05-08", label: "Character.AI retires older chat styles" },
  { date: "2026-10-12", label: "Character.AI files for bankruptcy" },
];
