"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// The header links, with the section you are in shown brighter. A client
// component only because the layout can't see the current path.

const LINKS = [
  { href: "/#themes", label: "Themes", section: "/theme" },
  { href: "/communities", label: "Communities", section: "/communities" },
  { href: "/about", label: "About", section: "/about" },
];

const item = "items-center min-h-11 md:min-h-0 hover:text-foreground transition-colors";

export default function HeaderNav() {
  const path = usePathname();
  return (
    <nav aria-label="Primary" className="flex gap-6 text-sm text-muted">
      {LINKS.map(({ href, label, section }) => {
        // "page" on the page itself, "true" on a page inside that section.
        const current = path === href ? "page" : path.startsWith(`${section}/`) ? "true" : undefined;
        return (
          <Link
            key={href}
            href={href}
            aria-current={current}
            className={`inline-flex ${item} ${current ? "text-foreground" : ""}`}
          >
            {label}
          </Link>
        );
      })}
      {/* On phones GitHub is in the footer and on About. */}
      <a
        href="https://github.com/hopeshub/myfriendisai"
        target="_blank"
        rel="noopener noreferrer"
        className={`hidden md:inline-flex ${item}`}
      >
        GitHub
      </a>
    </nav>
  );
}
