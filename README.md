# My Friend Is AI

An independent, one-person research project about how people in Reddit's AI-companion communities talk. It counts six themes in 22 communities (of 42 it follows) by matching fixed keyword lists, per 1,000 posts. No AI takes part in the counting. Claude, an AI model made by Anthropic, helped choose the keywords, build the site and draft its text.

**Live site:** [myfriendisai.com](https://myfriendisai.com)

## What this is

This project tracks the **language** people use when discussing AI companions — not the phenomenon itself. It measures how often validated keyword patterns appear in Reddit posts, normalized per 1,000 posts to account for community growth.

It does **not** measure sentiment, prevalence, or how many people are actually in relationships with AI. A rising trend line means more people are using that theme's distinctive vocabulary, not that the underlying behavior is necessarily increasing.

## What it tracks

- **44 subreddits** across 5 tiers: general AI (T0), primary companionship (T1), platform-specific (T2), recovery/dependency (T3), and ambient discourse climate (T4, context only) — 42 currently live
- **6 keyword themes** — Romance, Sex/ERP, Consciousness, Therapy, Addiction, Rupture — matched against the 22 T1–T3 companion subreddits only (the 5 general-AI subs, the 11 ambient T4 subs, r/therapyGPT and 3 NSFW subs that fell outside the companionship gate are followed for context and left out of the theme lines — see `docs/METHODOLOGY.md` §2.3)
- **~4.7M posts** since 2017, about 827,000 of them behind the theme charts. New data is paused: the archive this project reads from stopped updating on 2026-12-17
- **Keyword validation** — Claude read up to 100 matching posts per keyword against written definitions; keywords at 80%+ precision are accepted, those at 60–79% are decided by the researcher, and the rest are dropped

## How the data works

Posts and comments are collected daily from the Arctic Shift community archive (Reddit shut off public `.json` access in May 2026). Each post is tagged against validated keyword lists using regex matching with word-boundary constraints. The published chart is built from deterministic keyword counts — there is no AI classification in it. (An LLM verification layer was built and evaluated in May 2026; it is not used in the chart, because it corrects precision while the project's larger accuracy gap is recall — see the [About page](https://myfriendisai.com/about) for the full reasoning.) Trends are normalized to tagged posts per 1,000 posts.

Historical data (2017 – early 2026) was backfilled from public Reddit archives (PullPush and Arctic Shift). Forward-looking comment collection began March 2026.

**Important limitations:**
- Keyword matching captures distinctive vocabulary, not all discussion of a topic. Themes expressed through everyday language (e.g., romance) are undercounted relative to themes with clinical vocabulary (e.g., addiction).
- Mention rates are **not comparable across themes** — they reflect vocabulary distinctiveness, not phenomenon size.
- Data comes from Reddit only and represents the subset of people who post publicly.

Full methodology: [myfriendisai.com/about](https://myfriendisai.com/about)

## Tech stack

| Layer | Technology |
|-------|-----------|
| Data collection | Python with `requests` |
| Database | SQLite (~4.7M posts) |
| Keyword matching | Regex with word-boundary matching |
| Keyword drift check | Monthly LLM-assisted sample review — monitoring only, not in the chart |
| Frontend | Next.js 16 + TypeScript + Tailwind CSS |
| Charts | Recharts |
| Hosting | Vercel |

## Project structure

```
├── config/              # Tracked communities + keyword theme definitions
├── src/                 # Python collection + keyword-matching pipeline
├── scripts/             # Daily collection, tagging, backfill, JSON export
├── migrations/          # SQLite schema migrations
├── tests/               # Pytest suite for the pipeline
├── data/                # SQLite DB (gitignored) + JSON exports
├── analysis/            # Keyword-validation tooling (scripts + configs)
├── docs/                # Methodology, validation, and data-accuracy reports
└── web/                 # Next.js frontend
    ├── app/             # Pages and components
    └── data/            # JSON data for static site generation
```

## Running locally

**Data pipeline:** (Python 3.9+; the collection host runs 3.9.6)
```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python scripts/collect_daily.py
```

**Frontend:**
```bash
cd web
npm install
npm run dev
```

## License

MIT
