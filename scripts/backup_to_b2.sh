#!/usr/bin/env bash
# Off-site backup of tracker.db (plus CLAUDE.md and docs/archive/) to
# Backblaze B2 via restic.
#
# Self-contained — no external drive involved. Steps:
#   1. staging clone of the DB (APFS copy-on-write, so it takes no extra space)
#   2. integrity check on that copy
#   3. restic backup of the copy + CLAUDE.md + docs/archive/ to the B2 repo
#   4. prune old B2 snapshots (keep 7 daily / 5 weekly / 12 monthly)
#   5. delete the staging copy
#
# Credentials (B2 keys + restic repo password) come from
# ~/.config/myfriendisai-backup.env (chmod 600, never committed).
#
# Scheduled daily via launchd (com.myfriendisai.backup-b2). Safe to run
# while the collection pipeline is active — the clone is taken under the DB's
# write lock, and restic locks its own repo.

set -euo pipefail
cd "$(dirname "$0")/.."

# launchd gives a minimal PATH; restic is Homebrew, sqlite3 is system.
export PATH="/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin:$PATH"

CRED="$HOME/.config/myfriendisai-backup.env"
DB="data/tracker.db"
STAGING="data/tracker-staging.db"   # data/*.db is gitignored
LOG="logs/backup_b2.log"

mkdir -p logs
[ -f "$LOG" ] && mv "$LOG" "$LOG.prev"
exec >> "$LOG" 2>&1

# Always remove the staging copy on exit — success, failure, or interrupt.
trap 'rm -f "$STAGING" "$STAGING-shm" "$STAGING-wal" "$STAGING-journal"' EXIT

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

# 0. Disk-space precheck. The staging copy is an APFS clone: it shares the
#    live DB's blocks, so it needs no space of its own beyond what the collector
#    rewrites while it exists. What restic needs is scratch room for temp packs.
#    Until 2026-12-21 staging was a full copy, which needed the DB's size free
#    as well (~9 GiB) and failed whenever the disk ran short (18 days in
#    Jul-Aug 2026, 11 in Sep, and again in Nov and Dec). On a volume that is
#    not APFS, `cp -c` silently makes a full copy, so ask for the full amount.
SCRATCH_GIB=3
db_bytes=$(stat -f%z "$DB")
need_bytes=$(( SCRATCH_GIB * 1024 * 1024 * 1024 ))
mount_point=$(df -P "$DB" | awk 'NR==2 {print $NF}')
if ! mount | grep -F " on $mount_point (apfs" >/dev/null; then
    need_bytes=$(( need_bytes + db_bytes ))
fi
free_bytes=$(( $(df -k . | awk 'NR==2 {print $4}') * 1024 ))
if [ "$free_bytes" -lt "$need_bytes" ]; then
    fail "insufficient disk: need $(( need_bytes / 1024**3 )) GiB, have $(( free_bytes / 1024**3 )) GiB free"
fi
echo "[$(date)] Disk precheck OK — need $(( need_bytes / 1024**3 )) GiB, have $(( free_bytes / 1024**3 )) GiB free"

# 1. Staging clone. BEGIN IMMEDIATE holds the write lock for the instant the
#    clones take, so nobody can commit or restart the WAL in between; the DB file
#    plus its WAL is then a complete, consistent database (a checkpoint may
#    still run, but the WAL clone holds every page it could be moving). The
#    .cloned marker is there because sqlite3 does not report a failed .shell.
echo "[$(date)] Staging clone -> $STAGING"
rm -f "$STAGING" "$STAGING-shm" "$STAGING-wal" "$STAGING-journal" "$STAGING.cloned"
sqlite3 -cmd ".timeout 60000" "$DB" "BEGIN IMMEDIATE;" \
    ".shell cp -c '$DB' '$STAGING' && { [ ! -s '$DB-wal' ] || cp -c '$DB-wal' '$STAGING-wal'; } && touch '$STAGING.cloned'" \
    "ROLLBACK;" || fail "could not lock the database for the staging clone"
[ -f "$STAGING.cloned" ] || fail "staging clone failed"
rm -f "$STAGING.cloned"
# Fold the WAL into the clone, since restic is given the main file only.
sqlite3 "$STAGING" "PRAGMA wal_checkpoint(TRUNCATE);" >/dev/null || fail "staging checkpoint failed"
[ ! -s "$STAGING-wal" ] || fail "staging WAL was not folded in"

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
