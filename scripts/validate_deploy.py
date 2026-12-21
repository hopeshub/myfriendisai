#!/usr/bin/env python3
"""Pre-deploy validation: checks data files and frontend build before pushing.

Before building, web/node_modules is reinstalled with `npm ci` if it is missing
or no longer matches web/package-lock.json. On failure the last line printed is
"FAILED_CHECK: <check> — <reason>", which push_and_deploy.sh copies into
status.json's last_push_error.

Run manually or called by push_and_deploy.sh. Exits non-zero if any check fails.

Usage:
    python scripts/validate_deploy.py
"""

import hashlib
import json
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).parent.parent
FAIL = False
# "name — reason" for each failed check, in order. The first one becomes the
# FAILED_CHECK line that push_and_deploy.sh puts in status.json's
# last_push_error (and so in the alert email).
FAILURES = []

EXPECTED_THEMES = ["therapy", "consciousness", "addiction", "romance", "sexual_erp", "rupture"]

NPM_CI_TIMEOUT = 900  # seconds; a cold install on a slow link can take minutes
BUILD_TIMEOUT = 120
SUMMARY_MAX = 200  # characters; status.json carries it as one short line


def check(name, passed, detail="", summary=None):
    """Print one check. `summary` is the reason recorded for FAILED_CHECK when
    it should be shorter than `detail` (e.g. without a log-file pointer)."""
    global FAIL
    status = "✓" if passed else "✗"
    msg = f"  {status} {name}"
    if detail:
        msg += f" — {detail}"
    print(msg)
    if not passed:
        FAIL = True
        reason = summary if summary is not None else detail
        FAILURES.append(f"{name} — {reason}" if reason else name)


def failure_summary(failures, limit=SUMMARY_MAX):
    """One line naming the first failed check, plus how many others failed."""
    more = f" (+{len(failures) - 1} more)" if len(failures) > 1 else ""
    first = " ".join(failures[0].split())  # one line, whatever the detail held
    if len(first) + len(more) > limit:
        first = first[: limit - len(more) - 1].rstrip() + "…"
    return first + more


def subprocess_env():
    """Environment for npm and next. launchd starts jobs with a bare PATH
    (/usr/bin:/bin:/usr/sbin:/sbin). The shell wrappers prepend
    /opt/homebrew/bin, but this script can also be run on its own, and npm
    needs node on PATH as well as itself."""
    env = dict(os.environ)
    path = env.get("PATH", "")
    if "/opt/homebrew/bin" not in path.split(os.pathsep):
        env["PATH"] = "/opt/homebrew/bin" + (os.pathsep + path if path else "")
    return env


def deps_reinstall_reason(web):
    """Why web/node_modules must be reinstalled before building, or None.

    npm records the tree it installed in node_modules/.package-lock.json (the
    "hidden lockfile"). Every package web/package-lock.json pins must be
    installed at the pinned version, and nothing else may be installed.
    Optional packages may be absent: platform builds such as
    @next/swc-linux-x64-gnu are skipped on macOS. Versions are compared, not
    mtimes, so a git checkout that rewrites the lock without changing it does
    not force a reinstall, and a matching install made by hand counts."""
    if not (web / "node_modules" / ".bin" / "next").exists():
        return "web/node_modules/.bin/next is missing"
    try:
        wanted = json.loads((web / "package-lock.json").read_text())["packages"]
    except (OSError, ValueError, KeyError):
        # npm ci could not use it either; let the build decide.
        print("  ! web/package-lock.json unreadable — skipping the dependency comparison")
        return None
    try:
        installed = json.loads(
            (web / "node_modules" / ".package-lock.json").read_text())["packages"]
    except (OSError, ValueError, KeyError):
        return "web/node_modules/.package-lock.json is missing or unreadable"

    changed = []
    for name, meta in wanted.items():
        if not name or meta.get("link"):  # "" is the project itself
            continue
        have = installed.get(name)
        if have is None:
            if meta.get("optional") or meta.get("devOptional"):
                continue
            changed.append(name)
        elif have.get("version") != meta.get("version"):
            changed.append(name)
    extra = [name for name in installed if name not in wanted]
    if changed or extra:
        names = changed + extra
        example = ("node_modules/next" if "node_modules/next" in names
                   else names[0]).replace("node_modules/", "")
        return (f"web/package-lock.json differs from the installed tree "
                f"({len(changed)} changed or missing, {len(extra)} extra; e.g. {example})")
    return None


def run_logged(cmd, cwd, env, timeout, log_path):
    """Run cmd and append its combined output to log_path under a header.
    Returns (returncode, output, reason); returncode is None if the command
    could not run or timed out, and `reason` then says why."""
    with log_path.open("a") as log:
        log.write(f"$ (cd {cwd} && {' '.join(cmd)})\n")
    reason = None
    try:
        r = subprocess.run(cmd, cwd=cwd, env=env, stdout=subprocess.PIPE,
                           stderr=subprocess.STDOUT, text=True, timeout=timeout)
        rc, out = r.returncode, r.stdout or ""
    except subprocess.TimeoutExpired as e:
        partial = e.stdout or ""
        if isinstance(partial, bytes):  # POSIX hands back raw bytes on timeout
            partial = partial.decode("utf-8", errors="replace")
        rc, out, reason = None, partial, f"{cmd[0]} {cmd[1]} timed out after {timeout}s"
    except FileNotFoundError:
        rc, out, reason = None, "", f"{cmd[0]}: command not found on PATH"
    with log_path.open("a") as log:
        log.write(out if out.endswith("\n") or not out else out + "\n")
        if reason:
            log.write(reason + "\n")
        log.write(f"[exit {rc if rc is not None else '-'}]\n\n")
    return rc, out, reason


def build_failure_line(output):
    """The line that best names a failed build: the first line mentioning an
    error or failure, else the last non-empty line. (The last stderr line used
    to be reported, and was often noise such as Next's "collapsed N duplicate
    lines" note.)"""
    lines = [ln.strip() for ln in output.splitlines() if ln.strip()]
    for ln in lines:
        if re.search(r"error|failed", ln, re.IGNORECASE):
            return ln
    return lines[-1] if lines else "no build output"


def main():
    print("=" * 60)
    print("Pre-deploy validation")
    print("=" * 60)

    # ── 1. Data files exist and are valid JSON ──
    print("\n1. Data files")
    data_files = [
        "data/keyword_trends.json",
        "data/snapshots.json",
        "data/subreddits.json",
        "data/community_activity.json",
        "data/composition_trends.json",
        "data/site_meta.json",
        "data/theme_health.json",
        "data/keyword_details.json",
    ]
    # Only validate web copies for files that are actually deployed to the frontend
    web_copies = [f"web/data/{Path(f).name}" for f in data_files]

    for f in data_files + web_copies:
        path = ROOT / f
        if not path.exists():
            check(f, False, "missing")
            continue
        try:
            json.loads(path.read_text())  # parse purely to validate
            size_kb = path.stat().st_size / 1024
            check(f, True, f"{size_kb:.0f} KB")
        except json.JSONDecodeError as e:
            check(f, False, f"invalid JSON: {e}")

    # ── 2. keyword_trends.json structure ──
    print("\n2. Keyword trends structure")
    latest_post_date = None
    kt_path = ROOT / "data/keyword_trends.json"
    if kt_path.exists():
        kt = json.loads(kt_path.read_text())

        for theme in EXPECTED_THEMES:
            entries = kt.get(theme, [])
            check(f"{theme} theme", len(entries) > 100, f"{len(entries)} entries")
            if entries:
                sample = entries[-1]
                has_fields = all(k in sample for k in ["date", "count"])
                check("  has required fields", has_fields, str(list(sample.keys())))

        total_posts = kt.get("_total_posts", [])
        check("_total_posts exists", len(total_posts) > 100, f"{len(total_posts)} entries")

        # Check for anomalous values
        if total_posts:
            counts = [e["count"] for e in total_posts[-90:]]
            median = sorted(counts)[len(counts) // 2]
            outliers = [e for e in total_posts[-30:] if e["count"] > median * 4]
            check("no recent post count outliers", len(outliers) == 0,
                  f"{len(outliers)} days > 4x median ({median})" if outliers else f"median={median}")

            zeros = [e for e in total_posts[-30:] if e["count"] == 0]
            check("no zero-count days (last 30)", len(zeros) == 0,
                  f"{len(zeros)} zero days" if zeros else "")

            latest_post_date = max(e["date"] for e in total_posts)

    # ── 3. snapshots.json structure ──
    print("\n3. Snapshots")
    snap_path = ROOT / "data/snapshots.json"
    if snap_path.exists():
        snaps = json.loads(snap_path.read_text())
        subs = set(s["subreddit"] for s in snaps)
        dates = set(s["snapshot_date"] for s in snaps)
        check("has subreddits", len(subs) >= 20, f"{len(subs)} subreddits")
        check("has date range", len(dates) > 100, f"{len(dates)} dates")

        # Check for recent data. In arctic mode (no Reddit access) snapshots
        # are legitimately frozen — what must stay fresh is the post data, so
        # fall back to the keyword-trends post series before failing.
        latest_date = max(dates)
        from datetime import date, timedelta
        stale_cutoff = (date.today() - timedelta(days=3)).isoformat()
        if latest_date >= stale_cutoff:
            check("data is fresh", True, f"latest={latest_date}")
        else:
            posts_fresh = latest_post_date is not None and latest_post_date >= stale_cutoff
            check("data is fresh (posts; snapshots paused — arctic mode)", posts_fresh,
                  f"posts latest={latest_post_date}, snapshots latest={latest_date}")

    # ── 4. subreddits.json ──
    print("\n4. Subreddits")
    sub_path = ROOT / "data/subreddits.json"
    if sub_path.exists():
        subs = json.loads(sub_path.read_text())
        check("has subreddits", len(subs) >= 20, f"{len(subs)} entries")

        # Check for case duplicates
        names = [s["subreddit"] for s in subs]
        lower_names = [n.lower() for n in names]
        dupes = len(lower_names) - len(set(lower_names))
        check("no case-duplicate subreddits", dupes == 0,
              f"{dupes} duplicates" if dupes else "")

    # ── 5. Frontend data exports (structure) ──
    print("\n5. Frontend data exports")

    cd_path = ROOT / "data/community_activity.json"
    if cd_path.exists():
        cd = json.loads(cd_path.read_text())
        check("community_activity has months + activity",
              isinstance(cd, dict) and bool(cd.get("months")) and bool(cd.get("activity")),
              f"{len(cd.get('months', []))} months")

    ct_path = ROOT / "data/composition_trends.json"
    if ct_path.exists():
        ct = json.loads(ct_path.read_text())
        ct_themes = [t for t in EXPECTED_THEMES if t in ct]
        check("composition_trends has all 6 themes", len(ct_themes) == 6, f"{len(ct_themes)}/6")

    sm_path = ROOT / "data/site_meta.json"
    if sm_path.exists():
        sm = json.loads(sm_path.read_text())
        check("site_meta has total_posts/date_start/date_end",
              all(k in sm for k in ("total_posts", "date_start", "date_end")),
              str(list(sm.keys())))
        check("site_meta total_posts is plausible",
              isinstance(sm.get("total_posts"), int) and sm.get("total_posts", 0) > 1_000_000,
              f"total_posts={sm.get('total_posts')}")

    th_path = ROOT / "data/theme_health.json"
    if th_path.exists():
        th = json.loads(th_path.read_text())
        check("theme_health has themes block", bool(th.get("themes")),
              f"{len(th.get('themes', {}))} themes")

    kd_path = ROOT / "data/keyword_details.json"
    if kd_path.exists():
        kd = json.loads(kd_path.read_text())
        kd_themes = [t for t in EXPECTED_THEMES if t in kd]
        check("keyword_details has all 6 themes", len(kd_themes) == 6, f"{len(kd_themes)}/6")
        empty = [t for t in kd_themes if not kd[t].get("keywords")]
        check("keyword_details themes have keywords", len(empty) == 0,
              f"empty: {empty}" if empty else "")

    # ── 6. web/data matches data/ ──
    print("\n6. Web data copies match source")
    for f in data_files:
        src = ROOT / f
        dst = ROOT / f"web/data/{Path(f).name}"
        if src.exists() and dst.exists():
            match = src.read_bytes() == dst.read_bytes()
            check(f"{Path(f).name}", match, "mismatch!" if not match else "")

    # ── 7. Public dataset bundle matches its manifest ──
    # The bundle is a citeable artifact with published SHA-256 hashes, so a
    # file that drifts from the manifest is a broken promise, not a warning.
    print("\n7. Public dataset bundle")
    manifest_path = ROOT / "web/public/dataset/v1/manifest.json"
    if not manifest_path.exists():
        check("dataset/v1/manifest.json", False, "missing")
    else:
        try:
            manifest = json.loads(manifest_path.read_text())
        except json.JSONDecodeError as e:
            manifest = None
            check("dataset/v1/manifest.json", False, f"invalid JSON: {e}")

        if manifest is not None:
            entries = manifest.get("files") or []
            check("manifest lists files", bool(entries), f"{len(entries)} listed")

            problems = []
            for entry in entries:
                name = entry.get("name", "?")
                f = manifest_path.parent / name
                if not f.exists():
                    problems.append(f"{name}: listed but missing")
                elif hashlib.sha256(f.read_bytes()).hexdigest() != entry.get("sha256"):
                    problems.append(f"{name}: sha256 mismatch")

            check("bundle files match manifest hashes", not problems,
                  "; ".join(problems) if problems
                  else f"{len(entries)} files verified")

    # ── 8. Frontend builds ──
    print("\n8. Frontend build")
    web = ROOT / "web"
    env = subprocess_env()
    # Keep the whole npm output: the summary lines below are one line each, and
    # the real cause is often elsewhere. Previous run kept as .prev, like the
    # collection log.
    log_path = ROOT / "logs" / "validate_build.log"
    log_path.parent.mkdir(parents=True, exist_ok=True)
    if log_path.exists():
        log_path.replace(log_path.with_name(log_path.name + ".prev"))
    log_path.write_text("")
    log_note = f"(full output: {log_path.relative_to(ROOT)})"

    # Self-heal web/node_modules. On 2026-12-02..05 the push failed four days
    # running because node_modules had been deleted from the checkout ("sh:
    # next: command not found"), and a merge that changes package-lock.json
    # leaves the installed tree stale the same way. npm ci installs exactly
    # the lock (it deletes node_modules first), so it is safe to run unattended.
    deps_ok = True
    reinstall = deps_reinstall_reason(web)
    if reinstall is None:
        check("web dependencies", True, "installed tree matches package-lock.json")
    else:
        print(f"  … running npm ci: {reinstall}", flush=True)
        rc, out, why = run_logged(["npm", "ci", "--no-audit", "--no-fund"],
                                  web, env, NPM_CI_TIMEOUT, log_path)
        deps_ok = rc == 0
        line = why or build_failure_line(out)
        check("web dependencies", deps_ok,
              f"reinstalled with npm ci: {reinstall}" if deps_ok
              else f"npm ci failed: {line} {log_note}",
              summary=None if deps_ok else f"npm ci failed: {line}")

    if deps_ok:
        rc, out, why = run_logged(["npm", "run", "build"], web, env, BUILD_TIMEOUT, log_path)
        line = why or build_failure_line(out)
        check("next.js build", rc == 0,
              "ok" if rc == 0 else f"{line} {log_note}",
              summary=None if rc == 0 else line)
    else:
        print("  - next.js build — skipped (dependencies could not be installed)")

    # ── Summary ──
    print("\n" + "=" * 60)
    if FAIL:
        print("VALIDATION FAILED — do not deploy")
        # Machine-readable one-liner for push_and_deploy.sh → status.json.
        print(f"FAILED_CHECK: {failure_summary(FAILURES)}")
        return 1
    else:
        print("All checks passed")
        return 0


if __name__ == "__main__":
    sys.exit(main())
