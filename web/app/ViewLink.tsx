"use client";

import Link from "next/link";
import { useView, viewQuery } from "./useView";

/** A link between the theme lines' pages that carries the reader's view
 *  (months shown, r/CharacterAI in or out) along with it. */
export default function ViewLink({
  href,
  hash = "",
  className,
  children,
}: {
  /** The path, without a query. */
  href: string;
  /** A section to land on, with its "#". */
  hash?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const [range, scope] = useView();
  return (
    <Link href={`${href}${viewQuery(range, scope)}${hash}`} className={className}>
      {children}
    </Link>
  );
}
