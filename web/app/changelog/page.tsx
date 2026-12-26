import type { Metadata } from "next";
import Link from "next/link";
import { CHANGELOG } from "../changelog";
import { SHARE_IMAGE } from "../shareImage";
import { fontSize, measure, textColor } from "../styles";

const DESCRIPTION = "Changes that affect how the charts should be read, newest first.";

export const metadata: Metadata = {
  title: "Changes",
  description: DESCRIPTION,
  alternates: { canonical: "/changelog" },
  openGraph: {
    title: "Changes — My Friend Is AI",
    description: DESCRIPTION,
    url: "/changelog",
    siteName: "My Friend Is AI",
    type: "website",
    locale: "en_US",
    images: [SHARE_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "Changes — My Friend Is AI",
    description: DESCRIPTION,
    images: [SHARE_IMAGE],
  },
};

const link = "text-foreground underline underline-offset-2 hover:opacity-80 transition-opacity";

export default function Changelog() {
  return (
    <div
      className="mx-auto px-4 sm:px-6 py-10 sm:py-14"
      style={{ maxWidth: measure + 48, fontSize: 16, lineHeight: 1.7, color: textColor.body }}
    >
      <Link href="/about" className="inline-flex items-center min-h-11 md:min-h-0 text-sm text-[#9AA7B8] hover:text-[#F8FAFC]">
        &larr; About
      </Link>
      <h1 className="font-display text-foreground text-balance text-[28px] sm:text-[34px] mt-3" style={{ fontWeight: 600, lineHeight: 1.2 }}>
        Changes
      </h1>
      <p style={{ marginTop: 16 }}>
        Everything that affects how the charts should be read, newest first. Each
        entry describes the site as it was at the time. Changes to the code are on{" "}
        <a href="https://github.com/hopeshub/myfriendisai" target="_blank" rel="noopener noreferrer" className={link}>
          GitHub
        </a>
        .
      </p>
      {CHANGELOG.map((entry) => (
        <section key={`${entry.date} ${entry.title}`} style={{ marginTop: 32, borderTop: "1px solid #2A2D3A", paddingTop: 18 }}>
          <p className="text-[14px] md:text-[13px]" style={{ color: "#D4A862" }}>
            {entry.date}
          </p>
          <h2
            className="text-balance"
            style={{ marginTop: 4, fontSize: fontSize.lg, fontWeight: 600, lineHeight: 1.3, color: textColor.heading }}
          >
            {entry.title}
          </h2>
          {entry.items.map((item, i) => (
            <p key={i} style={{ marginTop: 10 }}>
              {item}
            </p>
          ))}
        </section>
      ))}
    </div>
  );
}
