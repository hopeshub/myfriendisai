"""What the site says about each community's part in a theme line.

`counted` marks the communities that feed the lines, and the share tables on
the theme and community pages must cover the same posts the lines do.
"""
import importlib.util
import json
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from src.config import load_keyword_communities  # noqa: E402
from src.db.operations import EXCLUDED_AUTHORS, export_subreddits_json  # noqa: E402
from src.db.schema import SCHEMA  # noqa: E402

spec = importlib.util.spec_from_file_location("ekd", ROOT / "scripts" / "export_keyword_details.py")
ekd = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ekd)


@pytest.fixture
def conn():
    c = sqlite3.connect(":memory:")
    c.row_factory = sqlite3.Row
    c.executescript(SCHEMA)
    yield c
    c.close()


def add(conn, pid, sub, day, author="a", body="text", source="post"):
    ts = int(datetime.fromisoformat(day + "T12:00:00").replace(tzinfo=timezone.utc).timestamp())
    conn.execute(
        "INSERT INTO posts (id, subreddit, title, author, created_utc, selftext, collected_date) "
        "VALUES (?, ?, 't', ?, ?, ?, ?)", (pid, sub, author, ts, body, day))
    conn.execute(
        "INSERT INTO post_keyword_tags (post_id, subreddit, category, matched_term, post_date, source) "
        "VALUES (?, ?, 'addiction', 'relapse', ?, ?)", (pid, sub, day, source))


def test_shares_cover_the_same_posts_as_the_line(conn):
    for i in range(3):
        add(conn, f"r{i}", "replika", "2026-05-02")
    add(conn, "n", "NomiAI", "2026-05-03")
    add(conn, "staff", "NomiAI", "2026-05-03", author=EXCLUDED_AUTHORS[0])
    add(conn, "gone", "NomiAI", "2026-05-03", body="[removed]")
    add(conn, "comment", "NomiAI", "2026-05-03", source="comment")
    add(conn, "early", "NomiAI", "2026-04-30")
    add(conn, "context", "ChatGPT", "2026-05-03")
    shares = ekd.community_shares(conn, "addiction", ["replika", "NomiAI"], "2026-05-01", "2026-05-31")
    assert shares == [
        {"name": "replika", "hits": 3, "pct": 75.0},
        {"name": "NomiAI", "hits": 1, "pct": 25.0},
    ]


@pytest.mark.parametrize("month, first, last", [
    ("2026-11", "2025-12-01", "2026-11-30"),
    ("2026-12", "2026-01-01", "2026-12-31"),
    ("2027-02", "2026-03-01", "2027-02-28"),
])
def test_last_twelve_months_end_with_the_newest_charted_month(month, first, last):
    assert ekd.charted_span({"romance": "2022-12-01"}, "romance", month) == ("2022-12-01", first, last)


def test_counted_marks_exactly_the_communities_in_the_lines(conn, tmp_path):
    counted = {c["subreddit"] for c in load_keyword_communities()}
    context = {"ChatGPT", "aiwars", "therapyGPT", "AIGirlfriend"}
    for s in counted | context:
        conn.execute(
            "INSERT INTO subreddit_config (subreddit, category, tier, is_active, added_date) "
            "VALUES (?, 'x', 1, 1, '2023-01-01')", (s,))
        conn.execute("INSERT INTO subreddit_snapshots (subreddit, snapshot_date) VALUES (?, '2026-12-17')", (s,))
    rows = json.loads(export_subreddits_json(tmp_path / "s.json", conn).read_text())
    assert {r["subreddit"] for r in rows if r["counted"]} == counted
    assert {r["subreddit"] for r in rows if not r["counted"]} == context
