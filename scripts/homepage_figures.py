#!/usr/bin/env python3
"""Recompute the figures quoted in the site's prose, and the weekly event series.

The charts are rebuilt daily from data/*.json. The sentences around them quote
fixed periods, which the daily export does not cover, so this script holds the
query behind each one. It also writes web/data/event_weeks.json, the weekly
series behind the two event charts.

    python3 scripts/homepage_figures.py            # print every figure
    python3 scripts/homepage_figures.py --write    # also write event_weeks.json

Read-only on the database (MYFRIENDISAI_DB overrides its path). Same rules as
the charts: counted communities, measurable posts, excluded accounts left out,
post text only, UTC days. Figures about people count distinct public account
names and are totals only, never for groups under 20.
"""
import json
import os
import re
import sqlite3
import statistics
import sys
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from src.config import load_keyword_communities  # noqa: E402
from src.db.operations import EXCLUDED_AUTHORS, measurable_post_where  # noqa: E402

DB = os.environ.get("MYFRIENDISAI_DB", str(ROOT / "data" / "tracker.db"))
OUT = ROOT / "web" / "data" / "event_weeks.json"

# Communities about relationships with an AI, as opposed to one app or quitting.
RELATIONSHIP = {
    "MyBoyfriendIsAI", "MyGirlfriendIsAI", "MyBoyfriendIsAI_Open",
    "BeyondThePromptAI", "AIRelationships", "aipartners", "AICompanions",
}
QUIT = {"ChatbotAddiction", "Character_AI_Recovery"}
APPS_2023 = {"NomiAI", "KindroidAI", "Paradot", "SoulmateAI"}
OUTAGE = re.compile(r"\b(down|crash\w*|servers?|outage|not (?:working|loading)|back up|offline|503|502)\b", re.I)
AGE = re.compile(r"\bI(?:'|\u2019)?m (?:an? )?(\d{2})\b(?! ?(?:%|days?|hours?|minutes?|weeks?|months?|k\b))|\b(\d{2}) ?(?:yo|y/o|years? old)\b|\((\d{2}) ?[mfMF]\)|\((?:[mfMF]) ?(\d{2})\)", re.I)


def ts(day):
    return int(datetime(day.year, day.month, day.day, tzinfo=timezone.utc).timestamp())


def main():
    con = sqlite3.connect(f"file:{DB}?mode=ro", uri=True, timeout=60)
    subs = [c["subreddit"] for c in load_keyword_communities()]
    ph = ",".join("?" * len(subs))
    xa = ",".join("?" * len(EXCLUDED_AUTHORS))
    where = (f"p.subreddit IN ({ph}) AND {measurable_post_where('p')} "
             f"AND (p.author IS NULL OR p.author NOT IN ({xa}))")
    args = (*subs, *EXCLUDED_AUTHORS)
    posts = {}
    for pid, sub, author, created, title, size in con.execute(
            f"SELECT p.id, p.subreddit, p.author, p.created_utc, p.title, length(coalesce(p.selftext, '')) FROM posts p "
            f"WHERE {where} AND p.created_utc >= ?", (*args, ts(date(2022, 1, 1)))):
        posts[pid] = (sub, author, created, title or "", size)
    tags = defaultdict(set)
    for pid, cat in con.execute(
            "SELECT DISTINCT post_id, category FROM post_keyword_tags WHERE source = 'post'"):
        if pid in posts:
            tags[cat].add(pid)
    day = {pid: datetime.fromtimestamp(p[2], timezone.utc).date() for pid, p in posts.items()}
    named = {pid: p[1] for pid, p in posts.items()
             if p[1] and p[1] not in ("[deleted]", "AutoModerator")}

    def rate(theme, first, last, keep):
        n = k = 0
        for pid, p in posts.items():
            if first <= day[pid] <= last and keep(p[0]):
                n += 1
                k += pid in tags[theme]
        return k, n

    def show(label, value):
        print(f"{label:<74} {value}")

    def per_k(kn):
        return f"{kn[0]} of {kn[1]:,} = {kn[0] / kn[1] * 1000:.1f} per 1,000" if kn[1] else "no posts"

    everyone = lambda s: True  # noqa: E731
    d = date

    print("\n== 4o, January 2026")
    for x in (d(2026, 1, 29), d(2026, 1, 30)):
        by = Counter(posts[p][0] for p in tags["rupture"] if day[p] == x)
        show(f"loss posts on {x}", f"{sum(by.values())} {dict(by.most_common(4))}")
    ann = d(2026, 1, 29)
    for name, keep in (("relationship communities", RELATIONSHIP.__contains__),
                       ("r/CharacterAI", "CharacterAI".__eq__)):
        show(f"{name}: 8 weeks before", per_k(rate("rupture", ann - timedelta(56), ann - timedelta(1), keep)))
        show(f"{name}: 4 weeks from", per_k(rate("rupture", ann, ann + timedelta(27), keep)))
    not_cgc = lambda s: s != "ChatGPTcomplaints"  # noqa: E731
    for m0, m1 in ((d(2026, 2, 1), d(2026, 2, 28)), (d(2023, 2, 1), d(2023, 2, 28))):
        show(f"loss, {m0:%b %Y}, all / without r/ChatGPTcomplaints",
             per_k(rate("rupture", m0, m1, everyone)) + "  /  " + per_k(rate("rupture", m0, m1, not_cgc)))

    print("\n== Replika, February 2023, and August 2025")
    for x in (d(2023, 2, 3), d(2023, 2, 4)):
        show(f"sexual words in r/replika on {x}", per_k(rate("sexual_erp", x, x, "replika".__eq__)))
    for m0, m1 in ((d(2025, 7, 1), d(2025, 7, 31)), (d(2025, 8, 1), d(2025, 8, 31))):
        show(f"loss in r/MyBoyfriendIsAI, {m0:%b %Y}", per_k(rate("rupture", m0, m1, "MyBoyfriendIsAI".__eq__)))
    for lab, a, b in (("8 weeks before Aug 7", d(2025, 6, 12), d(2025, 8, 6)), ("4 weeks from Aug 7", d(2025, 8, 7), d(2025, 9, 3))):
        show(f"loss in r/CharacterAI, {lab}", per_k(rate("rupture", a, b, "CharacterAI".__eq__)))

    print("\n== Who is in the communities")
    for m in ("2023-01", "2023-12"):
        c = Counter(posts[p][0] for p in posts if f"{day[p]:%Y-%m}" == m and posts[p][0] != "CharacterAI")
        show(f"r/replika share outside r/CharacterAI, {m}", f"{c['replika'] / sum(c.values()):.1%}")
    c = Counter()
    for p in posts:
        c[(f"{day[p]:%Y-%m}", posts[p][0] == "CharacterAI")] += 1
    share = {m: c[(m, True)] / (c[(m, True)] + c[(m, False)]) for m, _ in c}
    show("r/CharacterAI above half in every month from 2023-03 to 2026-06",
         all(v > .5 for m, v in share.items() if "2023-03" <= m <= "2026-06"))
    show("  and in 2023-02, 2026-07", f"{share['2023-02']:.0%}, {share['2026-07']:.0%}")
    first = {}
    for pid, a in sorted(named.items(), key=lambda kv: posts[kv[0]][2]):
        first.setdefault((a, posts[pid][0]), posts[pid][2])
    for a, created in con.execute(
            "SELECT author, MIN(created_utc) FROM posts WHERE subreddit = 'replika' "
            f"AND {measurable_post_where('')} AND author NOT IN ('[deleted]', 'AutoModerator') "
            "GROUP BY author"):
        first[(a, "replika")] = min(created, first.get((a, "replika"), created))
    y0, y1 = ts(d(2023, 1, 1)), ts(d(2024, 1, 1))
    new = {a: min(first[(a, s)] for s in APPS_2023 if (a, s) in first) for a, s0 in first if s0 in APPS_2023}
    new = {a: t for a, t in new.items() if y0 <= t < y1}
    had = sum(first.get((a, "replika"), 9e18) < t for a, t in new.items())
    show("2023 newcomers to four app communities who had posted in r/replika", f"{had} of {len(new):,} = {had / len(new):.0%}")
    feb = {a for p, a in named.items() if posts[p][0] == "replika" and f"{day[p]:%Y-%m}" == "2023-02"}
    later = {a for p, a in named.items() if posts[p][0] in APPS_2023 and d(2023, 2, 1) <= day[p] < d(2024, 3, 1)}
    show("r/replika posters of Feb 2023 seen in any of the four within a year", f"{len(feb & later)} of {len(feb):,} = {len(feb & later) / len(feb):.1%}")
    mb = [a for a, s in first if s == "MyBoyfriendIsAI"]
    k = sum(first.get((a, "replika"), 9e18) < first[(a, "MyBoyfriendIsAI")] for a in mb)
    show("r/MyBoyfriendIsAI posters who had posted in r/replika first", f"{k} of {len(mb):,} = {k / len(mb):.1%}")

    print("\n== r/CharacterAI outages")
    cai = Counter(day[p] for p in posts if posts[p][0] == "CharacterAI" and day[p].year >= 2023)
    words = defaultdict(int)
    for p, x in day.items():
        if posts[p][0] == "CharacterAI" and OUTAGE.search(posts[p][3]):
            words[x] += 1
    top = cai.most_common(20)
    usual = statistics.median(words[x] / n for x, n in cai.items() if n >= 50)
    show("usual share of titles with outage words", f"{usual:.1%}")
    for x, n in top:
        show(f"  {x}  {n:,} posts", f"{words[x] / n:.0%} of titles")
    show("median day in 2024", statistics.median(n for x, n in cai.items() if x.year == 2024))
    june = {x: n for x, n in cai.items() if f"{x:%Y-%m}" == "2024-06"}
    show("June 9-11 share of June 2024", f"{sum(june[d(2024, 6, k)] for k in (9, 10, 11)) / sum(june.values()):.0%} of {sum(june.values()):,}")

    print("\n== Quitting communities")
    quit_posts = [p for p in posts if posts[p][0] in QUIT]
    for m in ("2024-10", "2025-10", "2026-10"):
        show(f"people who posted, {m}", len({named[p] for p in quit_posts if p in named and f"{day[p]:%Y-%m}" == m}))
    qa = {named[p] for p in quit_posts if p in named}
    k = sum(any(first.get((a, s), 9e18) < min(first[(a, q)] for q in QUIT if (a, q) in first)
                for s in subs if s not in QUIT) for a in qa)
    show("accounts that had posted in any other counted community first", f"{k} of {len(qa):,} = {k / len(qa):.0%}")
    ages = {}
    ids = [p for p in quit_posts if p in named]
    for i in range(0, len(ids), 900):
        chunk = ids[i:i + 900]
        for pid, title, body in con.execute(
                f"SELECT id, title, selftext FROM posts WHERE id IN ({','.join('?' * len(chunk))})", chunk):
            for m in AGE.finditer(f"{title or ''} {body or ''}"):
                v = int(next(g for g in m.groups() if g))
                if 10 <= v <= 80:
                    ages.setdefault(named[pid], v)
    show("give an age / of them under 18", f"{len(ages)} of {len(qa):,} = {len(ages) / len(qa):.0%} / {sum(v < 18 for v in ages.values())} = {sum(v < 18 for v in ages.values()) / len(ages):.0%}")
    y26 = [p for p in tags["addiction"] if d(2026, 1, 1) <= day[p] <= d(2026, 11, 30)]
    show("share of 2026 addiction posts from the two communities", f"{sum(posts[p][0] in QUIT for p in y26)} of {len(y26):,} = {sum(posts[p][0] in QUIT for p in y26) / len(y26):.0%}")
    show("posts in Oct 2024 before the lawsuit was filed (Oct 22)", f"{sum(d(2024, 10, 1) <= day[p] < d(2024, 10, 22) for p in quit_posts)} of {sum(f'{day[p]:%Y-%m}' == '2024-10' for p in quit_posts)}")

    print("\n== Romance and the denominator")
    partner = {"MyBoyfriendIsAI", "MyGirlfriendIsAI", "MyBoyfriendIsAI_Open", "AIRelationships", "aipartners", "BeyondThePromptAI"}
    for y in (2024, 2026):
        r = [p for p in tags["romance"] if day[p].year == y and day[p] <= d(2026, 11, 30)]
        show(f"romance posts from partner communities, {y}", f"{sum(posts[p][0] in partner for p in r)} of {len(r)} = {sum(posts[p][0] in partner for p in r) / len(r):.0%}")
    he = n = rom = 0
    for pid, title, body in con.execute(
            f"SELECT p.id, p.title, p.selftext FROM posts p WHERE {where} AND p.subreddit = 'MyBoyfriendIsAI' "
            "AND p.created_utc >= ? AND p.created_utc < ?", (*args, ts(d(2025, 1, 1)), ts(d(2026, 12, 1)))):
        n += 1
        he += bool(re.search(r"\b(he|him|his)\b", f"{title or ''} {body or ''}", re.I))
        rom += pid in tags["romance"]
    show("r/MyBoyfriendIsAI posts with he/him/his; with a romance keyword", f"{he / n:.0%}; {rom / n:.0%} of {n:,}")
    show("posts behind the theme charts, Aug 2022 on", f"{sum(x >= d(2022, 8, 1) for x in day.values()):,}")

    print("\n== Change inside the same communities (Mantel-Haenszel rate ratio)")
    end = d(2026, 11, 30)

    def length_band(n):
        return 0 if n == 0 else 1 + sum(n > x for x in (100, 250, 500, 1000, 2000, 4000))

    def ratio(theme, y0, y1, stratum, keep=everyone):
        cells = defaultdict(lambda: [0, 0, 0, 0])  # hits, posts in y0; hits, posts in y1
        for pid, p in posts.items():
            y = day[pid].year
            if y in (y0, y1) and day[pid] <= end and keep(p[0]):
                c, o = cells[stratum(p)], 0 if y == y0 else 2
                c[o] += pid in tags[theme]
                c[o + 1] += 1
        both = [c for c in cells.values() if c[1] and c[3]]
        return (sum(c[2] * c[1] / (c[1] + c[3]) for c in both)
                / sum(c[0] * c[3] / (c[1] + c[3]) for c in both))

    for theme in sorted(tags):
        a = ratio(theme, 2024, 2026, lambda p: p[0])
        b = ratio(theme, 2024, 2026, lambda p: (p[0], length_band(p[4])))
        show(f"{theme}, 2024 to 2026; and among posts of similar length", f"x{a:.2f}; x{b:.2f}")
    show("r/CharacterAI addiction, 2023 to 2026, similar length",
         f"x{ratio('addiction', 2023, 2026, lambda p: length_band(p[4]), 'CharacterAI'.__eq__):.2f}")
    for a, b in ((d(2026, 1, 1), d(2026, 6, 30)), (d(2026, 7, 1), end)):
        show(f"r/CharacterAI addiction, {a} to {b}", per_k(rate("addiction", a, b, "CharacterAI".__eq__)))

    weeks = {}
    for key, start, lines, before, after in (
            ("4o_2026", ann, {"relationship": RELATIONSHIP, "CharacterAI": {"CharacterAI"}}, 8, 8),
            ("replika_2023", d(2023, 2, 3), {"replika": {"replika"}}, 6, 6)):
        out = []
        for w in range(-before, after):
            a = start + timedelta(7 * w)
            row = {"week": a.isoformat()}
            for name, group in lines.items():
                k, n = rate("rupture", a, a + timedelta(6), group.__contains__)
                row[name] = {"posts": k, "of": n, "per_1k": round(k / n * 1000, 1) if n else None}
            out.append(row)
        weeks[key] = {"event": start.isoformat(), "theme": "rupture", "weeks": out}
        print(f"\n== {key}: loss posts per 1,000 by week")
        for name in lines:
            print(f"  {name}: " + ", ".join(f"{r[name]['per_1k']} ({r[name]['posts']})" for r in out))
    if "--write" in sys.argv:
        OUT.write_text(json.dumps(weeks, indent=2) + "\n")
        print(f"\nWrote {OUT}")


if __name__ == "__main__":
    main()
