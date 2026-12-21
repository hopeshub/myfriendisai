#!/bin/bash
# Push updated data files to GitHub. Vercel auto-deploys on push.
#
# Failure model: commit today's data BEFORE attempting any push, so a
# transient push failure does not strand today's snapshot on a working tree
# that gets overwritten by tomorrow's export. Tomorrow's run will then push
# both commits.
#
# Exit codes:
#   0 = success, or no-op (nothing changed and nothing pending)
#   1 = pre-deploy validation failed (no commit, no push)
#   2 = git push failed (local commit may exist; next run will retry)
#   3 = unexpected internal error
#
# On any failure, a "PUSH_ERR: <message>" line is emitted so run_collect.sh
# can extract a one-liner for status.json / the stale-data banner. A
# validation failure names the failing check, e.g. "pre-deploy validation
# failed: next.js build — sh: next: command not found".
#
# `push_and_deploy.sh --status-only` publishes web/public/status.json alone;
# see the block below. run_collect.sh calls it after a validation failure.

cd "$(dirname "$0")/.." || { echo "PUSH_ERR: cannot cd to project"; exit 3; }

export PATH="/opt/homebrew/bin:$PATH"

# SSH-side timeouts bound any network stall to a minute or two without
# requiring an external `timeout` binary (which macOS does not ship).
export GIT_SSH_COMMAND="ssh -o ConnectTimeout=30 -o ServerAliveInterval=15 -o ServerAliveCountMax=4 -o BatchMode=yes"

# ── Status-only publish ──
# A validation failure commits nothing, so without this the error never
# reaches the live status.json that the GitHub Actions alert reads: through
# the 2026-12-02..05 outage the site kept serving the Dec 1 file with
# last_push_error null, and every alert email was a generic staleness one.
# run_collect.sh calls this after its final status write, so status.json
# already carries the specific last_push_error and the failure count. Only
# that file is committed (the unvalidated data stays in the working tree),
# with last_collection held at the value already published, so the stale-data
# banner and the alert's 36h check still date the data actually on the site.
# last_failed_run records when this run happened. The working copy is put
# back afterwards, so run_collect.sh's own bookkeeping is untouched.
# Never emits PUSH_ERR: this run's error has already been recorded.
if [ "${1:-}" = "--status-only" ]; then
    echo "=== Status-only publish started at $(date -u '+%Y-%m-%d %H:%M:%S UTC') ==="
    status_path=web/public/status.json
    saved=$(mktemp -t status_json.XXXXXX) || exit 3
    cp "$status_path" "$saved" || { rm -f "$saved"; exit 3; }
    if ! .venv/bin/python - "$status_path" <<'EOPY'
import json
import subprocess
import sys

path = sys.argv[1]
status = json.load(open(path))
try:
    published = json.loads(subprocess.run(
        ["git", "show", "HEAD:" + path], stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL, check=True, universal_newlines=True).stdout)
except Exception:
    published = {}
status["last_failed_run"] = status.get("last_collection")
status["last_collection"] = published.get("last_collection")
with open(path, "w") as f:
    json.dump(status, f, indent=2)
    f.write("\n")
EOPY
    then
        cp "$saved" "$status_path"; rm -f "$saved"
        echo "=== Status-only publish ABORTED (could not prepare status.json) ==="
        exit 3
    fi
    git commit -q -m "Pipeline status: push failed $(date -u '+%Y-%m-%d')" -- "$status_path"
    commit_rc=$?
    cp "$saved" "$status_path"; rm -f "$saved"
    if [ $commit_rc -ne 0 ]; then
        echo "=== Status-only publish ABORTED (commit) ==="
        exit 3
    fi
    if ! git push; then
        echo "=== Status-only publish FAILED (push; the commit will ride the next push) ==="
        exit 2
    fi
    echo "=== Status-only publish finished ==="
    exit 0
fi

echo "=== Push & deploy started at $(date -u '+%Y-%m-%d %H:%M:%S UTC') ==="

# Step 1: Detect whether today's run produced new data.
# status.json is intentionally excluded from this check — it changes every
# run regardless, and committing on status-only changes would push empty
# updates whenever the daily collection produced no new data.
data_changed=true
if git diff --quiet data/*.json web/data/*.json 2>/dev/null; then
    data_changed=false
fi

# Step 2: If data changed, validate and commit (BEFORE any push attempt).
if [ "$data_changed" = true ]; then
    echo "Data files changed — running pre-deploy validation..."
    validate_out=$(mktemp -t validate_deploy.XXXXXX)
    .venv/bin/python -u scripts/validate_deploy.py 2>&1 | tee "$validate_out"
    validate_exit=${PIPESTATUS[0]}
    if [ "$validate_exit" -ne 0 ]; then
        # The validator ends a failure with "FAILED_CHECK: <check> — <reason>".
        # A crash never gets there, so fall back to its last line (the
        # exception). Either way, one short line.
        reason=$(grep -m1 '^FAILED_CHECK: ' "$validate_out" | sed 's/^FAILED_CHECK: //')
        if [ -z "$reason" ]; then
            reason=$(grep -v '^[[:space:]]*$' "$validate_out" | tail -n 1)
        fi
        rm -f "$validate_out"
        reason=$(printf '%s' "$reason" | tr -s '[:space:]' ' ' | cut -c1-240)
        echo "PUSH_ERR: pre-deploy validation failed${reason:+: $reason}"
        echo "=== Push & deploy ABORTED (validation) ==="
        exit 1
    fi
    rm -f "$validate_out"

    # web/public/dataset/ is the versioned public aggregate export (the
    # durability bundle). It is regenerated from the same JSON files, so it
    # only changes when the numbers do — but it must ride along in the same
    # commit, and `git add` on the directory picks up new files too.
    git add data/*.json web/data/*.json web/public/status.json
    if [ -d web/public/dataset ]; then
        git add web/public/dataset
    fi
    if ! git commit -m "Daily data update $(date -u '+%Y-%m-%d')"; then
        echo "PUSH_ERR: git commit failed"
        echo "=== Push & deploy ABORTED (commit) ==="
        exit 3
    fi
    echo "Committed today's data update."
else
    echo "No data file changes today."
fi

# Step 3: Push everything pending — including any commits stranded by a
# previous failed run.
UPSTREAM_AHEAD=$(git rev-list --count '@{u}..HEAD' 2>/dev/null || echo 0)
if [ "$UPSTREAM_AHEAD" -eq 0 ]; then
    echo "Nothing to push. Done."
    echo "=== Push & deploy finished (no-op) ==="
    exit 0
fi

echo "Pushing $UPSTREAM_AHEAD commit(s) to GitHub..."
push_err_file=$(mktemp -t push_and_deploy.XXXXXX)
if git push 2> >(tee "$push_err_file" >&2); then
    rm -f "$push_err_file"
    echo "=== Push & deploy finished at $(date -u '+%Y-%m-%d %H:%M:%S UTC') ==="
    exit 0
fi

# Surface the last few stderr lines as a single-line PUSH_ERR.
last_lines=$(tail -n 5 "$push_err_file" 2>/dev/null | tr '\n' ' ' | sed 's/  */ /g' | sed 's/^ *//;s/ *$//')
rm -f "$push_err_file"
echo "PUSH_ERR: ${last_lines:-git push failed (no stderr)}"
echo "=== Push & deploy FAILED ==="
exit 2
