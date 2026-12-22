// ── The two communities for quitting ─────────────────────────────────────────
// r/ChatbotAddiction and r/Character_AI_Recovery, where people help each other
// cut back. r/AI_Addiction (June 2023) is too small to chart. r/CharacterAIrunaways
// is left out on purpose: it is larger, but it is about switching to another
// app, so counting it here would overstate how many people want to quit.
//
// Quotes from these communities are held to a stricter rule than the rest of
// the site: about half of the people there who give an age say they are under
// 18. See the rules in quotes.ts.

export type RecoveryCommunity = { sub: string; label: string; color: string };

// Oldest first, also the stack order in the chart. The pair is checked for
// colour-blind readers against the page background (dataviz validator).
export const RECOVERY_COMMUNITIES: RecoveryCommunity[] = [
  { sub: "ChatbotAddiction", label: "r/ChatbotAddiction", color: "#9C7FD1" },
  { sub: "Character_AI_Recovery", label: "r/Character_AI_Recovery", color: "#4C9F70" },
];

// Marked on the chart and written out under it.
export const RECOVERY_EVENTS = ["2024-10", "2025-10"];
