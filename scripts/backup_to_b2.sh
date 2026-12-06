#!/usr/bin/env bash
# Off-site backup of tracker.db (plus CLAUDE.md and docs/archive/) to
# Backblaze B2 via restic.
#
# Self-contained — no external drive involved. Steps:
#   1. WAL-safe staging copy of the DB on the internal disk
#   2. integrity check on that copy
#   3. restic backup of the copy + CLAUDE.md + docs/archive/ to the B2 repo
#   4. prune old B2 snapshots (keep 7 daily / 5 weekly / 12 monthly)
#   5. delete the staging copy
#
# Credentials (B2 keys + restic repo password) come from
# ~/.config/myfriendisai-backup.env (chmod 600, never committed).
#
# Scheduled daily via launchd (com.myfriendisai.backup-b2). Safe to run
# while the collection pipeline is active — sqlite3 .backup is WAL-safe
# and restic locks its own repo.

set -euo pipefail
cd "$(dirname "$0")/.."

# launchd gives a minimal PATH; restic is Homebrew, sqlite3 is system.
export PATH="/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin:$PATH"

CRED="$HOME/.config/myfriendisai-backup.env"
DB="data/tracker.db"
STAGING="data/tracker-staging.db"   # data/*.db is gitignored
LOG="logs/backup_b2.log"
# A dated copy of every run's log, kept LOG_KEEP_DAYS. backup_b2.log + .prev
# hold only two runs, so the cause of the Nov 29–Dec 1 2026 failures was gone
# by the time anyone looked. Appended (not overwritten) so a same-day re-run
# keeps both.
DATED_LOG="logs/backup_b2.$(date '+%Y-%m-%d').log"
LOG_KEEP_DAYS=30

mkdir -p logs
[ -f "$LOG" ] && mv "$LOG" "$LOG.prev"
exec >> "$LOG" 2>&1

# On exit — success, failure, or interrupt: remove the staging copy and save
# this run's log under its date. bash keeps the script's exit status.
on_exit() {
    rm -f "$STAGING" "$STAGING-shm" "$STAGING-wal" "$STAGING-journal"
    cat "$LOG" >> "$DATED_LOG" 2>/dev/null || true
}
trap on_exit EXIT

find logs -maxdepth 1 -type f -name 'backup_b2.[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9].log' \
    -mtime +"$LOG_KEEP_DAYS" -delete 2>/dev/null || true

fail() {
    echo "BACKUP_B2_ERR: $1"
    osascript -e "display notification \"$1\" with title \"myfriendisai B2 backup FAILED\"" 2>/dev/null || true
    exit 1
}

# Run a command with a wall-clock limit. macOS ships no `timeout`, and an
# unbounded restic upload can hang for days on a stalled B2 connection: on
# 2026-09-05 one hung ~44 h, which (a) blocked the next day's launchd run
# entirely (launchd will not start a second instance) and (b) left a stale
# repo lock when it was finally killed, so the following run's prune failed
# too. A kill here is always safe: restic snapshots are atomic (a killed
# backup leaves no partial snapshot) and the next run clears the lock.
run_with_timeout() {
    local secs=$1; shift
    "$@" &
    local pid=$!
    ( sleep "$secs" && kill -TERM "$pid" 2>/dev/null ) &
    local watchdog=$!
    local rc=0
    wait "$pid" || rc=$?
    kill "$watchdog" 2>/dev/null; wait "$watchdog" 2>/dev/null || true
    if [ "$rc" -ne 0 ] && ! kill -0 "$pid" 2>/dev/null && [ "$rc" -ge 128 ]; then
        echo "[$(date)] command killed after ${secs}s: $*"
    fi
    return "$rc"
}
BACKUP_TIMEOUT_SECS=$(( 3 * 3600 ))   # normal run is seconds; full re-upload of 5 GB is well under an hour
PRUNE_TIMEOUT_SECS=$(( 1 * 3600 ))

echo "[$(date)] ===== B2 backup start ====="

[ -f "$CRED" ] || fail "credentials file missing: $CRED"
# shellcheck disable=SC1090
source "$CRED"
[ -n "${RESTIC_REPOSITORY:-}" ] || fail "RESTIC_REPOSITORY not set (bad credentials file)"
[ -f "$DB" ] || fail "database not found: $DB"

# 0. Disk-space precheck. Staging writes a full copy of the DB, and restic
#    needs scratch space for temp pack files on top of that. Checking up front
#    turns a silent mid-run "no space left on device" (which cost 18 days of
#    backups in Aug 2026) into an obvious, actionable failure before any
#    25 GB copy is attempted.
#
#    Fallback (2026-08-08): the DB has outgrown the internal disk — a same-
#    volume staging copy needs 2x the DB size free and that headroom no longer
#    exists, so the internal path fails every day until the DB-slimming
#    migration (CLAUDE.md §6) lands. When internal space is short AND the T9
#    external drive is mounted, stage there instead. This is a fallback, not
#    the primary path: the original "no external drive" design intent stands,
#    and if T9 is absent we still fail loudly rather than silently skipping.
SCRATCH_GIB=3
T9_STAGING_DIR="/Volumes/T9/myfriendisai-safety"
db_bytes=$(stat -f%z "$DB")
need_bytes=$(( db_bytes + SCRATCH_GIB * 1024 * 1024 * 1024 ))
free_bytes=$(( $(df -k . | awk 'NR==2 {print $4}') * 1024 ))
if [ "$free_bytes" -lt "$need_bytes" ]; then
    # Internal disk can't hold the staging copy — try the T9 fallback.
    # restic temp packs still use the internal disk, so require SCRATCH_GIB
    # free there and DB-size + margin free on T9.
    t9_free_bytes=$(( $(df -k "$T9_STAGING_DIR" 2>/dev/null | awk 'NR==2 {print $4}' || echo 0) * 1024 ))
    # Probe with a real write: macOS privacy controls (TCC) can mount T9 yet
    # deny this process access ("Operation not permitted"), which -d/-w miss.
    t9_writable=0
    if touch "$T9_STAGING_DIR/.write-probe" 2>/dev/null; then
        rm -f "$T9_STAGING_DIR/.write-probe"; t9_writable=1
    fi
    if [ -d "$T9_STAGING_DIR" ] && [ "$t9_writable" -eq 1 ] \
        && [ "$t9_free_bytes" -gt $(( db_bytes + 2 * 1024 * 1024 * 1024 )) ] \
        && [ "$free_bytes" -gt $(( SCRATCH_GIB * 1024 * 1024 * 1024 )) ]; then
        STAGING="$T9_STAGING_DIR/tracker-staging.db"
        echo "[$(date)] Internal disk short (need $(( need_bytes / 1024**3 )) GiB, have $(( free_bytes / 1024**3 )) GiB) — staging on T9 instead"
    else
        fail "insufficient disk: need $(( need_bytes / 1024**3 )) GiB (DB $(( db_bytes / 1024**3 )) GiB + ${SCRATCH_GIB} GiB restic scratch), have $(( free_bytes / 1024**3 )) GiB free, and T9 fallback unavailable (absent, full, or not writable — check System Settings > Privacy & Security for removable-volume access)"
    fi
else
    echo "[$(date)] Disk precheck OK — need $(( need_bytes / 1024**3 )) GiB, have $(( free_bytes / 1024**3 )) GiB free"
fi

# 1. WAL-safe staging copy on the internal disk. sqlite3 .backup produces a
#    consistent snapshot even while the collector is writing to the live DB.
echo "[$(date)] WAL-safe staging copy -> $STAGING"
rm -f "$STAGING" "$STAGING-shm" "$STAGING-wal" "$STAGING-journal"
sqlite3 "$DB" ".backup '$STAGING'" || fail "sqlite3 .backup failed"
[ -f "$STAGING" ] || fail "staging copy was not created"

# 2. Integrity-check the copy before trusting it.
echo "[$(date)] Verifying staging copy (quick_check) ..."
qc=$(sqlite3 "$STAGING" "PRAGMA quick_check;" 2>&1)
[ "$qc" = "ok" ] || fail "staging copy failed quick_check: $qc"

# 3. restic backup the copy to the encrypted B2 repo. CLAUDE.md, docs/archive/
#    and the host-rebuild runbook ride along in the same snapshot — they are
#    gitignored (public repo, internal notes), so this backup is their only
#    off-site copy. The runbook especially: it is the recover-from-a-dead-Mac
#    document, so it must live off-machine.
# 2b. Clear any stale repo lock left by a killed/crashed earlier run. restic
#     only removes locks whose owning process is gone (or that are >30 min
#     old), so this never disturbs a live backup.
restic unlock >/dev/null 2>&1 || true

echo "[$(date)] restic backup -> $RESTIC_REPOSITORY"
run_with_timeout "$BACKUP_TIMEOUT_SECS" \
    restic backup "$STAGING" CLAUDE.md docs/archive docs/collection_host_rebuild_runbook.md \
    --tag tracker-db --host myfriendisai-collector \
    || fail "restic backup failed (or exceeded ${BACKUP_TIMEOUT_SECS}s)"

# 4. Retention. group-by host,tags (NOT the default host,paths) so every
#    daily snapshot counts as one series for the keep-policy.
echo "[$(date)] Pruning B2 snapshots (keep 7 daily / 5 weekly / 12 monthly) ..."
run_with_timeout "$PRUNE_TIMEOUT_SECS" \
    restic forget --tag tracker-db --group-by host,tags \
    --keep-daily 7 --keep-weekly 5 --keep-monthly 12 \
    --prune || fail "restic forget/prune failed (or exceeded ${PRUNE_TIMEOUT_SECS}s)"

# 5. Record success so the daily pipeline can publish backup freshness in
#    status.json, which the GitHub Actions alert reads. Without this the only
#    failure signal is a local notification — which is how an 18-day backup
#    outage went unnoticed in Jul-Aug 2026. logs/ is gitignored, so this is
#    local state, not committed data.
date -u '+%Y-%m-%dT%H:%M:%SZ' > logs/last_backup_success

# 6. staging copy removed by the EXIT trap.
echo "[$(date)] ===== B2 backup done ====="
restic snapshots --tag tracker-db --compact --group-by host,tags 2>/dev/null | tail -8 || true
