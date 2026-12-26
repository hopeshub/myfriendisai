// ── What each community is ───────────────────────────────────────────────────
// One place for the words that say what kind of community this is, so the
// table on /communities, its filter, the community's own page and its search
// description can't disagree. The database's tiers decide what is counted;
// they are too coarse to be shown to a reader as they are.

export type Group = "companions" | "apps" | "quitting" | "general" | "argue" | "other";

/** The filter on /communities, in order. */
export const GROUPS: { id: Group; label: string }[] = [
  { id: "companions", label: "AI companions" },
  { id: "apps", label: "Companion apps" },
  { id: "quitting", label: "Quitting" },
  { id: "general", label: "General AI" },
  { id: "argue", label: "For and against AI" },
  { id: "other", label: "Others" },
];

type Kind = {
  group: Group;
  /** Shown under the name in the table. */
  tag: string;
  /** Follows "Community " on the page and "A Reddit community " in search. */
  phrase: string;
};

const BY_TIER: Record<number, Kind> = {
  0: { group: "general", tag: "General AI", phrase: "about AI in general" },
  1: { group: "companions", tag: "AI companions", phrase: "about AI companions" },
  2: { group: "apps", tag: "Companion apps", phrase: "about companion apps" },
  3: { group: "quitting", tag: "Quitting", phrase: "about quitting AI chatbots" },
  4: { group: "argue", tag: "For and against AI", phrase: "that argues about AI" },
};

const app = (phrase: string): Kind => ({ group: "apps", tag: "Companion apps", phrase });
const general = (phrase: string): Kind => ({ group: "general", tag: "General AI", phrase });

const BY_NAME: Record<string, Kind> = {
  replika: app("for Replika, a companion app"),
  ReplikaLovers: app("for Replika, a companion app"),
  ILoveMyReplika: app("for Replika, a companion app"),
  SoulmateAI: app("for Soulmate, a companion app that closed in 2023"),
  CharacterAI: app("for Character.AI, an app for talking to characters"),
  KindroidAI: app("for Kindroid, a companion app"),
  NomiAI: app("for Nomi, a companion app"),
  ChaiApp: app("for Chai, a companion app"),
  NectarAI: app("for Nectar AI, a companion app"),
  Paradot: app("for Paradot, a companion app"),
  SpicyChatAI: app("for SpicyChat, a companion app"),
  AIGirlfriend: app("about AI girlfriend apps"),
  ChatGPT: general("about ChatGPT"),
  OpenAI: general("about OpenAI"),
  ClaudeAI: general("about Claude"),
  claudexplorers: general("about Claude"),
  ChatGPTcomplaints: { group: "other", tag: "About ChatGPT", phrase: "about ChatGPT" },
  CharacterAIrunaways: {
    group: "other",
    tag: "Leaving Character.AI",
    phrase: "for people leaving Character.AI for other apps",
  },
  therapyGPT: {
    group: "other",
    tag: "Chatbots as a therapist",
    phrase: "about using chatbots as a therapist",
  },
  ChatGPTNSFW: {
    group: "other",
    tag: "Erotica with ChatGPT",
    phrase: "about writing erotica with ChatGPT",
  },
};

export function kindOf(subreddit: string, tier: number | null | undefined): Kind | null {
  return BY_NAME[subreddit] ?? (tier != null ? BY_TIER[tier] ?? null : null);
}
