#!/bin/bash
# Wrapper script for daily pipeline, called by launchd.
# Runs collection, then pushes data to GitHub and deploys to Vercel.
# Writes health status to web/public/status.json and notifies on failure.

set -uo pipefail

PROJECT_DIR="/Users/walker/Projects/myfriendisai"
LOG_DIR="$PROJECT_DIR/logs"
LOG_FILE="$LOG_DIR/collect_daily.log"
FAILURE_LOG="$LOG_DIR/failures.log"
STATUS_FILE="$PROJECT_DIR/web/public/status.json"

export PATH="/opt/homebrew/bin:$PATH"

# Wrapper-level lock: collect_daily.py has its own flock, but without this a
# manual run overlapping the 6am job rotates the live log mid-run, overwrites
# status.json with a false failure, and can collide in git. mkdir is atomic;
# a stored PID lets us clear stale locks after a crash/power-cut.
LOCK_DIR="$PROJECT_DIR/data/.run_collect.lock.d"
if ! mkdir "$LOCK_DIR" 2>/dev/null; then
    other_pid=$(cat "$LOCK_DIR/pid" 2>/dev/null || echo "")
    if [ -n "$other_pid" ] && kill -0 "$other_pid" 2>/dev/null; then
        echo "run_collect.sh already running (pid $other_pid) — exiting." >&2
        exit 0
    fi
    # Stale lock (no live process) — take it over.
    rm -rf "$LOCK_DIR"
    mkdir "$LOCK_DIR" || exit 1
fi
echo $$ > "$LOCK_DIR/pid"
trap 'rm -rf "$LOCK_DIR"' EXIT

# Prevent macOS from sleeping during the pipeline (can take 3-5 hours).
# -s = prevent sleep even on AC power; -w $$ = release when this script exits.
caffeinate -s -w $$ &

mkdir -p "$LOG_DIR"

# Rotate: keep last run's log as .prev
if [ -f "$LOG_FILE" ]; then
    mv "$LOG_FILE" "$LOG_FILE.prev"
fi

cd "$PROJECT_DIR"

echo "=== Collection started at $(date -u '+%Y-%m-%d %H:%M:%S UTC') ===" > "$LOG_FILE"

# ── Step 1: Collect ──
"$PROJECT_DIR/.venv/bin/python" scripts/collect_daily.py >> "$LOG_FILE" 2>&1
collect_exit=$?

# One retry after a failure. Every observed failed run (2026-10-10, and the
# May–June ones) was an upstream outage — Arctic Shift returning 5xx/530 for
# most subs — not a bug, and the archive was back within hours. Collection is
# idempotent (INSERT OR IGNORE over a 7-day window), so a second pass is safe.
# The failed attempt's log is kept, since the rotation below would otherwise
# lose it on the next run and leave no record of why it failed.
if [ $collect_exit -ne 0 ]; then
    cp "$LOG_FILE" "$LOG_DIR/collect_daily.failed-$(date -u '+%Y-%m-%d').log"
    echo "=== Collection failed (exit $collect_exit) — retrying once in 90 min ===" >> "$LOG_FILE"
    sleep 5400
    "$PROJECT_DIR/.venv/bin/python" scripts/collect_daily.py >> "$LOG_FILE" 2>&1
    collect_exit=$?
fi

echo "=== Collection finished at $(date -u '+%Y-%m-%d %H:%M:%S UTC') (exit code: $collect_exit) ===" >> "$LOG_FILE"

# Get collection stats from the database
posts_collected=0
subreddits_ok=0
# Total tracked communities — derived from config, not hardcoded, so it stays
# correct as communities are added/deactivated.
subreddits_total=$("$PROJECT_DIR/.venv/bin/python" -c "
from src.config import load_communities
print(len(load_communities()))
" 2>/dev/null || echo 0)
if [ $collect_exit -eq 0 ]; then
    posts_collected=$("$PROJECT_DIR/.venv/bin/python" -c "
import sqlite3
conn = sqlite3.connect('data/tracker.db')
today = conn.execute(\"SELECT COUNT(*) FROM posts WHERE date(created_utc, 'unixepoch') = date('now')\").fetchone()[0]
print(today)
conn.close()
" 2>/dev/null || echo 0)
    subreddits_ok=$("$PROJECT_DIR/.venv/bin/python" -c "
import sqlite3
conn = sqlite3.connect('data/tracker.db')
latest = conn.execute(\"SELECT MAX(snapshot_date) FROM subreddit_snapshots\").fetchone()[0]
count = conn.execute(\"SELECT COUNT(DISTINCT subreddit) FROM subreddit_snapshots WHERE snapshot_date = ?\", (latest,)).fetchone()[0]
print(count)
conn.close()
" 2>/dev/null || echo 0)
fi

# ── Health status writer ──
# Written TWICE per run. First, before the push, so the status.json that
# push_and_deploy.sh commits alongside today's data describes today's
# collection (the banner keys on last_collection; a file written only after
# the push is always one run stale — it nearly false-fired the stale banner
# on 2026-09-08). Then again after the push with the push result, which is
# committed by the NEXT run. push_state: "pending" | "true" | "false".
write_status() {
    local push_state="$1"
    # Status carries a consecutive-failure counter and the last error line so the
    # frontend stale-data banner can show *why* the site is stale, not just that
    # it is. last_push_error is extracted from the PUSH_ERR sentinel emitted by
    # push_and_deploy.sh.
    local now; now=$(date -u '+%Y-%m-%dT%H:%M:%SZ')
    local collection_succeeded_bool; collection_succeeded_bool=$([ $collect_exit -eq 0 ] && echo true || echo false)
    local last_push_error=""
    if [ "$push_state" = false ] && [ $collect_exit -eq 0 ]; then
        last_push_error=$(grep "^PUSH_ERR:" "$LOG_FILE" | tail -1 | sed 's/^PUSH_ERR: //' || echo "")
    fi

    "$PROJECT_DIR/.venv/bin/python" - "$STATUS_FILE" "$now" "$posts_collected" "$subreddits_ok" "$subreddits_total" "$collection_succeeded_bool" "$push_state" "$last_push_error" <<'EOPY'
import glob
import json
import os
import sys
import time

status_path, now, posts, ok, total, collection_ok, push_state, last_err = sys.argv[1:9]
collection_ok = collection_ok == "true"
# "pending": the pre-push write — carry the previous run's push fields
# forward untouched and publish push_succeeded as null.
push_pending = push_state == "pending"
push_ok = push_state == "true"

try:
    prev = json.load(open(status_path))
except Exception:
    prev = {}

# Backup freshness. backup_to_b2.sh (14:00 daily) stamps this file on success;
# publishing it here is what lets the GH Actions alert cover backups and not
# just collection pushes. Note this value is read at collection time and the
# file is committed on the NEXT run, so a healthy system can still publish a
# stamp ~48h old — the alert threshold accounts for that.
try:
    last_backup = open("logs/last_backup_success").read().strip() or None
except Exception:
    last_backup = None

# Per-run telemetry from collect_daily.py (duration, Arctic Shift throttling,
# rows inserted). The collector deletes this file when it starts and rewrites it
# when it finishes, so "absent" means the run died mid-way — publish nulls
# rather than last run's numbers.
try:
    run_stats = json.load(open("logs/last_run_stats.json"))
except Exception:
    run_stats = {}

# Drift-check backlog: sample files staged by the monthly launchd build
# (scripts/run_drift_build.sh) that no Claude Code session has classified yet —
# a classified sample has a `<name>_results.txt` sibling. Published so the GH
# Actions alert can nag; twice the classification sat for weeks unnoticed
# because the only signal was a one-shot macOS notification.
drift_backlog_files = 0
drift_backlog_days = 0
try:
    pending = [
        p for p in glob.glob("analysis/keyword_pipeline/results/drift_*.md")
        if not os.path.exists(p[:-3] + "_results.txt")
    ]
    drift_backlog_files = len(pending)
    if pending:
        oldest = min(os.path.getmtime(p) for p in pending)
        drift_backlog_days = int((time.time() - oldest) // 86400)
except Exception:
    pass

# Runs in a row that collected no comments. A single zero self-heals (the
# arctic comment window is 7 days), but on 2026-10-23 Arctic answered HTTP 530
# for every sub and the run still reported success. Advanced only on the
# pre-push write, so the two writes per run count it once.
prev_zero_comments = int(prev.get("consecutive_zero_comment_runs") or 0)
if push_pending:
    zero_comment_runs = (
        prev_zero_comments + 1 if not run_stats.get("comments_collected") else 0
    )
else:
    zero_comment_runs = prev_zero_comments

# Shell share (handoff D6, 2026-11): per keyword sub, the share of the last 60
# days' posts the archive captured as '[removed]'/'[deleted]' shells, and the
# change from the 60 days before. Computed by export_theme_health_json() in
# this run's export step; published so the GH Actions check can warn when a
# sub's share RISES sharply (some subs are chronically mostly shells, so the
# level alone is not a warning). Never fatal.
shell_overall_pct = None
shell_max = None
shell_high = []
shell_rising = []
try:
    shell = json.load(open("data/theme_health.json")).get("shell_share") or {}
    shell_overall_pct = (shell.get("overall") or {}).get("pct")
    by_sub = shell.get("by_sub") or []
    if by_sub:
        top = by_sub[0]
        shell_max = {"subreddit": top["subreddit"], "pct": top["pct"], "posts": top["posts"]}
    shell_high = list(shell.get("high") or [])
    rising_set = set(shell.get("rising") or [])
    shell_rising = [
        {"subreddit": r["subreddit"], "pct": r["pct"], "prev_pct": r["prev_pct"]}
        for r in by_sub if r["subreddit"] in rising_set
    ]
except Exception:
    pass

prev_consec = int(prev.get("consecutive_push_failures") or 0)
prev_last_push = prev.get("last_successful_push")

if push_pending:
    consec = prev_consec
    last_push = prev_last_push
    last_err = prev.get("last_push_error") or ""
elif push_ok:
    consec = 0
    last_push = now
    last_err = ""
else:
    # Deliberate semantics: counts consecutive RUNS WITHOUT a successful push,
    # including days where collection failed and push was never attempted —
    # it is the "site has not been refreshed" staleness counter, not a count
    # of push attempts that errored.
    consec = prev_consec + 1
    last_push = prev_last_push

out = {
    "last_collection": now,
    "posts_collected": int(posts),
    "subreddits_ok": int(ok),
    "subreddits_total": int(total),
    "collection_succeeded": collection_ok,
    "push_succeeded": None if push_pending else push_ok,
    "last_successful_push": last_push,
    "consecutive_push_failures": consec,
    "last_push_error": last_err or None,
    "last_successful_backup": last_backup,
    # Added 2026-08-27. Consumers must tolerate these being absent (older
    # published files) or null (a run that died before writing its stats).
    "run_duration_seconds": run_stats.get("run_duration_seconds"),
    "arctic_throttle_events": run_stats.get("arctic_throttle_events"),
    "posts_inserted": run_stats.get("posts_inserted"),
    "comments_collected": run_stats.get("comments_collected"),
    # Added 2026-09-08 with the shell-refresh step (scripts/refresh_shell_posts.py):
    # how many archive shells were re-checked and how many gained a real body.
    "shells_checked": run_stats.get("shells_checked"),
    "shells_recovered": run_stats.get("shells_recovered"),
    "shell_refresh_requests": run_stats.get("shell_refresh_requests"),
    "consecutive_zero_comment_runs": zero_comment_runs,
    "drift_backlog_files": drift_backlog_files,
    "drift_backlog_days": drift_backlog_days,
    # Added 2026-11 (shell-share monitor). Absent in older files.
    "shell_share_60d_pct": shell_overall_pct,
    "shell_share_max_sub": shell_max,
    "shell_share_subs_over_50": shell_high,
    "shell_share_subs_rising": shell_rising,
}
with open(status_path, "w") as f:
    json.dump(out, f, indent=2)
    f.write("\n")
EOPY

    echo "Wrote status to $STATUS_FILE" >> "$LOG_FILE"
}

# ── Step 2: Push & deploy ──
push_succeeded=false
push_exit=0
# Provisional status for THIS run's commit (see write_status).
write_status pending
if [ $collect_exit -ne 0 ]; then
    echo "Collection failed — skipping push & deploy." >> "$LOG_FILE"
else
    echo "" >> "$LOG_FILE"
    if "$PROJECT_DIR/scripts/push_and_deploy.sh" >> "$LOG_FILE" 2>&1; then
        echo "=== Push & deploy succeeded ===" >> "$LOG_FILE"
        push_succeeded=true
    else
        push_exit=$?
        echo "=== Push & deploy FAILED (exit code: $push_exit) — data is safe, will retry next run ===" >> "$LOG_FILE"
    fi
fi

# ── Step 3: Final health status (push result; committed by the next run) ──
write_status "$push_succeeded"

# ── Step 3b: Publish the failure reason after a validation failure ──
# push_and_deploy.sh exit 1 = validation failed and nothing was committed, so
# "committed by the next run" never happens while the failure lasts and the
# alert cannot say what broke. Publish status.json alone (see
# push_and_deploy.sh --status-only). Skipped for a git push failure (exit 2):
# the push is the broken part, and the next successful push carries the error.
if [ $collect_exit -eq 0 ] && [ "$push_exit" -eq 1 ]; then
    echo "" >> "$LOG_FILE"
    "$PROJECT_DIR/scripts/push_and_deploy.sh" --status-only >> "$LOG_FILE" 2>&1 \
        || echo "=== Status-only publish failed (exit $?) ===" >> "$LOG_FILE"
fi

# ── Step 4: Notify on failure ──
if [ $collect_exit -ne 0 ] || [ "$push_succeeded" = false ]; then
    failure_msg=""
    if [ $collect_exit -ne 0 ]; then
        failure_msg="Collection failed (exit $collect_exit)"
    else
        # Quotes and backslashes stripped: the message goes into AppleScript.
        push_reason=$(grep "^PUSH_ERR:" "$LOG_FILE" | tail -1 | sed 's/^PUSH_ERR: //' | tr -d '"\\' || true)
        failure_msg="Push/deploy failed${push_reason:+: $push_reason}"
    fi

    # macOS notification
    osascript -e "display notification \"$failure_msg — check logs\" with title \"myfriendisai\"" 2>/dev/null || true

    # Failure log
    echo "$(date -u '+%Y-%m-%d %H:%M:%S UTC') — $failure_msg" >> "$FAILURE_LOG"

    echo "FAILURE NOTIFIED: $failure_msg" >> "$LOG_FILE"
fi

echo "=== Pipeline complete ===" >> "$LOG_FILE"
