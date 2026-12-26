import { monthLabel } from "@/lib/metrics";

/** "2026-12-17" → "Dec 17", for a card or a column heading. */
export function dayShort(day: string): string {
  return `${monthLabel(day).split(" ")[0]} ${Number(day.slice(8, 10))}`;
}
