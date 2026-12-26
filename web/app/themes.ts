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
  /** Page title and one-sentence description for search results and shared
   *  links. The figures come from the story, so change both together. */
  title: string;
  description: string;
  /** How many of the posts Claude judged to be about the theme, in a random
   *  sample of 600 (150 a year, 2023 to 2026; read in November 2026), the
   *  keywords had caught. `tooFew` marks a sample too small to say how much
   *  they miss; `more` follows the figures. */
  recall: { about: number; caught: number; subject: string; tooFew?: boolean; more?: string };
  /** Follows the explanation of the percentages: why they look better than the
   *  theme as a whole does. */
  listNote?: string;
  /** Posts the story describes that Claude also read, as in "the 44 posts
   *  described above". */
  alsoRead?: string;
  /** The theme page's story, one paragraph per entry; [text](/path) is a link.
   *  Every figure is for a period that is over, so a daily update can't make it
   *  false; the queries are in scripts/homepage_figures.py. */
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
    title: "Romance with an AI, month by month",
    description:
      "Communities about AI partners wrote about 2 in 100 of the romance posts I count on Reddit in 2024, and 63 in 100 in 2026.",
    recall: { about: 48, caught: 5, subject: "romance" },
    story: [
      "In 2024, communities about AI partners, such as r/MyBoyfriendIsAI, wrote about 2 in 100 of the posts on this line. In 2026 they wrote 63 in 100, while writing only 7 in 100 of all the posts counted. Most of the climb comes from those communities opening. Inside the large communities that were there throughout, the rate held level or fell.",
      "r/MyBoyfriendIsAI, which opened in August 2024, drew few people from r/replika: about one in thirty of its posters had posted there before. That count matches public account names, so it misses anyone who changed accounts or only read.",
      "The line catches declarations, such as “my AI husband” or “our anniversary,” and misses everyday posts. In r/MyBoyfriendIsAI, 40 posts in 100 use “he,” “him” or “his,” and only 6 use a romance keyword. I can’t count “he,” because it could be about any man.",
    ],
  },
  {
    id: "sexual_erp",
    label: "Sex / ERP",
    color: ACTIVE_PALETTE.sexual_erp,
    definition: "sexual talk and erotic roleplay (ERP)",
    title: "Sex and AI companions, month by month",
    description:
      "More than a quarter of the posts about sex that I count in Reddit’s AI-companion communities come from one of them in one month: r/replika, in February 2023.",
    recall: { about: 36, caught: 11, subject: "sex" },
    story: [
      "More than a quarter of all the posts on this line come from one community in one month: r/replika in February 2023. On February 3, these words appeared in 1 of its 108 posts. The next day, as users of the Replika app found their companions wouldn’t talk about sex anymore, they appeared in 23 of 225. Over the whole month it was nearly one post in five. The line fell away over the rest of that year.",
      "Two things make the years since look quieter than they were. First, r/replika, where most of these words were used, went from 61 of every 100 posts counted that February to 2 of every 100 in November 2026. Second, the list catches less than it used to. In a random sample, it caught 9 of 16 posts about sex from 2023 and none of 14 from 2025 and 2026. People now write about sex in words that aren’t on it, sometimes disguised to get past filters. So part of the low level since 2024 comes from my list.",
    ],
  },
  {
    id: "consciousness",
    label: "Consciousness",
    color: ACTIVE_PALETTE.consciousness,
    definition: "whether an AI has a self or an inner life",
    title: "Talk of AI consciousness, month by month",
    description:
      "In about 20 of 44 Reddit posts on whether an AI has a self or an inner life, picked at random, an AI had a hand in the wording.",
    recall: { about: 7, caught: 1, subject: "consciousness", tooFew: true },
    alsoRead: "the 44 posts described above",
    story: [
      "The writer isn’t always the person posting. Of 44 of these posts, picked at random, an AI had a hand in the wording of about 20. Some were signed by the companion or pasted in its words. Others said it had helped write or translate them. So part of this line is AI systems describing themselves, and part is people who had help writing.",
      "The line begins in April 2025, when r/BeyondThePromptAI opened. People were asking whether an AI has a self long before that, but its members use words I can count, such as “personhood” and “subjective experience.” r/ChatGPTcomplaints opened that October, and the two have written two thirds of the posts here. I dropped the obvious word, “sentient,” because nearly half its matches were about something else, such as jokes and character descriptions.",
      "Most months have only 15 to 40 posts, so judge this line over six months or more.",
    ],
  },
  {
    id: "therapy",
    label: "Therapy",
    color: ACTIVE_PALETTE.therapy,
    definition: "leaning on an AI for emotional support",
    title: "Leaning on an AI for support, month by month",
    description:
      "How often people in Reddit’s AI-companion communities write about leaning on an AI for emotional support, and why posts about being helped are hard to count.",
    recall: { about: 22, caught: 1, subject: "leaning on an AI for support" },
    listNote:
      "A later reading of every post then on this line scored lower: about one in three were about something else.",
    story: [
      "People describe leaning on an AI as a help or as a problem, and the problem is easier to count. “It got me through” could be about anything, so it isn’t a keyword. Posts that call the same habit a problem are more likely to count, as addiction. So the gap between this line and the addiction line doesn’t show whether AI helps more than it harms.",
      "The line moves in bumps. It rose after Replika’s companions changed in February 2023 and stayed up through March. It rose again, for about two weeks, after a lawsuit over a teenager’s death was filed against Character.AI in October 2024. Later events show no clear pattern.",
      "Its highest month is February 2026, when 4o, one of the models behind ChatGPT, was retired. Of that month’s 128 posts, 93 came from r/ChatGPTcomplaints. All the other communities together wrote 35, the same as in January. Within the same communities, therapy comes up about as often as it did in 2024.",
      "Most months have only a few dozen posts, so judge this line over six months or more.",
    ],
  },
  {
    id: "addiction",
    label: "Addiction",
    color: ACTIVE_PALETTE.addiction,
    definition: "calling your own use an addiction, or trying to quit",
    title: "Addiction to AI chatbots, month by month",
    description:
      "Posts using addiction words went from about 1 in 1,000 in 2023 to about 16 in 2026, and most of the climb is two Reddit communities for quitting AI chatbots.",
    recall: { about: 27, caught: 10, subject: "addiction", more: "That is the largest share for any theme." },
    alsoRead: "the 110 posts described above",
    story: [
      "This line has climbed every year since 2023, from about 1 post in 1,000 to about 16, with no single event behind it. Most of the climb is the two communities for quitting AI chatbots, r/Character_AI_Recovery and r/ChatbotAddiction, which wrote three in four of these posts in 2026. [The homepage has what people write there.](/#now)",
      "The line climbs so steeply because those two are a growing share of all the posts counted. If each community had kept its late-2025 share, the rate would have risen about a quarter by spring 2026 and stayed roughly level since.",
      "The words have become more common inside r/CharacterAI too. Among posts of similar length, they were between two and three times as common there in 2026 as in 2023. The rate there was highest in the first half of 2026 and has been lower since July. Nearly everyone who wrote such a post there in 2026 wrote only one.",
      "A post counts whatever its tone. r/CharacterAI had 110 addiction posts in May 2026, the month Character.AI retired most of its older chat styles. About half said the app had gotten so bad it cured them, and some of those were joking.",
    ],
  },
  {
    id: "rupture",
    label: "Loss",
    color: ACTIVE_PALETTE.rupture,
    definition: "losing an AI, or finding it changed",
    title: "Losing an AI, month by month",
    description:
      "When OpenAI announced the end of 4o, one of the models behind ChatGPT, posts about loss rose about sixfold in seven Reddit communities about relationships with an AI.",
    recall: {
      about: 60,
      caught: 6,
      subject: "loss",
      more: "In May 2026 I added eight words, such as “goodbye” and “mourning,” and recounted the whole record with them. With the older list the line sits lower.",
    },
    listNote:
      "A later reading of posts drawn from the whole line scored lower: nearly one in four were about something else.",
    story: [
      "This line can jump when a company changes a product, because many people lose the same thing at once and write about it that week. When OpenAI announced in January 2026 that it would retire 4o, one of the models behind ChatGPT, these posts rose about sixfold over the next four weeks in seven communities about relationships with an AI. (With the shorter word list I used before May 2026, the rise is about fourfold.) In r/CharacterAI they stayed level.",
      "The retirement didn’t drive more people away than usual. Of those who posted in the seven communities just before the announcement, about three in ten posted there again two to six months later, about the same share as at other times.",
      "r/CharacterAI has had jumps of its own: over its content filter in January 2023, the retirement of its old website in September 2024, age checks and new limits in March 2026, the removal of most of its older chat styles that May, and the company’s bankruptcy filing that October.",
      "Not every change moves the line. When OpenAI said in November 2026 that it would retire one of its GPT-5.6 models from ChatGPT, posts rose in r/ChatGPTcomplaints and not elsewhere. And not every jump has a known cause. Since March 2023 there have been about 18 weeks when these posts, across all the communities I count, were at least twice as common as in the eight weeks before. Eight of the 18 match the closing of the Soulmate app, the retirement of Character.AI’s old website, or OpenAI’s two removals of 4o. I haven’t traced the others, which all fall in 2024 and 2025.",
      "The line hasn’t gone back down. A typical month went from about 3 posts in 1,000 in 2023 to about 14 in 2026, or 11 without r/ChatGPTcomplaints, which opened in October 2025.",
    ],
  },
];

// Seven things that happened to a product, marked on the charts. Not a complete
// list, and an event being here does not mean a line moved. An event's number is
// its position here (the first is 1), and it is the same on every chart, so
// never number a filtered copy of this list from 1.
export type ThemeEvent = { date: string; label: string };

export const EVENTS: ThemeEvent[] = [
  { date: "2023-02-01", label: "Replika’s companions change" },
  { date: "2023-09-01", label: "The Soulmate app closes" },
  { date: "2024-09-01", label: "Character.AI retires its old website" },
  { date: "2025-08-01", label: "OpenAI removes 4o for the first time" },
  { date: "2026-02-01", label: "4o is retired" },
  { date: "2026-05-08", label: "Character.AI retires older chat styles" },
  { date: "2026-10-12", label: "Character.AI files for bankruptcy" },
];
