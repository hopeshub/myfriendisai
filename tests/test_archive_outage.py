"""An archive outage longer than the 7-day window must not lose data or publish zeros.

2026-12-17: Arctic Shift stopped ingesting. The collector kept "succeeding" with
nothing to insert, wrote 0 posts for every community on every missing day, and
its fixed 7-day window was days from moving past the start of the hole.
"""

import json
import sqlite3
from datetime import date, datetime, time as dtime, timedelta, timezone

import pytest

import scripts.backfill_arctic as ba
import scripts.collect_daily as cd
from src.db.operations import (
    create_arctic_snapshot_rows, export_subreddits_json, find_community_gaps, find_corpus_gaps,
    get_all_snapshots_for_chart, reconcile_outage_snapshots,
    update_contributor_metrics_for_date,
)
from src.db.schema import SCHEMA

HOUR, DAY = 3600, 86400
TODAY = date(2026, 12, 28)
NOW = int(datetime(2026, 12, 28, 14, tzinfo=timezone.utc).timestamp())
STOPPED = int(datetime(2026, 12, 17, 18, 10, tzinfo=timezone.utc).timestamp())
SUBS = ["replika", "NomiAI"]


@pytest.fixture
def conn():
    c = sqlite3.connect(":memory:")
    c.row_factory = sqlite3.Row
    c.executescript(SCHEMA)
    yield c
    c.close()


def _post(conn, ts, sub="replika"):
    conn.execute(
        "INSERT INTO posts (id, subreddit, author, selftext, created_utc, collected_date) "
        "VALUES (?, ?, ?, 'text', ?, '2026-12-17')", (f"{sub}{ts}", sub, f"u{ts}", ts))


def _fill(conn, start, end, step=HOUR):
    for ts in range(start, end, step):
        _post(conn, ts)


def _rows(conn, day):
    return {r["subreddit"]: dict(r) for r in conn.execute(
        "SELECT * FROM subreddit_snapshots WHERE snapshot_date = ?", (day.isoformat(),))}


def _windows(conn, now, sub="replika"):
    return cd._arctic_windows(conn, "posts", now, [sub])[sub]


def _covered(windows, ts):
    return any(a <= ts < b for a, b in windows)


# ── gaps and windows ──

def test_healthy_corpus_uses_only_the_normal_window(conn):
    _fill(conn, NOW - 30 * DAY, NOW)
    assert find_corpus_gaps(conn, now=NOW) == []
    assert _windows(conn, NOW) == [(NOW - 7 * DAY, NOW)]


def test_empty_database_uses_only_the_normal_window(conn):
    assert _windows(conn, NOW) == [(NOW - 7 * DAY, NOW)]


def test_ongoing_outage_reaches_back_to_where_data_stopped(conn):
    _fill(conn, STOPPED - 20 * DAY, STOPPED + 1)
    windows = _windows(conn, NOW)
    for ts in range(STOPPED, NOW, HOUR):
        assert _covered(windows, ts)
    assert windows[0][0] == STOPPED - 6 * HOUR


def test_gap_is_still_fetched_after_the_archive_resumes(conn):
    """New posts arriving must not hide the hole behind them."""
    _fill(conn, STOPPED - 20 * DAY, STOPPED + 1)
    _fill(conn, NOW - 2 * DAY, NOW)
    later = NOW + 20 * DAY
    _fill(conn, NOW, later)
    windows = _windows(conn, later)
    for ts in range(STOPPED, NOW - 2 * DAY, HOUR):
        assert _covered(windows, ts)
    assert all(b - a <= 7 * DAY for a, b in windows)


def test_filled_gap_is_no_longer_fetched(conn):
    _fill(conn, STOPPED - 20 * DAY, NOW)
    assert len(_windows(conn, NOW)) == 1


def test_gap_inside_the_normal_window_adds_nothing(conn):
    _fill(conn, NOW - 20 * DAY, NOW - 2 * DAY)
    assert _windows(conn, NOW) == [(NOW - 7 * DAY, NOW)]


def test_collector_fetches_the_gap(conn, monkeypatch):
    _fill(conn, STOPPED - 20 * DAY, STOPPED + 1)
    monkeypatch.setattr(cd.time, "time", lambda: NOW)
    calls = []
    monkeypatch.setattr(ba, "fetch_posts", lambda s, a, b, on_batch=None: (calls.append((a, b)), ([], False))[1])
    cd._step_collect_posts_arctic([{"subreddit": "replika"}], conn)
    assert _covered(calls, STOPPED + HOUR) and _covered(calls, NOW - HOUR)


def test_one_community_that_was_not_refilled_is_asked_for_again(conn):
    """The others filled the hole, so only this community's own silence shows it."""
    for ts in range(NOW - 40 * DAY, NOW, HOUR):
        _post(conn, ts, "replika")
        if not STOPPED < ts < NOW - 2 * DAY:
            _post(conn, ts, "CharacterAI")
    later = NOW + 20 * DAY
    for sub in ("replika", "CharacterAI"):
        for ts in range(NOW, later, HOUR):
            _post(conn, ts, sub)
    assert find_corpus_gaps(conn, now=later) == []
    assert _windows(conn, later) == [(later - 7 * DAY, later)]
    own = _windows(conn, later, "CharacterAI")
    assert all(_covered(own, ts) for ts in range(STOPPED + HOUR, NOW - 2 * DAY, HOUR))


def test_a_quiet_community_is_not_a_gap(conn):
    """Two posts a day: a four-day silence is ordinary, a three-week one is not."""
    _fill(conn, NOW - 60 * DAY, NOW)
    for ts in range(NOW - 60 * DAY, NOW - 20 * DAY, 12 * HOUR):
        _post(conn, ts + 1, "NomiAI")
    for ts in range(NOW - 16 * DAY, NOW, 12 * HOUR):
        _post(conn, ts + 1, "NomiAI")
    assert find_community_gaps(conn, now=NOW) == {}
    assert find_community_gaps(conn, now=NOW + 21 * DAY).keys() == {"nomiai", "replika"}


def test_snapshots_of_a_community_left_out_of_the_refill(conn):
    """Its days read "not observed", then fill in when its posts arrive."""
    for ts in range(NOW - 40 * DAY, NOW, HOUR):
        _post(conn, ts, "replika")
        if ts <= STOPPED:
            _post(conn, ts, "NomiAI")
    day = date(2026, 12, 20)
    for i in range(12):
        create_arctic_snapshot_rows(date(2026, 12, 17) + timedelta(days=i), SUBS, conn=conn)
        update_contributor_metrics_for_date(date(2026, 12, 17) + timedelta(days=i), conn=conn)
    reconcile_outage_snapshots(conn, today=TODAY)
    rows = _rows(conn, day)
    assert rows["replika"]["posts_today"] == 24 and rows["replika"]["unique_contributors_7d"] > 0
    assert rows["NomiAI"]["posts_today"] is None and rows["NomiAI"]["unique_contributors_7d"] is None
    for ts in range(STOPPED + HOUR, NOW, HOUR):
        _post(conn, ts, "NomiAI")
    reconcile_outage_snapshots(conn, today=TODAY)
    rows = _rows(conn, day)
    assert rows["NomiAI"]["posts_today"] == 24 and rows["NomiAI"]["unique_contributors_7d"] > 0


# ── a dead archive ──

@pytest.mark.parametrize("step,fetcher", [
    (cd._step_collect_posts_arctic, "fetch_posts"),
    (cd._step_collect_comments_arctic, "fetch_comments"),
])
def test_dead_archive_stops_the_step_early(conn, monkeypatch, step, fetcher):
    calls = []
    monkeypatch.setattr(ba, fetcher, lambda s, a, b, on_batch=None: (calls.append(s), ([], True))[1])
    stats = step([{"subreddit": f"sub{i}"} for i in range(20)], conn)
    assert calls == ["sub0", "sub1", "sub2"]
    assert (stats.get("errors") or stats.get("skipped_errors")) == 20


def test_scattered_failures_do_not_stop_the_step(conn, monkeypatch):
    calls = []

    def fetch(s, a, b, on_batch=None):
        calls.append(s)
        return [], int(s[3:]) % 3 != 0  # two failures, then a success
    monkeypatch.setattr(ba, "fetch_posts", fetch)
    cd._step_collect_posts_arctic([{"subreddit": f"sub{i}"} for i in range(12)], conn)
    assert len(calls) == 12


# ── snapshots ──

def _snapshots_through_outage(conn):
    for offset in range(20, -1, -1):
        d = TODAY - timedelta(days=offset)
        create_arctic_snapshot_rows(d, SUBS, conn=conn)
        update_contributor_metrics_for_date(d, conn=conn)


def test_outage_days_are_null_not_zero(conn):
    _fill(conn, NOW - 95 * DAY, STOPPED + 1)
    _snapshots_through_outage(conn)
    assert _rows(conn, date(2026, 12, 20))["replika"]["posts_today"] == 0  # the bug

    stats = reconcile_outage_snapshots(conn, today=TODAY)
    assert stats["unobserved_days"] == 11  # Dec 18-28
    lost = _rows(conn, date(2026, 12, 20))["replika"]
    assert lost["posts_today"] is None and lost["unique_contributors_7d"] is None
    _activate(conn)
    published = {(r["subreddit"], r["snapshot_date"]): r["posts_today"]
                 for r in get_all_snapshots_for_chart(conn=conn)}
    assert published[("replika", "2026-12-20")] is None
    assert published[("replika", "2026-12-16")] == 24


def _activate(conn):
    for s in SUBS:
        conn.execute("INSERT INTO subreddit_config (subreddit, category, tier, display_name, is_active, added_date) "
                     "VALUES (?, 'c', 1, ?, 1, '2026-01-01')", (s, s))


def test_a_quiet_community_on_a_normal_day_keeps_its_zero(conn):
    _fill(conn, NOW - 95 * DAY, NOW)
    _snapshots_through_outage(conn)
    reconcile_outage_snapshots(conn, today=TODAY)
    row = _rows(conn, date(2026, 12, 20))["NomiAI"]
    assert row["posts_today"] == 0 and row["unique_contributors_7d"] == 0


def test_refilled_days_are_recomputed(conn):
    _fill(conn, NOW - 95 * DAY, STOPPED + 1)
    _snapshots_through_outage(conn)
    reconcile_outage_snapshots(conn, today=TODAY)
    _fill(conn, STOPPED + HOUR, NOW)  # the archive comes back
    stats = reconcile_outage_snapshots(conn, today=TODAY)
    assert stats["unobserved_days"] == 0 and stats["rows_refilled"] == 22
    rows = _rows(conn, date(2026, 12, 20))
    assert rows["replika"]["posts_today"] == 24
    assert rows["replika"]["unique_contributors_7d"] == 24 * 7
    assert rows["NomiAI"]["posts_today"] == 0
    assert reconcile_outage_snapshots(conn, today=TODAY) == {
        "unobserved_days": 0, "rows_blanked": 0, "rows_refilled": 0}


def test_reddit_sourced_rows_are_never_touched(conn):
    conn.execute("INSERT INTO subreddit_snapshots (subreddit, snapshot_date, posts_today, "
                 "unique_contributors_7d, subscribers) VALUES ('replika', '2026-12-20', 5, 9, 100)")
    reconcile_outage_snapshots(conn, today=TODAY)
    row = _rows(conn, date(2026, 12, 20))["replika"]
    assert (row["posts_today"], row["unique_contributors_7d"], row["subscribers"]) == (5, 9, 100)


def test_table_export_keeps_the_last_observed_contributors(conn, tmp_path):
    _fill(conn, NOW - 95 * DAY, STOPPED + 1)
    _snapshots_through_outage(conn)
    _activate(conn)
    reconcile_outage_snapshots(conn, today=TODAY)
    out = json.loads(export_subreddits_json(tmp_path / "s.json", conn=conn).read_text())
    row = next(r for r in out if r["subreddit"] == "replika")
    assert row["unique_contributors_7d"] == _rows(conn, date(2026, 12, 17))["replika"]["unique_contributors_7d"]
