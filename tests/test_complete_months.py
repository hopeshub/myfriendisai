"""Charts stop at the last month the record covers in full.

The archive went dark on 2026-12-17. Every export and chart used to stop at
"the month before this one", so on 1 January December would have been drawn as a
finished month holding 17 days of posts.
"""
import json
import sqlite3
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from src.db.operations import (  # noqa: E402
    EXCLUDED_AUTHORS, export_community_activity_json, export_keyword_trends_json,
    export_site_meta_json, incomplete_months, last_complete_month,
)
from src.db.schema import SCHEMA  # noqa: E402

SUB = "replika"


@pytest.fixture
def conn():
    c = sqlite3.connect(":memory:")
    c.row_factory = sqlite3.Row
    c.executescript(SCHEMA)
    c.execute(
        "INSERT INTO subreddit_config (subreddit, category, tier, is_active, added_date) "
        "VALUES (?, 'x', 1, 1, '2023-01-01')", (SUB,))
    yield c
    c.close()


def fill(conn, first, last, per_day=1, author="a", tag=None, prefix="p"):
    day = first
    while day <= last:
        for k in range(per_day):
            pid = f"{prefix}{day:%Y%m%d}{k}"
            ts = int(datetime(day.year, day.month, day.day, 12, tzinfo=timezone.utc).timestamp())
            conn.execute(
                "INSERT INTO posts (id, subreddit, title, author, created_utc, selftext, collected_date) "
                "VALUES (?, ?, 't', ?, ?, 'text', ?)", (pid, SUB, author, ts, day.isoformat()))
            if tag:
                conn.execute(
                    "INSERT INTO post_keyword_tags (post_id, subreddit, category, matched_term, post_date, source) "
                    "VALUES (?, ?, ?, 'relapse', ?, 'post')", (pid, SUB, tag, day.isoformat()))
        day += timedelta(days=1)
    conn.commit()


def test_a_normal_month_end_moves_the_chart_on(conn):
    fill(conn, date(2026, 9, 1), date(2027, 1, 1))
    assert last_complete_month(conn, date(2026, 12, 31)) == "2026-11"
    assert last_complete_month(conn, date(2027, 1, 1)) == "2026-12"


def test_an_outage_month_is_not_complete(conn):
    fill(conn, date(2026, 9, 1), date(2026, 12, 17))
    for today in (date(2026, 12, 21), date(2027, 1, 1), date(2027, 2, 14)):
        assert last_complete_month(conn, today) == "2026-11"


def test_one_missing_day_is_enough_and_a_refill_restores_it(conn):
    fill(conn, date(2026, 9, 1), date(2026, 12, 17))
    fill(conn, date(2026, 12, 19), date(2027, 1, 2))
    assert last_complete_month(conn, date(2027, 1, 2)) == "2026-11"
    fill(conn, date(2026, 12, 18), date(2026, 12, 18))
    assert last_complete_month(conn, date(2027, 1, 2)) == "2026-12"


def test_a_year_boundary_and_a_leap_february(conn):
    fill(conn, date(2027, 11, 1), date(2028, 3, 1))
    assert last_complete_month(conn, date(2028, 1, 1)) == "2027-12"
    assert last_complete_month(conn, date(2028, 3, 1)) == "2028-02"


def test_an_empty_database_falls_back_to_the_calendar(conn):
    assert last_complete_month(conn, date(2027, 1, 5)) == "2026-12"


def add_busy(conn, sub, first, last, active=1):
    conn.execute(
        "INSERT OR IGNORE INTO subreddit_config (subreddit, category, tier, is_active, added_date) "
        "VALUES (?, 'x', 1, ?, '2023-01-01')", (sub, active))
    day = first
    while day <= last:
        start = int(datetime(day.year, day.month, day.day, tzinfo=timezone.utc).timestamp())
        conn.executemany(
            "INSERT INTO posts (id, subreddit, title, author, created_utc, selftext, collected_date) "
            "VALUES (?, ?, 't', 'a', ?, 'text', ?)",
            [(f"{sub}{day}{h}", sub, start + h * 3600, day.isoformat()) for h in range(24)])
        day += timedelta(days=1)
    conn.commit()


def test_a_busy_community_missing_from_the_refill_holds_the_month_back(conn):
    """Every day has posts from someone, but r/CharacterAI's request failed."""
    fill(conn, date(2026, 9, 1), date(2027, 1, 3))
    add_busy(conn, "CharacterAI", date(2026, 9, 1), date(2026, 12, 17))
    assert last_complete_month(conn, date(2027, 1, 3)) == "2026-11"
    add_busy(conn, "CharacterAI", date(2026, 12, 18), date(2027, 1, 3))
    assert last_complete_month(conn, date(2027, 1, 3)) == "2026-12"


def test_a_busy_community_that_closes_does_not_hold_the_charts_forever(conn):
    fill(conn, date(2026, 9, 1), date(2027, 4, 1))
    add_busy(conn, "NomiAI", date(2026, 9, 1), date(2027, 1, 10))
    assert last_complete_month(conn, date(2027, 2, 2)) == "2026-12"
    assert last_complete_month(conn, date(2027, 3, 1)) == "2027-02"
    # or at once, when it is switched off
    conn.execute("UPDATE subreddit_config SET is_active = 0 WHERE subreddit = 'NomiAI'")
    assert last_complete_month(conn, date(2027, 2, 2)) == "2027-01"


def test_a_hole_that_is_never_refilled_leaves_the_middle_out(conn, tmp_path, monkeypatch):
    import scripts.export_public_dataset as ds
    import src.db.operations as ops

    class March(date):
        @classmethod
        def today(cls):
            return cls(2027, 3, 1)
    monkeypatch.setattr(ops, "date", March)
    monkeypatch.setattr(ds, "DATA_DIR", tmp_path)
    fill(conn, date(2026, 6, 1), date(2026, 12, 17), per_day=2, tag="addiction")
    fill(conn, date(2027, 2, 1), date(2027, 3, 1), per_day=2, tag="addiction")
    assert incomplete_months(conn, date(2027, 3, 1)) == ["2026-12", "2027-01"]
    assert last_complete_month(conn, date(2027, 3, 1)) == "2027-02"

    meta = json.loads(export_site_meta_json(tmp_path / "site_meta.json", conn).read_text())
    activity = json.loads(export_community_activity_json(tmp_path / "a.json", conn).read_text())
    trends = json.loads(export_keyword_trends_json(tmp_path / "k.json", conn).read_text())
    assert meta["incomplete_months"] == ["2026-12", "2027-01"]
    assert activity["months"][-2:] == ["2026-11", "2027-02"]
    assert activity["activity"][SUB][-2:] == [60, 56]
    # January had no posts at all. It must not restart the theme after it.
    assert trends["_coverage_start"]["addiction"] == "2026-06-01"
    months = [r["month"] for r in ds.build_theme_rows(trends) if r["theme"] == "addiction"]
    assert months[-2:] == ["2026-11", "2027-02"]


def test_a_very_long_outage_never_falls_back_to_the_calendar(conn):
    fill(conn, date(2026, 9, 1), date(2026, 12, 17))
    assert last_complete_month(conn, date(2028, 6, 1)) == "2026-11"


class _FakeDate(date):
    @classmethod
    def today(cls):
        return cls(2027, 1, 3)


def test_every_export_stops_at_the_same_month(conn, tmp_path, monkeypatch):
    import scripts.export_public_dataset as ds
    import src.db.operations as ops
    monkeypatch.setattr(ops, "date", _FakeDate)
    monkeypatch.setattr(ds, "DATA_DIR", tmp_path)
    fill(conn, date(2026, 6, 1), date(2026, 12, 17), per_day=2, tag="addiction")

    meta = json.loads(export_site_meta_json(tmp_path / "site_meta.json", conn).read_text())
    activity = json.loads(export_community_activity_json(tmp_path / "a.json", conn).read_text())
    trends = json.loads(export_keyword_trends_json(tmp_path / "k.json", conn).read_text())

    assert meta["last_complete_month"] == "2026-11"
    assert meta["date_end"] == "2026-12-17"
    assert activity["months"][-1] == "2026-11"
    themes = ds.build_theme_rows(trends)
    assert max(r["month"] for r in themes if r["theme"] == "addiction") == "2026-11"
    assert max(r["month"] for r in ds.build_community_rows(activity)) == "2026-11"


def test_a_thin_unfinished_month_cannot_move_a_theme_start(conn, tmp_path, monkeypatch):
    """A theme starts where every later complete month has 5+ posts. Three days
    of an outage month holding 3 posts must not count as one of them."""
    import src.db.operations as ops
    monkeypatch.setattr(ops, "date", _FakeDate)
    fill(conn, date(2026, 6, 1), date(2026, 12, 3), tag="addiction")
    trends = json.loads(export_keyword_trends_json(tmp_path / "k.json", conn).read_text())
    assert trends["_coverage_start"]["addiction"] == "2026-06-01"


def test_theme_pages_leave_out_excluded_accounts(conn):
    from scripts.export_keyword_details import build_keyword_details
    fill(conn, date(2026, 6, 1), date(2026, 11, 30), tag="addiction")
    fill(conn, date(2026, 7, 1), date(2026, 7, 9), tag="addiction",
         author=EXCLUDED_AUTHORS[0], prefix="x")
    terms = {"addiction": [{"term": "relapse", "precision": 90.0, "status": None}]}
    out = build_keyword_details(conn, terms, [SUB], {"addiction": "2026-08-01"}, "2026-11")["addiction"]
    assert out["unique_posts"] == 183 and out["keywords"][0]["hits"] == 183
    assert out["keywords"][0]["sample_posts"] == []
    # Shares cover the charted line only: August to November.
    assert out["subreddits"] == [{"name": SUB, "hits": 122, "pct": 100.0}]


@pytest.mark.parametrize("month,start,end", [
    ("2026-11", "2025-12-01", "2026-11-30"),
    ("2026-12", "2026-01-01", "2026-12-31"),
    ("2027-02", "2026-03-01", "2027-02-28"),
])
def test_last_twelve_months(month, start, end):
    from scripts.export_keyword_details import charted_span
    assert charted_span({}, "x", month) == ("2017-01-01", start, end)
    assert charted_span({"x": "2025-04-01"}, "x", month)[0] == "2025-04-01"


def test_published_theme_page_totals_match_the_charted_totals():
    """The committed files must agree: a theme page counts what its line counts."""
    details = json.loads((ROOT / "web/data/keyword_details.json").read_text())
    trends = json.loads((ROOT / "web/data/keyword_trends.json").read_text())
    for theme, d in details.items():
        charted = sum(e["count_post_only"] for e in trends[theme])
        assert abs(d["unique_posts"] - charted) <= max(3, charted * 0.002), theme
