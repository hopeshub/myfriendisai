"use client";

import { useSyncExternalStore } from "react";

// ── The reader's view of the theme lines ─────────────────────────────────────
// Which months, and whether r/CharacterAI is counted. It lives in the address
// (?range=6M&without=CharacterAI) so it survives opening a theme, coming back,
// and being sent to someone else. It is read here rather than with
// useSearchParams, which would take the pages out of static generation: the
// server renders the default view and the browser applies the address.

export type TimeRange = "6M" | "1Y" | "2Y" | "ALL";
export type Scope = "all" | "excl-cai";

export const RANGES: TimeRange[] = ["6M", "1Y", "2Y", "ALL"];

const watchers = new Set<() => void>();
function watchAddress(onChange: () => void) {
  watchers.add(onChange);
  window.addEventListener("popstate", onChange);
  return () => {
    watchers.delete(onChange);
    window.removeEventListener("popstate", onChange);
  };
}

/** The view as a query string: "" for the default, else "?range=6M&without=CharacterAI". */
export function viewQuery(range: TimeRange, scope: Scope): string {
  const params = new URLSearchParams();
  if (range !== "ALL") params.set("range", range);
  if (scope !== "all") params.set("without", "CharacterAI");
  const q = params.toString();
  return q ? `?${q}` : "";
}

export function useView(): [TimeRange, Scope, (range: TimeRange, scope: Scope) => void] {
  const search = useSyncExternalStore(
    watchAddress,
    () => window.location.search,
    () => "",
  );
  const params = new URLSearchParams(search);
  const range = RANGES.find((r) => r === params.get("range")) ?? "ALL";
  const scope: Scope = params.get("without") === "CharacterAI" ? "excl-cai" : "all";
  const setView = (nextRange: TimeRange, nextScope: Scope) => {
    const url = new URL(window.location.href);
    url.search = viewQuery(nextRange, nextScope);
    // With a #section left in the address, Back would return to that section
    // instead of to where the reader was.
    url.hash = "";
    window.history.replaceState(null, "", url);
    watchers.forEach((w) => w());
  };
  return [range, scope, setView];
}
