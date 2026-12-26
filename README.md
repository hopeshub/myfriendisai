# My Friend Is AI

One person's project that counts how people in Reddit's AI-companion communities talk, month by month. It follows 42 communities and counts the posts of 22 of them, using fixed keyword lists for six themes. Each theme is charted per 1,000 posts. No AI takes part in the counting.

**Site:** [myfriendisai.com](https://myfriendisai.com) · **Full method:** [docs/METHODOLOGY.md](docs/METHODOLOGY.md) · **Data:** [myfriendisai.com/dataset/v1](https://myfriendisai.com/dataset/v1)

New data has been paused since December 17, 2026, when the archive this project reads from stopped updating. The charts end at November 2026.

## What this is

This project tracks the **language** people use when they talk about AI companions, not the phenomenon itself. It measures how often each theme's keywords appear in Reddit posts, per 1,000 posts, so that a growing community doesn't look like a growing theme.

It does **not** measure sentiment, how common AI companions are, or how many people are in relationships with one. A rising line means a larger share of posts use that theme's words, not that the behavior behind them is increasing.

## What's on the site

- **The homepage** opens with what is changing now: two communities where people are trying to quit AI chatbots, and count their days. Then it tells the four times a company changed or closed an AI that people were attached to, and charts the six themes.
- **A page for each theme**, with its line, its keywords and the communities its posts come from.
- **A page for each community**, with its posts per month.
- **[About](https://myfriendisai.com/about)**, which says what the numbers can't tell you.

## What it counts

- **Six themes, 92 keywords:** romance, sex, consciousness, therapy, addiction, and losing an AI. The site calls the last one Loss. In the code and the data its name is `rupture`.
- **22 communities.** Most are about AI companions, and some are for people trying to quit them. The other 20 are followed for context and left out of the theme lines: general AI communities, communities that argue for or against AI, two that are mostly spam or bot listings, one about writing erotica, and r/therapyGPT, which would supply about 40% of the therapy line by itself. [Section 2.3](docs/METHODOLOGY.md#23-communities-left-out-of-the-theme-lines) of the method gives the reasons.
- **About 4.7 million posts** since 2017, about 823,000 of them behind the theme charts, which run through November 2026.

## How the keywords were chosen

Claude, an AI model made by Anthropic, read up to 100 posts containing each candidate keyword and judged whether they were about the theme, against written definitions. At 80% or more the keyword was kept. Between 60% and 80%, I decided. Below 60% it was dropped. A few that are too rare to score are kept and marked on the site. As a check on the model, I sorted about 70 posts on therapy and consciousness without seeing its answers, and we agreed on 56 of 69.

A new sample of each keyword's matches is read the same way most months, to catch words whose meaning has shifted. That check marks keywords for review. It never changes a number.

Claude also helped build the site and draft its text.

## How the data works

Posts up to early 2026 come from two public archives, PullPush and Arctic Shift. From March to May 2026 they were collected from Reddit directly. Reddit closed that route at the end of May, and since then everything has come from Arctic Shift. Daily collection will resume if the archive does.

A post counts toward a theme if its title or text contains one of the theme's keywords, matched as whole words. The published figure is the month's matching posts divided by all the month's counted posts, times 1,000. The same posts always give the same number.

Three things to know before using the numbers:

- **Every line runs low.** In a reading of 600 posts drawn at random, the keywords had caught between 5% and 37% of the posts on each theme.
- **Themes can't be compared by height.** "Relapse" is easy to count and "I love him" isn't, so one line can sit above another even when its theme is less common.
- **It is Reddit only,** and only the people who post.

## What's in the repository

```
├── config/              # The communities and the keyword lists
├── src/                 # Collection and keyword matching (Python)
├── scripts/             # The daily run, backfill, exports, and the figures quoted on the homepage
├── migrations/          # Database migrations
├── tests/               # Tests for the pipeline
├── data/                # JSON exports (the database itself is not published)
├── analysis/            # Tools used to test the keywords
├── docs/                # The method, and dated records of individual checks
└── web/                 # The site (Next.js)
    ├── app/             # Pages and components
    ├── data/            # JSON the site is built from
    └── public/dataset/  # The downloadable dataset
```

Python with `requests` and SQLite for collection; Next.js, TypeScript, Tailwind CSS and Recharts for the site; hosted on Vercel.

## Running it locally

**The site** builds from the JSON files in `web/data/`, so it runs without the database:

```bash
cd web
npm install
npm run dev
```

**The data pipeline** (Python 3.11, the version the tests run on):

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python scripts/collect_daily.py
```

The collector reads from Arctic Shift, so it has nothing new to fetch while the archive is down.

## License

Code: MIT ([LICENSE](LICENSE)). Data exports: CC BY 4.0 ([LICENSE-DATA](LICENSE-DATA)).
