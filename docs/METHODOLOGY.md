# My Friend Is AI: methodology

*What this project measures, how it measures it, and what it cannot measure.
Written to be read on its own, without the site or the code at hand.*

- **Project:** My Friend Is AI, <https://myfriendisai.com>
- **Code and keyword lists:** <https://github.com/hopeshub/myfriendisai>
- **Document version:** 1.4, December 26, 2026 (§16 says what changed and when)
- **Keyword set:** v8 (92 keywords, locked)

This version was written during a pause. The archive the project reads from
stopped updating on December 17, 2026, and the charts end at November 2026.

---

## 1. What this is

My Friend Is AI is a public record, month by month, of how a chosen set of
AI-companion communities on Reddit *talk*. It matches fixed keyword lists
against posts and charts how often six themes come up: romance, sex and erotic
roleplay, consciousness, therapy, addiction, and losing an AI. Every line is a
rate per 1,000 posts.

It is built for **precision first**: it would rather miss many real posts than
count false ones. The rest of the design follows from that.

This is an independent, one-person research project. It is not academic,
institutional, or peer-reviewed work. Academic studies of AI companionship
exist, often with stronger methods, and they usually look back at a fixed
period. What this adds is a continuing record that anyone can browse, download
and check, and that says what it misses.

### 1.1 The question it answers

> When people in these communities talk in public, how often does each theme's
> explicit vocabulary appear, and how does that change over time?

### 1.2 The questions it cannot answer

The site does **not** measure AI companionship itself. It cannot say:

- how many people use AI companions;
- how many people are in relationships with an AI;
- how many people are addicted, helped, harmed, grieving, or in love;
- what Reddit as a whole thinks, much less the general population.

The community-size and activity figures on the site are context, not a measure
of the phenomenon. What the site offers is **a view of the parts of AI
companionship that become visible in public language.**

### 1.3 What it is good at

The strongest signals follow events. When a company changes a product under its
users, the language changes quickly and visibly:

- sudden changes to a product, such as February 2023, when Replika's companions
  changed;
- grief when a model is retired, such as 4o, one of the models behind ChatGPT,
  in February 2026;
- the growth of the language of recovery and quitting;
- shifts in how people talk about AI as romantic, sexual, therapeutic,
  addictive, or possibly conscious;
- broad direction over time *within* a theme.

It is weak at seeing ordinary days. A person living contentedly with an AI
partner writes "she made me laugh today" in the same words anyone uses about
another person.

---

## 2. The communities, and why these

The site **follows 42 subreddits** and **counts the posts of 22** of them in the
theme lines. The other 20 are there for context (§2.3). The list is in
`config/communities.yaml` in the repository. It has 44 entries, because two
communities are no longer collected (§2.6).

### 2.1 Why a chosen list at all

The project began with the broader aim of tracking AI companionship across large
general-AI subreddits. That did not work, for one reason: **context**.

In a large general subreddit, "my girlfriend," "my boyfriend," "in love with,"
and "relationship with" are usually about ordinary human relationships that
merely mention AI. No keyword can reliably separate "my boyfriend uses ChatGPT"
from "my boyfriend *is* an AI."

In r/replika or r/MyBoyfriendIsAI, the same words almost always mean what they
appear to mean, because that is what the community is about. **The subreddit
does the disambiguating the keyword cannot.** Choosing the communities is
therefore not a side detail. It is the method.

I chose the communities and the keywords in spring 2026, after most of the
events the charts show. A community that had already died by then is missing.

### 2.2 Tiers

| Tier | Description | Configured | Counted in the theme lines? |
|---|---|---|---|
| **T0** General AI | Communities where companionship comes up but is not the subject (r/ChatGPT, r/OpenAI, r/singularity, r/ClaudeAI, r/claudexplorers) | 5 | **No**, context only |
| **T1** Primary Companionship | AI companionship is the central topic (r/replika, r/CharacterAI, r/MyBoyfriendIsAI, r/BeyondThePromptAI, r/MyGirlfriendIsAI, r/AIRelationships, r/AICompanions, r/SoulmateAI, r/ChatGPTcomplaints, r/aipartners, r/ReplikaLovers, r/ILoveMyReplika, r/MyBoyfriendIsAI_Open, r/MySentientAI, and r/therapyGPT, which is context only: see §2.3) | 15 | Yes, except 1 |
| **T2** Platform-Specific | Communities for one AI-companion product (r/KindroidAI, r/NomiAI, r/ChaiApp, r/Paradot, r/NectarAI, r/HeavenGF, and three left out of the count: see §2.3) | 9 | Yes, except 3 |
| **T3** Recovery & Dependency | Quitting and peer support (r/Character_AI_Recovery, r/ChatbotAddiction, r/AI_Addiction), and r/CharacterAIrunaways, for people leaving Character.AI | 4 | Yes |
| **T4** Ambient / Discourse Climate | Communities that argue for or against AI (r/antiAI, r/FuckAI, r/ArtistHate, r/AIDangers, r/BetterOffline, r/trueantiAI, r/Ai_art_is_not_art, r/cogsuckers, r/DefendingAIArt, r/ProAI, r/aiwars) | 11 | **No**, context only |

One name on the list looks out of place and is deliberate:
**r/ChatGPTcomplaints**. It is mostly about ChatGPT itself. It is counted
because the protest over OpenAI's retirement of 4o was there, and some of its
posts grieve for a model people had built a relationship with. It now weighs
heavily on several lines (§6.4).

### 2.3 Communities left out of the theme lines

Only T1–T3 communities can be counted. Within those tiers, a community can also
carry an `exclude_from_keywords` flag. Flagged communities stay in the corpus
and on the site's communities page, but they are dropped from keyword matching,
from every theme line, and from the per-1,000 denominator (the total each rate
is divided by).

**Never collected:** r/JanitorAI_Official and r/SillyTavernAI. Listings for bots
matched companion vocabulary at high volume without being talk about companions.

**Left out since May 18, 2026** (three T2 communities):

| Community | What it is | Why it is left out |
|---|---|---|
| r/AIGirlfriend | About 91% affiliate-spam image posts | The matches were marketing copy, not discussion |
| r/SpicyChatAI | A bot marketplace and product support | The matches were listing text, as with r/JanitorAI_Official |
| r/ChatGPTNSFW | Erotica writing and jailbreak craft | Real discussion, but about writing, with no lasting companion or relationship |

The rule is **companionship, not explicitness.** Sex is one of the six themes,
several communities marked 18+ are followed and collected normally, and the
events of February 2023 at Replika are among those the site is built to show. A
community that is explicit *and* about companionship is in. One that is explicit
but not about companionship is out, for the same reason a community with nothing
to do with AI would be.

**Left out since May 20, 2026:** all T4 communities (nine then, eleven since
November 20, 2026). They are context only.

**Left out since November 20, 2026:** r/therapyGPT (T1), where people use
general models (ChatGPT, Gemini, Claude) as a confidant or therapist. It is
about companionship often enough (44% of a 100-post sample), and the therapy
keywords are accurate there (91% on a 100-post sample). The reason is weight.
Its therapy rate is about 70 times the other communities', so from under 2% of
the denominator it would supply about 40% of all therapy matches since it was
founded in April 2025, and the therapy line would mostly follow one community's
posting volume.

### 2.4 The rule for T4

A subreddit belongs in the Ambient tier only if **both** stages pass:

1. **Charter test.** The community exists to argue *for* or *against* AI as a
   cultural project. A stranger reading its public description and top 50 post
   titles can tell which side it is on. Technical-research communities
   (alignment, machine-learning engineering) fail here even if their members are
   skeptical of AI.
2. **Expression-not-infrastructure test.** The community is a place for cultural
   *expression* (individuals venting, grieving, arguing, advocating) rather than
   for organizing a movement (officer roles, treaty or ballot campaigns,
   recruitment for an advocacy organization, a community identity built on named
   thinkers).

The test applies to the community, not its members. Stage 2 removes candidates
on both sides: a volunteer hub for an advocacy organization on the anti-AI side,
and accelerationist movement communities on the pro-AI side.

**T4 does not measure what people in general think of AI.** It shows that these
communities exist, how large each one is, and how each is moving.

Two anti-AI communities were added under the same rule on November 20, 2026:
r/Ai_art_is_not_art (about seven times the size of r/ArtistHate) and
r/cogsuckers, whose target is AI companionship itself. It follows the same
events as the companion communities, from outside. The same search rejected
r/LatentSpaceClub and r/Pro_Ai_Art at stage 1 and admitted nothing on the pro-AI
side.

The tier is lopsided (8 anti, 2 pro, 1 where both sides argue) because Reddit
is. Enthusiasm for AI mostly lives in product communities and AI-art practice
communities, which exist for the product or the practice, not to argue for AI.
Counting those would fail the charter test.

### 2.5 Communities that cannot be reached

Some relevant communities are **private or invite-only** and cannot be read
without membership: r/AISoulmates, r/4oforever, r/AIBoyfriends. They are a known
gap.

A community marked 18+ is *not* a barrier. Those can be collected like any
other, and several are followed. Individual 18+ posts may be missing from a
community's listings, which causes slight undercounting.

Neighboring communities that are not about AI (r/relationship_advice,
r/depression, and similar) were tested and removed, because their ordinary
relationship language matched too many keywords.

### 2.6 Communities no longer collected

Two configured communities are no longer collected: **r/HeavenGF** (banned by
Reddit around May 2026) and **r/MySentientAI** (dropped on August 8, 2026,
having had 8 posts ever). Their past posts stay in the corpus and in the theme
counts. Stopping collection never removes data that was already counted.

### 2.7 How far back it goes

The corpus reaches back to **2017** through public archives: the early Replika
years, the growth during COVID, and the period before ChatGPT. It holds about
4.7 million posts. About 823,000 of them, through November 2026, are behind the
theme charts. A theme's line begins only where its vocabulary becomes frequent enough to measure
(§6.1).

**A community added after launch was collected back to its first available
post,** and its whole history was matched against the keywords in the same pass:
r/NectarAI to May 2023, r/MyBoyfriendIsAI_Open to August 2025, and the nine T4
communities added in May 2026 across 2022–2025.

**Three communities are the exception.** r/aipartners, r/ReplikaLovers and
r/ILoveMyReplika were first collected with a 500-post limit, so their earliest
posts are missing. In this record r/aipartners begins on December 29, 2025; it
may be older on Reddit. With the archive down since December 17, 2026, the
missing posts cannot be filled in now. The likely effect on the theme rates is
small, but it has not been measured.

Collecting a new community's whole history changes the make-up of every earlier
month. §6.5 gives the size of that effect.

### 2.8 Which posts count

**A post counts if its text survived to be captured.** Reddit and the archives
both keep a post that has been removed or deleted, but as a title with
`[removed]` or `[deleted]` where the body was. Call that a shell. The keywords
match title and body, and a shell has only the title.

The published population is **measurable posts**: every collected post that is
not a shell. That is the per-1,000 denominator, the population the theme counts
are drawn from, and the volume shown on each community's page. About 18% of the
posts in the counted communities are shells.

There are two reasons for leaving them out. First, shells are not spread evenly.
In r/ChaiApp, 70–85% of posts are removed in most months (over 80% in every
month since May 2026). Counting them made that community look like a large,
quiet room rather than a heavily moderated one, and put 10,000 unreadable posts
a year into the denominator that every other community's rate is divided by.
Second, their share depends on how the data was collected. Reddit's own listing
leaves out removed posts, and the archive keeps them (§9.1). A denominator that
moves with moderation policy and with the source is not measuring what people
say.

**An empty body is not a shell.** An image or link post has a title, no body,
and is perfectly visible. Its title can match, so it stays in the population.
Half of all measurable posts are of that kind, which is part of why §9.3
matters.

Shells are still collected and stored. They are left out of the published counts
only.

**The share of shells is watched per community.** The daily run records it for
the last 60 days and the 60 before, and raises a warning when a community's
share rises 15 points or more on at least 50 posts in each window. A high level
alone is not a warning: r/ChaiApp sits near 90%. On November 20, 2026 the
overall share was 28% (22% in the window before), with the largest rises in
r/MyGirlfriendIsAI (18% to 31%) and r/KindroidAI (26% to 34%). Leaving shells
out keeps the rates fair only if the posts moderators hold or remove are no more
and no less likely than others to use a theme's words. The warning shows where
that assumption is under the most strain.

---

## 3. The instrument: keyword matching

### 3.1 Themes and keywords

Six themes, 92 keywords in total, defined in `config/keywords_v8.yaml`. Each
keyword is matched as whole words against a post's title and body.

| Theme on the site | Name in the files | Keywords | What it captures |
|---|---|---|---|
| **Romance** | `romance` | 21 | Romantic framing of a personal relationship with an AI |
| **Sex / ERP** | `sexual_erp` | 13 | Sexual content and erotic roleplay with an AI |
| **Consciousness** | `consciousness` | 11 | Claims or beliefs about an AI's sentience, personhood, or inner experience |
| **Therapy** | `therapy` | 8 | AI described as therapeutic support or a replacement for a therapist |
| **Addiction** | `addiction` | 17 | Self-reported addiction, compulsive use, attempts to quit |
| **Loss** | `rupture` | 22 | Losing an AI companion, or having it change, because of what a company did |

The site shows the `rupture` theme as "Loss". The name in the files is
unchanged. Until December 2026 the site called it "Rupture".

### 3.2 Overlap

Themes are **not mutually exclusive**. One post can count under several themes,
and each line counts distinct posts for its theme. The six lines therefore do
not add up to anything meaningful.

### 3.3 No language model in any charted number

Every charted figure is a count of posts containing a keyword. No language model
takes part in the counting. One did take part in choosing the keywords: §4.1
says who read what.

This is a deliberate trade. A language model would classify more flexibly, but
its judgments are hidden and change with each version. A keyword count can be
checked. Every point on every line traces back to specific words in specific
posts, and the same posts always give the same number, so a line can't move
because a model was retrained.

What was given up was measured. In May 2026 I built and tested a step in which a
language model re-checked every keyword match. It raised precision from roughly
80% to 88% and did nothing for the posts the keywords never matched. I dropped
it.

Nothing in the daily pipeline calls a language model. A few retired research
scripts in the repository do. The samples for the monthly drift check (§8) are
read by one, and that check never changes a charted number.

---

## 4. How the keywords were tested

Every keyword has to earn its place before it is allowed to count.

### 4.1 Procedure

1. Pull up to 100 random posts from T1–T3 that the candidate keyword matched.
2. Read the title and body of each.
3. Classify YES, NO, or AMBIGUOUS.
4. Relevance = YES / (YES + NO).

A post is a YES if it is *about* the theme, even without graphic or first-person
detail. The definition of each theme is in the repository, in
`analysis/keyword_pipeline/theme_definitions.yaml`. The scoring sheets contain
people's posts and are not published.

**Who did the reading.** Claude, a language model made by Anthropic, read and
classified the samples, working from those written definitions. I set the
definitions and thresholds and decided every keyword in the 60–79% band. The
same is true of the precision re-measurement (§4.4), both recall audits (§5),
the reading of therapy and addiction posts (§11) and the monthly drift check
(§8). The one sample I coded myself is the 72-post check described in §4.4.

### 4.2 Thresholds

| Relevance | Outcome |
|---|---|
| ≥ 80% | **KEEP** |
| 60–79% | **REVIEW**: I decide |
| < 60% | **CUT** |
| < 10 hits | **LOW VOLUME**: too few to score well; some are kept, marked "few matches" on the site |

### 4.3 The band I decide

A keyword scoring 60–79% may be accepted only when *all four* hold:

1. the false matches fall into clear, describable kinds;
2. no more than 30% of its matches collide with another theme;
3. it adds vocabulary the set does not already cover;
4. the false matches could be separated out later.

Every keyword below 80% carries one of three statuses in the keyword file:
*researcher-accepted*, *low volume*, or *audit-gate fail* (a later reading
scored it lower). On the site's theme pages the first two appear as
"borderline" and "few matches". The third shows the keyword's score in the
latest monthly check (§8), as in "later 66%". A script in the repository checks
that none is missing.

The keywords accepted this way are `we broke up` and `in a relationship with`
(romance), `personality changed` (loss), and `hours a day` and `neglecting my`
(addiction).

### 4.4 Measured precision

This table answers: of the posts on a line, how many belong to the theme? Claude
re-measured it on May 16, 2026, reading every matched post for therapy and
consciousness and about 240 posts for each of the other four themes.

| Theme | Posts that belong |
|---|---|
| Addiction | ~97% |
| Sex / ERP | ~96% |
| Consciousness | ~87% |
| Romance | ~86% |
| Loss | ~77% |
| Therapy | **~66–68%** |

As a check on the model, I coded 72 therapy and consciousness posts without
seeing its answers. Three could not be coded. On the other 69 we agreed on 56
(81%). I called 87% of them on-theme and the model 83%, so the model was, if
anything, slightly strict. The other four themes have had no such check.

**Why therapy is lowest.** Four of its eight keywords (`emotional support`,
`therapeutic`, `as a therapist`, `for therapy`) scored 75%, 65%, 60% and 60%
when they were read again on May 12, 2026, well below their earlier scores. On
the therapy page three of them are marked with a later, lower score, and
`as a therapist` is marked drifting. All four still count, under the rule in
§8.2. A rebuilt therapy list is waiting for the next
version of the keyword set. When it ships, the line's precision and its volume
will both move, and the changelog will say so.

**How firm these numbers are.** Each score for a single keyword comes from one
read of up to 100 posts by a language model. Treat it as roughly ±8 points.
Posts the reader could not decide were left out of the score rather than counted
against the keyword.

**The drift check gives different figures.** The monthly drift check (§8)
re-reads samples under stricter written rules, so its figures are not the ones
above. The latest are in §8.1. Use the table above for how much of a line
belongs to its theme, and the drift check for whether a keyword's meaning is
moving.

---

## 5. How much the keywords miss

Precision was bought with recall. Most of the posts the keywords count belong to
the theme, and in return the keywords miss most of the posts that do. Every line
is a floor, not a full count.

**First reading, May 13, 2026.** Claude classified a sample of 400 posts from
T1–T3 for all six themes (200 drawn at random across the communities, and 40
each from five communities rich in the themes). Recall is the share of the posts
it classified YES that the keywords had also caught.

| Theme | Classified YES (n=400) | Caught by keywords | Recall | Wilson 95% interval |
|---|---|---|---|---|
| Addiction | 44 | 14 | **32%** | 20–47% |
| Sex / ERP | 19 | 4 | **21%** | 9–43% |
| Therapy | 7 | 1 | **14%** | 3–51% |
| Romance | 78 | 3 | **4%** | 1–11% |
| Loss | 101 | 3 | **3%** | 1–8% |
| Consciousness | 8 | 0 | **0%** | 0–32% |

The intervals are wide because the YES counts are small.

**Second reading, November 2026, by year.** Claude classified 600 more
measurable posts, 150 from each year from 2023 to 2026, once each, without
seeing their matches or dates:

| Theme | Recall, all years | 2023 | 2024 | 2025 | 2026 |
|---|---|---|---|---|---|
| Addiction | 10/27 (37%) | 0/2 | 1/2 | 4/7 | 5/16 |
| Sex / ERP | 11/36 (31%) | 9/16 | 2/6 | 0/6 | 0/8 |
| Romance | 5/48 (10%) | 2/12 | 0/9 | 2/19 | 1/8 |
| Loss | 6/60 (10%) | 1/19 | 1/10 | 1/9 | 3/22 |
| Therapy | 1/22 (5%) | 1/4 | 0/3 | 0/6 | 0/9 |
| Consciousness | 1/7 | 0/1 | – | 0/2 | 1/4 |

**Recall for sex/ERP fell**: 9 of 16 in 2023 against 0 of 14 in 2025–26 (Fisher
exact p ≈ 0.001). Most of the 2023 posts come from the Replika crisis and use
its vocabulary. Later ones sit in other communities and use other words. So part
of that line's long fall is the keyword list. For the other themes the samples
are too small to show a change either way.

**Where the missed posts are:**

1. **Image or title-only posts.** The title and the community tell a reader what
   the post is about, but the body is empty or removed, so there is little or
   nothing to match.
2. **Everyday language.** A small remark a companion made, or an update on a
   five-year relationship. The romance keywords need explicit phrasing that an
   ordinary anecdote never uses.
3. **A community's own vocabulary.** Names and in-group terms that are each too
   rare to test but add up.
4. **Indirect signs.** A complaint that the app is down, or that hours have gone
   by, implies loss or compulsion through context, not words.

In r/MyBoyfriendIsAI, a community literally about AI boyfriends, the keywords
mark roughly 5% of posts as romance where the reading classified about 95%.

**What follows for reading the charts:**

- The real amount of talk on a theme is plausibly several times what the chart
  shows.
- **Shape and timing hold up.** A spike in matched posts reflects a real spike
  in clearly worded posts. The qualification is in §9.3: posts carry more text
  than they used to, which affects long climbs rather than spikes.
- **A theme can be compared with itself across years, except sex/ERP.** Its
  later years read lower than they should.
- **Themes cannot be compared with each other by height.** A theme with
  distinctive vocabulary reads higher than one written in ordinary language,
  whatever the truth beneath, and there is no way to correct for it.

---

## 6. How a line is drawn

### 6.1 Where each line begins

Each theme's line begins at its first reliably measurable month.

> `coverage_start` = the first calendar month where the post-only count is ≥ 5
> **and** every later completed month is also ≥ 5.

It is recomputed at every export, so it can move as the corpus grows.
Consciousness begins in April 2025. The other five begin between August 2022 and
January 2023. The count it tests is a count of measurable posts (§2.8).

**Passing that test does not make a month precise.** Five posts is still very
few. Of the months drawn on the chart, the share resting on fewer than 20 posts
is 36% for therapy, 35% for consciousness and 30% for addiction (mostly in
2023). On a two-proportion test, only about a quarter of therapy's
month-to-month moves, and two in five of consciousness's, can be told apart from
chance at p < 0.05.

**So read consciousness and therapy over half a year or more, not month to
month.** The public dataset carries `post_only_count` and `eligible_posts` on
every row so that anyone can compute an interval for any month.

### 6.2 The rate

The published figure is a **rate per 1,000 posts**, not a raw count. These
communities have grown enormously since 2017, and a raw count would mostly
retrace that growth.

> the month's post-only count ÷ the month's measurable posts × 1,000

The denominator is the month's measurable posts (§2.8) across the counted
communities. The numerator is taken from the same posts: those whose own title
or body matched one of the theme's keywords. There is no smoothing. The chart,
the dataset's `rate_per_1k` and the sentences on the site all use this one
figure.

Charts stop at the last complete month, and an earlier month with missing days
is left out. A day is missing if no community has a post on it, or if an active
community that averages 20 or more posts a day has none. Months are checked this
way from November 2026.

### 6.3 Bigger communities weigh more, on purpose

Every post counts once, so a community that posts more weighs more.
r/CharacterAI wrote 70–90% of the posts through most of 2023–2025 and roughly
35–65% in 2026, so it dominates the total. The alternative, weighting each
community equally, would give every small community outsized influence and make
a line jump whenever a new one opened.

Because this is a choice, the site also draws every line without r/CharacterAI
(the "Without r/CharacterAI" button). Some of those lines start later. The test
in §6.1 is on a raw count, so removing the largest community drops several
themes below five posts in months they clear in the full series. Therapy begins
in July 2024 and addiction in August 2024 without r/CharacterAI, against January
2023 for both with it. Through November 2026, 38% of the months on the therapy
line and 44% of those on the loss line rest on fewer than 20 posts in that
series.

A check in August 2026 removed one community at a time. The largest effects on a
line's level: sex/ERP without r/replika (−50%), addiction without
r/Character_AI_Recovery (−51%), consciousness without r/BeyondThePromptAI
(−41%), romance without r/MyBoyfriendIsAI (−20%). Under other ways of weighting
the communities, all six lines fall below 0.9 correlation with the published one
on at least one of them. That is why a line should be read for its direction
only.

### 6.4 A few communities supply most of each line

The share of each charted line that comes from its three largest communities,
through November 2026:

| Theme | Top three | Largest single community |
|---|---|---|
| Addiction | 93.5% | r/Character_AI_Recovery, 51.9% |
| Loss | 79.2% | r/CharacterAI, 45.7% |
| Consciousness | 74.9% | r/BeyondThePromptAI, 39.2% |
| Sex / ERP | 73.8% | r/replika, 57.6% |
| Therapy | 61.1% | r/CharacterAI, 32.5% |
| Romance | 51.7% | r/CharacterAI, 19.8% |

Each theme page on the site lists its communities. A theme line is often, in
practice, a close reading of two or three communities rather than an even sweep.

### 6.5 The set of communities grew over time

In the early years almost every counted post came from T1. The communities in T2
(one product) and T3 (quitting) were smaller or did not exist. The share of
counted posts from T1, T2 and T3 was 87.6 / 11.9 / 0.5% in 2024, 85.2 / 13.0 /
1.8% in 2025, and 79.4 / 16.0 / 4.7% in 2026 to October.

A community added after launch appears from its own first post, not from the
date it was added (§2.7). So there is no step at the date it joined. What
changes is the make-up of every earlier month.

On one theme the effect is large. The five companion communities added in May
2026 are dense in romance vocabulary, and they now supply about 9% of the
denominator. Romance for July 2026 reads **5.27 per 1,000 with them and 3.55
without**. The other five themes move by 10% or less.

So part of a long climb is the set of communities widening, not the conversation
changing. Trust the broad direction of a line more than its exact path, and
expect romance in particular to sit higher than it would have with only the
communities of 2025.

---

## 7. Comments are collected but not charted

Collection and matching of comments began on **March 18, 2026**. When a comment
matches a keyword, its parent post is tagged, and the tag records that it came
from a comment.

**The published lines use posts only**: matches in the post's own title or body.
Comments began part-way through the record, so a line that included them would
jump at March 18, 2026 for no reason but that. The public dataset publishes the
post-only series for the same reason.

Comment matches are also less precise. In the June and July 2026 drift checks
(about 4,000 comments), the share that belonged to the theme was 78–79% for
addiction, 77–81% for loss, 75–79% for sex/ERP, 72–75% for romance, 65–75% for
consciousness and 66–68% for therapy.

---

## 8. The monthly drift check

A keyword is only valid *for now*. Language in these communities moves fast.
"Sentient" was once the natural keyword for consciousness, until it spread into
roleplay memes and stopped marking genuine belief. "Therapeutic" turned within a
few months from a word for real support into an insult aimed at preachy AI.

So every month a script draws a new random sample of each keyword's matches from
the whole record, and in most months Claude, a language model, reads the sample. The question
is "has this keyword's meaning moved?", not "how precise is it today?", so the
figures are read as change from one check to the next. A bias that stays the
same from month to month does not affect that.

The check changes no charted number. It marks keywords for me to review. The
results are kept in `analysis/keyword_pipeline/drift_history.json`.

### 8.1 The latest check (November 2026)

**November reads lower than October on every theme, and the cause is mostly the
rules, not the posts.** After October the written rules for edge cases were
extended. To measure the effect, 28 of October's own sample files were read
again without sight of the first answers. The same posts scored 80.7% as first
recorded, 78.4% on a fresh reading under October's rules, and 72.7% under
November's. November's own samples for those keywords scored 71.6%. So compare
later checks with November, not with anything earlier.

Pooled precision on posts in November: addiction 85%, romance 87%, sex/ERP 79%,
consciousness 76%, loss 74%, therapy 68%.

Ten keywords scored below 60% on posts. The last column is the score shown on
the theme page, from when the keyword was tested.

| Keyword | Theme | November check (posts read) | When tested |
|---|---|---|---|
| `ai therapy` | Therapy | 46% (35) | 73% |
| `not just an ai` | Consciousness | 47% (19) | 60% |
| `memory reset` | Loss | 50% (8) | 72% |
| `I was hooked` | Addiction | 52% (50) | 81% |
| `goodbye` | Loss | 52% (50) | 88% |
| `as a therapist` | Therapy | 54% (50) | 87% (73% on the first read) |
| `memory wiped` | Loss | 55% (11) | 89% |
| `we broke up` | Romance | 56% (32) | 75% |
| `tulpa` | Consciousness | 59% (29) | 100% |
| `lobotomies` | Loss | 59% (22) | 100% |

Five of these were newly below 60%, for different reasons:

- `as a therapist` mostly moved with the rules: October's own posts went from
  82% to 62% under November's. It catches complaints that a model talks like a
  therapist, therapist characters in roleplay, and human therapists.
- `we broke up` was scored generously in October. Read again under October's own
  rules it scores 56%, because most of its misses are breakups with human
  partners.
- `I was hooked` is mostly a first impression, from people saying how much they
  liked an app when they tried it.
- `goodbye` catches users leaving for their own reasons, fiction, and real-world
  grief.
- `tulpa` catches a sense that has nothing to do with AI, and one author writes
  a third of its posts.

The other five have few matches. Each sample is close to everything the keyword
has ever matched, so a handful of judgment calls moves the score by ten points
or more.

Full findings: `docs/drift_2026-11_findings.md`.

### 8.2 What happens to a keyword that drifts

**A keyword that falls below 60% keeps counting until the next version of the
keyword set.** It is not quietly dropped. It is named in the table above, and
the site's theme page marks it *drifting* with its latest score, provided the
check had at least 15 matches to read. Below that, a couple of judgment calls
swing the score too far, so `memory reset` and `memory wiped` are listed here
but not marked on the site.

This is deliberate. Dropping a keyword in the middle of a version would silently
change every past month on its line, and the same posts would give a different
number than they did last week. Corrections that move a published line belong to
a new version with a changelog entry (§12). The cost is that a drifted keyword
goes on adding noise in the meantime. The scores above show how much.

---

## 9. Where the data comes from

| Period | Source | Notes |
|---|---|---|
| 2017 to Mar 10, 2026 | Public Reddit archives (PullPush, then Arctic Shift) | Collected afterwards, in March 2026. The years before 2023 and several repairs followed in May 2026. |
| Mar 11–14, 2026 | Reddit's public `.json` pages, daily | No login, limited rate. |
| Mar 15 to May 11, 2026 | Reddit's public `.json` pages, daily | r/CharacterAI was capped at 100 posts a day by the length of Reddit's listing. The missing posts were filled in from the archive on May 11–12, 2026. |
| May 12–26, 2026 | Reddit's public `.json` pages, daily | |
| May 27 to Jun 7, 2026 | Reddit's `.json` pages, then nothing | Reddit closed this route on May 30, 2026 without notice. The gap was filled from the archive on June 9–10, 2026. |
| Jun 8 to Aug 26, 2026 | **Arctic Shift archive, daily** | Each run asked for the last 72 hours. |
| From Aug 27, 2026 | **Arctic Shift archive, daily** | Each run asks for the last 7 days, so a shorter outage heals itself. Since December 21, 2026 a run also asks again for any longer gap from the last 90 days. |

**The archive stopped receiving posts on December 17, 2026,** and nothing later
is counted. It is run by a volunteer, and there is no date for its return. If it
comes back with the missing days, they will be collected.

**I asked Reddit for access to its API and got no answer.** Reddit stopped
letting people register small apps themselves in early 2026. I applied in June
2026 through the support route it requires, and gave up on August 8, 2026. The
archive has been the only source since June 2026.

Two consequences:

1. **Subscriber counts stopped at the last reading from Reddit**: May 28, 2026
   for the companion and general-AI communities, June 7, 2026 for the T4
   communities. The three added in November 2026 have none. There are no
   active-user counts. The site labels subscriber
   figures with the month they were taken.
2. The archive route collects comments continuously, where the Reddit route took
   one snapshot per post. So the unpublished series that includes comments runs
   slightly fuller from late May 2026. **The published lines are unaffected.**

### 9.1 The two sources disagree about removed posts

Reddit's own listing leaves out posts that have been removed. The archive keeps
them, as a title with `[removed]` where the body was. Months collected live from
Reddit therefore began with about 15–20% fewer posts than months taken from the
archive. For the communities in the theme lines, the missing posts have since
been added from the archive (§16).

Removed shells as a share of posts, by the year of the post: 2020 28%, 2021 25%,
2022 17%, 2023 20%, 2024 16%, 2025 17%, January–May 2026 about 22%, June–August
2026 about 30%. The 2026 figures are from before the repair of September 8, 2026
(§16), after which the share was 20–24% in every month of that year so far.

A shell has almost nothing for a keyword to match, so shells in the denominator
push every line down, and by a different amount in each period. This is why they
are not counted (§2.8).

The archive also saves a post within hours, sometimes while it is still waiting
for a moderator and its body is blank. So the daily run asks again for posts
that were saved as shells once they are 10–35 days old, and any whose text has
appeared are updated and matched again.

### 9.2 The activity figures have their own breaks

These are context, not theme measurement, but three of them have breaks:

- **Average score per post** has no equivalent in the archive. It stops on May
  28, 2026, and on June 7, 2026 for the T4 communities.
- **Average comments per post** changed meaning in June 2026. It was Reddit's
  own comment count, and is now the number of comments this project collected
  for each post. Compare it only within one period or the other.
- **People posting per week** should not be compared between March–May 2026,
  when posts came from Reddit's listing, and the months around it. It counts
  only people who post. Counting commenters too would add a jump in June 2026,
  when comments began to be collected continuously (in r/replika, from about 34
  people a week to about 120), so the site does not show that figure.

### 9.3 Posts carry more text than they used to

After recall, this is the most important caveat in the document.

The keywords match title and body. The share of posts with any body text has
risen steadily:

| Year | Of all collected posts | Of measurable posts |
|---|---|---|
| 2022 | 17% | 20% |
| 2023 | 32% | 39% |
| 2024 | 40% | 48% |
| 2025 | 53% | 63% |
| 2026 | 61% | 76% |

Among all collected posts, the climb is steeper inside r/CharacterAI (27% in
2023 to 66% in 2026) and gentler outside it (48% to 55%). Part of it is that an
older post had more years in which to be deleted before the archive saw it. Part
is a real change in how people post: more text, fewer screenshots.

Either way, there was more to match in 2026 than in 2022. Whether recall stayed
the same was first tested in November 2026 (§5). It fell for sex/ERP. For the
other five themes the yearly samples are too small to say.

How much the published shapes depend on this has been tested, by counting only
posts with body text (on the wider population used before September 8, 2026).
Five of the six themes keep the direction they are charted with. Romance is the
exception. Counting all posts, it goes from 2.10 to 4.08 per 1,000 between 2023
and 2026 (+94%). Counting only posts with body text, it goes from 4.55 to 5.72
(+26%). Its rise since the low point in 2024 survives. Much of the longer climb
since 2023 does not.

So **direction is reliable for five of the six themes and for spikes that follow
an event. The size of a change over several years is weaker everywhere, and
romance's long climb is the weakest claim on the site.**

---

## 10. Three kinds of figure

- **Direct**: taken straight from the source (subscribers, a post's fields).
- **Inferred**: approximated from a sample (for example, unique authors counted
  from a 100-post listing).
- **Derived**: calculated from other figures (comments per post, theme rates).

There is deliberately no single "engagement index". One number would look
authoritative and rest on very little.

---

## 11. Known limitations

1. **It counts language, not people or feelings.** A rising addiction line means
   a larger share of posts uses the language of addiction. It does not show that
   more people are addicted, or how they feel about it.
2. **Every line is a floor.** The keywords caught 0–32% of the posts on a theme
   in the May 2026 reading and 5–37% in November (§5), on samples as small as
   seven posts for consciousness.
3. **The heights of the lines cannot be compared.** Blunt, distinctive
   vocabulary reads higher than ordinary language.
4. **Therapy and addiction overlap more than the lines show.** Both are about
   leaning on an AI to get through something hard. What separates them is
   whether the writer calls it a help or a problem. Only about 1.9% of the posts
   on either line are on both, but when Claude read 90 posts tagged only as
   addiction, about 24% also described the AI as a help, in words the keywords
   missed. **Do not read the gap between the two lines as a balance of help and
   harm.**
5. **The set of communities grew over time** (§6.5), and it stays fixed while
   the platforms keep moving. A theme that fades here may have moved rather than
   ended, to a newer app, a Discord server, or a general-AI community that is
   not counted. The lines cannot tell those apart.
6. **Private and invite-only communities cannot be reached** (§2.5).
7. **Posts carry more text than they used to** (§9.3): 20% of measurable posts
   had a body in 2022 and 76% in 2026.
8. **Posts whose text did not survive are not counted** (§2.8). A heavily
   moderated community therefore weighs less than its raw posting suggests.
9. **The six themes are a choice, not a census.** There is no "fun",
   "creativity", or "everyday use" theme, and practical talk (bug reports, tips,
   which app to use) is most of what these communities post. I chose the themes
   for the parts of life with an AI companion that carry weight: intimacy,
   belief, dependence, and loss.
10. **Reddit may leave some 18+ posts out of listings** even in communities that
    can be read, which causes slight undercounting.
11. **A few accounts carry more of a theme than you might expect.** The most
    prolific 1% of authors account for 5–11% of a theme's posts (May 2026). That
    is concentrated, but not enough to make a theme one person's diary.
12. **Five accounts are excluded from every theme count, numerator and
    denominator alike,** because platform announcements, moderators' recurring
    threads and promotional templates are not community talk. §16 says what each
    one changed. They are still included in the community volumes. One such
    account is still counted: it posts a companion company's release notes in
    r/KindroidAI, about 335 posts, six of them tagged. The effect on any line is
    very small, and it is listed for the next version.
13. **Exact duplicates and crossposts are not removed.** They are about 8% of
    the counted posts (3–9% depending on the year) and about 2% of tagged posts.

---

## 12. When the method can change

The method is kept fixed on purpose. Since May 2026, keywords change only with a
new version of the keyword set. The rule for which posts count (§2.8) and the
way the monthly rate is formed (§6.2) have changed once, on September 8, 2026.
Communities and accounts have been left out on other dates too. A correction
that moves a published line is never made quietly: it is listed in §16, in the
dataset's revision history, and in the site's changelog.

The keyword set itself has been through several full revisions. The monthly
drift check exists because a keyword that reads cleanly in January can be noise
by April.

---

## 13. The public dataset

The monthly numbers behind the charts can be downloaded at
<https://myfriendisai.com/dataset/v1/>. The same files are in the repository
under `web/public/dataset/v1/`:

- `monthly_theme_counts.csv` / `.json`: for each theme and month, the published
  post-only count, the measurable posts it is divided by, and the rate per
  1,000;
- `monthly_community_volumes.csv` / `.json`: posts per month in each community
  still being collected, with its tier;
- `README.md`: what every column means;
- `manifest.json`: version, row counts, and a SHA-256 hash of each file;
- `index.html`: the page you see at that address;
- a copy of this document.

These are **derived numbers only**: no post text, no titles, no usernames, no
post IDs. The daily run rebuilds the files.

One series on the site is **not** in v1: the lines drawn without r/CharacterAI
(§6.3).

The post database itself is not published or shared, because it holds people's
posts and account names.

---

## 14. License and citation

The aggregate data exports are licensed **CC BY 4.0**
(<https://creativecommons.org/licenses/by/4.0/>). The project's source code is
licensed separately, under MIT.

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
- **No post is shown on the site because a keyword matched it.** Posts are
  quoted only after being read. Quotes are word for word. Most are extracts, and
  each links to the full post.
- **Figures about people are totals.** Where the site says how many people moved
  between communities, or posted in more than one, a script matched public
  account names. Only totals are published, never for groups under 20. People
  who changed accounts, or who only read, are missed.
- **If a quoted post is yours and you want it off the page, it comes down.**
  Message me on X at [@hopes_revenge](https://x.com/hopes_revenge). No
  explanation needed.
- **Posts deleted after the archive captured their text stay in the counts but
  are never quoted.** A count is not a republication, and a quote is. Posts the
  archive captured only as a title are not counted at all (§2.8).

---

## 15. Figures on the homepage that are not theme lines

The homepage opens with figures that do not come from the six keyword lists: who
posts in the communities for quitting, what they write, and where each
community's first people came from. The query behind each count is in
`scripts/homepage_figures.py`. Each covers a fixed period, none of them later
than December 17, 2026, so new data does not move it. The charts of posts per
month are the exception: they are redrawn from the community volumes (§13).

They follow the same rules as the theme lines: the counted communities only,
posts whose text survived (§2.8), the post's own title and body, the excluded
accounts left out (§11), and days in UTC.

**The two communities for quitting** are r/Character_AI_Recovery and
r/ChatbotAddiction. What people write there is counted with plain word patterns:
relapse, urges, "clean", roleplay, romance, school, the names of apps. These
patterns were not tested the way the 92 keywords were. Claude read samples of 25
to 45 matches for those most open to misreading. For example, 44 of 45 titles
matched as a count of days were one, and 24 of 25 uses of "clean" meant not
using the app. The romance pattern is wide on purpose. Only about half of the 30
matches read were about romance with a chatbot, so the site says how often such
words appear, not how many posts are about a romance.

**Counts of days** come from post titles such as "Day 12" or "3 weeks clean". A
week is taken as 7 days and a month as 30. Each person is placed once, at the
furthest count they posted.

**People** are distinct public account names. Deleted accounts and Reddit's
automatic moderator are left out. Someone with two accounts is counted twice,
and someone who only reads is not counted.

**Where a community's first people came from.** The script takes the first 100
accounts to post in a community and checks how many had already posted in
another counted community. The chart, on the Communities page, joins two
communities only when at least 20 of the first 100 had posted in the older one.

**Change inside the same communities.** Where the page says how much a theme
rose inside the same communities, each community is compared only with itself
and the results are combined (a Mantel–Haenszel rate ratio). A shift in which
communities are posting cannot produce that rise. Where it says it is comparing
posts of similar length, the same is done within bands of post length.

---

## 16. What changed, and when

Numbers taken from the site or the dataset before one of these dates may differ
from the ones there now.

**December 26, 2026.** This version. No charted number changed. Past corrections
moved here from the sections they interrupted, §15 was added, and §6.4 gives the
shares shown on the theme pages. The site began showing the `rupture` theme as
"Loss". Earlier versions said the post database was available on request. It is
not (§13).

**December 21, 2026.** Earlier versions of this document and of the site said
the keyword samples had been read by a person. That was wrong. Claude read them
(§4.1). Months with missing days were left out of the charts from this date.
Theme pages stopped listing matched posts, which a script had picked and nobody
had read.

**November 20, 2026.** Three more accounts were excluded (§11). One is the
r/MyBoyfriendIsAI moderator account that posts the community's recurring
threads. Since May 2026 its weekly image thread had included the words "a steamy
scene", which matched the keyword `steamy`: 12 posts, 3–9% of the sex/ERP line
in each month from May to November 2026, all false matches. Its other posts left
with it, which moves loss by at most 1.3% in any month, and therapy by 2.7% in
one month (a single post, May 2025). The other two accounts belong to a network
that posts identical prompts across communities. None of their 20 posts was
tagged, so excluding them changed only the denominator, by 0.1–0.2% in October
and November 2026.

**October 24, 2026.** Twelve gaps between June 30 and July 13, 2026 were
refilled from the archive: 1,991 posts, 614 of them in r/CharacterAI. July 2026
rates fell by 1–5%. The same day, the drift check got written rules for edge
cases. The September check had applied several of them more strictly than
August's, and single keywords fell 30–40 points on nearly identical samples.
Reading both months' samples again under the written rules brought back August's
scores within a few points and removed September's drops, so September was not
recorded.

**September 8, 2026: which posts count.** Until this date every collected post
was counted, shells included (§2.8). Shells match at 0.1–2.3 per 1,000 against
2.0–18.8 for posts with text, so they lowered every line, and from June 2026 by
12–16% more than in the spring before. They have been left out of every
published figure since. With the change below, that raised most lines by a tenth
to a fifth across the whole record.

**September 8, 2026: how the monthly rate is formed.** Until this date the chart
plotted the average, over a month's days, of a daily rate smoothed over the
previous seven. That weighted quiet days as heavily as busy ones. It ran above
the plain monthly rate by 1.6–6.1% on average depending on the theme, and by an
amount that changed over time (4.7% in 2023, 7.8% in 2024, 3.2% in 2025, 2.2% in
2026). The two halves of the fraction were also smoothed over different days on
the sparser themes. And it turned gaps in collection into spikes: romance in May
2024 (+79%), consciousness in December 2025 (+59%), loss in September 2023
(−35%). The chart now plots the plain monthly rate (§6.2). The dataset keeps its
old `rate_per_1k_charted` column, which now holds the same number as
`rate_per_1k`. In a file downloaded before this date, use `rate_per_1k`.

**September 8, 2026: posts recovered.** Four gaps in r/CharacterAI were refilled
from the archive, 21,828 posts in all: August 23–31, 2023; February 20–29, 2024;
May 16–31, 2024; December 1–10, 2025. For the 23 other communities in the theme
lines (two of them no longer collected), the period collected live from Reddit
(March 11 to May 26, 2026) was collected again from the archive, which added
8,566 posts Reddit's listing had left out, most of them removed. And 74,306
shells back to March 11, 2026 were checked again: 10,393 had gained their text
and were matched (r/KindroidAI 696 of 1,366, r/replika 57 of 205, r/CharacterAI
273 of 8,090, r/ChaiApp 95 of 9,916). The daily run has re-checked new shells
since (§9.1).

**September 8, 2026: one account and two statements.** r/NomiAI's
community-manager account was excluded (§11). Its weekly thread contained the
words "NSFW content is not…" and so matched `nsfw content`: 85
posts, 14–25% of the sex/ERP line in the months since late 2025, all false
matches. This document had given therapy's precision as about 80%, which was a
projection for the rebuilt keyword list that has not shipped. The measured
figure is 66–68% (§4.4). It had also listed a short period of collection through
Reddit's API. There was none.

**May 2026.** r/AIGirlfriend, r/SpicyChatAI and r/ChatGPTNSFW left the theme
lines on May 18 (§2.3), which lowered sex/ERP across 2024–2025. The first
account was excluded: a company account posting the Soulmate app's release notes
in 2023, about 0.8% of the sex/ERP theme. Five companion communities were added
with their past posts (§2.7), which changed the make-up of earlier months
(§6.5). The loss keywords gained words of grief and farewell, which raised that
line across its whole length. Other changes to the keywords in spring 2026 are
in the site's changelog. And the project stopped describing Reddit activity as a
stand-in for how many people have AI companions, which these data cannot show.