"""Export keyword details for the transparency panel.

Generates web/data/keyword_details.json with per-theme keyword lists,
hit counts, subreddit distributions, and sample post titles.
"""

import json
import os
import re
import sqlite3
import sys
from datetime import date, datetime, timedelta
from pathlib import Path

import yaml

PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from src.config import load_keyword_communities
from src.db.operations import (
    EXCLUDED_AUTHORS,
    last_complete_month,
    measurable_post_where,
)

# The published population is measurable posts — posts whose text survived to
# capture (2026-09-08). A shell ('[removed]'/'[deleted]' body) is out of every
# count on the site, so it is out of these per-keyword totals too, and a
# title-only removed post is a poor example to show a reader besides.
#
# Excluded accounts are out as well, the same condition the chart export uses.
# They were missing here until 2026-12-21, so the sex/ERP page counted 5,568
# posts where its line counted 5,391.
_EXCLUDED_SQL = ", ".join("'{}'".format(a.replace("'", "''")) for a in EXCLUDED_AUTHORS)
COUNTED = (
    f"{measurable_post_where('p')} "
    f"AND (p.author IS NULL OR p.author NOT IN ({_EXCLUDED_SQL}))"
)

DB_PATH = PROJECT_ROOT / "data" / "tracker.db"
DRIFT_HISTORY_PATH = PROJECT_ROOT / "analysis" / "keyword_pipeline" / "drift_history.json"
# A keyword whose latest post-level re-check lands below this is shown as
# "drifting" on its theme page. Same line as the validation CUT threshold.
DRIFT_FLAG_BELOW = 0.60
# ...but only when the re-check read enough matches for the figure to mean
# something (CLAUDE.md item 17c, 2026-11). A low-volume keyword's sample is
# nearly its whole match history, so a couple of calls on 8-11 posts move it
# by ten points or more: `memory wiped` was chipped on 6 of 11, `memory
# reset` on 4 of 8. Below this n the re-check is still exported (drift_n,
# drift_precision) but the chip is not shown.
DRIFT_FLAG_MIN_N = 15


def is_drifting(check: "dict | None") -> bool:
    """True when a post-level re-check is below DRIFT_FLAG_BELOW on at least
    DRIFT_FLAG_MIN_N matches. `check` is a load_drift_checks() entry or None."""
    if not check or check.get("precision") is None:
        return False
    n = check.get("n")
    if n is None or n < DRIFT_FLAG_MIN_N:
        return False
    return check["precision"] < DRIFT_FLAG_BELOW * 100


def load_drift_checks(path: Path = DRIFT_HISTORY_PATH) -> dict:
    """Latest POST-level drift re-check per keyword, from drift_history.json.

    The precision badge on a theme page is the keyword's last full validation
    (May 2026). The monthly drift check (scripts/drift_check.py) re-samples
    recent matches; when it finds a keyword's meaning has moved, the badge is
    known to run high. Publishing the latest post-level re-check next to the
    badge is what makes the site's stated policy ("where the re-check has found
    one, it is marked") true. Comment-level entries are ignored: the badge is a
    post-level figure and the published line is post-only.

    Returns {term: {"precision": float, "date": "YYYY-MM-DD", "n": int}} for
    keywords that have at least one post-level entry; missing file → {}.
    """
    try:
        data = json.loads(path.read_text())
    except (OSError, ValueError):
        return {}
    out = {}
    for term, rec in (data.get("keywords") or {}).items():
        post_entries = [
            h for h in rec.get("history", [])
            if h.get("level") == "post" and h.get("precision") is not None
        ]
        if not post_entries:
            continue
        latest = max(post_entries, key=lambda h: h.get("date", ""))
        out[term.lower()] = {
            "precision": round(float(latest["precision"]) * 100, 1),
            "date": latest.get("date"),
            "n": latest.get("n"),
        }
    return out
KEYWORDS_PATH = PROJECT_ROOT / "config" / "keywords_v8.yaml"
OUTPUT_PATH = PROJECT_ROOT / "web" / "data" / "keyword_details.json"

# Posts to exclude from samples
EXCLUDED_TITLES = {"[deleted]", "[removed]", "", None}

# Prefer samples from the last 12 months
RECENT_CUTOFF_DAYS = 365

# How many matching posts to export per keyword. Zero, on purpose. Until
# 2026-12-21 it was 12, and each theme page published the newest matches with
# nobody reading them first. Posts may only come back as a list a person has
# read and approved, never as an automatic query.
SAMPLE_LIMIT = 0


def make_excerpt(term: str, selftext, width: int = 150) -> "str | None":
    """A short snippet of the post body around the first occurrence of `term`.

    Returns None when the body is empty or does not contain the term (e.g. the
    keyword matched the post title instead). The theme page shows this excerpt
    so a body-matched example still visibly shows why it was tagged.
    """
    if not selftext:
        return None
    body = str(selftext)
    # Strip markdown links to their text and bare URLs, so an excerpt never
    # lands in the middle of a URL.
    body = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", body)
    body = re.sub(r"https?://\S+", "", body)
    body = re.sub(r"\bwww\.\S+", "", body)
    body = " ".join(body.split())
    if not body:
        return None
    # Whole-word, case-insensitive — the same \b…\b rule the tagger uses
    # (src/keyword_matching.py), so the excerpt centres on the real match
    # rather than on the term embedded in a longer word ("relapse" in
    # "relapsed").
    m = re.search(r"\b" + re.escape(term) + r"\b", body, re.IGNORECASE)
    if m is None:
        return None
    idx = m.start()
    pad = max(0, (width - len(term)) // 2)
    start = max(0, idx - pad)
    end = min(len(body), idx + len(term) + pad)
    snippet = body[start:end].strip()
    if start > 0:
        snippet = "…" + snippet
    if end < len(body):
        snippet = snippet + "…"
    return snippet


def parse_precision(comment_text: str) -> "float | None":
    """Extract the keyword's current precision from a YAML inline comment.

    A comment may chain several figures, e.g.
        "73.0% -> 86.9% (2026-04-23) -> audit 60% (2026-05-12)."
    Two distinct metrics appear: keyword *precision* (the share of matched
    posts that are on-theme) and *audit agreement* (independent second-coder
    agreement on a 20-post subsample) — a lower audit number does not lower
    the precision. The badge shows precision, so audit-agreement figures are
    stripped first; of the remaining precision figures the last one is taken,
    since the comments are written chronologically (oldest -> newest).
    """
    # Drop audit-agreement figures: "audit [agreement] NN%" and "NN% audit ...".
    stripped = re.sub(
        r"audit[- ]?(?:agreement)?\s*\d+\.?\d*%", "", comment_text, flags=re.IGNORECASE
    )
    stripped = re.sub(r"\d+\.?\d*%\s*audit", "", stripped, flags=re.IGNORECASE)
    figures = re.findall(r"(\d+\.?\d*)%", stripped)
    return float(figures[-1]) if figures else None


def detect_status(annotation_block: str) -> "str | None":
    """Classify a keyword from its YAML annotation block into one display
    status, or None for a clean (>=80%, audit-passing) keyword.

    Mirrors the discipline check in
    analysis/keyword_pipeline/audit_keyword_status.py — keep the two in sync.
    """
    lower = annotation_block.lower()
    # "fail\b" so the plural "audit-gate failures" — a batch note about *other*
    # keywords — is not mistaken for this keyword's own status.
    if re.search(r"audit-gate fail\b", lower):
        return "audit-gate-fail"
    if "researcher-accepted" in lower or "researcher accepted" in lower:
        return "researcher-accepted"
    if "LOW VOLUME" in annotation_block or (
        "low volume" in lower and "placeholder" in lower
    ):
        return "low-volume"
    return None


def parse_keyword_annotation(raw_lines: list, clean_term: str) -> tuple:
    """Locate a keyword's YAML definition line and return (precision, status).

    Reads the inline comment on the definition line plus any continuation
    comment lines below it, so a status note on a wrapped comment is still
    seen.
    """
    term_pattern = re.escape(clean_term)
    for i, line in enumerate(raw_lines):
        # Match YAML term definition lines: "- term" or '- "term"'
        if not re.search(
            rf"^\s*-\s*\"?{term_pattern}\"?\s*(#|$)", line, re.IGNORECASE
        ):
            continue
        # Definition line + following continuation comment lines. A genuine
        # continuation is indented deeper than the keyword's "-" (its "#"
        # aligns under the inline comment); a section or batch comment sits at
        # list-item indent, so the indent test keeps those out of the block.
        def_indent = len(line) - len(line.lstrip())
        block = [line]
        for j in range(i + 1, min(i + 12, len(raw_lines))):
            cont = raw_lines[j]
            cont_indent = len(cont) - len(cont.lstrip())
            if cont.lstrip().startswith("#") and cont_indent > def_indent:
                block.append(cont)
            else:
                break
        comment_match = re.search(r"#\s*(.+)", line)
        precision = (
            parse_precision(comment_match.group(1)) if comment_match else None
        )
        return precision, detect_status("\n".join(block))
    return None, None


def parse_keywords_yaml(yaml_path: Path) -> dict:
    """Parse keywords YAML and extract per-term precision and display status."""
    raw_text = yaml_path.read_text()
    config = yaml.safe_load(raw_text)
    raw_lines = raw_text.splitlines()

    categories = {}
    for cat in config["keyword_categories"]:
        name = cat["name"]
        terms = []
        for term in cat["terms"]:
            # The term itself (strip quotes if present in YAML)
            clean_term = str(term).strip()
            precision, status = parse_keyword_annotation(raw_lines, clean_term)
            terms.append(
                {"term": clean_term, "precision": precision, "status": status}
            )
        categories[name] = terms

    return categories


def community_shares(
    db: sqlite3.Connection, category: str, included_subs: list,
    first_day: str, last_day: str,
) -> list:
    """Each community's share of a theme's posts between two days, inclusive.

    Shares are of tagged posts, largest first, dropping communities under 1%.
    """
    subs = tuple(s.lower() for s in included_subs)
    rows = db.execute(
        f"""SELECT pkt.subreddit, COUNT(DISTINCT pkt.post_id) AS hits
           FROM post_keyword_tags pkt
           JOIN posts p ON p.id = pkt.post_id
           WHERE pkt.category = ?
             AND pkt.source = 'post'
             AND pkt.post_date BETWEEN ? AND ?
             AND {COUNTED}
             AND LOWER(pkt.subreddit) IN ({",".join("?" for _ in subs)})
           GROUP BY pkt.subreddit
           ORDER BY hits DESC, pkt.subreddit""",
        (category, first_day, last_day, *subs),
    ).fetchall()
    total = sum(r[1] for r in rows)
    return [
        {"name": name, "hits": hits, "pct": round(hits / total * 100, 1)}
        for name, hits in rows
        if hits / total >= 0.01
    ]


def charted_span(coverage_start: dict, category: str, last_month: str) -> tuple:
    """(first charted day, first day of the last 12 charted months, last day)."""
    y, m = int(last_month[:4]), int(last_month[5:7])
    last_day = (date(y + m // 12, m % 12 + 1, 1) - timedelta(days=1)).isoformat()
    year_ago = date(y - 1, m, 1)
    recent = date(year_ago.year + year_ago.month // 12, year_ago.month % 12 + 1, 1)
    return coverage_start.get(category) or "2017-01-01", recent.isoformat(), last_day


def build_keyword_details(
    db: sqlite3.Connection, categories: dict, included_subs: list,
    coverage_start: "dict | None" = None, last_month: "str | None" = None,
) -> dict:
    """Build the full keyword_details structure from DB and parsed YAML.

    `included_subs` is the keyword-eligible community list (T1-T3 with
    exclude_from_keywords honored). Every count and sample query is filtered
    to these subreddits so the transparency panel matches the theme lines —
    otherwise excluded subs (e.g. r/ChatGPTNSFW) leak into the per-theme totals.
    Counts are also restricted to post-text matches (`source = 'post'`), so the
    panel describes the same post-only metric the published chart shows rather
    than mixing in comment-sourced tags, and to measurable posts (2026-09-08),
    so a per-keyword total here equals what that keyword contributes to the
    theme line.
    """
    result = {}
    recent_date = (datetime.now() - timedelta(days=RECENT_CUTOFF_DAYS)).strftime(
        "%Y-%m-%d"
    )
    # Case-insensitive subreddit allowlist for the WHERE ... IN clauses.
    sub_params = tuple(s.lower() for s in included_subs)
    sub_ph = ",".join("?" for _ in sub_params)
    drift = load_drift_checks()
    coverage_start = coverage_start or {}
    last_month = last_month or last_complete_month(db)

    for cat_name, terms_info in categories.items():
        # --- Per-keyword stats and samples ---
        keywords = []
        for ti in terms_info:
            term = ti["term"]

            # Total hits for this term in this category (keyword-eligible subs only)
            row = db.execute(
                f"""SELECT COUNT(DISTINCT pkt.post_id)
                   FROM post_keyword_tags pkt
                   JOIN posts p ON p.id = pkt.post_id
                   WHERE pkt.category = ? AND pkt.matched_term = ?
                     AND pkt.source = 'post'
                     AND {COUNTED}
                     AND LOWER(pkt.subreddit) IN ({sub_ph})""",
                (cat_name, term, *sub_params),
            ).fetchone()
            hits = row[0] if row else 0

            if hits == 0:
                # Try case-insensitive match
                row = db.execute(
                    f"""SELECT COUNT(DISTINCT pkt.post_id)
                       FROM post_keyword_tags pkt
                       JOIN posts p ON p.id = pkt.post_id
                       WHERE pkt.category = ? AND LOWER(pkt.matched_term) = LOWER(?)
                         AND pkt.source = 'post'
                         AND {COUNTED}
                         AND LOWER(pkt.subreddit) IN ({sub_ph})""",
                    (cat_name, term, *sub_params),
                ).fetchone()
                hits = row[0] if row else 0

            # Sample recent posts (keyword-eligible subs only)
            sample_posts = db.execute(
                f"""SELECT DISTINCT p.title, pkt.subreddit, pkt.post_date, p.id,
                          p.selftext
                   FROM post_keyword_tags pkt
                   JOIN posts p ON pkt.post_id = p.id
                   WHERE pkt.category = ? AND LOWER(pkt.matched_term) = LOWER(?)
                     AND pkt.source = 'post'
                     AND p.title IS NOT NULL
                     AND p.title NOT IN ('[deleted]', '[removed]', '')
                     AND {COUNTED}
                     AND LOWER(pkt.subreddit) IN ({sub_ph})
                     AND pkt.post_date >= ?
                   ORDER BY pkt.post_date DESC
                   LIMIT ?""",
                (cat_name, term, *sub_params, recent_date, SAMPLE_LIMIT),
            ).fetchall()

            # Fall back to older posts if not enough recent ones
            if len(sample_posts) < SAMPLE_LIMIT:
                older = db.execute(
                    f"""SELECT DISTINCT p.title, pkt.subreddit, pkt.post_date, p.id,
                              p.selftext
                       FROM post_keyword_tags pkt
                       JOIN posts p ON pkt.post_id = p.id
                       WHERE pkt.category = ? AND LOWER(pkt.matched_term) = LOWER(?)
                         AND pkt.source = 'post'
                         AND p.title IS NOT NULL
                         AND p.title NOT IN ('[deleted]', '[removed]', '')
                         AND {COUNTED}
                         AND LOWER(pkt.subreddit) IN ({sub_ph})
                       ORDER BY pkt.post_date DESC
                       LIMIT ?""",
                    (cat_name, term, *sub_params, SAMPLE_LIMIT - len(sample_posts)),
                ).fetchall()
                existing_titles = {sp[0] for sp in sample_posts}
                for o in older:
                    if o[0] not in existing_titles:
                        sample_posts.append(o)
                    if len(sample_posts) >= SAMPLE_LIMIT:
                        break

            keywords.append(
                {
                    "term": term,
                    "hits": hits,
                    "precision": ti["precision"],
                    "status": ti["status"],
                    # Latest post-level drift re-check (see load_drift_checks);
                    # null when the keyword has never been re-checked at post level.
                    "drift_precision": drift.get(term.lower(), {}).get("precision"),
                    "drift_date": drift.get(term.lower(), {}).get("date"),
                    "drift_n": drift.get(term.lower(), {}).get("n"),
                    "drifting": is_drifting(drift.get(term.lower())),
                    "sample_posts": [
                        {
                            "title": sp[0],
                            "subreddit": sp[1],
                            "date": sp[2],
                            "id": sp[3],
                            "excerpt": make_excerpt(term, sp[4]),
                        }
                        for sp in sample_posts
                    ],
                }
            )

        # Sort keywords by hit count descending
        keywords.sort(key=lambda k: k["hits"], reverse=True)

        # --- Which communities the line comes from ---
        # Two spans, because they differ: r/replika wrote most of the sex/ERP
        # line's posts, nearly all of them in 2023, and few of the past year's.
        start, recent, end = charted_span(coverage_start, cat_name, last_month)
        subreddits = community_shares(db, cat_name, included_subs, start, end)
        subreddits_12m = community_shares(db, cat_name, included_subs, recent, end)

        # --- Category totals (keyword-eligible subs only) ---
        total_row = db.execute(
            f"SELECT COUNT(*) FROM post_keyword_tags pkt "
            f"JOIN posts p ON p.id = pkt.post_id "
            f"WHERE pkt.category = ? AND pkt.source = 'post' "
            f"AND {COUNTED} "
            f"AND LOWER(pkt.subreddit) IN ({sub_ph})",
            (cat_name, *sub_params),
        ).fetchone()
        total_hits = total_row[0] if total_row else 0

        unique_row = db.execute(
            f"SELECT COUNT(DISTINCT pkt.post_id) FROM post_keyword_tags pkt "
            f"JOIN posts p ON p.id = pkt.post_id "
            f"WHERE pkt.category = ? AND pkt.source = 'post' "
            f"AND {COUNTED} "
            f"AND LOWER(pkt.subreddit) IN ({sub_ph})",
            (cat_name, *sub_params),
        ).fetchone()
        unique_posts = unique_row[0] if unique_row else 0

        result[cat_name] = {
            "keywords": keywords,
            "subreddits": subreddits,
            "subreddits_12m": subreddits_12m,
            "total_hits": total_hits,
            "unique_posts": unique_posts,
        }

    return result


def main():
    print("Parsing keywords from", KEYWORDS_PATH.name)
    categories = parse_keywords_yaml(KEYWORDS_PATH)
    print(f"  Found {len(categories)} categories:")
    for name, terms in categories.items():
        print(f"    {name}: {len(terms)} terms")

    included_subs = [c["subreddit"] for c in load_keyword_communities()]
    print(f"  {len(included_subs)} keyword-eligible subreddits "
          f"(exclude_from_keywords honored)")

    # MYFRIENDISAI_DB lets a checkout that has no database of its own (a git
    # worktree used for a review build) export from the real one read-only.
    # Never open the production DB from a second checkout read-write.
    db_override = os.environ.get("MYFRIENDISAI_DB")
    if db_override:
        print("Querying database at", db_override, "(read-only, MYFRIENDISAI_DB)")
        db = sqlite3.connect(f"file:{db_override}?mode=ro", uri=True, timeout=60.0)
    else:
        print("Querying database at", DB_PATH)
        db = sqlite3.connect(str(DB_PATH), timeout=60.0)

    # Where each theme's line starts, from the export this run has just written.
    trends_path = PROJECT_ROOT / "data" / "keyword_trends.json"
    coverage_start = json.loads(trends_path.read_text()).get("_coverage_start", {})

    result = build_keyword_details(db, categories, included_subs, coverage_start)

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(OUTPUT_PATH, "w") as f:
        json.dump(result, f, indent=2)

    size_kb = OUTPUT_PATH.stat().st_size / 1024
    print(f"\nWrote {OUTPUT_PATH} ({size_kb:.1f} KB)")
    for cat, data in result.items():
        print(
            f"  {cat}: {len(data['keywords'])} keywords, "
            f"{data['unique_posts']} unique posts, "
            f"{len(data['subreddits'])} subreddits"
        )

    db.close()


if __name__ == "__main__":
    main()
