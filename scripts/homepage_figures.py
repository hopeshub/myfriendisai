#!/usr/bin/env python3
"""Recompute the figures quoted in the site's prose, and the weekly event series.

The charts are rebuilt daily from data/*.json. The sentences around them quote
fixed periods, which the daily export does not cover, so this script holds the
query behind each one. It also writes three fixed files in web/data/:
event_weeks.json, the weekly series behind the two event charts;
community_founders.json, where each community's first 100 posters had posted
before; and quitting.json, how far the day counts in the quitting communities go.

    python3 scripts/homepage_figures.py            # print every figure
    python3 scripts/homepage_figures.py --write    # also write the three files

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
LINEAGE = ROOT / "web" / "data" / "community_founders.json"
QUITTING = ROOT / "web" / "data" / "quitting.json"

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
    pooled = [rate("addiction", d(y, 1, 1), d(y, 11, 30), everyone) for y in (2024, 2026)]
    show("addiction, every community pooled, Jan-Nov 2024; Jan-Nov 2026",
         f"{per_k(pooled[0])}; {per_k(pooled[1])}; x{pooled[1][0] / pooled[1][1] / (pooled[0][0] / pooled[0][1]):.1f}")
    show("r/CharacterAI addiction, 2023 to 2026, similar length",
         f"x{ratio('addiction', 2023, 2026, lambda p: length_band(p[4]), 'CharacterAI'.__eq__):.2f}")
    for a, b in ((d(2026, 1, 1), d(2026, 6, 30)), (d(2026, 7, 1), end)):
        show(f"r/CharacterAI addiction, {a} to {b}", per_k(rate("addiction", a, b, "CharacterAI".__eq__)))

    by_month = Counter(f"{day[p]:%Y-%m}" for p in tags["consciousness"])
    before = [by_month[f"{y}-{m:02d}"] for y, m in [(2024, m) for m in range(4, 13)] + [(2025, m) for m in range(1, 4)]]
    after = [by_month[f"{y}-{m:02d}"] for y, m in [(2025, m) for m in range(4, 13)] + [(2026, m) for m in range(1, 12)]]
    show("consciousness posts a month, Apr 2024 to Mar 2025; Apr 2025 to Nov 2026",
         f"{min(before)} to {max(before)}, {sum(x < 5 for x in before)} of 12 months under five; {min(after)} to {max(after)}")

    print("\n== Where communities came from")
    # Each account's first counted post in each community, over the whole record.
    born = defaultdict(dict)
    arrivals = defaultdict(list)
    n_posts = Counter()
    for a, s, t0, k in con.execute(
            f"SELECT p.author, p.subreddit, MIN(p.created_utc), COUNT(*) FROM posts p WHERE {where} "
            "AND p.author IS NOT NULL AND p.author NOT IN ('[deleted]', 'AutoModerator') GROUP BY 1, 2", args):
        born[a][s] = t0
        arrivals[s].append((t0, a))
        n_posts[a] += k
    for s in arrivals:
        arrivals[s].sort()
    utc_day = lambda t0: datetime.fromtimestamp(t0, timezone.utc).date()  # noqa: E731
    small = lambda k: k if k >= 20 else "fewer than 20"  # noqa: E731

    def came_from(group, s, parent=None):
        """How many of these arrivals in s had already posted in parent (or anywhere else counted)."""
        return sum(any(t1 < t0 for x, t1 in born[a].items() if x != s and (parent is None or x == parent))
                   for t0, a in group)

    lineage = {}
    for s, parent in (("CharacterAI", "replika"), ("SoulmateAI", "replika"), ("Paradot", "replika"),
                      ("NomiAI", "replika"), ("KindroidAI", "replika"), ("MyBoyfriendIsAI", None),
                      ("CharacterAIrunaways", "CharacterAI"), ("Character_AI_Recovery", "CharacterAI"),
                      ("ChatbotAddiction", "CharacterAI"), ("BeyondThePromptAI", "MyBoyfriendIsAI"),
                      ("MyBoyfriendIsAI_Open", "MyBoyfriendIsAI"), ("ChatGPTcomplaints", "MyBoyfriendIsAI")):
        who = arrivals[s]
        head, rest = who[:100], who[100:]
        k_parent = came_from(head, s, parent) if parent else None
        k_any, k_rest = came_from(head, s), came_from(rest, s)
        show(f"r/{s}: first post {utc_day(who[0][0])}, 100th poster {utc_day(head[-1][0])}",
             f"first 100: {small(k_parent) if parent else '-'} from r/{parent}, {small(k_any)} from anywhere; "
             f"later: {k_rest} of {len(rest):,} = {k_rest / len(rest):.0%}")
        sources = Counter(x for t0, a in head for x, t1 in born[a].items() if x != s and t1 < t0)
        lineage[s] = {"first_post": utc_day(who[0][0]).isoformat(), "hundredth_poster": utc_day(head[-1][0]).isoformat(),
                      # Older communities that 20 or more of the first 100 posters had already posted in.
                      "of_first_100_from": {x: k for x, k in sources.most_common() if k >= 20},
                      "of_first_100_from_anywhere": k_any if k_any >= 20 else None, "posters": len(who),
                      "later_share_from_anywhere": round(k_rest / len(rest), 3)}
        if len(lineage[s]["of_first_100_from"]) > 1:
            show("  all sources of 20 or more", lineage[s]["of_first_100_from"])
    lineage["replika"] = {"first_post": utc_day(arrivals["replika"][0][0]).isoformat(), "posters": len(arrivals["replika"])}
    for n in (50, 200):
        show(f"  the same for the first {n}", ", ".join(
            f"{s} {came_from(arrivals[s][:n], s, p) / n:.0%}" for s, p in (
                ("SoulmateAI", "replika"), ("Paradot", "replika"), ("NomiAI", "replika"), ("KindroidAI", "replika"),
                ("CharacterAIrunaways", "CharacterAI"), ("CharacterAI", "replika"))))

    def posters(s, a, b):
        return {named[p] for p in named if posts[p][0] == s and a <= day[p] <= b}

    def turned_up(people, s, dest, a, b):
        """Share whose first post in dest (or in any other counted community) falls from a to b."""
        lo, hi = ts(a), ts(b + timedelta(1))
        k = sum(any(lo <= t1 < hi for x, t1 in born[p].items() if x != s and (dest is None or x == dest)) for p in people)
        return f"{k} of {len(people):,} = {k / len(people):.0%}" if k >= 20 else f"fewer than 20 of {len(people):,}"

    a, b, end23 = d(2023, 8, 1), d(2023, 9, 30), d(2023, 12, 31)
    last = posters("SoulmateAI", a, b)
    show("r/SoulmateAI posters of Aug-Sep 2023 first posting in r/KindroidAI by Dec 31", turned_up(last, "SoulmateAI", "KindroidAI", a, end23))
    for s in ("replika", "Paradot", "NomiAI"):
        show(f"  the same for r/{s} posters of those weeks", turned_up(posters(s, a, b), s, "KindroidAI", a, end23))
    earlier = posters("SoulmateAI", d(2023, 5, 1), d(2023, 6, 30))
    show("  and for r/SoulmateAI posters of May-Jun 2023, by Sep 30", turned_up(earlier, "SoulmateAI", "KindroidAI", d(2023, 5, 1), d(2023, 9, 30)))
    k = sum(born[p].get("replika", 9e18) < born[p]["SoulmateAI"] for p in last)
    show("  of the Aug-Sep posters, had posted in r/replika before r/SoulmateAI", f"{k} of {len(last)} = {k / len(last):.0%}")
    chain = sum(1 for v in born.values() if all(x in v for x in ("replika", "SoulmateAI", "KindroidAI"))
                and v["replika"] < v["SoulmateAI"] < v["KindroidAI"])
    show("posted in r/replika, then r/SoulmateAI, then r/KindroidAI", chain)

    wk0 = d(2025, 7, 1)
    by_week = defaultdict(set)
    for p in named:
        if posts[p][0] == "MyBoyfriendIsAI" and wk0 <= day[p] < d(2025, 11, 4):
            by_week[(day[p] - wk0).days // 7].add(named[p])
    show("people posting in r/MyBoyfriendIsAI by week from Jul 1, 2025", ", ".join(
        f"{wk0 + timedelta(7 * w):%b %-d}: {len(v)}" for w, v in sorted(by_week.items())))
    for lab, a, b in (("Jun-Jul 2025", d(2025, 6, 1), d(2025, 7, 31)), ("Sep-Oct 2025", d(2025, 9, 1), d(2025, 10, 31))):
        show(f"r/MyBoyfriendIsAI posters of {lab} first posting elsewhere within 90 more days",
             turned_up(posters("MyBoyfriendIsAI", a, b), "MyBoyfriendIsAI", None, a, b + timedelta(90)))
    jan = set().union(*(posters(s, d(2026, 1, 1), d(2026, 1, 28)) for s in RELATIONSHIP))
    k = sum("ChatGPTcomplaints" in born[p] for p in jan)
    show("relationship-community posters of Jan 1-28, 2026 who ever posted in r/ChatGPTcomplaints", f"{k} of {len(jan)} = {k / len(jan):.0%}")

    one = sum(len(v) == 1 for v in born.values())
    show("accounts that posted in only one counted community", f"{one:,} of {len(born):,} = {one / len(born):.1%}")
    not_cai = [p for p, v in born.items() if set(v) != {"CharacterAI"}]
    one_nc = sum(len(born[p]) == 1 for p in not_cai)
    show("  leaving out accounts seen only in r/CharacterAI", f"{one_nc:,} of {len(not_cai):,} = {one_nc / len(not_cai):.1%}")
    show("accounts with three or more counted communities", f"{sum(len(v) >= 3 for v in born.values()):,}")
    once = sum(n_posts[p] == 1 for p in born)
    show("accounts with exactly one counted post", f"{once:,} of {len(born):,} = {once / len(born):.0%}; "
         f"leaving out r/CharacterAI-only accounts {sum(n_posts[p] == 1 for p in not_cai) / len(not_cai):.0%}")

    print("\n== The names keep changing (outside r/CharacterAI)")
    monthly = defaultdict(Counter)
    for p in posts:
        monthly[f"{day[p]:%Y-%m}"][posts[p][0]] += 1
    for m in ("2023-01", "2026-11"):
        c = Counter({s: n for s, n in monthly[m].items() if s != "CharacterAI"})
        top, n_top = c.most_common(1)[0]
        show(f"{m}: communities with 30+ posts; largest; r/replika",
             f"{sum(n >= 30 for n in c.values())}; r/{top} {n_top / sum(c.values()):.0%}; "
             f"{c['replika']:,} of {sum(c.values()):,} = {c['replika'] / sum(c.values()):.0%}")
    for y in (2023, 2024, 2025, 2026):
        ms = [m for m in monthly if m.startswith(str(y)) and m <= "2026-11"]
        n = sum(k for m in ms for s, k in monthly[m].items() if s != "CharacterAI")
        who = {named[p] for p in named if day[p].year == y and day[p] <= d(2026, 11, 30) and posts[p][0] != "CharacterAI"}
        new = sum(min(born[p].values()) >= ts(d(y, 1, 1)) for p in who)
        show(f"{y}{' (Jan-Nov)' if y == 2026 else ''}: posts; people; of them with no counted post before that year",
             f"{n:,}; {len(who):,}; {new / len(who):.0%}")
    faded = []
    for s in subs:
        series = {m: c[s] for m, c in monthly.items() if c[s]}
        if not series:
            continue
        peak = max(series, key=series.get)
        if series[peak] >= 300 and peak < "2026-01":
            faded.append((s, peak, series[peak], monthly["2026-11"][s]))
    for s, peak, n, now in sorted(faded, key=lambda r: r[1]):
        show(f"  r/{s}: busiest month {peak}", f"{n:,} posts; Nov 2026 {now:,} = {now / n:.0%}")
    show("communities busiest before 2026 (300+ posts) now under a fifth of that month",
         f"{sum(now / n < .2 for _, _, n, now in faded)} of {len(faded)}")
    c = Counter({s: n for s, n in monthly["2026-11"].items() if s != "CharacterAI" and n >= 30})
    since = sum(utc_day(arrivals[s][0][0]) >= d(2023, 2, 1) for s in c)
    show("  of the Nov 2026 communities with 30+ posts, first post Feb 2023 or later", f"{since} of {len(c)}")
    show("  r/replika posts a day, Nov 2026", f"{monthly['2026-11']['replika'] / 30:.1f}")
    cai = sum(1 for p in posts.values() if p[0] == "CharacterAI")
    show("r/CharacterAI share of all counted posts since 2022", f"{cai:,} of {len(posts):,} = {cai / len(posts):.0%}")
    for lab, a, b in (("Jan 29-Feb 28, 2026", d(2026, 1, 29), d(2026, 2, 28)),):
        for name, keep in (("r/ChatGPTcomplaints", "ChatGPTcomplaints".__eq__), ("every community", everyone)):
            who = {(named[p], posts[p][0]) for p in tags["rupture"] if p in named and a <= day[p] <= b and keep(posts[p][0])}
            people = {x for x, _ in who}
            lo = ts(a)
            old = sum(any(t1 < lo for t1 in born[x].values()) for x in people)
            other = sum(any(t1 < lo and s != "ChatGPTcomplaints" for s, t1 in born[x].items()) for x in people)
            show(f"people with a loss post in {name}, {lab}",
                 f"{len(people):,}; posted in any counted community before Jan 29: {old} = {old / len(people):.0%}; "
                 f"in one other than r/ChatGPTcomplaints: {other} = {other / len(people):.0%}")
    cgc = arrivals["ChatGPTcomplaints"]
    k = came_from(cgc, "ChatGPTcomplaints")
    show("r/ChatGPTcomplaints posters with an earlier post in another counted community", f"{k:,} of {len(cgc):,} = {k / len(cgc):.0%}")

    print("\n== The communities for quitting")
    # Word counts in the two communities' own posts. Plain patterns, checked by
    # reading samples: of 45 titles matched by DAYS, 44 were a count of days
    # without the app; of 25 uses of "clean", 24 meant not using it; of 30
    # "hours a day", 27 were hours of use (the rest were limits people set).
    quit_posts = [(pid, author, created, f"{title} {body}", title) for pid, author, created, title, body in con.execute(
        f"SELECT p.id, p.author, p.created_utc, p.title, coalesce(p.selftext, '') FROM posts p "
        f"WHERE {where} AND p.subreddit IN (?, ?)", (*args, *sorted(QUIT)))]
    nq = len(quit_posts)

    def autumn(year, keep):
        return {named[p] for p in named if d(year, 9, 1) <= day[p] <= d(year, 11, 30) and keep(posts[p][0])}

    for year in (2024, 2025, 2026):
        show(f"people posting, Sep-Nov {year}: quitting communities; r/CharacterAI",
             f"{len(autumn(year, QUIT.__contains__)):,}; {len(autumn(year, 'CharacterAI'.__eq__)):,}")
    ranked = sorted(((len(autumn(2026, s.__eq__)), s) for s in subs if s not in QUIT), reverse=True)
    show("  the largest single communities by people, Sep-Nov 2026", ", ".join(f"{s} {k:,}" for k, s in ranked[:5]))
    q_first = {a: min(t0 for s, t0 in v.items() if s in QUIT) for a, v in born.items() if QUIT & v.keys()}
    from_cai = sum(v.get("CharacterAI", 9e18) < q_first[a] for a, v in born.items() if a in q_first)
    show("accounts in the quitting communities that had posted in r/CharacterAI first",
         f"{from_cai:,} of {len(q_first):,} = {from_cai / len(q_first):.0%}")
    ever_cai = sum("CharacterAI" in v for a, v in born.items() if a in q_first)
    show("  that posted in r/CharacterAI at any time", f"{ever_cai:,} of {len(q_first):,} = {ever_cai / len(q_first):.0%}")
    per = Counter(a for _, a, *_ in quit_posts if a in q_first)
    show("  that posted there exactly once", f"{sum(k == 1 for k in per.values()):,} of {len(per):,} = {sum(k == 1 for k in per.values()) / len(per):.0%}")
    fresh = []
    for month in range(1, 12):
        here = {named[p] for p in named if posts[p][0] in QUIT and day[p].year == 2026 and day[p].month == month}
        fresh.append(sum(utc_day(q_first[a]) >= d(2026, month, 1) for a in here) / len(here))
    show("  share of a month's posters there for the first time, Jan-Nov 2026", f"{min(fresh):.0%} to {max(fresh):.0%}")
    q_month = Counter(f"{day[p]:%Y-%m}" for p in posts if posts[p][0] in QUIT and day[p] <= d(2026, 11, 30))
    busiest = max(q_month, key=q_month.get)
    show("  busiest month for posts in the two communities", f"{busiest}, {q_month[busiest]} posts")

    # "characters" leaves out the app's own name ("Character AI"), and "story"
    # leaves out "my story" and "long story short". Of 30 matches read, 29 were
    # about fiction or roleplay with a chatbot. ROMANCE is wide on purpose: of
    # 30 matches read, about half were romance with a chatbot and five were
    # about a real partner, so the page gives it as words, not as a finding.
    FICTION = (r"role ?-?play|\brp\b|\brping\b|\brps\b|\bplots?\b|storyline|\blore\b|scenarios?|\bocs?\b|\bfandoms?\b"
               r"|fictional|fan ?fic|comfort character|self ?insert|\bcharacters?\b(?![ .]?a\.?i\b)"
               r"|(?<!my )(?<!long )(?<!whole )(?<!full )\bstor(y|ies)\b(?! short| time)")
    ROMANCE = (r"in love|fell for|romantic|romance|\bdating\b|(boy|girl)friend|\bhusband|\bwife\b|\bpartner|\bcrush\b|\bflirt"
               r"|relationship with (the|a|an|my|this|that|it|ai|him|her|them|c)")
    words = {
        "a relapse": r"relaps", "urges or cravings": r"\burges?\b|crav(e|ing)", "clean": r"\bclean\b",
        "deleting the app or account": r"delet(e|ed|ing) (the |my |c\.?ai|character|it\b|all|every)|uninstall",
        "cold turkey": r"cold turkey", "withdrawal": r"withdraw",
        "roleplay, stories or characters": FICTION,
        "roleplay by name": r"role ?-?play|\brp\b|\brping\b|\brps\b",
        "being in love, or an AI partner": r"in love with|fell in love|ai (boy|girl)friend|ai (wife|husband|partner)|my (boy|girl)friend",
        "romance or dating words": ROMANCE,
        "school": r"\bschool|\bclass(es)?\b|homework|grades?\b|exams?\b|\bcollege|\buni(versity)?\b|studying",
        "a job": r"\bjob\b|\bat work\b|my work\b|career|coworker|boss\b",
        "Character.AI": r"\bc\.?ai\b|character[ .]?ai\b|\bcai\b",
    }
    for name, pattern in words.items():
        k = sum(bool(re.search(pattern, text, re.I)) for *_, text, _ in quit_posts)
        show(f"quitting posts mentioning {name}", f"{k:,} of {nq:,} = {k / nq:.1%}")
    both = sum(bool(re.search(ROMANCE, text, re.I)) and bool(re.search(FICTION, text, re.I)) for *_, text, _ in quit_posts)
    rom = sum(bool(re.search(ROMANCE, text, re.I)) for *_, text, _ in quit_posts)
    show("  of the posts with romance or dating words, also roleplay, stories or characters", f"{both} of {rom} = {both / rom:.0%}")
    half = lambda t0: (utc_day(t0).year, 1 if utc_day(t0).month <= 6 else 2)  # noqa: E731
    for name, pattern in (("Character.AI", words["Character.AI"]), ("ChatGPT", r"chat ?gpt|\bgpt\b|openai"), ("Janitor AI", r"janitor|\bj\.?ai\b")):
        for h in ((2024, 2), (2025, 1), (2026, 2)) if name == "Character.AI" else ((2024, 2), (2026, 2)):
            texts = [text for _, _, created, text, _ in quit_posts if half(created) == h]
            k = sum(bool(re.search(pattern, text, re.I)) for text in texts)
            show(f"  naming {name}, {'first' if h[1] == 1 else 'second'} half of {h[0]}", f"{k} of {len(texts):,} = {k / len(texts):.1%}")
    hours = [int(m.group(2) or m.group(1)) for *_, text, _ in quit_posts
             for m in [re.search(r"\b(\d{1,2})(?:\s*(?:-|to|or)\s*(\d{1,2}))?\+?\s*(?:hours?|hrs?)\s*(?:a|per|each|every)\s*day", text, re.I)] if m]
    hours = [h for h in hours if 1 <= h <= 24]
    show("posts giving a number of hours a day; of them 8 or more", f"{len(hours)}; {sum(h >= 8 for h in hours)} = {sum(h >= 8 for h in hours) / len(hours):.0%}")

    DAYS = re.compile(
        r"^\W*day\s*#?(\d{1,4})\b|\bday\s*#?(\d{1,4})\s*(?:of|clean|free|sober|without|no\b|update|!|:|-|$)"
        r"|\b(\d{1,4})\s*days?\s*(?:clean|free|sober|without|in\b|off|strong|down|no\b|and counting|since|streak)"
        r"|\b(\d{1,3})\s*weeks?\s*(?:clean|free|sober|without|in\b|off|strong|no\b|since)"
        r"|\b(\d{1,2})\s*months?\s*(?:clean|free|sober|without|in\b|off|strong|no\b|since)"
        r"|\b(one|a|two|three)\s+(week|month)s?\s*(?:clean|free|sober|without|in\b|off)", re.I)
    as_number = {"one": 1, "a": 1, "two": 2, "three": 3}
    furthest, counted_posts = defaultdict(int), 0
    for _, author, _, _, title in quit_posts:
        m = DAYS.search(title)
        if not m:
            continue
        g = m.groups()
        n_days = (int(g[0] or g[1]) if g[0] or g[1] else int(g[2]) if g[2] else int(g[3]) * 7 if g[3]
                  else int(g[4]) * 30 if g[4] else as_number[g[5].lower()] * (7 if g[6].lower() == "week" else 30))
        if 0 < n_days <= 1500:
            counted_posts += 1
            if author in q_first:
                furthest[author] = max(furthest[author], n_days)
    bins = [(1, 3), (4, 7), (8, 14), (15, 30), (31, 90), (91, None)]
    in_bin = [sum(lo <= v and (hi is None or v <= hi) for v in furthest.values()) for lo, hi in bins]
    assert min(in_bin) >= 20, "a day-count group is under 20 people: widen the groups before publishing"
    show("posts with a day count in the title; people who posted one", f"{counted_posts:,}; {len(furthest):,}")
    for (lo, hi), k in zip(bins, in_bin):
        show(f"  furthest count posted: day {lo}{f' to {hi}' if hi else ' or later'}", f"{k} = {k / len(furthest):.0%}")
    week = sum(in_bin[:2])
    show("  furthest count within the first week", f"{week} of {len(furthest)} = {week / len(furthest):.0%}")
    quitting = {"day_counts": {"posts": counted_posts, "people": len(furthest),
                               "bins": [{"from": lo, "to": hi, "people": k} for (lo, hi), k in zip(bins, in_bin)]}}
    show("  share of everyone who has posted in the two communities", f"{len(furthest):,} of {len(q_first):,} = {len(furthest) / len(q_first):.0%}")
    unnamed = sum(1 for _, author, _, _, title in quit_posts if author not in q_first and DAYS.search(title))
    show("  day-count titles with no account name left", f"{unnamed}")
    by_year = defaultdict(lambda: [0, set()])
    for _, author, created, _, title in quit_posts:
        if DAYS.search(title):
            by_year[utc_day(created).year][0] += 1
            if author in q_first:
                by_year[utc_day(created).year][1].add(author)
    for year in sorted(by_year):
        show(f"  day-count titles in {year}; people", f"{by_year[year][0]}; {len(by_year[year][1])}")
    # The commonest shapes of a day-count title, with the number taken out.
    # Shapes only, and only those used by 20 or more people.
    shape = defaultdict(set)
    for _, author, _, _, title in quit_posts:
        if author in q_first and DAYS.search(title):
            s = re.sub(r"\d+", "N", title.lower())
            s = re.sub(r"[^a-z N]+", " ", s)
            shape[" ".join(s.split())].add(author)
    for s, who in sorted(shape.items(), key=lambda kv: -len(kv[1])):
        if len(who) >= 20:
            show(f"  title shape '{s}'", f"{len(who)} people")
    for year in (2024, 2026):
        k = sum(posts[p][0] in QUIT and d(year, 9, 1) <= day[p] <= d(year, 11, 30) for p in posts)
        show(f"posts in the two communities, Sep-Nov {year}", f"{k:,}")
    for year in (2024, 2025, 2026):
        for q in range(4):
            lo = d(year, 3 * q + 1, 1)
            hi = d(year + (q == 3), (3 * q + 4 - 1) % 12 + 1, 1) - timedelta(1)
            if hi > d(2026, 11, 30):
                continue
            who = {named[p] for p in named if posts[p][0] in QUIT and lo <= day[p] <= hi}
            n_posts = sum(posts[p][0] in QUIT and lo <= day[p] <= hi for p in posts)
            show(f"  people posting; posts, {year} Q{q + 1}", f"{len(who):,}; {n_posts:,}")
    for year in (2023, 2024, 2025, 2026):
        hi = d(year, 12, 31) if year < 2026 else d(2026, 11, 30)
        a = sum(posts[p][0] != "CharacterAI" and d(year, 1, 1) <= day[p] <= hi for p in posts)
        b = sum(posts[p][0] not in ("CharacterAI", "ChatGPTcomplaints") and d(year, 1, 1) <= day[p] <= hi for p in posts)
        show(f"posts outside r/CharacterAI, {year}; also without r/ChatGPTcomplaints", f"{a:,}; {b:,}")
    elsewhere = lambda s: s not in QUIT and s != "CharacterAI"  # noqa: E731
    show("addiction words outside r/CharacterAI and the quitting communities, 2024", per_k(rate("addiction", d(2024, 1, 1), d(2024, 12, 31), elsewhere)))
    show("  the same, Jul 2025 to Nov 2026", per_k(rate("addiction", d(2025, 7, 1), d(2026, 11, 30), elsewhere)))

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
        LINEAGE.write_text(json.dumps(lineage, indent=2) + "\n")
        QUITTING.write_text(json.dumps(quitting, indent=2) + "\n")
        print(f"\nWrote {OUT}, {LINEAGE} and {QUITTING}")


if __name__ == "__main__":
    main()
