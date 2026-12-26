#!/usr/bin/env python3
"""Export the versioned public aggregate dataset to web/public/dataset/v1/.

Part of the durability bundle: a self-contained, citable snapshot of the
numbers behind the charts, served statically by the site at
https://myfriendisai.com/dataset/v1/ and committed to the repo, so the
research survives the loss of the collection host, the SQLite corpus, or
the upstream archive.

Contents are DERIVED NUMBERS ONLY — monthly per-theme counts and monthly
per-community post volumes. No post text, no titles, no usernames, no
post IDs, no raw Reddit content of any kind.

Design notes
------------
* **Derived from the exports, not the DB.** The theme table is computed
  from ``data/keyword_trends.json`` using the same daily→monthly
  aggregation the site performs in ``web/app/themeData.ts``. Re-querying
  SQLite would let the dataset drift out of agreement with the published
  chart; reading the same file it reads makes that impossible.
* **Deterministic.** Stable ordering everywhere, fixed float rounding, and
  ``generated_at`` in the manifest is carried forward unchanged when every
  file hash matches the previous run. A daily regeneration therefore
  produces no git diff unless a number actually moved.

Usage:
    python3 scripts/export_public_dataset.py [--output-dir PATH]
"""

import argparse
import csv
import hashlib
import io
import json
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT))

from src.config import _load_all_communities  # noqa: E402

DATA_DIR = REPO_ROOT / "data"
DEFAULT_OUTPUT_DIR = REPO_ROOT / "web" / "public" / "dataset" / "v1"
METHODOLOGY_SRC = REPO_ROOT / "docs" / "METHODOLOGY.md"

DATASET_VERSION = "v1"
DATASET_NAME = "myfriendisai-aggregates"
DATASET_URL = "https://myfriendisai.com/dataset/v1/"

# The six published themes, in the order the site lists them.
THEMES = ["romance", "sexual_erp", "consciousness", "therapy", "addiction", "rupture"]

TIER_LABELS = {
    0: "T0 — General AI (context)",
    1: "T1 — Primary Companionship",
    2: "T2 — Platform-Specific",
    3: "T3 — Recovery & Dependency",
    4: "T4 — Ambient / Discourse Climate (context)",
}


# ── helpers ──────────────────────────────────────────────────────────────

def _load_json(path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def _last_month():
    """The newest month the record covers in full; both tables stop there.

    Read from site_meta.json, which the same export run has just written (see
    last_complete_month() in src/db/operations.py), so the tables end where
    the charts end. Without the field, fall back to the previous calendar month.
    """
    try:
        found = _load_json(DATA_DIR / "site_meta.json").get("last_complete_month")
    except (OSError, ValueError):
        found = None
    if found:
        return found
    return (date.today().replace(day=1) - timedelta(days=1)).strftime("%Y-%m")


def _incomplete_months():
    """Months left out because the archive never delivered some of their days."""
    try:
        return set(_load_json(DATA_DIR / "site_meta.json").get("incomplete_months") or [])
    except (OSError, ValueError):
        return set()


def _month_label(month):
    """"2026-11" as a reader should see it: "November 2026"."""
    return datetime.strptime(month, "%Y-%m").strftime("%B %Y")


def _round(x, places=4):
    return round(x + 0.0, places)


# ── monthly theme counts ─────────────────────────────────────────────────

def build_theme_rows(trends):
    """Monthly per-theme counts, aggregated exactly as themeData.ts does.

    For each theme the walk runs over the CORPUS calendar (the dates present
    in ``_total_posts``) from that theme's ``_coverage_start`` up to the last
    complete month. Walking the corpus calendar rather than the theme's
    hit-days matters: the trends export omits zero-hit days, so a hit-day walk
    would leave those days' posts out of the denominator.

    Both columns are now the same pooled monthly rate. Until 2026-09-08 the
    site charted a mean of daily smoothed rates, and ``rate_per_1k_charted``
    reproduced that estimator; it ran 2-8% above the pooled rate by an amount
    that drifted by era, its numerator and denominator smoothing windows
    covered different spans of time, and it turned a gap in collection into a
    spike. The chart now plots the pooled rate, so the two columns coincide.
    The column is kept so the dataset schema does not break for anyone who
    already reads it.
    """
    total_entries = sorted(trends.get("_total_posts", []), key=lambda e: e["date"])
    totals = {e["date"]: e["count"] for e in total_entries}

    coverage_start = trends.get("_coverage_start", {}) or {}
    last_month = _last_month()
    skip = _incomplete_months()

    rows = []
    for theme in THEMES:
        series = trends.get(theme) or []
        # count_post_only is the PUBLISHED series. The combined post+comment
        # `count` carries a step artifact at 2026-03-18 (when comment tagging
        # began) and is not longitudinally comparable. Fall back to `count`
        # for older export vintages that predate the post-only split.
        by_date = {e["date"]: e.get("count_post_only", e["count"]) for e in series}

        cs = coverage_start.get(theme)
        if cs:
            dates = [
                e["date"] for e in total_entries
                if e["date"] >= cs and e["date"][:7] <= last_month
                and e["date"][:7] not in skip
            ]
        else:
            # No reliable coverage yet: fall back to hit-days rather than
            # emitting years of zeros.
            dates = sorted(d for d in by_date if d[:7] <= last_month and d[:7] not in skip)

        monthly = {}
        for d in dates:
            m = d[:7]
            bucket = monthly.setdefault(m, {"count": 0, "eligible": 0, "days": 0})
            bucket["count"] += by_date.get(d, 0)
            bucket["eligible"] += totals.get(d, 0)
            bucket["days"] += 1

        for m in sorted(monthly):
            b = monthly[m]
            pooled = (b["count"] / b["eligible"] * 1000) if b["eligible"] else 0.0
            rows.append({
                "theme": theme,
                "month": m,
                "post_only_count": b["count"],
                "eligible_posts": b["eligible"],
                "rate_per_1k": _round(pooled),
                # Identical to rate_per_1k since 2026-09-08 — see the docstring.
                "rate_per_1k_charted": _round(pooled),
                "days_observed": b["days"],
                "coverage_start": cs or "",
            })
    return rows


# ── monthly community volumes ────────────────────────────────────────────

def build_community_rows(activity):
    """Monthly post volume per live tracked community, tier-labelled.

    Source is ``data/community_activity.json`` — the same per-community
    monthly series that draws the sparklines on /communities. It covers the
    currently-active communities only, from 2023-01 (where monthly volume
    becomes reliable) through the last complete month.
    """
    months = activity.get("months", [])
    series = activity.get("activity", {})
    last_month = _last_month()

    meta = {}
    for c in _load_all_communities():
        meta[c["subreddit"].lower()] = c

    rows = []
    for sub in sorted(series, key=lambda s: (s.lower(), s)):
        c = meta.get(sub.lower(), {})
        tier = c.get("tier")
        in_measurement = (
            tier in (1, 2, 3) and not c.get("exclude_from_keywords", False)
        )
        counts = series.get(sub) or []
        for i, m in enumerate(months):
            if m > last_month:
                continue
            rows.append({
                "subreddit": sub,
                "month": m,
                "posts": counts[i] if i < len(counts) else 0,
                "tier": tier if tier is not None else "",
                "tier_label": TIER_LABELS.get(tier, ""),
                "category": c.get("category", ""),
                # Real boolean: the JSON export carries it as true/false, and
                # _csv_bytes lowercases it for the CSV form.
                "in_theme_measurement": in_measurement,
            })
    return rows


# ── writers ──────────────────────────────────────────────────────────────

def _csv_bytes(rows, columns):
    buf = io.StringIO(newline="")
    writer = csv.DictWriter(buf, fieldnames=columns, lineterminator="\n")
    writer.writeheader()
    for r in rows:
        # Booleans are real JSON booleans in the .json form; in CSV they render
        # as lowercase "true"/"false" rather than Python's "True"/"False".
        writer.writerow({
            k: ("true" if v is True else "false" if v is False else v)
            for k, v in r.items()
        })
    return buf.getvalue().encode("utf-8")


def _json_bytes(rows, columns, description):
    payload = {
        "dataset": DATASET_NAME,
        "version": DATASET_VERSION,
        "description": description,
        "columns": columns,
        "row_count": len(rows),
        "rows": rows,
    }
    return (json.dumps(payload, indent=2, sort_keys=False) + "\n").encode("utf-8")


def _small_month_phrase(theme_rows, threshold=20, floor_pct=20):
    """Share of each theme's rows under `threshold` posts, for the README.

    Computed rather than hardcoded: the shares move as the corpus grows (the
    hand-written "41% of consciousness rows" had drifted to 35% by 2026-09).
    Themes where fewer than `floor_pct`% of rows are small are omitted.
    """
    parts = []
    for theme in THEMES:
        rows = [r for r in theme_rows if r["theme"] == theme]
        if not rows:
            continue
        pct = round(100 * sum(r["post_only_count"] < threshold for r in rows) / len(rows))
        if pct >= floor_pct:
            parts.append((pct, theme))
    parts.sort(key=lambda x: (-x[0], THEMES.index(x[1])))
    if not parts:
        return "few rows"
    phrases = [f"{pct}% of the {theme} rows" for pct, theme in parts]
    if len(phrases) == 1:
        return phrases[0]
    return ", ".join(phrases[:-1]) + " and " + phrases[-1]


def _write_if_changed(path, content):
    """Write only when the bytes differ, so mtimes stay stable across runs."""
    if path.exists() and path.read_bytes() == content:
        return False
    path.write_bytes(content)
    return True


def _sha256(content):
    return hashlib.sha256(content).hexdigest()


README_TEMPLATE = """\
# My Friend Is AI: public dataset ({version})

The monthly numbers behind the charts at <https://myfriendisai.com>, as plain
CSV and JSON. The files are meant to be read on their own: `METHODOLOGY.md` in
this folder says how the numbers were made, so they stay usable even if the site
goes away.

- **Version:** {version}
- **Data through:** {data_through_label}. A month is added once every day of it
  has been collected.
- **Last changed:** see `manifest.json`
- **Address:** <{url}>

Every figure here is a **count or a rate**. There is no post text, no titles, no
usernames and no post IDs.

---

## Files

| File | Rows | What it is |
|---|---|---|
| `monthly_theme_counts.csv` / `.json` | {theme_rows} | For each theme and month: how many posts used the theme's keywords, how many posts were counted, and the rate per 1,000. |
| `monthly_community_volumes.csv` / `.json` | {community_rows} | Posts per month in each community. |
| `METHODOLOGY.md` | — | How the numbers were made, how the keywords were tested, and what the numbers can't show. |
| `manifest.json` | — | Version, row counts, and a SHA-256 hash of each file. |
| `index.html` | — | The page you see at the address above. |

The `.csv` and `.json` forms of each table carry the same data. The JSON puts the
rows in an object with a `columns` list and a `row_count`.

**About `manifest.json`.** The files are rebuilt every day, and `generated_at`
moves only when something in one of them has changed. Read it as "last changed",
not "last checked". It also moves when only the wording of this file or of
`METHODOLOGY.md` changes; the revision history below says when the numbers did.

**What is not here.** The site can also draw each theme line without
r/CharacterAI (the "Without r/CharacterAI" button). That community supplied
70–90% of the counted posts through most of 2023–2025 and roughly 35–65% during
2026, so the second view shows the rest on its own. It is not part of {version}.

---

## `monthly_theme_counts`

One row per theme per month. A post can count under several themes, so the six
themes do not add up to anything meaningful.

The site shows the `rupture` theme as "Loss" (losing an AI companion, or having
it change). Its name in these files is unchanged.

| Column | Kind | Meaning |
|---|---|---|
| `theme` | Direct | One of `romance`, `sexual_erp`, `consciousness`, `therapy`, `addiction`, `rupture`. |
| `month` | Direct | Calendar month, `YYYY-MM`. |
| `post_only_count` | Derived | Distinct posts that month whose **own title or body** contains at least one of the theme's keywords. This is the published series. Keywords found only in a post's comments are left out, because comments have only been collected since March 18, 2026 and would put a jump in the line at that date. |
| `eligible_posts` | Derived | All the posts that could have matched that month: posts with surviving text, across the counted communities. Posts recorded as removed or deleted are left out, because the Reddit archive they come from kept a title and nothing else. Image and link posts, which have a title and an empty body, are included. |
| `rate_per_1k` | Derived | `post_only_count / eligible_posts * 1000`. The number the site's charts draw. |
| `rate_per_1k_charted` | Derived | The same number as `rate_per_1k` since September 8, 2026. Kept so that existing readers of the file do not break (see below). |
| `days_observed` | Derived | Days of the month with posts in the record. Below about 28, whole days are missing. It does not show a month that was collected thinly; for that, compare `eligible_posts` with the months on either side. |
| `coverage_start` | Derived | The first month of the theme's line (see below). The same on every row of a theme. |

**The two rate columns.** Until September 8, 2026 the site drew a different
figure, an average of smoothed daily rates, and `rate_per_1k_charted` held it.
The charts now draw the plain monthly rate, so the two columns are equal. **In a
file downloaded before that date they differ, and `rate_per_1k` is the one to
use.** `METHODOLOGY.md` §16 explains the change.

**What counts as a post.** Posts whose text survived to be captured. A post the
archive recorded as `[removed]` or `[deleted]` kept only its title, so it is out
of both the count and the total. Including such posts made every rate depend on
how strictly a community is moderated and on where the data came from. Files
downloaded before September 8, 2026 included them, and their rates run lower.

**Where a theme begins.** Each theme's rows start at its `coverage_start`: the
first calendar month where at least 5 posts matched and every later completed
month also has at least 5. Earlier months are left out here, as they are on the
site. The post record goes back to 2017; the theme lines do not.

**Small months.** Passing that test does not make a month precise. {small_months}
have a `post_only_count` under 20. Both `post_only_count` and `eligible_posts` are
on every row, so you can put an interval on any month.

---

## `monthly_community_volumes`

One row per community per month, from January 2023, for every community still
being collected. The site follows all of them and counts the ones marked `true`
under `in_theme_measurement`.

| Column | Kind | Meaning |
|---|---|---|
| `subreddit` | Direct | Subreddit name, without the `r/` prefix. |
| `month` | Direct | Calendar month, `YYYY-MM`. |
| `posts` | Derived | Posts from that community dated in that month, by the same rule as `eligible_posts` above: posts recorded as removed or deleted are left out, image and link posts are included. The five accounts left out of the theme counts are still included here. |
| `tier` | Direct | 0–4. `METHODOLOGY.md` §2.2 says what each tier is. |
| `tier_label` | Direct | The tier's name. |
| `category` | Direct | The project's internal category for the community. The site uses shorter labels. |
| `in_theme_measurement` | Derived | `true` when the community's posts are counted in `monthly_theme_counts`. It is `false` for communities followed only for context: all of tiers 0 and 4, and four others that `METHODOLOGY.md` §2.3 names. A real boolean in the JSON, and the lowercase string `true` or `false` in the CSV. |

**Zeros.** A zero means this record holds no post with surviving text from that
community in that month. Most zeros are months before the community's first post
here, often because it did not exist yet. A later zero is either a quiet month or
one in which every post had been removed. For r/aipartners and r/ReplikaLovers the
earliest posts were never collected, so their zeros before December 2025 and March
2026 may be missing posts, not an absence of posts.

**The two tables don't add up exactly.** The five accounts left out of the theme
counts are included here. And r/HeavenGF (banned by Reddit around May 2026) and
r/MySentientAI (all but silent) are no longer collected, so they have no rows
here, while their past posts still count in `eligible_posts`. The totals for a
month differ by about 1% at most.

---

## Revision history

| Version | Date | What changed |
|---|---|---|
| v1 | August 27, 2026 | First publication. |
| v1.1 | September 8, 2026 | Posts recorded as removed or deleted left every count and the total they are divided by. The site's charts switched to the plain monthly rate, so `rate_per_1k_charted` now equals `rate_per_1k`. `in_theme_measurement` became a real boolean in the JSON. The stated precision for therapy was corrected from about 80% to 66–68%. Numbers moved; the columns did not. |
| v1.1 (data) | October 24, 2026 | 1,991 posts missing from twelve gaps between June 30 and July 13, 2026 were restored from the archive (614 in r/CharacterAI, the only counted community affected). July 2026 rates fell 1–5% (romance 5.54 to 5.27 per 1,000). |
| v1.1 (data) | November 2026 | Three more accounts left out of the theme counts: an r/MyBoyfriendIsAI moderator account whose weekly image thread contains "a steamy scene" and so counted as sex/ERP, and two accounts that post identical prompts across communities. Sex/ERP rates from May 2026 fell roughly 3–9%. `rupture` moved by at most 1.3%, and therapy by 2.7% in one month (one post, May 2025). The two accounts had no matches, and leaving them out moved every theme by 0.1–0.2% in October and November 2026. |
| v1.1 (text) | December 21, 2026 | Wording only; no number changed. This file and `METHODOLOGY.md` said a person had read the samples used to test the keywords. An AI model, Claude, read them. The recall figures are now those of the November 2026 reading. |
| v1.1 (text) | December 26, 2026 | Wording only; no number changed. Zeros in `monthly_community_volumes`, and why the two tables don't add up exactly, are now explained. The site began showing the `rupture` theme as "Loss". |

The address and the file names stay `{version}`: these are corrections to the
same quantities, not new ones.

---

## Reading these numbers

**Every count runs low.** The keyword lists would rather miss a real post than
count a false one. In November 2026 Claude, a language model made by Anthropic,
read 600 posts drawn at random. The keywords had caught between 5% and 37% of the
posts on each theme (1 of 7 for consciousness, too few to say). Shape and timing
hold up better than size.

**Do not compare the heights of themes.** A theme written in blunt, distinctive
words (addiction: "relapse", "cold turkey") reads higher than one written in
ordinary language (romance: "I love him") whatever the truth beneath. Compare each
theme with itself over time.

**Some matches are wrong.** The share of matched posts that belong to the theme,
as judged by the same model on May 16, 2026: addiction ~97%, sexual_erp ~96%,
consciousness ~87%, romance ~86%, rupture ~77%, therapy ~66–68%.
`METHODOLOGY.md` §4.4 says how this was measured.

**It counts language, not people.** A rising line means a larger share of posts in
these communities used the theme's words. It does not show that more people are in
relationships with an AI, addicted, helped, or harmed.

---

## License

Creative Commons Attribution 4.0 International (CC BY 4.0),
<https://creativecommons.org/licenses/by/4.0/>. The project's source code is
licensed separately, under MIT.

Suggested citation:

> *My Friend Is AI* (2026). *Reddit discourse tracker for AI
> companionship communities* — public aggregate dataset {version}.
> myfriendisai.com. <{url}>

## More

- What the site counts and what it can't tell you: <https://myfriendisai.com/about>
- The full method: `METHODOLOGY.md` in this folder
- Code and keyword lists: <https://github.com/hopeshub/myfriendisai>
"""


# The page at /dataset/v1. Next.js serves public/ by exact path, so the address
# needs an index.html (next.config.ts rewrites to it). It is a plain file outside
# the app, so it carries its own styles; the colors are the site's. File names
# get a <wbr> after each underscore so that a narrow screen breaks them there.
INDEX_TEMPLATE = """\
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Dataset — My Friend Is AI</title>
<meta name="description" content="The monthly numbers behind the charts at myfriendisai.com, as CSV and JSON: six themes and every community’s posts per month.">
<link rel="canonical" href="https://myfriendisai.com/dataset/{version}">
<meta property="og:title" content="Dataset — My Friend Is AI">
<meta property="og:description" content="The monthly numbers behind the charts, as CSV and JSON: six themes and every community’s posts per month.">
<meta property="og:url" content="https://myfriendisai.com/dataset/{version}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="My Friend Is AI">
<meta property="og:image" content="https://myfriendisai.com/opengraph-image">
<meta name="twitter:card" content="summary_large_image">
<style>
  :root {{ color-scheme: dark; }}
  * {{ box-sizing:border-box; }}
  body {{ background:#0F1117; color:#C4CEDB; margin:0;
         font:16px/1.65 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif; }}
  main {{ max-width:728px; margin:0 auto; padding:32px 24px 64px; }}
  h1, h2 {{ color:#F8FAFC; font-family:Newsreader,Georgia,"Times New Roman",serif; font-weight:600; }}
  h1 {{ font-size:32px; line-height:1.2; margin:28px 0 14px; }}
  h2 {{ font-size:22px; line-height:1.3; margin:40px 0 8px; }}
  h3 {{ color:#F1F4F8; font-size:16px; font-weight:600; line-height:1.4; margin:0; }}
  p {{ margin:0 0 16px; }}
  a {{ color:#F1F4F8; text-underline-offset:2px; }}
  a:hover {{ opacity:.8; }}
  a:focus-visible {{ outline:2px solid #F59E0B; outline-offset:3px; border-radius:2px; }}
  ul {{ list-style:none; margin:14px 0 0; padding:0; }}
  li {{ display:grid; grid-template-columns:minmax(0,1fr) 264px; gap:4px 28px;
       padding:16px 0; border-top:1px solid #2A2D3A; }}
  li p {{ margin:4px 0 0; font-size:15px; line-height:1.55; }}
  .files {{ display:flex; flex-direction:column; align-items:flex-start; gap:4px; font-size:14px; }}
  .rows {{ color:#9AA7B8; }}
  .home {{ display:inline-block; }}
  @media (max-width:640px) {{
    main {{ padding:16px 16px 48px; }}
    h1 {{ font-size:28px; margin-top:12px; }}
    li {{ grid-template-columns:minmax(0,1fr); }}
    .files {{ gap:0; margin-top:4px; }}
    .files a, .home {{ display:inline-flex; align-items:center; min-height:44px; }}
    .rows {{ padding:6px 0; }}
  }}
</style>
</head>
<body>
<main>
  <a class="home" href="/">My Friend Is AI</a>
  <h1>The numbers behind the charts</h1>
  <p>Monthly numbers for the six theme lines and for every community, as plain
  CSV and JSON. They hold counts and rates only: no post text, no titles, no
  account names.</p>
  <p>Data through {data_through_label}. A month is added once every day of it has
  been collected.</p>

  <h2>Files</h2>
  <ul>
    <li>
      <div>
        <h3>The six themes, month by month</h3>
        <p>How many posts used each theme’s words, how many posts were counted,
        and the rate per 1,000. The site shows the rupture theme as “Loss”; its
        name in the files is still <em>rupture</em>.</p>
      </div>
      <div class="files">
        <a href="/dataset/{version}/monthly_theme_counts.csv" download>monthly_<wbr>theme_<wbr>counts.csv</a>
        <a href="/dataset/{version}/monthly_theme_counts.json" download>monthly_<wbr>theme_<wbr>counts.json</a>
        <span class="rows">{theme_rows} rows</span>
      </div>
    </li>
    <li>
      <div>
        <h3>The communities, month by month</h3>
        <p>Posts per month in each community I follow, and whether its posts are
        counted in the theme lines.</p>
      </div>
      <div class="files">
        <a href="/dataset/{version}/monthly_community_volumes.csv" download>monthly_<wbr>community_<wbr>volumes.csv</a>
        <a href="/dataset/{version}/monthly_community_volumes.json" download>monthly_<wbr>community_<wbr>volumes.json</a>
        <span class="rows">{community_rows} rows</span>
      </div>
    </li>
    <li>
      <div>
        <h3>What each column means</h3>
        <p>Every column, what the zeros mean, and a history of corrections.</p>
      </div>
      <div class="files">
        <a href="https://github.com/hopeshub/myfriendisai/blob/main/web/public/dataset/{version}/README.md" aria-label="Read on GitHub: README.md">Read on GitHub</a>
        <a href="/dataset/{version}/README.md" download>Download README.md</a>
      </div>
    </li>
    <li>
      <div>
        <h3>The full method</h3>
        <p>Which communities, how the words were tested, how much they miss, and
        what the numbers can’t show.</p>
      </div>
      <div class="files">
        <a href="https://github.com/hopeshub/myfriendisai/blob/main/docs/METHODOLOGY.md" aria-label="Read on GitHub: METHODOLOGY.md">Read on GitHub</a>
        <a href="/dataset/{version}/METHODOLOGY.md" download>Download METHODOLOGY.md</a>
      </div>
    </li>
    <li>
      <div>
        <h3>Checksums</h3>
        <p>The version, row counts, and a SHA-256 hash of each file, to check a
        download.</p>
      </div>
      <div class="files">
        <a href="/dataset/{version}/manifest.json" download>manifest.json</a>
      </div>
    </li>
  </ul>

  <h2>Before you use them</h2>
  <p>Every count runs low. When Claude, an AI model, read 600 posts drawn at
  random, the keywords had caught between 5% and 37% of the posts on each theme.
  Some themes are easier to catch than others, so compare a line with itself over
  time, not one theme with another. The <a href="/about">About page</a> says what
  else the numbers can’t tell you.</p>

  <h2>License</h2>
  <p>Free to use with credit, under
  <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Cite as:
  <em>My Friend Is AI</em> (2026). <em>Reddit discourse tracker for AI
  companionship communities</em> — public aggregate dataset {version}.
  myfriendisai.com.</p>
</main>
</body>
</html>
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--output-dir", default=str(DEFAULT_OUTPUT_DIR),
        help="Destination directory (default: web/public/dataset/v1)",
    )
    args = parser.parse_args()

    out_dir = Path(args.output_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    trends = _load_json(DATA_DIR / "keyword_trends.json")
    activity = _load_json(DATA_DIR / "community_activity.json")

    theme_rows = build_theme_rows(trends)
    community_rows = build_community_rows(activity)

    if not theme_rows:
        raise RuntimeError("No theme rows produced — keyword_trends.json looks empty.")
    if not community_rows:
        raise RuntimeError("No community rows produced — community_activity.json looks empty.")

    theme_cols = [
        "theme", "month", "post_only_count", "eligible_posts",
        "rate_per_1k", "rate_per_1k_charted", "days_observed", "coverage_start",
    ]
    community_cols = [
        "subreddit", "month", "posts", "tier", "tier_label",
        "category", "in_theme_measurement",
    ]

    data_through = max(r["month"] for r in theme_rows + community_rows)

    contents = {}
    contents["monthly_theme_counts.csv"] = _csv_bytes(theme_rows, theme_cols)
    contents["monthly_theme_counts.json"] = _json_bytes(
        theme_rows, theme_cols,
        "Monthly per-theme validated-keyword post counts and per-1k rates.",
    )
    contents["monthly_community_volumes.csv"] = _csv_bytes(community_rows, community_cols)
    contents["monthly_community_volumes.json"] = _json_bytes(
        community_rows, community_cols,
        "Monthly post volume per tracked community, with tier.",
    )
    contents["README.md"] = README_TEMPLATE.format(
        version=DATASET_VERSION,
        url=DATASET_URL,
        data_through_label=_month_label(data_through),
        theme_rows=f"{len(theme_rows):,}",
        community_rows=f"{len(community_rows):,}",
        small_months=_small_month_phrase(theme_rows),
    ).encode("utf-8")

    contents["index.html"] = INDEX_TEMPLATE.format(
        version=DATASET_VERSION,
        data_through_label=_month_label(data_through),
        theme_rows=f"{len(theme_rows):,}",
        community_rows=f"{len(community_rows):,}",
    ).encode("utf-8")

    if METHODOLOGY_SRC.exists():
        contents["METHODOLOGY.md"] = METHODOLOGY_SRC.read_bytes()
    else:
        print(f"WARNING: {METHODOLOGY_SRC} not found — bundle will lack METHODOLOGY.md",
              file=sys.stderr)

    row_counts = {
        "monthly_theme_counts.csv": len(theme_rows),
        "monthly_theme_counts.json": len(theme_rows),
        "monthly_community_volumes.csv": len(community_rows),
        "monthly_community_volumes.json": len(community_rows),
    }

    files = []
    for name in sorted(contents):
        content = contents[name]
        entry = {
            "name": name,
            "bytes": len(content),
            "sha256": _sha256(content),
        }
        if name in row_counts:
            entry["rows"] = row_counts[name]
        files.append(entry)

    # Carry generated_at forward when nothing changed, so a daily
    # regeneration over identical data produces no git diff at all.
    manifest_path = out_dir / "manifest.json"
    generated_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    if manifest_path.exists():
        try:
            prev = _load_json(manifest_path)
            prev_hashes = {f["name"]: f.get("sha256") for f in prev.get("files", [])}
            new_hashes = {f["name"]: f["sha256"] for f in files}
            if prev_hashes == new_hashes and prev.get("data_through") == data_through:
                generated_at = prev.get("generated_at", generated_at)
        except (ValueError, KeyError, TypeError):
            pass

    manifest = {
        "dataset": DATASET_NAME,
        "version": DATASET_VERSION,
        "generated_at": generated_at,
        "data_through": data_through,
        "license": "CC BY 4.0",
        "license_url": "https://creativecommons.org/licenses/by/4.0/",
        "source": DATASET_URL,
        "repository": "https://github.com/hopeshub/myfriendisai",
        "contains_raw_reddit_content": False,
        "files": files,
    }
    contents["manifest.json"] = (
        json.dumps(manifest, indent=2) + "\n"
    ).encode("utf-8")

    changed = []
    for name in sorted(contents):
        if _write_if_changed(out_dir / name, contents[name]):
            changed.append(name)

    print(f"Public dataset {DATASET_VERSION} -> {out_dir}")
    print(f"  monthly_theme_counts:      {len(theme_rows):,} rows "
          f"({len(THEMES)} themes)")
    print(f"  monthly_community_volumes: {len(community_rows):,} rows "
          f"({len(set(r['subreddit'] for r in community_rows))} communities)")
    print(f"  data through:              {data_through}")
    print(f"  files rewritten:           {', '.join(changed) if changed else 'none (no change)'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
