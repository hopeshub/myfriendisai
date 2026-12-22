"""Insert and query helpers for the SQLite database."""

import json
import sqlite3
import time
from datetime import date, datetime, time as dtime, timedelta, timezone
from pathlib import Path
from typing import Optional

from src.db.schema import get_connection

DATA_DIR = Path(__file__).parent.parent.parent / "data"

# Platform-staff / dev accounts excluded from theme counts.
# These users post developer announcements, patch notes, or marketing
# content that's not community discourse. They shouldn't drive theme
# trends. Identified during the 2026-05-13 adversarial audit.
# Add accounts here as we discover them — leave the SQL hooks in place.
EXCLUDED_AUTHORS = (
    "SoulmateAI_Dev",  # Soulmate platform creator — 89 posts, 57 tagged sex/ERP
    # r/NomiAI community-manager/moderator account (official Q&A-stream
    # summaries, weekly "SELFIE/ART collab" threads). Its collab template
    # carries the phrase "NSFW content is not blanket excluded…", which the
    # keyword `nsfw content` matches: 85 posts, all one template, on a fixed
    # weekly cadence — 14-25% of recent sex/ERP theme-months, all false
    # positives, and 100% of the account's theme tags. Same rule as above:
    # platform/moderator announcement content is not community discourse.
    # Added 2026-09-08 (docs/METHODOLOGY.md §11).
    "heatherado",
    # r/MyBoyfriendIsAI moderator account that posts the sub's recurring
    # threads (Weekly Image Thread, Tech Talk Monday, Saturday Suno, Q&A,
    # megathreads). Since May 2026 the Weekly Image Thread invitation reads
    # "A portrait, a steamy scene, something funny…", which the keyword
    # `steamy` matches: 12 template posts, every one a false positive, 3-9%
    # of the sex/ERP theme-months May-Nov 2026 (June has none; real-DB
    # before/after 2026-11-20, posted on PR #4). Flagged two drift cycles
    # running (Oct, Nov). Same rule: moderator announcement content is not
    # community discourse. The account's other 206 measurable posts leave
    # with it: one GPT-5.2 review tagged sex/ERP (Dec 2025, -2.1%), one
    # therapy post (May 2025, -2.7%), 10 rupture-tagged image threads and
    # event megathreads (<=1.3% of any rupture month). Added 2026-11.
    "rawunfilteredchaos",
    # A templated seeding ring (handoff D13, docs/refresh_2026-11/): the
    # network that fills r/AICompanionZone, r/AItexting and r/AILounge with
    # identical "What's something your AI companion...?" prompts across
    # accounts. Of the 52 accounts with 6+ posts in its hub subs since Aug
    # 2026, only these two post into tracked subs: Lonely-Equipment1897
    # (19 measurable posts in r/MyBoyfriendIsAI_Open, r/aipartners and
    # r/ChatbotAddiction, Oct-Nov 2026) and LeadershipExpert9030 (the
    # r/AICompanionZone founder; 1 cross-posted welcome post). None tagged:
    # denominator-only, +0.1-0.2% on every theme in Oct-Nov 2026. Hygiene
    # under the same rule (promotional template content is not community
    # discourse). Added 2026-11.
    "Lonely-Equipment1897",
    "LeadershipExpert9030",
)


def sync_subreddit_config(communities: list[dict], conn: Optional[sqlite3.Connection] = None) -> None:
    """Upsert subreddit_config rows from the loaded communities list.

    Also deactivates any subreddits in the DB that are no longer in the config.
    """
    _conn = conn or get_connection()
    today = date.today().isoformat()
    active_subs = set()
    try:
        for c in communities:
            active_subs.add(c["subreddit"])
            _conn.execute(
                """
                INSERT INTO subreddit_config (subreddit, category, tier, display_name, description, added_date, is_active)
                VALUES (:subreddit, :category, :tier, :display_name, :description, :added_date, :is_active)
                ON CONFLICT(subreddit) DO UPDATE SET
                    category=excluded.category,
                    tier=excluded.tier,
                    display_name=excluded.display_name,
                    description=excluded.description,
                    is_active=excluded.is_active
                """,
                {
                    "subreddit": c["subreddit"],
                    "category": c.get("category"),
                    "tier": c.get("tier"),
                    "display_name": c.get("display_name"),
                    "description": c.get("notes"),
                    "added_date": today,
                    "is_active": int(c.get("is_active", True)),
                },
            )
        # Deactivate subreddits no longer in the config
        if active_subs:
            placeholders = ",".join("?" * len(active_subs))
            _conn.execute(
                f"UPDATE subreddit_config SET is_active = 0 WHERE subreddit NOT IN ({placeholders}) AND is_active = 1",
                list(active_subs),
            )
        _conn.commit()
    finally:
        if conn is None:
            _conn.close()


def insert_snapshot(
    subreddit: str,
    snapshot_date: date,
    metrics: dict,
    raw_about_json: Optional[str] = None,
    raw_listing_json: Optional[str] = None,
    data_source: str = "json_endpoint",
    conn: Optional[sqlite3.Connection] = None,
) -> None:
    """Insert or replace a subreddit snapshot row.

    raw_about_json / raw_listing_json are accepted for caller compatibility but
    NO LONGER PERSISTED — the raw columns were dropped in the 2026-08-08
    DB-slimming migration (historical blobs archived to
    /Volumes/T9/myfriendisai-safety/raw-archive-2026-08-08/).
    """
    _conn = conn or get_connection()
    try:
        _conn.execute(
            """
            INSERT INTO subreddit_snapshots
                (subreddit, snapshot_date, data_source, subscribers, active_users,
                 visitors_7d, contributions_7d, posts_today, avg_comments_per_post,
                 avg_score_per_post, unique_authors)
            VALUES
                (:subreddit, :snapshot_date, :data_source, :subscribers, :active_users,
                 :visitors_7d, :contributions_7d, :posts_today, :avg_comments_per_post,
                 :avg_score_per_post, :unique_authors)
            ON CONFLICT(subreddit, snapshot_date) DO UPDATE SET
                subscribers=excluded.subscribers,
                active_users=excluded.active_users,
                visitors_7d=excluded.visitors_7d,
                contributions_7d=excluded.contributions_7d,
                posts_today=excluded.posts_today,
                avg_comments_per_post=excluded.avg_comments_per_post,
                avg_score_per_post=excluded.avg_score_per_post,
                unique_authors=excluded.unique_authors
            """,
            {
                "subreddit": subreddit,
                "snapshot_date": snapshot_date.isoformat(),
                "data_source": data_source,
                "subscribers": metrics.get("subscribers"),
                "active_users": metrics.get("active_users"),
                "visitors_7d": metrics.get("visitors_7d"),
                "contributions_7d": metrics.get("contributions_7d"),
                "posts_today": metrics.get("posts_today"),
                "avg_comments_per_post": metrics.get("avg_comments_per_post"),
                "avg_score_per_post": metrics.get("avg_score_per_post"),
                "unique_authors": metrics.get("unique_authors"),
            },
        )
        _conn.commit()
    finally:
        if conn is None:
            _conn.close()


# Bodies Reddit serves in place of a post's text. A row carrying one of these
# is a "shell": we have the title and nothing else. Arctic Shift archives a
# post within hours of creation — often while it is still in a moderator queue,
# so its record reads '[removed]' — and the archive record is updated when the
# post is approved. Under the old INSERT OR IGNORE the first snapshot won
# forever, so ~30% of arctic-era rows are shells vs a stable 16-20% earlier.
# See scripts/refresh_shell_posts.py.
SHELL_BODIES = ("[removed]", "[deleted]")

_SHELL_BODIES_SQL = ", ".join("'{}'".format(b.replace("'", "''")) for b in SHELL_BODIES)


def measurable_post_where(alias: str = "p") -> str:
    """SQL predicate selecting *measurable* posts. Pass "" for an unaliased query.

    The published post population, decided 2026-09-08: a post counts if its
    text survived to capture. A shell carries a title and nothing else, so the
    instrument cannot read it, and counting shells makes every published rate
    depend on two things that have nothing to do with discourse:

    * how hard a community moderates — r/ChaiApp is 70-85% removed posts in
      every archive month, so its posts sat in the per-1,000 denominator while
      contributing almost no matchable text; and
    * which collection regime was running — Reddit's own listing omitted
      removed posts entirely, so the live window (2026-03-11 to 05-26) holds
      0% shells while archive-sourced months hold 16-20% (2022-2025) and about
      30% in June-August 2026, a capture-timing artefact.

    Defining the population as "posts whose text survived" is the only
    definition consistent across all three regimes, and it is the population
    the keyword instrument can actually measure.

    An EMPTY body is not a shell. An image or link post (selftext '' or NULL)
    is visible, its title is matchable, and it stays in the population.
    """
    col = f"{alias}.selftext" if alias else "selftext"
    return f"({col} IS NULL OR {col} NOT IN ({_SHELL_BODIES_SQL}))"


# The common case: a query that joins `posts p`.
MEASURABLE_POST_WHERE = measurable_post_where("p")


# Upgrade a stored shell in place when the archive has since gained a real
# body. The guard lives in the SQL (not the caller) so there is exactly one
# rule: only a shell is ever overwritten, and only by real text — a stored body
# can never be downgraded back to a shell, and an empty selftext (a legitimate
# link/image post) is not treated as text.
_INSERT_POST_SQL = """
INSERT INTO posts
    (id, subreddit, title, author, created_utc, score, num_comments,
     upvote_ratio, is_self, selftext, url, collected_date, data_source)
VALUES
    (:id, :subreddit, :title, :author, :created_utc, :score, :num_comments,
     :upvote_ratio, :is_self, :selftext, :url, :collected_date, :data_source)
ON CONFLICT(id) DO UPDATE SET
    selftext = excluded.selftext,
    author = CASE WHEN posts.author = '[deleted]'
                   AND excluded.author IS NOT NULL
                   AND excluded.author NOT IN ('', '[deleted]')
                  THEN excluded.author ELSE posts.author END,
    score = excluded.score,
    num_comments = excluded.num_comments,
    upvote_ratio = excluded.upvote_ratio
WHERE posts.selftext IN ('[removed]', '[deleted]')
  AND excluded.selftext IS NOT NULL
  AND excluded.selftext NOT IN ('', '[removed]', '[deleted]')
"""


def insert_posts(
    posts: list[dict],
    conn: Optional[sqlite3.Connection] = None,
    updated_ids: Optional[list] = None,
) -> int:
    """Insert posts. Returns the count of NEW rows; repairs shells in place.

    A row that already exists is left alone unless it is a shell (selftext
    '[removed]'/'[deleted]') and the incoming row carries real text — then its
    body, author (only if ours is '[deleted]'), score, num_comments and
    upvote_ratio are refreshed. collected_date and data_source are never
    touched: the daily snapshot aggregates group on collected_date.

    updated_ids: optional list; ids of rows repaired this call are appended to
    it. An out-param rather than a new return type so every existing call site
    (all of which just add up the insert count) keeps working unchanged.
    Callers that repair posts must re-tag them — see retag_posts().

    A "raw_json" key in the post dicts is tolerated but NOT persisted — the
    column was dropped in the 2026-08-08 DB-slimming migration (historical
    blobs archived to /Volumes/T9/myfriendisai-safety/raw-archive-2026-08-08/;
    arctic-sourced raw is re-fetchable from Arctic Shift at any time).
    """
    _conn = conn or get_connection()
    inserted = 0
    try:
        # rowcount is 1 for both a fresh insert and a shell repair, so which
        # ids already existed has to be known up front.
        ids = [p["id"] for p in posts if p.get("id")]
        existing = set()
        CHUNK = 500
        for i in range(0, len(ids), CHUNK):
            chunk = ids[i:i + CHUNK]
            placeholders = ",".join("?" * len(chunk))
            existing.update(
                r[0] for r in _conn.execute(
                    f"SELECT id FROM posts WHERE id IN ({placeholders})", chunk
                ).fetchall()
            )

        for p in posts:
            result = _conn.execute(_INSERT_POST_SQL, p)
            if not result.rowcount:
                continue  # duplicate we chose not to touch
            if p.get("id") not in existing:
                inserted += 1
            elif updated_ids is not None:
                updated_ids.append(p["id"])
        _conn.commit()
    finally:
        if conn is None:
            _conn.close()
    return inserted


def retag_posts(
    post_ids: list,
    conn: Optional[sqlite3.Connection] = None,
    patterns: Optional[list] = None,
) -> dict:
    """Rebuild post-source keyword tags for specific posts. Returns a stats dict.

    Needed whenever a stored post's text changes (see insert_posts /
    scripts/refresh_shell_posts.py). The taggers treat "has any source='post'
    tag row" as "already scanned", so a repaired post would otherwise keep the
    tags its title-only version produced and never be re-scanned against its
    recovered body. Deleting the post-source rows first both replaces stale
    tags (the UNIQUE constraint makes re-inserting them a no-op otherwise) and
    clears the already-scanned marker.

    Comment-source tags are deliberately left alone: they describe comment
    text, which this repair never touches.

    Scope matches the taggers: only keyword-eligible (T1-T3, not
    exclude_from_keywords) subreddits are tagged at all.
    """
    from src.config import load_keyword_communities, load_keywords
    from src.keyword_matching import build_patterns, match_text

    ids = list(dict.fromkeys(pid for pid in post_ids if pid))
    stats = {"posts_retagged": 0, "tags_deleted": 0, "tags_added": 0}
    if not ids:
        return stats

    _conn = conn or get_connection()
    try:
        eligible = {c["subreddit"] for c in load_keyword_communities()}
        if patterns is None:
            patterns = build_patterns(load_keywords())

        CHUNK = 500
        for i in range(0, len(ids), CHUNK):
            chunk = ids[i:i + CHUNK]
            placeholders = ",".join("?" * len(chunk))
            rows = _conn.execute(
                f"SELECT id, subreddit, title, selftext, "
                f"       date(created_utc, 'unixepoch') AS post_date "
                f"FROM posts WHERE id IN ({placeholders})",
                chunk,
            ).fetchall()
            targets = [r for r in rows
                       if r["subreddit"] in eligible and r["post_date"]]
            if not targets:
                continue

            target_ids = [r["id"] for r in targets]
            ph = ",".join("?" * len(target_ids))
            stats["tags_deleted"] += _conn.execute(
                f"DELETE FROM post_keyword_tags "
                f"WHERE source = 'post' AND post_id IN ({ph})",
                target_ids,
            ).rowcount
            # scanned_posts is currently vestigial (nothing writes it), but it
            # is the schema's declared already-scanned marker — clear it too so
            # a future reader of that table can't skip a repaired post.
            _conn.execute(
                f"DELETE FROM scanned_posts WHERE post_id IN ({ph})", target_ids
            )

            batch = []
            for r in targets:
                text = " ".join(filter(None, [r["title"], r["selftext"]]))
                for category, matched_term in match_text(text, patterns):
                    batch.append((r["id"], r["subreddit"], category,
                                  matched_term, r["post_date"]))
            if batch:
                _conn.executemany(
                    "INSERT OR IGNORE INTO post_keyword_tags "
                    "(post_id, subreddit, category, matched_term, post_date) "
                    "VALUES (?, ?, ?, ?, ?)",
                    batch,
                )
                stats["tags_added"] += len(batch)
            stats["posts_retagged"] += len(targets)
        _conn.commit()
    finally:
        if conn is None:
            _conn.close()
    return stats


def insert_comments(comments: list[dict], conn: Optional[sqlite3.Connection] = None) -> int:
    """Insert comments, skipping duplicates. Returns count of new rows inserted."""
    _conn = conn or get_connection()
    inserted = 0
    try:
        for c in comments:
            result = _conn.execute(
                """
                INSERT OR IGNORE INTO comments
                    (id, post_id, subreddit, author, body, score, depth,
                     parent_id, created_utc, permalink)
                VALUES
                    (:id, :post_id, :subreddit, :author, :body, :score, :depth,
                     :parent_id, :created_utc, :permalink)
                """,
                c,
            )
            inserted += result.rowcount
        _conn.commit()
    finally:
        if conn is None:
            _conn.close()
    return inserted


def get_snapshots(
    subreddit: str,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    conn: Optional[sqlite3.Connection] = None,
) -> list[dict]:
    """Return snapshot rows for a subreddit, optionally filtered by date range."""
    _conn = conn or get_connection()
    try:
        query = "SELECT * FROM subreddit_snapshots WHERE subreddit = ?"
        params: list = [subreddit]
        if start_date:
            query += " AND snapshot_date >= ?"
            params.append(start_date.isoformat())
        if end_date:
            query += " AND snapshot_date <= ?"
            params.append(end_date.isoformat())
        query += " ORDER BY snapshot_date ASC"
        rows = _conn.execute(query, params).fetchall()
        return [dict(r) for r in rows]
    finally:
        if conn is None:
            _conn.close()


def get_all_snapshots_for_chart(conn: Optional[sqlite3.Connection] = None) -> list[dict]:
    """Return snapshots for active subreddits, ordered by subreddit + date. Excludes raw JSON blobs.

    posts_today is recomputed here from the posts table (count of posts by
    created_utc date) rather than read from the stored snapshot value. From
    March 2026 the stored value comes from the live daily collector, which
    under-records high-volume subs (the CharacterAI 100-post cap, fixed May
    2026) — that put a fake cliff in the per-subreddit posts/day charts at the
    backfill→live seam. The posts table is the single source of truth and is
    consistent across that seam, so the chart is now drawn from it directly.

    That recount is over MEASURABLE posts only (2026-09-08) — published post
    volume is the same population the theme rates are normalized by, so the two
    never describe different corpora. The other snapshot columns are left
    exactly as stored: author/contributor counts and the comment/score averages
    describe people and engagement, not matchable text, and a removed post
    still had an author and still drew comments.
    """
    _conn = conn or get_connection()
    try:
        rows = _conn.execute(
            """
            SELECT s.subreddit, s.snapshot_date, s.subscribers, s.active_users,
                   s.posts_today, s.avg_comments_per_post,
                   s.avg_score_per_post, s.unique_authors,
                   s.unique_post_authors_7d, s.unique_comment_authors_7d,
                   s.unique_contributors_7d
            FROM subreddit_snapshots s
            INNER JOIN subreddit_config c ON c.subreddit = s.subreddit AND c.is_active = 1
            ORDER BY s.subreddit ASC, s.snapshot_date ASC
            """
        ).fetchall()
        result = [dict(r) for r in rows]

        # True posts-per-day, per subreddit, from the posts table.
        post_counts = _conn.execute(
            f"""
            SELECT subreddit, date(created_utc, 'unixepoch') AS d, COUNT(*) AS n
            FROM posts
            WHERE created_utc IS NOT NULL
              AND {measurable_post_where("")}
            GROUP BY subreddit, d
            """
        ).fetchall()
        pc = {(r["subreddit"], r["d"]): r["n"] for r in post_counts}
        for row in result:
            key = (row["subreddit"], row["snapshot_date"])
            # Override only where the posts table has data for that day; never
            # zero out a snapshot whose posts simply aren't in the table.
            if key in pc:
                row["posts_today"] = pc[key]
        return result
    finally:
        if conn is None:
            _conn.close()


def update_contributor_metrics_for_date(
    snapshot_date: date,
    conn: Optional[sqlite3.Connection] = None,
) -> int:
    """Recompute rolling-7d contributor metrics for every snapshot row on a given date.

    Counts distinct post authors and comment authors within the 7-day window
    ending on `snapshot_date` (inclusive). Both counts and their union are
    written to the snapshot row. Deleted / null authors are excluded.

    Returns the number of rows updated.
    """
    from datetime import datetime, time as dtime, timedelta, timezone

    _conn = conn or get_connection()
    try:
        win_start = int(datetime.combine(
            snapshot_date - timedelta(days=6), dtime.min, tzinfo=timezone.utc
        ).timestamp())
        win_end = int(datetime.combine(
            snapshot_date + timedelta(days=1), dtime.min, tzinfo=timezone.utc
        ).timestamp())

        # Does our comments table cover this window at all?
        min_comment_utc_row = _conn.execute("SELECT MIN(created_utc) FROM comments").fetchone()
        min_comment_utc = min_comment_utc_row[0] if min_comment_utc_row else None
        have_comments = min_comment_utc is not None and win_end > min_comment_utc

        # Pull distinct post-authors per sub in the window
        post_rows = _conn.execute(
            """
            SELECT subreddit, COUNT(DISTINCT author) AS n
            FROM posts
            WHERE created_utc >= ? AND created_utc < ?
              AND author IS NOT NULL AND author != '' AND author != '[deleted]'
            GROUP BY subreddit
            """,
            (win_start, win_end),
        ).fetchall()
        post_by_sub = {r["subreddit"]: r["n"] for r in post_rows}

        # Same for comments
        com_by_sub: dict = {}
        contrib_by_sub: dict = {}
        if have_comments:
            com_rows = _conn.execute(
                """
                SELECT subreddit, COUNT(DISTINCT author) AS n
                FROM comments
                WHERE created_utc >= ? AND created_utc < ?
                  AND author IS NOT NULL AND author != '' AND author != '[deleted]'
                GROUP BY subreddit
                """,
                (win_start, win_end),
            ).fetchall()
            com_by_sub = {r["subreddit"]: r["n"] for r in com_rows}

            # Union count (distinct post+comment authors) — needs a UNION query
            union_rows = _conn.execute(
                """
                SELECT subreddit, COUNT(DISTINCT author) AS n FROM (
                    SELECT subreddit, author FROM posts
                    WHERE created_utc >= ? AND created_utc < ?
                      AND author IS NOT NULL AND author != '' AND author != '[deleted]'
                    UNION
                    SELECT subreddit, author FROM comments
                    WHERE created_utc >= ? AND created_utc < ?
                      AND author IS NOT NULL AND author != '' AND author != '[deleted]'
                )
                GROUP BY subreddit
                """,
                (win_start, win_end, win_start, win_end),
            ).fetchall()
            contrib_by_sub = {r["subreddit"]: r["n"] for r in union_rows}

        # Collect the subreddits that have a snapshot row on this date
        snap_rows = _conn.execute(
            "SELECT id, subreddit FROM subreddit_snapshots WHERE snapshot_date = ?",
            (snapshot_date.isoformat(),),
        ).fetchall()

        updates = []
        for row in snap_rows:
            sub = row["subreddit"]
            pc = post_by_sub.get(sub, 0)
            if have_comments:
                cc = com_by_sub.get(sub, 0)
                tot = contrib_by_sub.get(sub, pc)  # fallback: if no union row, use post count
            else:
                cc = None
                tot = pc
            updates.append((pc, cc, tot, row["id"]))

        _conn.executemany(
            "UPDATE subreddit_snapshots "
            "SET unique_post_authors_7d = ?, "
            "    unique_comment_authors_7d = ?, "
            "    unique_contributors_7d = ? "
            "WHERE id = ?",
            updates,
        )
        _conn.commit()
        return len(updates)
    finally:
        if conn is None:
            _conn.close()


def aggregate_posts_to_snapshots(conn: Optional[sqlite3.Connection] = None) -> int:
    """Compute daily aggregates from the posts table and upsert into subreddit_snapshots.

    Uses INSERT OR IGNORE so real json_endpoint snapshots are never overwritten.
    Returns the number of new rows inserted.

    posts_today counts MEASURABLE posts only (2026-09-08) — see
    measurable_post_where(). The other three aggregates deliberately keep the
    full population: unique_authors counts people, and the comment/score means
    describe engagement. A removed post still had an author and still drew
    comments; only its *text* is missing.
    """
    _conn = conn or get_connection()
    try:
        result = _conn.execute(
            f"""
            INSERT OR IGNORE INTO subreddit_snapshots
                (subreddit, snapshot_date, data_source,
                 posts_today, avg_comments_per_post, avg_score_per_post, unique_authors)
            SELECT
                subreddit,
                collected_date                                                  AS snapshot_date,
                'arctic_shift'                                                  AS data_source,
                SUM(CASE WHEN {measurable_post_where("")} THEN 1 ELSE 0 END)     AS posts_today,
                ROUND(AVG(CASE WHEN num_comments >= 0 THEN num_comments END), 2) AS avg_comments_per_post,
                ROUND(AVG(score), 2)                                            AS avg_score_per_post,
                COUNT(DISTINCT CASE WHEN author != '[deleted]' THEN author END) AS unique_authors
            FROM posts
            WHERE data_source = 'arctic_shift'
            GROUP BY subreddit, collected_date
            """
        )
        _conn.commit()
        return result.rowcount
    finally:
        if conn is None:
            _conn.close()


def create_arctic_snapshot_rows(
    snapshot_date: date,
    subreddits: list,
    conn: Optional[sqlite3.Connection] = None,
) -> int:
    """Create snapshot rows from our own posts table for a day Reddit gave us nothing.

    posts_today and unique_authors are computed from the posts table over the
    UTC calendar day (created_utc). posts_today counts MEASURABLE posts only
    (2026-09-08, see measurable_post_where()); unique_authors keeps the full
    population, because a removed post still had an author.
    subscribers/active_users stay NULL — they
    are unobservable without Reddit and must not be fabricated.
    avg_comments_per_post is left NULL here and filled at +6d maturity by
    update_arctic_comment_averages; avg_score_per_post stays NULL permanently
    (archive scores are captured at creation, ~0).

    INSERT OR IGNORE: days that already have a real (Reddit-sourced) row are
    untouched, so this is safe to run over a trailing window every day.
    Returns the number of rows created.
    """
    from datetime import datetime, time as dtime, timedelta, timezone

    _conn = conn or get_connection()
    try:
        win_start = int(datetime.combine(snapshot_date, dtime.min, tzinfo=timezone.utc).timestamp())
        win_end = int(datetime.combine(snapshot_date + timedelta(days=1), dtime.min, tzinfo=timezone.utc).timestamp())
        rows = _conn.execute(
            f"""
            SELECT subreddit,
                   SUM(CASE WHEN {measurable_post_where("")} THEN 1 ELSE 0 END) AS n,
                   COUNT(DISTINCT CASE WHEN author IS NOT NULL AND author != ''
                                       AND author != '[deleted]' THEN author END) AS ua
            FROM posts
            WHERE created_utc >= ? AND created_utc < ?
            GROUP BY subreddit
            """,
            (win_start, win_end),
        ).fetchall()
        by_sub = {r["subreddit"]: (r["n"], r["ua"]) for r in rows}

        created = 0
        for sub in subreddits:
            n, ua = by_sub.get(sub, (0, 0))
            result = _conn.execute(
                """
                INSERT OR IGNORE INTO subreddit_snapshots
                    (subreddit, snapshot_date, data_source, posts_today, unique_authors)
                VALUES (?, ?, 'arctic_shift', ?, ?)
                """,
                (sub, snapshot_date.isoformat(), n, ua or None),
            )
            created += result.rowcount
        _conn.commit()
        return created
    finally:
        if conn is None:
            _conn.close()


def find_corpus_gaps(
    conn: sqlite3.Connection,
    table: str = "posts",
    now: Optional[int] = None,
    lookback_days: int = 90,
    min_gap_seconds: int = 3 * 3600,
) -> "list[tuple[int, int]]":
    """Stretches of the recent corpus with no rows from ANY community.

    Returns (start, end) epochs, oldest first; the last one runs to `now` when
    the newest row is already old. All communities together have never gone
    quiet for more than 90 minutes (checked over the 90 days to 2026-12-21, for
    posts and comments), so a 3-hour silence is an archive outage, not a slow
    night. Works to the second rather than by calendar day, so a gap that
    crosses midnight is found too.
    """
    if table not in ("posts", "comments"):
        raise ValueError(f"unexpected table: {table}")
    now = int(time.time()) if now is None else now
    times = [r[0] for r in conn.execute(
        f"SELECT created_utc FROM {table} "
        "WHERE created_utc >= ? AND created_utc <= ? ORDER BY created_utc",
        (now - lookback_days * 86400, now),
    )]
    if not times:
        return []
    times.append(now)
    return [(a, b) for a, b in zip(times, times[1:]) if b - a > min_gap_seconds]


def find_community_gaps(
    conn: sqlite3.Connection,
    table: str = "posts",
    now: Optional[int] = None,
    lookback_days: int = 90,
    since: Optional[int] = None,
    min_rate: float = 0,
) -> "dict[str, list[tuple[int, int]]]":
    """Silences too long for that one community, keyed by lower-case name.

    find_corpus_gaps() sees a hole only while EVERY community is silent. When
    an archive comes back and one community's request fails, the others fill
    the hole and the failed one would never be asked for again.

    A silence counts when it is longer than a day and longer than the time in
    which the community would normally have posted 30 times, going by its last
    28 days with posts. Over the 90 days to 2026-12-17 no community's posts
    crossed that line. Communities with under 14 such days are skipped.
    `min_rate` limits it to communities averaging at least that many rows a day;
    comments need it, because in a small community they come in bursts.
    """
    if table not in ("posts", "comments"):
        raise ValueError(f"unexpected table: {table}")
    now = int(time.time()) if now is None else now
    since = now - lookback_days * 86400 if since is None else since
    load_from = since - 60 * 86400  # history, to know each one's usual pace
    daily: dict = {}
    newest: dict = {}
    for name, day, n, last in conn.execute(
            f"SELECT LOWER(subreddit), created_utc / 86400, COUNT(*), MAX(created_utc) FROM {table} "
            "WHERE created_utc >= ? AND created_utc <= ? GROUP BY 1, 2", (load_from, now)):
        daily.setdefault(name, {})[int(day)] = n
        newest[name] = max(last, newest.get(name, 0))
    silences = [tuple(r) for r in conn.execute(
        "SELECT name, prev, ts FROM (SELECT LOWER(subreddit) AS name, created_utc AS ts, "
        "LAG(created_utc) OVER (PARTITION BY LOWER(subreddit) ORDER BY created_utc) AS prev "
        f"FROM {table} WHERE created_utc >= ? AND created_utc <= ?) "
        "WHERE ts - prev > 86400 AND ts > ?", (load_from, now, since))]
    silences += [(name, last, now) for name, last in newest.items() if now - last > 86400]
    gaps: dict = {}
    for name, start, end in silences:
        before = [d for d in sorted(daily[name]) if d <= start // 86400][-28:]
        if len(before) < 14:
            continue
        rate = sum(daily[name][d] for d in before) / (before[-1] - before[0] + 1)
        if rate >= min_rate and end - start > 30 / rate * 86400:
            gaps.setdefault(name, []).append((start, end))
    return {name: sorted(g) for name, g in gaps.items()}


# A silence that is still going after this long is a community that closed.
CLOSED_AFTER_DAYS = 35


def _silent_days(gaps, now: int) -> set:
    """UTC days ("YYYY-MM-DD") lying entirely inside one community's gaps."""
    gaps = [g for g in gaps if g[1] < now or now - g[0] <= CLOSED_AFTER_DAYS * 86400]
    return {datetime.fromtimestamp(d * 86400, timezone.utc).date().isoformat()
            for start, end in gaps for d in range(-(-start // 86400), end // 86400)}


def reconcile_outage_snapshots(
    conn: sqlite3.Connection,
    today: Optional[date] = None,
    lookback_days: int = 90,
) -> dict:
    """Store "not observed", not zero, for days the archive gave us nothing.

    create_arctic_snapshot_rows() counts our own posts, so while Arctic Shift is
    down it records 0 posts for every community. Published, those zeros drag
    down the site's 7-day posts/day figure (from 2026-12-18 on; a week of outage
    would have read 0 for every community). A UTC day with no post from any
    community was not observed: its counts become NULL, and so do contributor
    figures whose 7-day window includes such a day.

    The same goes for one community that stayed silent while the others were
    refilled (find_community_gaps).

    Runs both ways: once the archive refills a day, its rows are recomputed.
    Only touches data_source='arctic_shift' rows. Run it after post and comment
    collection and after the day's contributor metrics.
    """
    today = today or datetime.now(timezone.utc).date()
    first = today - timedelta(days=lookback_days)
    epoch = lambda d: int(datetime.combine(d, dtime.min, tzinfo=timezone.utc).timestamp())
    seen = {r[0] for r in conn.execute(
        "SELECT DISTINCT date(created_utc, 'unixepoch') FROM posts "
        "WHERE created_utc >= ? AND created_utc < ?",
        (epoch(first), epoch(today + timedelta(days=1))),
    )}
    days = [first + timedelta(days=i) for i in range(lookback_days + 1)]
    empty = {d.isoformat() for d in days if d.isoformat() not in seen}
    silent = {name: _silent_days(gaps, epoch(today)) for name, gaps in find_community_gaps(
        conn, now=epoch(today), lookback_days=lookback_days).items()}
    arctic = "snapshot_date = ? AND data_source = 'arctic_shift'"

    def unobserved(sub, day):
        return day in empty or day in silent.get(sub.lower(), ())

    blanked = refilled = 0
    for d in days:
        key = d.isoformat()
        rows = conn.execute(
            "SELECT subreddit, posts_today, unique_contributors_7d "
            f"FROM subreddit_snapshots WHERE {arctic}", (key,)).fetchall()
        blank = [r[0] for r in rows if r[1] is not None and unobserved(r[0], key)]
        conn.executemany(
            "UPDATE subreddit_snapshots SET posts_today = NULL, unique_authors = NULL "
            f"WHERE {arctic} AND subreddit = ?", [(key, s) for s in blank])
        blanked += len(blank)
        refill = [r[0] for r in rows if r[1] is None and not unobserved(r[0], key)]
        if refill:
            # Nothing in these rows but NULLs: rebuild them from the posts table.
            conn.executemany(
                f"DELETE FROM subreddit_snapshots WHERE {arctic} AND subreddit = ?",
                [(key, s) for s in refill])
            refilled += create_arctic_snapshot_rows(d, refill, conn=conn)
            if (today - d).days >= 6:
                update_arctic_comment_averages(d, conn=conn)

        week = [(d - timedelta(days=i)).isoformat() for i in range(7)]
        no_week = [r[0] for r in rows if any(unobserved(r[0], w) for w in week)]
        if any((r[2] is None or r[0] in refill) and r[0] not in no_week for r in rows):
            update_contributor_metrics_for_date(d, conn=conn)
        conn.executemany(
            "UPDATE subreddit_snapshots SET unique_post_authors_7d = NULL, "
            "unique_comment_authors_7d = NULL, unique_contributors_7d = NULL "
            f"WHERE {arctic} AND subreddit = ?", [(key, s) for s in no_week])
    conn.commit()
    return {"unobserved_days": len(empty), "rows_blanked": blanked, "rows_refilled": refilled}


def update_arctic_comment_averages(
    snapshot_date: date,
    conn: Optional[sqlite3.Connection] = None,
) -> int:
    """Fill avg_comments_per_post on arctic snapshot rows from our comments table.

    Computed as the mean number of collected comments per post created on that
    UTC day. Call only for days old enough that comment accrual is essentially
    finished (the caller uses +6 days, matching the old Reddit-path maturity
    window). Only touches data_source='arctic_shift' rows — real Reddit
    observations are never overwritten. Returns rows updated.
    """
    from datetime import datetime, time as dtime, timedelta, timezone

    _conn = conn or get_connection()
    try:
        win_start = int(datetime.combine(snapshot_date, dtime.min, tzinfo=timezone.utc).timestamp())
        win_end = int(datetime.combine(snapshot_date + timedelta(days=1), dtime.min, tzinfo=timezone.utc).timestamp())
        rows = _conn.execute(
            """
            SELECT p.subreddit, ROUND(AVG(
                (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id)
            ), 2) AS avg_c
            FROM posts p
            WHERE p.created_utc >= ? AND p.created_utc < ?
            GROUP BY p.subreddit
            """,
            (win_start, win_end),
        ).fetchall()

        updated = 0
        for r in rows:
            result = _conn.execute(
                """
                UPDATE subreddit_snapshots
                SET avg_comments_per_post = ?
                WHERE subreddit = ? AND snapshot_date = ? AND data_source = 'arctic_shift'
                """,
                (r["avg_c"], r["subreddit"], snapshot_date.isoformat()),
            )
            updated += result.rowcount
        _conn.commit()
        return updated
    finally:
        if conn is None:
            _conn.close()


# Months are checked for missing days from here on. Every earlier month had
# posts on every day when the check was written (2026-12-21).
COVERAGE_CHECKED_FROM = date(2026, 11, 1)
# A community averaging this many posts a day has never had a day without one
# (150 days to 2026-12-17), so an empty day means its posts weren't collected.
BUSY_POSTS_PER_DAY = 20


def incomplete_months(conn: sqlite3.Connection, today: Optional[date] = None) -> list:
    """Finished months ("YYYY-MM") with a day the record doesn't cover.

    A day is missing if no community has a post on it, or if a busy, active
    community has none: when the archive returns, one failed request for
    r/CharacterAI would otherwise leave every rate wrong while each day looked
    covered. These months are left out of every chart and table.
    """
    today = today or date.today()
    epoch = lambda d: int(datetime(d.year, d.month, d.day, tzinfo=timezone.utc).timestamp())
    start, now = epoch(COVERAGE_CHECKED_FROM), epoch(today)
    seen = {r[0] for r in conn.execute(
        "SELECT DISTINCT date(created_utc, 'unixepoch') FROM posts "
        "WHERE created_utc >= ? AND created_utc < ?", (start, now))}
    if not seen:
        return []  # a fresh or test database
    active = {r[0].lower() for r in conn.execute(
        "SELECT subreddit FROM subreddit_config WHERE is_active = 1")}
    silent = set()
    for name, gaps in find_community_gaps(
            conn, now=now, since=start, min_rate=BUSY_POSTS_PER_DAY).items():
        if name in active:
            silent |= _silent_days(gaps, now)
    days = (COVERAGE_CHECKED_FROM + timedelta(days=i)
            for i in range((today.replace(day=1) - COVERAGE_CHECKED_FROM).days))
    return sorted({d.strftime("%Y-%m") for d in days
                   if d.isoformat() not in seen or d.isoformat() in silent})


def last_complete_month(conn: sqlite3.Connection, today: Optional[date] = None) -> str:
    """The newest calendar month ("YYYY-MM") the record covers in full.

    Every chart and export stops here. Until 2026-12-21 they stopped at "the
    month before this one", which assumes the data is current: with the archive
    down from 2026-12-17, December would have been drawn on 1 January as a
    finished month holding 17 days of posts, a fall of about 45% that never
    happened. A month left incomplete before this one is dropped from the
    middle of a series instead (incomplete_months).
    """
    today = today or date.today()
    skip = set(incomplete_months(conn, today))
    month_end = today.replace(day=1) - timedelta(days=1)
    while month_end.strftime("%Y-%m") in skip:
        month_end = month_end.replace(day=1) - timedelta(days=1)
    return month_end.strftime("%Y-%m")


def export_site_meta_json(
    output_path: Optional[Path] = None,
    conn: Optional[sqlite3.Connection] = None,
) -> Path:
    """Write site metadata JSON (total posts, date range, etc.)."""
    path = output_path or DATA_DIR / "site_meta.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    _conn = conn or get_connection()
    try:
        total_posts = _conn.execute("SELECT COUNT(*) FROM posts").fetchone()[0]
        date_range = _conn.execute(
            "SELECT MIN(date(created_utc, 'unixepoch')), MAX(date(created_utc, 'unixepoch')) FROM posts"
        ).fetchone()
        meta = {
            "total_posts": total_posts,
            "date_start": date_range[0] if date_range else None,
            "date_end": date_range[1] if date_range else None,
            "last_complete_month": last_complete_month(_conn),
            "incomplete_months": incomplete_months(_conn),
        }
        path.write_text(json.dumps(meta, indent=2))
    finally:
        if conn is None:
            _conn.close()
    return path


def export_snapshots_json(
    output_path: Optional[Path] = None,
    conn: Optional[sqlite3.Connection] = None,
) -> Path:
    """Write frontend-ready snapshots JSON."""
    path = output_path or DATA_DIR / "snapshots.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    rows = get_all_snapshots_for_chart(conn=conn)
    path.write_text(json.dumps(rows, indent=2))
    return path


def export_subreddits_json(
    output_path: Optional[Path] = None,
    conn: Optional[sqlite3.Connection] = None,
) -> Path:
    """Write frontend-ready subreddit metadata JSON (latest snapshot per active subreddit).

    Per-column latest-non-NULL: arctic-mode rows legitimately lack subscribers,
    active_users, and score/comment averages (Reddit-only observables), so each
    of those columns falls back to its most recent observed value instead of
    going blank the day Reddit access breaks. The 7-day contributor counts do
    the same, because reconcile_outage_snapshots() blanks them in an outage.

    posts_today is recounted from the posts table over MEASURABLE posts
    (2026-09-08, see measurable_post_where()) for the snapshot's UTC day, the
    same way get_all_snapshots_for_chart() does, rather than read from the
    stored snapshot column: the stored value is frozen by INSERT OR IGNORE at
    whatever partial count existed when the row was first created, and older
    rows used the all-posts population. The latest day is still a partial day.
    """
    path = output_path or DATA_DIR / "subreddits.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    _conn = conn or get_connection()
    try:
        rows = _conn.execute(
            f"""
            SELECT s.subreddit, s.snapshot_date,
                   (SELECT subscribers FROM subreddit_snapshots
                    WHERE subreddit = s.subreddit AND subscribers IS NOT NULL
                    ORDER BY snapshot_date DESC LIMIT 1) AS subscribers,
                   (SELECT active_users FROM subreddit_snapshots
                    WHERE subreddit = s.subreddit AND active_users IS NOT NULL
                    ORDER BY snapshot_date DESC LIMIT 1) AS active_users,
                   (SELECT COUNT(*) FROM posts p
                    WHERE p.subreddit = s.subreddit
                      AND p.created_utc >= CAST(strftime('%s', s.snapshot_date) AS INTEGER)
                      AND p.created_utc <  CAST(strftime('%s', s.snapshot_date) AS INTEGER) + 86400
                      AND {MEASURABLE_POST_WHERE}) AS posts_today,
                   (SELECT avg_comments_per_post FROM subreddit_snapshots
                    WHERE subreddit = s.subreddit AND avg_comments_per_post IS NOT NULL
                    ORDER BY snapshot_date DESC LIMIT 1) AS avg_comments_per_post,
                   (SELECT avg_score_per_post FROM subreddit_snapshots
                    WHERE subreddit = s.subreddit AND avg_score_per_post IS NOT NULL
                    ORDER BY snapshot_date DESC LIMIT 1) AS avg_score_per_post,
                   s.unique_authors,
                   (SELECT unique_post_authors_7d FROM subreddit_snapshots
                    WHERE subreddit = s.subreddit AND unique_post_authors_7d IS NOT NULL
                    ORDER BY snapshot_date DESC LIMIT 1) AS unique_post_authors_7d,
                   (SELECT unique_comment_authors_7d FROM subreddit_snapshots
                    WHERE subreddit = s.subreddit AND unique_comment_authors_7d IS NOT NULL
                    ORDER BY snapshot_date DESC LIMIT 1) AS unique_comment_authors_7d,
                   (SELECT unique_contributors_7d FROM subreddit_snapshots
                    WHERE subreddit = s.subreddit AND unique_contributors_7d IS NOT NULL
                    ORDER BY snapshot_date DESC LIMIT 1) AS unique_contributors_7d,
                   c.category, c.tier, c.display_name
            FROM subreddit_snapshots s
            INNER JOIN subreddit_config c ON c.subreddit = s.subreddit AND c.is_active = 1
            WHERE s.snapshot_date = (
                SELECT MAX(snapshot_date) FROM subreddit_snapshots WHERE subreddit = s.subreddit
            )
            ORDER BY s.subreddit ASC
            """
        ).fetchall()
        # `counted`: does this community feed the theme lines? Taken from the one
        # function that decides it, so the site never keeps a second list.
        from src.config import load_keyword_communities
        counted = {c["subreddit"].lower() for c in load_keyword_communities()}
        out = [{**dict(r), "counted": r["subreddit"].lower() in counted} for r in rows]
        path.write_text(json.dumps(out, indent=2))
    finally:
        if conn is None:
            _conn.close()
    return path


def _month_range(start: str, end: str) -> list:
    """Every 'YYYY-MM' from start to end inclusive."""
    sy, sm = (int(x) for x in start.split("-"))
    ey, em = (int(x) for x in end.split("-"))
    out = []
    y, m = sy, sm
    while (y, m) <= (ey, em):
        out.append(f"{y:04d}-{m:02d}")
        m += 1
        if m > 12:
            m, y = 1, y + 1
    return out


def export_community_activity_json(
    output_path: Optional[Path] = None,
    conn: Optional[sqlite3.Connection] = None,
) -> Path:
    """Write per-community monthly post volume for the Communities-table sparklines.

    A compact shared-axis series: every active community gets one array of
    monthly post counts aligned to a single month axis. The axis runs from
    2023-01 (where monthly volume is reliable — see PostVolumeChart's
    CHART_START) up to the last *complete* month, so no sparkline ends on a
    misleading partial-month dip. Each sparkline is read direction-only, on
    its own scale.

    Counts MEASURABLE posts only (2026-09-08, see measurable_post_where()), so
    a community's published volume is the same population its posts contribute
    to the theme denominator. Without that, a heavily-moderated community
    (r/ChaiApp runs 70-85% removed) reads as far busier here than it is
    anywhere else on the site.
    """
    path = output_path or DATA_DIR / "community_activity.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    _conn = conn or get_connection()
    try:
        # Canonical active community names (the same set subreddits.json uses).
        subs = [
            r["subreddit"]
            for r in _conn.execute(
                "SELECT subreddit FROM subreddit_config WHERE is_active = 1 "
                "ORDER BY subreddit ASC"
            ).fetchall()
        ]
        # Monthly post counts, case-insensitive on the subreddit name (the
        # posts table can carry case drift vs. config — see the collector).
        rows = _conn.execute(
            f"""
            SELECT LOWER(subreddit) AS sub,
                   strftime('%Y-%m', created_utc, 'unixepoch') AS month,
                   COUNT(*) AS n
            FROM posts
            WHERE created_utc IS NOT NULL
              AND {measurable_post_where("")}
            GROUP BY sub, month
            """
        ).fetchall()
        START = "2023-01"
        last_month = last_complete_month(_conn)
        counts: dict = {}
        max_month = START
        for r in rows:
            m = r["month"]
            # Drop pre-2023 (sparse) and any trailing month not fully covered.
            if not m or m < START or m > last_month:
                continue
            counts.setdefault(r["sub"], {})[m] = r["n"]
            if m > max_month:
                max_month = m
        skip = set(incomplete_months(_conn))
        months = [m for m in _month_range(START, max_month) if m not in skip]
        activity = {
            sub: [counts.get(sub.lower(), {}).get(m, 0) for m in months]
            for sub in subs
        }
        path.write_text(json.dumps({"months": months, "activity": activity}))
    finally:
        if conn is None:
            _conn.close()
    return path


def export_keyword_trends_json(
    output_path: Optional[Path] = None,
    conn: Optional[sqlite3.Connection] = None,
    exclude_subreddits: Optional[list[str]] = None,
) -> Path:
    """Export daily keyword category counts with 7-day rolling averages.

    Filters to T1-T3 companion subs only (excludes T0 general AI subs and
    bot-listing-heavy subs like JanitorAI/SillyTavern). The subreddit context
    provides the AI companionship filter; keywords capture thematic dimensions.

    **Population: measurable posts** (2026-09-08). Numerator and denominator
    both drop shells — posts stored as '[removed]'/'[deleted]', whose text did
    not survive to capture. See measurable_post_where() for why. A shell can
    still carry a title-only tag, so the filter has to be applied to the
    numerator as well, or the two would describe different corpora.

    Emits both the post+comment metric (the default, all sources) and a
    post-only control series so downstream analysis can decompose whether
    trend shifts reflect new comment coverage or discourse changes. The two
    are identical for all dates prior to comment collection (2026-03-18).

    Output format:
        {
          "category_name": [
            {
              "date": "YYYY-MM-DD",
              "count": N,              # post+comment (all sources)
              "count_7d_avg": N,
              "count_post_only": N,    # source='post' only (control)
              "count_post_only_7d_avg": N
            },
            ...
          ],
          ...
        }

    **The site no longer plots either 7d average.** Since 2026-09-08 the chart
    and the public dataset both show the pooled monthly rate — the month's
    post-only count over the month's measurable posts — which the monthly
    bucket already smooths. The two averages are kept so the schema stays
    stable for anyone reading older exports, and they are now computed over
    the corpus calendar with zero-fill (see below) rather than over hit-days,
    which is what made them unusable in the first place.
    """
    from src.config import load_keyword_communities
    active_subreddits = [c["subreddit"] for c in load_keyword_communities()]
    # exclude_subreddits: drop a community from BOTH the theme counts and the
    # _total_posts denominator. Used to emit composition_trends.json (the
    # ex-CharacterAI view) — see docs/characterai_composition_fault_2026-05-16.md.
    if exclude_subreddits:
        _excl = set(exclude_subreddits)
        active_subreddits = [s for s in active_subreddits if s not in _excl]
    placeholders = ",".join("?" * len(active_subreddits))

    path = output_path or DATA_DIR / "keyword_trends.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    _conn = conn or get_connection()
    last_month = last_complete_month(_conn)
    skip_months = set(incomplete_months(_conn))

    excluded_authors_placeholders = ",".join("?" * len(EXCLUDED_AUTHORS))
    try:
        # Post+comment metric (all sources — the default). Excludes posts
        # from EXCLUDED_AUTHORS (platform-dev accounts whose content is
        # marketing/announcements, not community discourse).
        rows = _conn.execute(
            f"""
            SELECT t.category, t.post_date,
                   COUNT(DISTINCT t.post_id) AS count
            FROM post_keyword_tags t
            JOIN posts p ON p.id = t.post_id
            WHERE t.subreddit IN ({placeholders})
              AND {MEASURABLE_POST_WHERE}
              AND (p.author IS NULL OR p.author NOT IN ({excluded_authors_placeholders}))
            GROUP BY t.category, t.post_date
            ORDER BY t.category, t.post_date
            """,
            (*active_subreddits, *EXCLUDED_AUTHORS),
        ).fetchall()
        # Post-only control series (source='post' only). Same exclusion.
        post_only_rows = _conn.execute(
            f"""
            SELECT t.category, t.post_date,
                   COUNT(DISTINCT t.post_id) AS count
            FROM post_keyword_tags t
            JOIN posts p ON p.id = t.post_id
            WHERE t.subreddit IN ({placeholders})
              AND t.source = 'post'
              AND {MEASURABLE_POST_WHERE}
              AND (p.author IS NULL OR p.author NOT IN ({excluded_authors_placeholders}))
            GROUP BY t.category, t.post_date
            ORDER BY t.category, t.post_date
            """,
            (*active_subreddits, *EXCLUDED_AUTHORS),
        ).fetchall()
        # NOTE: a count_llm_verified series was removed from this export on
        # 2026-05-15. LLM verification is not part of the published chart;
        # keeping the series here also made the exporter query
        # the optional llm_classifications table, breaking fresh-schema exports
        # and the test suite. LLM verdicts live in audit data only.
        total_posts_rows = _conn.execute(
            f"""
            SELECT date(created_utc, 'unixepoch') AS post_date, COUNT(*) AS count
            FROM posts
            WHERE subreddit IN ({placeholders})
              AND created_utc IS NOT NULL
              AND {measurable_post_where("")}
              AND (author IS NULL OR author NOT IN ({excluded_authors_placeholders}))
            GROUP BY post_date
            ORDER BY post_date
            """,
            (*active_subreddits, *EXCLUDED_AUTHORS),
        ).fetchall()
    finally:
        if conn is None:
            _conn.close()

    from collections import defaultdict
    by_category: dict = defaultdict(list)
    for category, post_date, count in rows:
        by_category[category].append({"date": post_date, "count": count})

    post_only_lookup: dict = defaultdict(dict)
    for category, post_date, count in post_only_rows:
        post_only_lookup[category][post_date] = count

    # The corpus calendar: every day the denominator has posts on. The 7-day
    # averages below walk THIS list, not the theme's hit-days.
    #
    # Why it matters (fixed 2026-09-08): a GROUP BY emits no row for a day with
    # zero hits, so the old window was index-based over hit-days and reached
    # back a fortnight or more on a sparse theme while the denominator's window
    # covered a week. Numerator and denominator were measuring different spans
    # of time. Nothing plots these averages any more — the chart is the pooled
    # monthly rate — but a wrong number in a published file is still wrong.
    corpus_dates = [row[0] for row in total_posts_rows]

    result = {}
    for category, entries in sorted(by_category.items()):
        with_avg = []
        post_only_series = post_only_lookup.get(category, {})
        by_date = {e["date"]: e["count"] for e in entries}
        # Union so a hit-day the denominator does not know about (possible only
        # in synthetic data) still gets a window; on real data the hit-days are
        # a subset of the corpus calendar and this is exactly corpus_dates.
        calendar = sorted(set(corpus_dates) | set(by_date) | set(post_only_series))
        index = {d: i for i, d in enumerate(calendar)}
        for entry in entries:
            i = index[entry["date"]]
            window = calendar[max(0, i - 6): i + 1]
            # Zero-fill: a corpus day with no hits is a real 0, not a gap.
            avg = round(sum(by_date.get(d, 0) for d in window) / len(window), 2)
            # Post-only count: 0 if this category had no post-source hits on this date
            post_only_count = post_only_series.get(entry["date"], 0)
            post_only_avg = round(
                sum(post_only_series.get(d, 0) for d in window) / len(window), 2
            )
            with_avg.append({
                "date": entry["date"],
                "count": entry["count"],
                "count_7d_avg": avg,
                "count_post_only": post_only_count,
                "count_post_only_7d_avg": post_only_avg,
            })
        result[category] = with_avg

    # Total posts per day across active subreddits (for client-side normalization)
    total_posts_list = [
        {"date": date, "count": count}
        for date, count in total_posts_rows
    ]
    result["_total_posts"] = total_posts_list

    # ─── Per-theme coverage_start computation ──────────────────────────
    # Rule (uniform across themes):
    # coverage_start is the first month where the theme's monthly post-only
    # count is ≥ COVERAGE_THRESHOLD AND every subsequent COMPLETE month also
    # clears the threshold. The current (in-progress) calendar month is
    # excluded from the "all later months" check because it's not yet a
    # full month's data.
    #
    # Recomputed from the measurable-post numerator since 2026-09-08, so the
    # values moved slightly when shells left the counts.
    #
    # Why post-only and not post+comment: post-only is comparable across the
    # full 2023-2026 timeline (comments only began tagging March 2026). Using
    # post+comment would create a phantom step-change at 2026-03 for every
    # theme. Using post-only keeps the rule corpus-comparable.
    #
    # Why N=5: empirically calibrated against 2026-05-12 data. Lands every
    # established theme at 2023-01 and consciousness at 2025-04 — the latter
    # matching the documented finding that consciousness vocabulary (currently
    # personhood/selfhood/subjective experience) is post-2024 community-jargon
    # and pre-coverage data is keyword-coverage-artifactual rather than
    # representative of real discourse. See docs/validation_v8_2_expansion_2026-05-12.md
    # and the agent-derived calibration analysis from 2026-05-13.
    COVERAGE_THRESHOLD = 5
    coverage_start: dict[str, Optional[str]] = {}
    for category, entries in result.items():
        if category.startswith("_"):
            continue
        # Aggregate post-only counts by month
        monthly_post_only: defaultdict[str, int] = defaultdict(int)
        for entry in entries:
            month = entry["date"][:7]  # YYYY-MM
            monthly_post_only[month] += entry["count_post_only"]
        if not monthly_post_only:
            coverage_start[category] = None
            continue
        # Sort months chronologically
        months = sorted(monthly_post_only.keys())
        # Find first month where this month and every subsequent COMPLETE
        # calendar month clears the threshold (see last_complete_month). Walk
        # the full calendar range — a month with zero tags is absent from
        # monthly_post_only and must count as 0, not be skipped.
        def _month_range(start: str, end: str):
            y, m = int(start[:4]), int(start[5:7])
            ey, em = int(end[:4]), int(end[5:7])
            while (y, m) <= (ey, em):
                yield f"{y:04d}-{m:02d}"
                m += 1
                if m == 13:
                    m, y = 1, y + 1

        # A month the archive never delivered is a hole, not a quiet month: a
        # zero there would restart every theme after it.
        completed = [m for m in months if m <= last_month and m not in skip_months]
        chosen: Optional[str] = None
        if completed:
            last_complete = completed[-1]
            for month in completed:
                if monthly_post_only[month] < COVERAGE_THRESHOLD:
                    continue
                if all(monthly_post_only.get(m, 0) >= COVERAGE_THRESHOLD
                       for m in _month_range(month, last_complete) if m not in skip_months):
                    chosen = month
                    break
        # Convert YYYY-MM to YYYY-MM-01 for ISO consistency
        coverage_start[category] = f"{chosen}-01" if chosen else None
    result["_coverage_start"] = coverage_start

    # Data quality check: warn if any recent day has abnormal post count
    import logging
    _logger = logging.getLogger(__name__)
    recent = [e for e in total_posts_list if e["date"] >= "2026-01-01"]
    if recent:
        counts = [e["count"] for e in recent]
        median = sorted(counts)[len(counts) // 2]
        for e in recent[-30:]:
            if e["count"] > median * 3:
                _logger.warning(
                    "DATA QUALITY: %s has %d posts (%.1fx median %d) — possible batch collection artifact",
                    e["date"], e["count"], e["count"] / median, median,
                )

    path.write_text(json.dumps(result, indent=2))
    return path


# Shell-share monitor (handoff D6, 2026-11). Arctic Shift records a post once,
# within hours, and never re-crawls, so a post that was sitting in a mod queue
# at capture is stored as a shell for good and leaves the measurable
# population. The pooled rates stay unbiased only if held posts are
# theme-random, and the share has risen in some keyword subs (r/KindroidAI
# 17% -> 39%, Aug -> Oct 2026). This makes the share visible per sub every
# collection instead of only in a one-off audit.
#
# The warning keys on a RISE, not a level: some subs are chronically mostly
# shells (r/ChaiApp has been 70-90% removed in every archive month), so a
# level alarm would fire every day and be ignored. A sub is flagged when its
# share in the latest window is SHELL_SHARE_RISE_PTS or more above its share
# in the window before, with enough posts in both to mean something.
SHELL_SHARE_WINDOW_DAYS = 60
SHELL_SHARE_HIGH_PCT = 50.0      # reported, not warned on
SHELL_SHARE_RISE_PTS = 15.0      # warned on
SHELL_SHARE_MIN_POSTS = 50       # per window (~25 a month); below this a share is noise


def _shell_counts(conn, subreddits, start_epoch, end_epoch):
    sub_ph = ",".join("?" * len(subreddits))
    ea_ph = ",".join("?" * len(EXCLUDED_AUTHORS))
    rows = conn.execute(
        f"""SELECT subreddit,
                   COUNT(*) AS n,
                   SUM(CASE WHEN selftext IN ({_SHELL_BODIES_SQL}) THEN 1 ELSE 0 END) AS shells
            FROM posts
            WHERE subreddit IN ({sub_ph})
              AND created_utc >= ? AND created_utc < ?
              AND (author IS NULL OR author NOT IN ({ea_ph}))
            GROUP BY subreddit""",
        (*subreddits, start_epoch, end_epoch, *EXCLUDED_AUTHORS),
    ).fetchall()
    return {sub: (n, shells or 0) for sub, n, shells in rows}


def _pct(shells, n):
    return round(100 * shells / n, 1) if n else 0.0


def shell_share_by_sub(
    conn: sqlite3.Connection,
    subreddits: "list[str]",
    days: int = SHELL_SHARE_WINDOW_DAYS,
    today: Optional[date] = None,
) -> dict:
    """Share of each sub's recent posts stored as shells ('[removed]'/'[deleted]').

    Two back-to-back windows of `days` days ending at `today` (UTC): the
    current one and the one before it. Excluded authors are left out, as
    everywhere else in the published population; an empty body is not a
    shell. Returns overall and per-sub counts for both windows, sorted by the
    current share; `high` lists subs above SHELL_SHARE_HIGH_PCT now (context),
    and `rising` lists subs whose share rose by SHELL_SHARE_RISE_PTS or more
    with at least SHELL_SHARE_MIN_POSTS posts in each window (the warning).
    """
    end = today or date.today()
    t_end = datetime.combine(end, datetime.min.time(), tzinfo=timezone.utc)
    t_mid = t_end - timedelta(days=days)
    t_start = t_mid - timedelta(days=days)
    cur = _shell_counts(conn, subreddits, int(t_mid.timestamp()), int(t_end.timestamp()))
    prev = _shell_counts(conn, subreddits, int(t_start.timestamp()), int(t_mid.timestamp()))

    by_sub = []
    for sub in sorted(set(cur) | set(prev)):
        n, sh = cur.get(sub, (0, 0))
        pn, psh = prev.get(sub, (0, 0))
        by_sub.append({
            "subreddit": sub,
            "posts": n,
            "shells": sh,
            "pct": _pct(sh, n),
            "prev_posts": pn,
            "prev_pct": _pct(psh, pn),
            "change_pts": round(_pct(sh, n) - _pct(psh, pn), 1) if n and pn else None,
        })
    by_sub.sort(key=lambda r: (-r["pct"], r["subreddit"]))

    def enough(r):
        return r["posts"] >= SHELL_SHARE_MIN_POSTS

    total = sum(r["posts"] for r in by_sub)
    total_shells = sum(r["shells"] for r in by_sub)
    prev_total = sum(r["prev_posts"] for r in by_sub)
    prev_shells = sum(prev.get(r["subreddit"], (0, 0))[1] for r in by_sub)
    return {
        "window_days": days,
        "window_start": t_mid.date().isoformat(),
        "prev_window_start": t_start.date().isoformat(),
        "high_pct": SHELL_SHARE_HIGH_PCT,
        "rise_pts": SHELL_SHARE_RISE_PTS,
        "min_posts": SHELL_SHARE_MIN_POSTS,
        "overall": {
            "posts": total,
            "shells": total_shells,
            "pct": _pct(total_shells, total),
            "prev_pct": _pct(prev_shells, prev_total),
        },
        "by_sub": by_sub,
        "high": [r["subreddit"] for r in by_sub if enough(r) and r["pct"] > SHELL_SHARE_HIGH_PCT],
        "rising": [
            r["subreddit"] for r in by_sub
            if enough(r) and r["prev_posts"] >= SHELL_SHARE_MIN_POSTS
            and r["change_pts"] is not None and r["change_pts"] >= SHELL_SHARE_RISE_PTS
        ],
    }


def export_theme_health_json(
    output_path: Optional[Path] = None,
    conn: Optional[sqlite3.Connection] = None,
) -> Path:
    """Export per-theme health metrics for public methodology surface.

    Combines current corpus concentration stats with drift_history.json
    precision tracking. Frontend reads this to render the Theme Health
    section of the about page.
    """
    from src.config import load_keyword_communities

    path = output_path or DATA_DIR / "theme_health.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    _conn = conn or get_connection()

    DRIFT_PATH = Path(__file__).parent.parent.parent / "analysis" / "keyword_pipeline" / "drift_history.json"
    drift = json.loads(DRIFT_PATH.read_text()) if DRIFT_PATH.exists() else {"themes": {}, "keywords": {}}

    THEMES = ["rupture", "addiction", "romance", "sexual_erp", "consciousness", "therapy"]
    T1_T3 = [c["subreddit"] for c in load_keyword_communities()]
    sub_ph = ",".join("?" * len(T1_T3))

    # Post-level figures use the published population (2026-09-08): measurable
    # posts only (see measurable_post_where()) and no EXCLUDED_AUTHORS, so this
    # audit file describes the same corpus the chart and dataset count.
    # Comment-level figures are unchanged — comment text is independent of
    # whether the parent post's body survived.
    ea_ph = ",".join("?" * len(EXCLUDED_AUTHORS))
    POST_FROM = (
        f"FROM post_keyword_tags t JOIN posts p ON p.id = t.post_id "
        f"WHERE t.category=? AND t.source='post' AND t.subreddit IN ({sub_ph}) "
        f"AND {MEASURABLE_POST_WHERE} "
        f"AND (p.author IS NULL OR p.author NOT IN ({ea_ph}))"
    )

    try:
        out_themes = {}
        for theme in THEMES:
            post_params = (theme, *T1_T3, *EXCLUDED_AUTHORS)
            # Post tags + comment tags
            post_total = _conn.execute(
                f"SELECT COUNT(DISTINCT t.post_id) {POST_FROM}",
                post_params,
            ).fetchone()[0]
            comment_total = _conn.execute(
                f"SELECT COUNT(DISTINCT comment_id) FROM comment_keyword_hits "
                f"WHERE category=? AND subreddit IN ({sub_ph})",
                (theme, *T1_T3),
            ).fetchone()[0]

            # Top sub (posts)
            top_sub_post_row = _conn.execute(
                f"""SELECT t.subreddit, COUNT(DISTINCT t.post_id) AS n
                   {POST_FROM}
                   GROUP BY t.subreddit ORDER BY n DESC LIMIT 1""",
                post_params,
            ).fetchone()
            top_sub_post = (
                {"subreddit": top_sub_post_row[0], "n": top_sub_post_row[1],
                 "pct": round(100 * top_sub_post_row[1] / post_total, 1)}
                if top_sub_post_row and post_total else None
            )

            # Top sub (comments)
            top_sub_comm_row = _conn.execute(
                f"""SELECT subreddit, COUNT(DISTINCT comment_id) AS n
                   FROM comment_keyword_hits
                   WHERE category=? AND subreddit IN ({sub_ph})
                   GROUP BY subreddit ORDER BY n DESC LIMIT 1""",
                (theme, *T1_T3),
            ).fetchone()
            top_sub_comment = (
                {"subreddit": top_sub_comm_row[0], "n": top_sub_comm_row[1],
                 "pct": round(100 * top_sub_comm_row[1] / comment_total, 1)}
                if top_sub_comm_row and comment_total else None
            )

            # Top day (posts)
            top_day_row = _conn.execute(
                f"""SELECT date(p.created_utc,'unixepoch') AS d,
                          COUNT(DISTINCT t.post_id) AS n
                   {POST_FROM}
                   GROUP BY d ORDER BY n DESC LIMIT 1""",
                post_params,
            ).fetchone()
            top_day = (
                {"date": top_day_row[0], "n": top_day_row[1],
                 "pct": round(100 * top_day_row[1] / post_total, 2)}
                if top_day_row and post_total else None
            )

            # Top author share (top 5 authors' combined share)
            top5_row = _conn.execute(
                f"""SELECT SUM(n) FROM (
                       SELECT COUNT(DISTINCT t.post_id) AS n
                       {POST_FROM}
                         AND p.author NOT IN ('[deleted]','AutoModerator') AND p.author IS NOT NULL
                       GROUP BY p.author ORDER BY n DESC LIMIT 5
                   )""",
                post_params,
            ).fetchone()
            top5_n = top5_row[0] if top5_row and top5_row[0] is not None else 0
            top5_authors_pct = round(100 * top5_n / post_total, 1) if post_total else 0.0

            # 3-month event share: month with largest contribution + flanking 2 months
            # Approximation: take top month and report it + its share
            top_month_row = _conn.execute(
                f"""SELECT strftime('%Y-%m', p.created_utc, 'unixepoch') AS m,
                          COUNT(DISTINCT t.post_id) AS n
                   {POST_FROM}
                   GROUP BY m ORDER BY n DESC LIMIT 1""",
                post_params,
            ).fetchone()
            top_month = (
                {"month": top_month_row[0], "n": top_month_row[1],
                 "pct": round(100 * top_month_row[1] / post_total, 1)}
                if top_month_row and post_total else None
            )

            # Drift precision
            drift_theme = drift.get("themes", {}).get(theme, {})
            post_history = drift_theme.get("post_level", {}).get("history", [])
            comm_history = drift_theme.get("comment_level", {}).get("history", [])
            post_precision = post_history[-1] if post_history else None
            comment_precision = comm_history[-1] if comm_history else None

            # LLM-verified precision stats were removed from this export on
            # 2026-05-15. The verdicts were produced under a lenient prompt that
            # inflates precision (~95% vs an adversarial audit's 51-72%), so a
            # public precision number derived from them would mislead. LLM
            # verification is no longer surfaced on the site.

            out_themes[theme] = {
                "total_post_tags": post_total,
                "total_comment_tags": comment_total,
                "top_sub_post": top_sub_post,
                "top_sub_comment": top_sub_comment,
                "top_day": top_day,
                "top_month": top_month,
                "top5_authors_pct": top5_authors_pct,
                "post_precision": post_precision,
                "comment_precision": comment_precision,
                "noisy_keywords_comment": drift_theme.get("noisy_keywords_comment", []),
            }

        result = {
            "generated_at": date.today().isoformat(),
            "drift_last_updated": drift.get("last_updated"),
            "themes": out_themes,
            "shell_share": shell_share_by_sub(_conn, T1_T3),
        }
        path.write_text(json.dumps(result, indent=2))
    finally:
        if conn is None:
            _conn.close()
    return path
