import type { Metadata, Viewport } from "next";
import Link from "next/link";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import { getSiteMeta } from "@/lib/data";
import { isStale, monthLong } from "@/lib/metrics";
import HeaderNav from "./HeaderNav";
import StaleDataBanner from "./StaleDataBanner";
import { loadCountedPosts } from "./themeData";
import "./globals.css";

// Fonts are self-hosted (app/fonts/, latin subset, from the @fontsource npm
// packages; OFL texts alongside) so the build makes no network request. The
// old next/font/google fetch could fail the pre-deploy build on a flaky
// morning. Same families, weights and styles as before.
const inter = localFont({
  // Variable file; the 400–700 range matches the four weights requested from
  // Google before, so weights outside it still snap to 400 or 700.
  src: [{ path: "./fonts/inter-latin-wght-normal.woff2", weight: "400 700", style: "normal" }],
  display: "swap",
});

const newsreader = localFont({
  src: [
    { path: "./fonts/newsreader-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/newsreader-latin-400-italic.woff2", weight: "400", style: "italic" },
    { path: "./fonts/newsreader-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "./fonts/newsreader-latin-600-italic.woff2", weight: "600", style: "italic" },
  ],
  display: "swap",
  variable: "--font-newsreader",
  // A serif fallback, as next/font/google generated for Newsreader.
  adjustFontFallback: "Times New Roman",
});

// What a page says about itself in search results and link previews when it
// sets nothing of its own.
const DESCRIPTION =
  "How people in Reddit’s AI-companion communities talk, counted month by month across six themes.";

export const metadata: Metadata = {
  // `default` shows on the homepage (template is not applied to it); every
  // other page passes a bare segment and the template adds the suffix.
  title: {
    default: "My Friend Is AI — AI companions on Reddit, month by month",
    template: "%s — My Friend Is AI",
  },
  description: DESCRIPTION,
  metadataBase: new URL("https://myfriendisai.com"),
  applicationName: "My Friend Is AI",
  authors: [{ name: "My Friend Is AI" }],
  creator: "My Friend Is AI",
  publisher: "My Friend Is AI",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "My Friend Is AI",
    description: DESCRIPTION,
    url: "https://myfriendisai.com",
    siteName: "My Friend Is AI",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "My Friend Is AI",
    description: DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#0F1117",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const meta = getSiteMeta();
  // Rounded: the exact figure changes daily.
  const counted = Math.round(loadCountedPosts() / 1000) * 1000;

  return (
    <html lang="en">
      {/* A full-height column, so the footer sits at the bottom of short pages. */}
      <body className={`antialiased min-h-dvh flex flex-col ${inter.className} ${newsreader.variable}`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              "@id": "https://myfriendisai.com/#website",
              url: "https://myfriendisai.com",
              name: "My Friend Is AI",
              description: DESCRIPTION,
              inLanguage: "en-US",
            }),
          }}
        />
        <a href="#main" className="skip-link">Skip to content</a>
        {meta.date_end && (
          <StaleDataBanner
            dataThrough={meta.date_end}
            chartsThrough={monthLong(meta.last_complete_month)}
            staleAtBuild={isStale(meta.date_end)}
          />
        )}
        <header className="border-b border-border">
          <div className="max-w-[1080px] mx-auto px-4 sm:px-8 pt-4 pb-1 sm:py-4 flex flex-col sm:flex-row items-start sm:items-center sm:justify-between gap-1 sm:gap-0">
            <Link
              href="/"
              className="font-display text-lg tracking-tight whitespace-nowrap hover:opacity-80 transition-opacity"
            >
              <span style={{ fontWeight: 400, color: "#9AA7B8", fontStyle: "normal" }}>My Friend Is</span>
              {" "}
              <span style={{ fontWeight: 600, color: "#F8FAFC", fontStyle: "normal" }}>AI</span>
            </Link>
            <HeaderNav />
          </div>
        </header>

        <main id="main" tabIndex={-1} className="flex-1">{children}</main>

        <footer className="border-t border-border mt-20">
          <div className="max-w-[1080px] mx-auto px-4 sm:px-8 py-8 text-sm text-muted flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col gap-1 max-w-[620px]">
              <span>
                One person&rsquo;s project, made with Claude.
              </span>
              <span>
                {counted > 0 && (
                  <>
                    About {counted.toLocaleString("en-US")} posts behind the theme charts,
                    through {monthLong(meta.last_complete_month)}.
                  </>
                )}
              </span>
            </div>
            <nav aria-label="Footer" className="flex flex-wrap gap-x-5">
              <Link href="/about" className="inline-flex items-center min-h-11 md:min-h-0 hover:text-foreground transition-colors">
                About
              </Link>
              <Link
                href="/communities"
                className="inline-flex items-center min-h-11 md:min-h-0 hover:text-foreground transition-colors"
              >
                Communities
              </Link>
              <Link href="/changelog" className="inline-flex items-center min-h-11 md:min-h-0 hover:text-foreground transition-colors">
                Changes
              </Link>
              <a href="/dataset/v1" className="inline-flex items-center min-h-11 md:min-h-0 hover:text-foreground transition-colors">
                Data
              </a>
              <a
                href="https://github.com/hopeshub/myfriendisai"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center min-h-11 md:min-h-0 hover:text-foreground transition-colors"
              >
                GitHub
              </a>
            </nav>
          </div>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
