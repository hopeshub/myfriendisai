# My Friend Is AI — Methodology

*A standalone, self-contained statement of what this project measures, how it
measures it, and what it cannot measure. Written to be read on its own: it
assumes no access to the live site, the repository, or any other document.*

**Project:** My Friend Is AI — <https://myfriendisai.com>
**Code and validation records:** <https://github.com/hopeshub/myfriendisai>
**Document version:** 1.3 · 2026-12-21 (who read the samples, corrected; recall re-audit added)
**Instrument version:** keyword set v8 (92 keywords, locked)

---

## 1. What this is

My Friend Is AI is a daily-updating public record of how a curated set of
AI-companion communities on Reddit *talk* over time. It matches validated
keyword patterns against posts and charts how six recurring themes — romance,
sex/ERP, consciousness, therapy, addiction, and rupture — rise and fall,
normalized per 1,000 posts.

It is a **precision-first discourse tracker**. The whole design follows from
that phrase: it would rather miss many real posts than count false ones.

This is an independent, one-person research project. It is not academic,
institutional, or peer-reviewed work.

### 1.1 The question it answers

> When people in these curated communities talk publicly, how often does each
> theme's explicit vocabulary appear, and how does that change over time?

### 1.2 The questions it refuses to answer

The site does **not** measure the phenomenon of AI companionship. It cannot say:

- how many people use AI companions;
- how many people are in relationships with an AI;
- how many people are addicted, helped, harmed, grieving, or in love;
- what Reddit as a whole thinks, much less the general population.

An earlier framing of this project — "Reddit engagement is a meaningful proxy
for AI companionship proliferating" — was retired in May 2026 as overclaiming.
The community-size and engagement surfaces on the site are kept as *secondary
context*, not as a measure of the phenomenon.

The honest frame: **an observatory for the parts of AI companionship that
become visible in public language.**

### 1.3 What it is good at

The strongest signals are event-shaped. When a platform changes underneath its
users, the language changes quickly and visibly:

- major platform events (the 2023 Replika ERP removal);
- grief and rupture around model retirements and product changes (OpenAI
  retiring GPT-4o in 2026);
- the growth of recovery and quitting language;
- shifts in how people talk about AI as romantic, sexual, therapeutic,
  addictive, or possibly conscious;
- broad direction over time *within* a theme.

It is correspondingly weak at estimating ordinary background prevalence, and at
seeing the quiet centre of AI companionship — the person living contentedly
with an AI partner who writes "she made me laugh today" in language
indistinguishable from ordinary human-relationship talk.

---

## 2. The corpus: which communities, and why

**44 subreddits are configured; 42 are actively collected.** The list lives in
`config/communities.yaml` in the repository.

### 2.1 Why a curated list at all

The project began with the broader ambition of tracking AI companionship across
large general-AI subreddits. That did not work, for one reason: **context**.

In a large general subreddit, "my girlfriend," "my boyfriend," "in love with,"
and "relationship with" are usually about ordinary human relationships that
merely mention AI. No keyword can reliably separate "my boyfriend uses ChatGPT"
from "my boyfriend *is* an AI."

In r/replika or r/MyBoyfriendIsAI, the same words almost always mean what they
appear to mean, because that is what the community is about. **The subreddit
does the disambiguating the keyword cannot.**

Curation is therefore not a side detail — it is the method. The keywords are
the lens; the community list keeps the lens pointed where words mean what they
appear to mean.

### 2.2 Tiers

| Tier | Description | Count | In theme measurement? |
|---|---|---|---|
| **T0** — General AI | Communities where companionship discourse surfaces but is not the charter (r/ChatGPT, r/OpenAI, r/singularity, r/ClaudeAI, r/claudexplorers) | 5 | **No** — context only |
| **T1** — Primary Companionship | AI companionship is the central topic (r/replika, r/CharacterAI, r/MyBoyfriendIsAI, r/BeyondThePromptAI, r/MyGirlfriendIsAI, r/AIRelationships, r/AICompanions, r/SoulmateAI, r/ChatGPTcomplaints, r/aipartners, r/ReplikaLovers, r/ILoveMyReplika, r/MyBoyfriendIsAI_Open, r/MySentientAI, and r/therapyGPT, a context-only exclusion listed below) | 15 | Yes, except 1 |
| **T2** — Platform-Specific | Communities for specific AI-companion products (r/KindroidAI, r/NomiAI, r/ChaiApp, r/Paradot, r/NectarAI, r/HeavenGF, and three explicitness-scope exclusions listed below) | 9 | Yes, except 3 |
| **T3** — Recovery & Dependency | Quitting and peer support (r/Character_AI_Recovery, r/ChatbotAddiction, r/AI_Addiction, r/CharacterAIrunaways) | 4 | Yes |
| **T4** — Ambient / Discourse Climate | Anti-AI and pro-AI cultural-expression communities, added 2026-05-20 and 2026-11-20 (r/antiAI, r/FuckAI, r/ArtistHate, r/AIDangers, r/BetterOffline, r/trueantiAI, r/Ai_art_is_not_art, r/cogsuckers, r/DefendingAIArt, r/ProAI, r/aiwars) | 11 | **No** — context only |

One name on the list looks out of place and is deliberate: **r/ChatGPTcomplaints**
is tracked as a companion community because of what its members write, not what
it is called. It was the organizing hub for the #Keep4o protests when OpenAI
retired GPT-4o, and some of its posts read as rupture-grief for a model
people had built a relationship with.

### 2.3 Exclusions from theme measurement

Only T1–T3 communities enter the keyword pipeline. On top of that tier gate,
individual communities can carry an `exclude_from_keywords` flag; flagged
communities remain in the corpus and in the community explorer but are dropped
from keyword tagging, from every theme line, and from the per-1,000 denominator.

**Never tracked at all:** r/JanitorAI_Official and r/SillyTavernAI — bot-card
listing text matched companion vocabulary at high volume without being
companionship discourse.

**Excluded from keyword tracking, 2026-05-18** (three T2 communities):

| Community | What it actually is | Why excluded |
|---|---|---|
| r/AIGirlfriend | ~91% affiliate-spam image posts | Matches were marketing copy, not discourse |
| r/SpicyChatAI | Bot-card marketplace and product support | Matches were listing text — the JanitorAI failure mode |
| r/ChatGPTNSFW | Erotica-writing / jailbreak-craft community | Real signal but off-construct: no persistent companion or relationship |

The governing principle is explicit: **the inclusion gate is companionship, not
explicitness.** Sex/ERP is one of the six headline themes, several `over_18`
communities are tracked and collected normally, and the 2023 Replika ERP
removal is a flagship event the site is built to show. A community that is both
explicit *and* companionship-centred is in; one that is explicit but not
companionship-centred is out — for the same reason a non-AI community would be.

**Excluded from keyword tracking, 2026-05-20:** all T4 communities (nine then,
eleven since 2026-11-20), plus a hard `tier in (1,2,3)` gate in the loader as
defence in depth. T4 is a secondary cultural-context view only.

**Excluded from keyword tracking, 2026-11-20:** r/therapyGPT (T1), where people
use general models (ChatGPT, Gemini, Claude) as a confidant or therapist. It
clears the companionship gate (44% on a 100-post open coding), and the therapy
keywords are accurate there (91% precision on a 100-post sample). The reason is
weight, not noise: its therapy rate is about 70 times the other communities',
so from under 2% of the denominator it would supply about 40% of all therapy
tags since its founding in April 2025, and the therapy line would largely track
one community's posting volume. It is collected, shown in the community
explorer, and kept out of the theme lines, the denominator and comment
collection, like the three explicitness-scope exclusions above.

### 2.4 The T4 selection rule

A subreddit belongs in the Ambient tier only if **both** stages pass:

1. **Charter test** — the sub's charter is to advocate *for* or *against* AI as
   a cultural project. A stranger reading its public description and top 50 post
   titles can identify its side. Technical-research communities (alignment, ML
   engineering) fail here even if their members are AI-skeptical in effect.
2. **Expression-not-infrastructure test** — the sub functions as a space for
   cultural *expression* (individuals venting, grieving, arguing, advocating)
   rather than as movement-coordination *infrastructure* (officer roles, treaty
   or ballot organizing, recruitment for an advocacy organization, named-figure
   intellectual lineage operating as community identity).

The test applies to the community, not its members. Stage 2 removes candidates
symmetrically on both sides — an advocacy-organization volunteer hub on the
anti-AI side and accelerationist movement communities on the pro-AI side.

**T4 is not a measurement of mainstream AI sentiment.** It shows that this
cluster of cultural-expression communities exists, how each is sized, and how
each is moving. Read engagement, not a population estimate.

Two anti-AI communities were added under the same gate on 2026-11-20:
r/Ai_art_is_not_art (an anti-AI-art community about seven times the size of
r/ArtistHate) and r/cogsuckers, whose target is AI companionship itself, framed
as pathology — the companionship counter-public, following the same events as
the companion communities from outside. The same re-scan rejected
r/LatentSpaceClub and r/Pro_Ai_Art at stage 1 and admitted nothing on the
pro-AI side.

The pro-AI/anti-AI asymmetry in the tier (8 anti, 2 pro, 1 arena) is honest
rather than artifactual: Reddit has more anti-AI advocacy *expression* than
pro-AI, because pro-AI energy mostly lives in product communities and in
AI-art practice communities, whose charter is the product or the practice, not
advocacy. Counting those as T4 would have failed the charter
test.

### 2.5 Communities that cannot be reached

Some relevant communities are **private or invite-only** and return HTTP 403 to
any unauthenticated request — r/AISoulmates, r/4oforever, r/AIBoyfriends. They
are monitored but not tracked. This is an accepted, documented gap.

Being flagged `over_18` is *not* a barrier: NSFW-flagged communities are served
normally and several are tracked. Individual NSFW posts within an accessible
community may be filtered from listings, causing slight undercounting;
acceptable for trend analysis.

Adjacent non-AI communities (r/relationship_advice, r/depression, and similar)
were tested and removed — keyword overlap with ordinary human-relationship
language made them too noisy.

### 2.6 Deactivated communities

Two configured communities are no longer collected: **r/HeavenGF** (banned by
Reddit, ~May 2026; deactivated 2026-05-14) and **r/MySentientAI** (deactivated
2026-08-08 as moribund — 8 posts ever). Their historical posts remain in the
corpus, in both the theme numerators and the denominator. Deactivation stops
collection; it never retroactively removes data.

### 2.7 Corpus extent

The post corpus reaches back to **2017** via archive backfill: the early Replika
years, COVID-era growth, and the ChatGPT precondition era. As of late
2026-10 it holds roughly 4.6 million posts. Per-theme coverage gating (§5) means a theme's
chart line still begins only where its vocabulary becomes measurable.

**Communities added after launch were backfilled, not forward-only.** Each
addition was collected back to its first available post when it was added, and
its whole history keyword-tagged in the same pass — r/NectarAI to 2023-05,
r/MyBoyfriendIsAI_Open to 2025-08, and all nine ambient-tier communities added
in May 2026 across 2022–2025. **Three of the five companion communities added
in May 2026 are the exception.** r/aipartners, r/ReplikaLovers and
r/ILoveMyReplika were first pulled with a 500-post limit, so their earliest
posts are missing. In this record r/aipartners begins on 2025-12-29; it may be
older on Reddit. The archive has been down since 2026-12-17, so they cannot be filled in now. The
likely effect on the theme rates is small, but it has not been measured.

Apart from those three, no community starts at
the date it was added. What backfilling does instead is change the
composition of every earlier month; §6.5 gives the size of that effect.

### 2.8 Which posts count

**A post counts if its text survived to capture.** Reddit and the archives both
keep a post that has been removed or deleted, but they keep it as a title with
`[removed]` or `[deleted]` where the body was. Call that a shell. A shell is not
something this instrument can read: the keywords match title and body, and a
shell has only the first.

Since 2026-09-08 the published population is **measurable posts** — every
collected post that is not a shell. That is the per-1,000 denominator, the
population the theme counts are drawn from, and the volume figure on each
community's page. About 18% of the posts in the measurement scope are shells.

Two facts forced the decision. Shells are not spread evenly across communities:
r/ChaiApp runs 70–85% removed posts in most archive months (over 80% in every
month since May 2026), so counting them
made that community look like a large, quiet room rather than a heavily
moderated one, and put 10,000 unreadable posts a year into the denominator
every other community's rate is divided by. And their share depends on how the
data was collected: Reddit's own listing omitted removed posts entirely, so the
live-collection window of March–May 2026 contains none at all, while
archive-sourced months contain 16–20% (2022–2025) and about 30% in June–August
2026 (§9.1). A denominator that moves with moderation policy and with
collection regime is not measuring discourse.

**An empty body is not a shell.** An image or link post has a title, no body,
and is perfectly visible. Its title is matchable and it stays in the
population — half of all measurable posts are of that kind, which is part of
why §9.3 is the caveat it is.

Shells are still collected and still stored. Nothing is deleted from the
corpus; shells are excluded from published counts.

**Shell share is monitored per community (since November 2026).** The daily
run records each keyword community's shell share over the last 60 days and the
60 before, and raises a warning when a community's share rises 15 points or
more on at least 50 posts in each window. A high level alone is not a warning:
r/ChaiApp sits near 90%. On 2026-11-20 the overall share was 28% (22% in the
window before), with the largest rises in r/MyGirlfriendIsAI (18% → 31%) and
r/KindroidAI (26% → 34%). Excluding shells keeps the rates unbiased only if the
posts moderators hold or remove are no more and no less likely than others to
carry a theme's vocabulary; the monitor shows where that assumption is under
the most strain.

---

## 3. The instrument: keyword matching

### 3.1 Themes and keyword counts

Six themes, 92 validated keywords total, defined in `config/keywords_v8.yaml`
(locked). Regex patterns are matched against post title + body text.

| Theme | Keywords | What it captures |
|---|---|---|
| **romance** | 21 | Romantic framing of a personal relationship with an AI |
| **sexual_erp** | 13 | Sexual content, erotic roleplay, NSFW interaction with an AI |
| **consciousness** | 11 | Claims or beliefs about AI sentience, personhood, inner experience |
| **therapy** | 8 | AI described as therapeutic support or a therapist replacement |
| **addiction** | 17 | Self-reported addiction, compulsive use, attempts to quit |
| **rupture** | 22 | Loss or disruption of an AI companion relationship due to platform change |

### 3.2 Overlap policy

Themes are **not mutually exclusive**. A single post can be counted under
several themes; each theme line counts distinct posts for that theme. The theme
series therefore do not sum to anything meaningful.

### 3.3 No language model in any published number

Every charted figure is a deterministic count of posts containing a validated
keyword. No language model takes part in the counting. One did take part in
choosing the keywords: §4.1 says who read what.

This is a deliberate trade. A language model would classify more flexibly, but
it introduces model drift, hidden judgment calls, version dependency, and
reproducibility problems. A keyword count is checkable — every point on every
line traces back to specific words in specific posts, and the same posts always
produce the same number, so a line moves when the discourse moves and not
because a model was retrained.

The gain forgone was measured, not assumed: an LLM re-check layer over each
keyword match was built and evaluated in May 2026. It raised precision from
roughly 80% to 88% and did nothing at all for the posts the keywords never
matched. It was dropped. The only LLM code in the repository is the drift-check sampler
(§8), which never touches a charted number.

---

## 4. Validation protocol

Every keyword has to earn its place before it is allowed to count.

### 4.1 Procedure

1. Pull 100 random posts from T1–T3 that the candidate keyword matched.
2. Read title + body of each.
3. Classify YES / NO / AMBIGUOUS.
4. Relevance = YES / (YES + NO).

Classification uses the **topical reading** (locked 2026-04-23): a post is YES
if it is thematically about the theme, even without graphic or first-person
detail. Per-theme definitions are recorded in the repository alongside the
scoring sheets.

**Who did the reading.** Claude, a language model made by Anthropic, read and
classified the validation samples, working from those written definitions. The
researcher set the definitions and thresholds and decided every keyword in the
60–79% band. The same is true of the precision re-measurement (§4.4), both
recall audits (§5), the therapy and addiction overlap reading (§11) and the
monthly drift check (§8). The one sample the researcher coded is the 72-post
check described in §4.4. Versions of this document before 1.3, and earlier
versions of the site, described these readings as done by hand or by the
researcher. That was wrong.

### 4.2 Thresholds

| Relevance | Outcome |
|---|---|
| ≥ 80% | **KEEP** |
| 60–79% | **REVIEW** — researcher decides |
| < 60% | **CUT** |
| < 10 hits | **LOW VOLUME** — too few to score well; some are kept, marked "few matches" on the site |

### 4.3 The researcher-accepted band

A keyword scoring 60–79% may be accepted at the researcher's discretion, but
only when *all four* hold:

1. false-positive patterns are well-defined and categorizable;
2. no cross-theme collision above 30%;
3. the keyword adds vocabulary not already covered by the set;
4. false positives are amenable to future disambiguation.

Each such acceptance is logged with its rationale in the keyword's scoring sheet
and tagged inline in the keyword config. Every below-80% keyword carries one of
three documented statuses — *researcher-accepted*, *LOW VOLUME placeholder*, or
*AUDIT-GATE FAIL* — and the statuses are machine-auditable.

Current researcher-accepted keywords: `we broke up` (romance),
`in a relationship with` (romance), `personality changed` (rupture),
`hours a day` (addiction), `neglecting my` (addiction).

### 4.4 Measured precision

Per-theme topical precision, re-measured 2026-05-16 by Claude: every matched
post for therapy and consciousness, and samples of about 240 posts for each of
the other four themes.

As a check on the model, the researcher coded 72 therapy and consciousness
posts without seeing its answers. Three could not be coded. On the other 69 the
two agreed on 56 (81%). The researcher called 87% of them on-theme and the
model 83%, so the model was, if anything, slightly strict. The other four
themes have had no such check.

| Theme | Post precision |
|---|---|
| addiction | ~97% |
| sexual_erp | ~96% |
| consciousness | ~87% |
| romance | ~86% |
| therapy | **~66–68%** |
| rupture | ~77% |

Earlier small-sample (n≈20) screens had run 10–15 points low; those figures are
superseded.

**The therapy figure was previously published as ~80%, and that was wrong.**
The 2026-05-16 census reported therapy twice: ~68% for the keyword set as it
ships, and ~87% for a rebuilt set that cuts the two noisiest keywords and admits
15 census-recovered replacements. The ~87% was a projection of work that has not
shipped — the rebuild is a v9 change, still awaiting sign-off — and the ~80% in
earlier versions of this document was drawn from it. The table above now carries
the measured value for the set that is actually counting: **~66–68%**, confirmed
by three drift cycles (June–August 2026). Four of the eight therapy keywords —
`emotional support`, `therapeutic`, `as a therapist`, `for therapy` — scored
75%, 65%, 60% and 60% at the 2026-05-12 audit and are flagged AUDIT-GATE FAIL in
the keyword config. (That audit was a later, separate re-read; it is not the
original 100-post validation sample, which ran higher for most of these
keywords.) They still count, under the change-control rule in §8.2. When
the rebuild ships, the theme's precision and its volume will both move, and that
will be a versioned change with a changelog entry.

**How firm any one of these numbers is.** Each keyword-level validation figure
underneath the table comes from one read of up to 100 posts by a language
model. Treat any individual figure as roughly ±8 points. Posts the coder
could not decide were dropped from the denominator rather than counted against
the keyword.

**The drift check measures something else, and its numbers differ.** The monthly
drift check (§8) re-samples matches and classifies them again, under written
conventions that have changed over time. It exists to answer "has this keyword's meaning
moved?", so it is read as change across cycles; it is robust to a constant
classifier bias but is not calibrated against the researcher's check above. Its
current per-theme post-level values ship in `theme_health.json` with the rest of
the aggregate exports (audit dated 2026-08-27):

| Theme | Drift post precision | n |
|---|---|---|
| romance | 88.7% | 931 |
| consciousness | 85.9% | 369 |
| rupture | 84.7% | 926 |
| addiction | 84.6% | 741 |
| sexual_erp | 83.2% | 524 |
| therapy | 66.4% | 360 |

Only therapy agrees with the census table. The other five differ in both
directions and by as much as 13 points: addiction and sex/ERP read about 12–13
points *lower* on the drift instrument, rupture about 8 points *higher*, romance
and consciousness within 3. The two instruments have not been reconciled against
each other. Which to use: for "what share of the posts on this line belong to
the theme?", use the census table, whose therapy and consciousness figures were
checked against the researcher's own coding. For "is this
keyword still measuring what it used to?", use the drift series, and read the
movement rather than the level.

Comment-level precision was measured separately across the June and July 2026
drift cycles (n≈4,000 comment classifications): addiction 78–79%, rupture
77–81%, sexual_erp 75–79%, romance 72–75%, consciousness 65–75%, therapy 66–68%.
Comment-derived tags do not enter the published series (§7).

---

## 5. Recall: the chart is a floor, not a ceiling

Precision was bought with recall, and the price was measured.

**Method.** A stratified random sample of 400 posts from T1–T3 (200 random
across all communities, 40 each from five theme-rich communities) was
classified by Claude for all six themes under the topical reading. Recall =
(classified-YES ∩ keyword-tagged) / classified-YES.

**Result (2026-05-13):**

| Theme | Classified YES (n=400) | Keyword-tagged | Recall | Wilson 95% CI |
|---|---|---|---|---|
| addiction | 44 | 14 | **32%** | 20–47% |
| sexual_erp | 19 | 4 | **21%** | 9–43% |
| therapy | 7 | 1 | **14%** | 3–51% |
| romance | 78 | 3 | **4%** | 1–11% |
| rupture | 101 | 3 | **3%** | 1–8% |
| consciousness | 8 | 0 | **0%** | 0–32% |

The confidence intervals are wide because the YES counts are small; treat the
point estimates with that uncertainty.

**Where the missed posts live.** The gap concentrates in four structural
categories:

1. **Image or title-only posts** — the title in a companion community
   establishes the theme for a reader, but the body is empty or removed,
   so there is nothing to match.
2. **Naturalistic everyday language** — "she said something cute today", a
   five-year relationship update. The romance keyword set requires explicit
   phrasing that a typical anecdote never uses.
3. **Community-specific vocabulary** — proper nouns and in-group terms that
   fail the volume pre-screen individually but are substantial in aggregate.
4. **Indirect markers** — "site is down", "it's been 4 hours" imply rupture or
   compulsion via context, not vocabulary.

In r/MyBoyfriendIsAI — a community literally about AI boyfriends — the keyword
set tags roughly 5% of posts as romance where the reading classified ~95%.
That gap *is* the precision-first trade-off, quantified.

**What follows for reading the chart:**

- Every line is a **floor estimate**, not a count. Actual theme-relevant
  discourse is plausibly several times what the chart shows.
- **Shape and timing are honest** — with one qualification, in §9.3: a spike in
  tagged posts reflects a real spike in clearly-worded posts, but the amount of
  matchable text in the corpus has itself risen over the years, which bears on
  long climbs rather than on spikes.
- **Within-theme comparison across time works, except for sex/ERP** — same
  keyword set, same precision standard, applied across years, subject to §9.3.
  Sex/ERP recall fell (below), so its later years read lower than they should.
- **Cross-theme height comparison does not work.** Themes with distinctive
  vocabulary read higher than themes written in ordinary language, whatever the
  truth beneath. This bias runs in one direction and cannot be corrected for.

**Re-run in November 2026, by year.** Claude classified 600 more measurable
posts, 150 from each year from 2023 to 2026, once each, without seeing their
tags or dates:

| Theme | Recall, all years | 2023 | 2024 | 2025 | 2026 |
|---|---|---|---|---|---|
| addiction | 10/27 (37%) | 0/2 | 1/2 | 4/7 | 5/16 |
| sexual_erp | 11/36 (31%) | 9/16 | 2/6 | 0/6 | 0/8 |
| romance | 5/48 (10%) | 2/12 | 0/9 | 2/19 | 1/8 |
| rupture | 6/60 (10%) | 1/19 | 1/10 | 1/9 | 3/22 |
| therapy | 1/22 (5%) | 1/4 | 0/3 | 0/6 | 0/9 |
| consciousness | 1/7 | 0/1 | – | 0/2 | 1/4 |

The floor stands. **Recall for sex/ERP fell**: 9 of 16 in 2023 against 0 of 14
in 2025–26 (Fisher exact p ≈ 0.001). Most of the 2023 posts come from the
Replika crisis and use its vocabulary; later ones sit in other communities and
use other words. So part of that line's long fall is the keyword list. For the
other themes the samples are too small to show a change either way.

---

## 6. Coverage gating and normalization

### 6.1 Per-theme coverage start

Each theme's line renders only from its first reliably-measurable month.

> `coverage_start` = the first calendar month where the post-only count is ≥ 5
> **and** every later completed month is also ≥ 5.

It is recomputed at export time, so the values move as the corpus grows.
Consciousness begins 2025-04; the other five begin across 2022–2023. The
corpus reaches back to 2017, but a theme line does not start where the corpus
does.

The count the gate tests is a count of measurable posts (§2.8). Narrowing the
population on 2026-09-08 left every theme's start month where it was, in both
the full and the "Excluding r/CharacterAI" series.

**Clearing the gate does not make a month precise.** A threshold of five posts
admits months that are still very small. Of the months actually drawn on the
chart, the share whose post-only numerator is under 20 posts (as of 2026-10):
consciousness 33% (78% are under 30), therapy 36% (51% under 30) and addiction 31% — mostly
2023. In the "Excluding r/CharacterAI" series it is therapy 37% and rupture
46%. On a
two-proportion test, only about a quarter of therapy's, and two in five of
consciousness's, month-to-month moves are distinguishable from chance at
p < 0.05.

**So read consciousness and therapy over half a year or more, not month to
month.** A single month's wiggle on either line is usually noise. The public
dataset carries `post_only_count` and `eligible_posts` on every row precisely so
that a reader can compute an interval for any month rather than take the plotted
point at face value.

### 6.2 Normalization

The published figure is a **rate per 1,000 posts**, not a raw count. These
communities have grown enormously since 2017; a raw count would mostly retrace
that growth. The rate sets growth aside and shows how the conversation itself is
shifting.

The denominator is the month's measurable posts (§2.8) across the
theme-measurement scope: T1–T3, minus the flagged exclusions, minus the posts
whose text did not survive to capture. The numerator is counted over that same
population — distinct posts in the month whose own title or body matched a
validated keyword.

**The chart plots the pooled monthly rate:**

> the month's post-only count ÷ the month's measurable posts × 1,000

One count over one denominator. There is no smoothing step, because the monthly
bucket is the smoothing. It is the same number the public dataset publishes as
`rate_per_1k` and the same number the site's own sentences describe, so the
chart, the dataset and the prose are one figure. Charts stop at the last
complete month, and an earlier month with missing days is left out. A day is
missing if no community has a post on it, or if an active community that averages
20 or more posts a day has none. Months are checked this way from November 2026.

**Before 2026-09-08 the chart plotted something else.** The old estimator took
the mean, over the month's days, of a daily rate whose numerator and denominator
were each smoothed with a 7-day trailing window. Three things were wrong with
it, and they were measured before it was replaced.

A mean of daily ratios is not the ratio of the monthly totals; it weights the
quiet days as heavily as the busy ones, and here it ran high. Median gap by
theme 3.6–7.9%, 90th percentile 14–29%, mean signed bias +1.6% to +6.1% — and
the bias drifted by era rather than holding steady (2023 +4.7%, 2024 +7.8%,
2025 +3.2%, 2026 +2.2%), which is the part that matters for a chart read for
direction.

The two smoothing windows were also not aligned, and earlier versions of this
document claimed they were. The denominator's ran over the corpus calendar; the
numerator's ran over the last seven days *that had at least one keyword hit*,
because the export omits zero-hit days entirely. For a theme with a hit almost
every day the two coincided. For a sparse one they did not: consciousness
records a hit on 48% of the days in its charted range, therapy on 55%, so on
those lines the numerator's window could reach back a fortnight while the
denominator's covered a week.

And it turned a hole in collection into a spike. The worst single months were
romance 2024-05 (+79% against the pooled rate), consciousness 2025-12 (+59%)
and rupture 2023-09 (−35%).

Those extreme months are not spread evenly: they land on stretches where
r/CharacterAI — most of the denominator — was missing days in the corpus
(2023-08-23 to 08-31, 2024-02-20 to 02-29, 2024-05-16 to 05-31, 2025-12-01 to
12-10). Those holes were refilled from the archive on 2026-09-08 (21,828
posts), which removes the largest distortions; the estimator change below
removes the mechanism.

The public dataset keeps its `rate_per_1k_charted` column so that nothing
reading the file breaks, but the two columns now carry the same number.
Downloads taken before 2026-09-08 do not; in those, `rate_per_1k` is the column
to analyse.

### 6.3 Volume weighting is deliberate

The denominator is post-volume-weighted, not community-equal. One community —
r/CharacterAI — was 70–90% of total post volume through most of 2023–2025 and
roughly 35–65% in 2026, so it dominates the aggregate.
This is a documented posture, not a bug: the alternative (weighting each
community equally) gives every small community outsized influence and produces a
line that swings on the arrival of a new sub.

Because volume weighting *is* a choice, the site publishes a second series with
r/CharacterAI removed, so the dedicated-community signal can be read separately
from the largest community's platform lifecycle.

That second series starts later, and for a mechanical reason worth knowing:
`coverage_start` (§6.1) tests a raw count, not a rate, so removing the largest
community pushes several themes below the five-post gate for months they clear
in the full series. Therapy begins 2024-07 and addiction 2024-08 without
r/CharacterAI, against 2023-01 for both with it. The earlier years did not
become unmeasurable — the gate simply counts posts.

A leave-one-community-out check (2026-08) records the largest single-community
dependencies: sexual_erp on r/replika (level −50% when removed), addiction on
r/Character_AI_Recovery (−51%), consciousness on r/BeyondThePromptAI (−41%),
romance on r/MyBoyfriendIsAI (−20%). Under alternative reweightings all six
themes fall below 0.9 correlation on at least one scheme — which is precisely
why the line is read direction-only.

### 6.4 Theme concentration

Within the curated set, each theme is concentrated. Top-3 community share per
theme (window through 2026-07): romance 61%, sexual_erp 76%, consciousness 70%,
therapy 66%, addiction 93%, rupture 80%. The sexual_erp line is 59% r/replika
alone. A theme line is often, in practice, a close reading of two or three
communities rather than an even sweep.

### 6.5 The set of communities grew over time

In the early years almost every tracked community was a primary companionship
subreddit. Platform-specific and recovery communities were smaller or did not
exist. Tier share of measurable keyword-scope posts (T1/T2/T3): 2024 = 87.6/11.9/0.5,
2025 = 85.2/13.0/1.8, 2026 (to 2026-10) = 79.4/16.0/4.7.

Because post-launch additions were backfilled rather than added forward-only
(§2.7), a new community does not appear at the date it joined the project — it
appears retroactively, wherever its own history starts. So the effect is not a
step at one date but a change in what every earlier month is made of.

That effect is measurable, and on one theme it is large. The five companion
communities added in May 2026 are romance-dense, and they now supply about 9% of
the per-1,000 denominator. Romance for July 2026 reads **5.27 per 1,000 with
them and 3.55 without** — the added communities are roughly a third of that
month's level. The other five themes move by 10% or less.

So part of a long climb reflects the tracked world widening rather than the
conversation itself. Trust the broad direction of a line more than its exact
path, and expect romance in particular to sit higher than it would have on the
2025 community set.

---

## 7. Comments, and why the published series excludes them

Comment collection and tagging began **2026-03-18**. Comments on eligible posts
are scanned with the same matching logic; a comment-sourced match propagates to
the parent post, tagged with its source.

Two series are therefore exported for every theme:

- **post+comment** (all sources), and
- **post-only** (matches in the post's own title or body).

**The published chart uses post-only.** Comment tagging began part-way through
the record, so the combined series carries a step artifact at 2026-03-18 and is
not longitudinally comparable. Backfilled data predating that date was tagged on
post text only, so the two series converge for older posts by construction.

The public dataset accompanying this document also publishes the post-only
series, for the same reason.

---

## 8. Drift check

A validated keyword is only validated *for now*. Language in these communities
moves fast: "sentient" was once the natural anchor for the consciousness theme
until it spread into roleplay memes and stopped marking genuine belief;
"therapeutic" turned over a few months from a word for real support into an
insult aimed at preachy AI. Every model release and content-policy change sends
a fresh wave of vocabulary through these communities.

So a **monthly per-keyword drift check** draws a new random sample of each
keyword's matches, from the whole record, and classifies them again, tracking *relative* agreement over time. Relative
agreement is the right statistic here because it is robust to a constant
classifier bias — the check answers "has this keyword's meaning moved?", not
"what is its absolute precision today?".

The sampling half is automated and scheduled; the classification and reporting
half is run manually. Results accumulate in a drift history file in the
repository, and a per-theme health export (precision, concentration metrics,
noisy-keyword flags) is regenerated on every collection run for audit.

The classification is done by a language model (Claude). It feeds no charted
number: it flags keywords for the researcher to review.

### 8.1 What the latest recorded cycle found (November 2026)

**How the cycles relate.** The September 2026 cycle was classified but not
recorded. Its raters applied several edge-case rules more strictly than
August's had, and single keywords fell 30–40 points on near-identical samples.
That was a change in the rater, not in the corpus. A blind re-rating of August
and September samples under written conventions reproduced August within a few
points and removed September's drops. Those conventions are now printed in the
header of every sample file, along with the theme's definition. October was
classified under them and recorded.

The October cycle wrote down the edge cases its raters had settled for
themselves (conventions 8–12: outsiders, product senses, declining, repeated
text, usage figures), and from November each sample shows the passage around
the keyword rather than only the opening of a long post. **November therefore
reads lower than October in every theme, and that is the instrument, not the
corpus.** Samples are drawn from each keyword's whole history, so one month of
new posts barely changes them. A blind re-rating of 28 of October's own sample
files put the step at about two points from the new raters and about six from
the added conventions: the same October posts scored 80.7% as recorded, 78.4%
under October's rules with new raters, and 72.7% under November's rules,
against 71.6% for the November cycle on the same keywords. The step falls
mostly on therapy and sex/ERP comments. Read November onward against November.

Ten keywords measure below the 60% cut at post level in November. The last
column is the keyword's first validation read:

| Keyword | Theme | Drift, post-level (n) | At validation |
|---|---|---|---|
| `ai therapy` | therapy | 46% (35) | 73% |
| `not just an ai` | consciousness | 47% (19) | 60% |
| `memory reset` | rupture | 50% (8) | 72% |
| `I was hooked` | addiction | 52% (50) | 81% |
| `goodbye` | rupture | 52% (50) | 88% |
| `as a therapist` | therapy | 54% (50) | 73% |
| `memory wiped` | rupture | 55% (11) | 89% |
| `we broke up` | romance | 56% (32) | 75% |
| `tulpa` | consciousness | 59% (29) | 100% |
| `lobotomies` | rupture | 59% (22) | 100% |

The five newly below the cut differ in kind:
- `as a therapist` mostly moved with the rubric: on October's own posts it went from 82% to 62% under the new conventions. It catches complaints that a model "acts like a therapist", roleplay roles and human therapists.
- `we broke up` was generous in October: re-rated under October's own rules it scores 56%, because most of its misses are breakups with human partners.
- `I was hooked` is mostly first-impression enthusiasm ("I tried it and I was hooked").
- `goodbye` catches users leaving for their own reasons, fiction and real-world grief.
- `tulpa` catches the human, in-head sense, and one author writes a third of its posts.

The five carried over from October are low-volume, and each sample is close to its entire match history, so a handful of judgment calls moves the figure by ten points or more.

Pooled post-level precision in November: addiction 85%, romance 87%,
sexual_erp 79%, consciousness 76%, rupture 74%, therapy 68%. Full findings:
`docs/drift_2026-11_findings.md`; October's are in
`docs/drift_2026-10_findings.md`.

### 8.2 What happens to a keyword that drifts

**A keyword that falls below the cut keeps counting until the next version
bump.** It is not quietly dropped — it is named: in the table above, and on the
site's theme page, where every keyword in a theme is listed with its validation
precision and, since 2026-09-08, marked *drifting* with the figure from its
latest post-level re-check whenever that re-check landed below 60%. Every
keyword in that table carries the mark.

One exception, since November 2026: the mark needs a re-check of at least 15
matches. Below that, a couple of calls swing a figure by ten points or more,
so a keyword in the table above with a smaller n (in brackets) is listed here
and its re-check figure is still published, but the theme page does not mark
it.

This is deliberate. Re-cutting a keyword mid-version would silently restate
every historical month on that line — the same posts would produce a different
number than they did last week, which is the exact property the no-model design
(§3.3) exists to protect. Corrections that move a published line belong to a
version bump with a changelog entry (§12), so that a reader can see what changed
and when. The cost is that a drifted keyword keeps adding noise in the meantime;
the numbers above are how much.

---

## 9. Data sources and collection timeline

| Period | Source | Notes |
|---|---|---|
| 2017 → 2026-03-10 | Public Reddit archives (PullPush, then Arctic Shift) | Historical backfill, inserted March 2026; the pre-2023 years and several repairs followed in May 2026. |
| 2026-03-11 → 03-14 | Reddit public `.json`, daily | Unauthenticated, rate-limited. |
| 2026-03-15 → 05-11 | Reddit public `.json`, daily | r/CharacterAI's live collection was capped at exactly 100 posts a day by Reddit's single-listing limit. The lost volume was repaired from the archive on 2026-05-11/12 — for that community only. |
| 2026-05-12 → 05-26 | Reddit public `.json`, daily | |
| 2026-05-27 → 06-07 | Reddit `.json`, then nothing | Reddit disabled unauthenticated `.json` access globally on 2026-05-30, with no announcement; every endpoint began returning 403. The window was recovered from the archive on 2026-06-09/10. |
| 2026-06-08 → 08-26 | **Arctic Shift archive, daily** ("arctic-first") | 72-hour window per run. |
| from 2026-08-27 | **Arctic Shift archive, daily** | 7-day window per run, so an archive outage shorter than a week heals itself on the next good run. Since 2026-12-21 a run also re-requests any longer gap from the last 90 days (added when the archive stopped ingesting on 2026-12-17). |

**Reddit API access was never granted.** Reddit retired self-serve app creation
in early 2026; an application was filed in June 2026 through the required
support-ticket route and was never acknowledged. The project's judgment as of
2026-08-08 is that the route is closed, and arctic-first is the permanent
collection mode. Earlier versions of this document listed a short Reddit-OAuth
era in the table above; there was none.

Two consequences the reader should know:

1. **Subscriber counts are frozen at their last Reddit snapshot** — 2026-05-28
   for the companion and general-AI tiers, 2026-06-07 for the ambient tier —
   and active-user counts are permanently null. The site labels subscriber
   figures with the date they were taken.
2. The archive path collects comments *continuously by creation window* rather
   than by the one-shot per-post snapshot the Reddit path used. This is strictly
   more complete, so the *post+comment* series runs a touch fuller from late May
   2026 onward. **The published post-only series is unaffected.**

One note for anyone reading the database rather than the exports:
`posts.collected_date` holds the post's *creation* date for archive-sourced
rows, not the date it was fetched. The fetch time is `created_at`.

### 9.1 The two sources disagree about removed posts

Reddit's `new.json` listing omits posts that have been removed. The archive
keeps them, as a title-only record with `[removed]` where the body was. The eras
were therefore not alike: the posts collected live from Reddit — 2026-03-11 to
05-26, plus the mixed days to 06-07 — were missing removed posts altogether and
ran roughly 15–20% short on volume, while every archive-sourced era includes
them as empty shells. That window has since been re-fetched from the archive;
see the end of this section.

Removed shells as a share of posts, by the post's own year: 2020 28%, 2021 25%,
2022 17%, 2023 20%, 2024 16%, 2025 17%, 2026 January–May about 22%, 2026
June–August about 30%.

The June–August 2026 excess was not a change in how these communities moderate.
It was a capture-timing artefact of arctic-first collection: the archive records
a post within hours of creation, often while it is still in a moderator queue
with its body blank, and the collector never returned to update that first
snapshot. Re-fetching a sample showed how much of it was temporary — in
r/KindroidAI 20 of 25 sampled shells now have bodies, in r/replika 13 of 25, in
r/CharacterAI 3 of 25. r/ChaiApp was 0 of 25: those are genuine removals, and
that community has run 70–85% removed posts in every archive month since 2025.

This reaches every theme line, because a shell sits in the per-1,000 denominator
while having almost nothing for a keyword to match. Shells tag at 0.1–2.3 per
1,000 against 2.0–18.8 for text-bearing posts. From June 2026 that pushed every
line down by roughly 12–16% relative to March–May 2026, and about 12% relative
to 2024 and early 2026. On therapy it inverted a direction: the published line
fell 2.7% from March–May to June–August, and rose 16% on a denominator counting
only text-bearing posts.

**This was repaired on 2026-09-08.** A shell-refresh step now re-fetches posts
that were captured as shells once they are 10–35 days old, and a one-time pass
re-checked 74,306 shells back to 2026-03-11: 10,393 had gained a body in the
archive and were updated and re-tagged (r/KindroidAI 696 of 1,366, r/replika 57
of 205, r/CharacterAI 273 of 8,090, r/ChaiApp 95 of 9,916; the rest are genuine
removals). The live-Reddit window of 2026-03-11 → 05-26 was re-fetched from the
archive for the 23 keyword-scope communities other than r/CharacterAI, which
had already been repaired in May — 8,566 posts Reddit's listing had omitted,
most of them removed posts. After the repair the shell share of the
keyword-scope corpus is a flat 20–24% in every month of 2026, where it had
been 14% in the live-Reddit window and 32% in June. The shell shares and the
12–16% depression given above describe the record as it stood before that
repair, under the old population definition.

**And the decision that repair made unavoidable:** shells are no longer counted
at all. Since 2026-09-08 the published population is measurable posts (§2.8) —
a post whose stored body is `[removed]` or `[deleted]` is out of every published
figure, numerator and denominator alike. Repairing the capture-timing artefact
recovers the posts that were only temporarily blank; excluding shells settles
what to do about the ones that are genuinely gone, which no re-fetch can bring
back. The 12–16% depression described just above is the arithmetic of the old
definition, which counted them.

### 9.2 The engagement metrics have their own breaks

These are secondary-context figures, not theme measurement, but they carry two
discontinuities worth naming. **`avg_score_per_post` has no archive equivalent
and is frozen at 2026-05-28** — 2026-06-07 for the ambient tier — exactly as
subscriber counts are. **`avg_comments_per_post` changed definition in June
2026**: it was Reddit's own `num_comments` field, and it is now the mean number
of comments this project actually collected for a post. Those are different
quantities. Read that metric for direction within an era, not as a level across
the whole record. **`unique_contributors_7d` (contributors/week) steps at the
same seam**: comment authors have been counted since 2026-03-12, and from June
2026 comments are collected continuously by creation window rather than once
per post, so more comment authors are seen — r/replika's weekly figure goes
from ~34 in May 2026 to ~120 in June, r/CharacterAI from ~2,550 to ~4,530. Same
rule: within an era only.

### 9.3 How much matchable text exists is not constant

This is the most important caveat in the document after recall, because it is
the one that bears on "shape and timing are honest."

The keywords match title and body text. The share of posts carrying any body
text at all has risen steadily. Both populations are shown, because the
published one narrowed on 2026-09-08 (§2.8) and the other figures in this
section were computed on the wider one:

| Year | Of all collected posts | Of measurable posts |
|---|---|---|
| 2022 | 17% | 20% |
| 2023 | 32% | 39% |
| 2024 | 40% | 48% |
| 2025 | 53% | 63% |
| 2026 | 61% | 76% |

Within r/CharacterAI alone the climb is steeper — 27% in 2023 to 66% in 2026 —
and outside it, gentler: 48% to 55%. Part of this is capture recency: an older
post had more years in which to be deleted before the archive ever saw it. Part
of it is a real change in how these communities post — more text, fewer
screenshots.

Either way, the instrument had more to read in 2026 than in 2022. Whether recall
is constant over time was first tested in November 2026 (§5). It fell for
sex/ERP. For the other five themes the yearly samples are too small to say.

What has been tested is how much the published shapes depend on it. Restricting
the corpus to body-bearing posts — a test run against the wider pre-2026-09-08
denominator — five of the six themes keep the direction they are charted with. Romance is the exception: on that test's all-posts denominator it goes
from 2.10 to 4.08 per 1,000 between 2023 and 2026 (+94%); on body-bearing posts
only, from 4.55 to 5.72 (+26%). Its rise out of the 2024 trough survives; much
of the longer climb since 2023 does not.

So, stated at the strength the evidence supports: **direction is robust for five
of six themes and for event-shaped spikes; multi-year magnitude is weaker
everywhere; and romance's long climb is the weakest claim on the site.**

---

## 10. Provenance labels

Metrics fall into three kinds, by how they were obtained:

- **Direct** — taken straight from the source response (subscribers,
  active users, post fields).
- **Inferred** — approximated from a sample (e.g. unique authors counted from a
  100-post listing).
- **Derived** — calculated from other metrics (comments per post, participation
  rate, per-1k theme rates).

A composite "engagement index" has deliberately **not** been built. A premature
composite looks authoritative and is fragile.

---

## 11. Known limitations, consolidated

1. **It counts language, not people or feelings.** A rising addiction line means
   addiction-related language appears more often. It does not establish that
   more people are addicted, nor how they feel about it.
2. **Every line is a floor.** Measured recall was 0–32% per theme in May 2026 and
   5–37% in November (§5), on samples as small as seven posts for consciousness.
   Magnitude is a clear undercount.
3. **Theme heights are not comparable to each other.** Vocabularies catch
   unevenly, in one direction: blunt, deliberate vocabulary reads higher than
   ordinary language.
4. **Therapy and addiction are one behaviour in two framings, and the
   instrument cannot measure the overlap.** Both track leaning on an AI to get
   through something hard, separated only by the writer's valence. Measured
   co-tagging is only ~1.9% — but Claude's reading of 90 addiction-only posts found
   ~24% carried an unmatched help frame. The overlap is real and large; keyword
   co-occurrence cannot see it. **Do not read the gap between the two lines as a
   help-versus-problem balance.**
5. **The community set grew over time** (§6.5), and it holds still while the
   platforms keep moving. A theme that fades here may have moved rather than
   ended — to a newer app, a Discord, a general-AI subreddit outside this set —
   and the instrument cannot tell those apart.
6. **Private and invite-only communities are unreachable** (§2.5).
7. **The amount of matchable text is not constant over time** (§9.3). Posts
   carrying body text went from 20% of the measurable corpus in 2022 to 76% in
   2026, and recall across that change has been tested only on small samples (§5). Restricted to body-bearing posts, five themes keep their charted
   direction; romance's climb since 2023 largely does not.
8. **Posts whose text did not survive are not counted** (§2.8). A post the
   archive holds only as a title, because it was removed or deleted, is out of
   every published figure. That is the population the instrument can read, but
   it means a heavily moderated community contributes less to the denominator
   than its raw posting suggests, and the counts here are smaller than the
   volume these communities actually posted.
9. **The six themes are a lens, not a census.** There is no "fun",
   "creativity", or "everyday utility" theme — and everyday practical talk (bug
   reports, tips, which app to use) is in fact most of what these communities
   post. The themes were chosen for the parts of life with an AI companion that
   carry weight: intimacy, belief, dependence, and loss.
10. **Post-level NSFW filtering** may cause slight undercounting within
    otherwise-accessible communities.
11. **A few accounts carry more of a theme than you might expect, and five
    platform, moderator or seeding accounts are excluded.** The most prolific 1% of authors account
    for 5–11% of a theme's posts (May 2026 audit) — concentrated, but not
    enough to make a theme one person's diary. Five accounts are excluded from
    every count — numerator and denominator alike — under one rule: platform,
    moderator or promotional template content is not community discourse. The first is
    a platform-operator account posting product announcements into the sex/ERP
    theme (2023 Soulmate patch notes, about 0.8% of the
    theme; excluded May 2026). The second, found in the 2026-09-08 audit, is
    r/NomiAI's community-manager account, whose weekly "collab" thread template
    contains the phrase *"NSFW content is not blanket excluded…"* and so
    matched the keyword `nsfw content`: 85 posts, one template, a fixed weekly
    cadence, 14–25% of the sex/ERP theme-months since late 2025, every one a
    false positive and every one of that account's theme tags. Excluded
    2026-09-08; the sex/ERP line runs lower from late 2025 as a result, which
    is the correction, not a change in the discourse. The third, found by the
    November 2026 drift check, is the r/MyBoyfriendIsAI moderator account that
    posts the sub's recurring threads. Since May 2026 its Weekly Image Thread
    invitation has read *"A portrait, a steamy scene, something funny…"*, which
    matched the keyword `steamy`: 12 template posts, 3–9% of the sex/ERP
    theme-months from May to November 2026, every one a false positive.
    Excluded November 2026. The account's other posts (mostly recurring threads
    and event megathreads) leave with it; a few carried theme tags, so rupture
    moves by at most 1.3% in any month, and therapy by 2.7% in one month (a
    single post, May 2025). The fourth and fifth, excluded at the same time,
    are the two accounts of a templated seeding ring that post into the
    tracked communities (identical "What's something your AI companion…?"
    prompts across accounts, the network behind r/AICompanionZone). None of
    their 20 posts carried a theme tag, so the effect is denominator-only:
    0.1–0.2% on every theme in October and November 2026.
    **One such account is still counted:** it posts a companion company's
    release notes in r/KindroidAI, about 335 posts, six of them tagged. The
    effect on any line is very small, and it is listed for the next keyword
    revision.
12. **Exact duplicates and crossposts are about 8% of the eligible corpus**
    (varying 3–9% by year) and about 2% of tagged posts. They are not
    de-duplicated. This wobbles the denominator slightly; it is not corrected.

---

## 12. Change control

Post-launch methodology is deliberately frozen. Keyword-only changes are
permitted within a version; anything that changes *how* the instrument measures
requires a version bump (v8 → v9) and a public changelog entry. Corrections that
move a published line — such as the 2026-05-18 exclusion of three
off-construct communities, which stepped the sex/ERP line down across 2024–2025
— are disclosed in the site's changelog rather than made quietly.

Two such corrections landed on 2026-09-08 and moved every line: the population
became measurable posts (§2.8) and the charted rate became the pooled monthly
rate (§6.2). The keyword set did not change, so the instrument is still v8; what
changed is which posts are counted and how the month's number is formed. Both
are recorded here, in the public dataset's revision history, and in the site's
changelog.

The instrument has been through several full revisions. Keeping the measurement
honest means keeping it in motion; the monthly drift check exists because a
keyword that reads cleanly in January can be noise by April.

---

## 13. The public aggregate dataset

The derived numbers behind the charts are published as a versioned, downloadable
bundle at <https://myfriendisai.com/dataset/v1/> and committed to the
repository under `web/public/dataset/v1/`:

- `monthly_theme_counts.csv` / `.json` — per theme per month: the published
  post-only keyword count, the eligible-post denominator, and the rate per
  1,000;
- `monthly_community_volumes.csv` / `.json` — per tracked community per month:
  post volume, with tier;
- `README.md` — full column-by-column schema with provenance labels;
- `manifest.json` — version, generation timestamp, row counts, SHA-256 hashes;
- `index.html` — a directory listing, so the bundle URL opens in a browser;
- a copy of this document.

The bundle contains **derived numbers only**: no post text, no titles, no
usernames, no post IDs, no raw Reddit content. It is regenerated by the daily
pipeline.

One series the site publishes is **not** in v1: the "Excluding r/CharacterAI"
view (§6.3). The bundle carries the full-scope series only.

The full post database is too large to host in the repository. It is available
on request.

---

## 14. License and citation

The aggregate data exports are licensed **CC BY 4.0**
(<https://creativecommons.org/licenses/by/4.0/>). The project's source code is
MIT-licensed separately. The underlying raw corpus is not redistributed.

Suggested citation:

> *My Friend Is AI* (2026). *Reddit discourse tracker for AI
> companionship communities.* myfriendisai.com.
> <https://github.com/hopeshub/myfriendisai>

### 14.1 The people in the data

These are public posts, but they were written by people talking about their own
relationships, and the site is built accordingly.

- **No usernames appear anywhere on the site**, in any chart, table, quote, or
  export.
- **Every quoted post links to the public original**, so a reader can see the
  context rather than a fragment chosen to make a point.
- **No post is shown because a keyword matched it.** Until December 2026 theme
  pages listed matched posts picked by a script, which nobody had read first.
  They were removed. Posts are quoted only after being read. Quotes are word for word; most are
  extracts, and each links to the full post.
- **Figures about people are totals.** Where the site says how many people moved
  between communities, or posted in more than one, a script matched public
  account names. Only totals are published, never for groups under 20. People who
  changed accounts, or who only read, are missed.
- **If a quoted post is yours and you want it off the page, it comes down.**
  Message the project's author on X at
  [@hopes_revenge](https://x.com/hopes_revenge). No explanation needed.
- **Posts deleted after the archive captured their text stay in the counts but
  are never quoted.** A count is not a republication, and a quote is. Posts the
  archive captured only as a title are not counted at all (§2.8).

---

## 15. What makes this worth having

This is not definitive academic research and should not pretend to be.
Comparable academic work exists, often with stronger methods for frozen
snapshots. The distinctive value here is different: it is live, public,
browsable, transparent, it keeps updating, and it documents its limits instead
of hiding them.

Academic studies usually capture a period after the fact. This watches the
conversation while it is still moving.
