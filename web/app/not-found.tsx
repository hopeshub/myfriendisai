import type { Metadata } from "next";
import Link from "next/link";
import { measure, textColor } from "./styles";

// A bare segment — the root layout's title template adds the site suffix, the
// same way every other page composes its title.
// The root layout sets `robots: index, follow` and `canonical: "/"`; without
// these overrides every 404 inherited both, emitting a second robots tag that
// contradicts Next's own `noindex` and a canonical pointing at the homepage.
export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
  alternates: { canonical: null },
};

const link = "text-foreground underline underline-offset-2 hover:opacity-80 transition-opacity";

export default function NotFound() {
  return (
    <div
      className="mx-auto px-4 sm:px-6 py-10 sm:py-14"
      style={{ maxWidth: measure + 48, fontSize: 16, lineHeight: 1.7, color: textColor.body }}
    >
      <h1
        className="font-display text-foreground text-balance text-[28px] sm:text-[34px]"
        style={{ fontWeight: 600, lineHeight: 1.2 }}
      >
        Page not found
      </h1>
      <p style={{ marginTop: 16 }}>
        There&rsquo;s no page at this address. Try the{" "}
        <Link href="/" className={link}>
          homepage
        </Link>
        , the{" "}
        <Link href="/communities" className={link}>
          communities
        </Link>{" "}
        or{" "}
        <Link href="/about" className={link}>
          About
        </Link>
        .
      </p>
    </div>
  );
}
