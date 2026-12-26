# My Friend Is AI: public dataset (v1)

The monthly numbers behind the charts at <https://myfriendisai.com>, as plain
CSV and JSON. The files are meant to be read on their own: `METHODOLOGY.md` in
this folder says how the numbers were made, so they stay usable even if the site
goes away.

- **Version:** v1
- **Data through:** November 2026. A month is added once every day of it
  has been collected.
- **Last changed:** see `manifest.json`
- **Address:** <https://myfriendisai.com/dataset/v1/>

Every figure here is a **count or a rate**. There is no post text, no titles, no
usernames and no post IDs.

---

## Files

| File | Rows | What it is |
|---|---|---|
| `monthly_theme_counts.csv` / `.json` | 262 | For each theme and month: how many posts used the theme's keywords, how many posts were counted, and the rate per 1,000. |
| `monthly_community_volumes.csv` / `.json` | 1,974 | Posts per month in each community. |
| `METHODOLOGY.md` | — | How the numbers were made, how the keywords were tested, and what the numbers can't show. |
| `manifest.json` | — | Version, row counts, and a SHA-256 hash of each file. |
| `index.html` | — | The page you see at the address above. |

The `.csv` and `.json` forms of each table carry the same data. The JSON puts the
rows in an object with a `columns` list and a `row_count`.

**About `manifest.json`.** The files are rebuilt every day, and `generated_at`
moves only when something in one of them has changed. Read it as "last changed",
not "last checked". It also moves when only the wording of this file or of
`METHODOLOGY.md` changes; the revision history below says when the numbers did.

**What is not here.** The site can also draw each theme line without
r/CharacterAI (the "Without r/CharacterAI" button). That community supplied
70–90% of the counted posts through most of 2023–2025 and roughly 35–65% during
2026, so the second view shows the rest on its own. It is not part of v1.

---

## `monthly_theme_counts`

One row per theme per month. A post can count under several themes, so the six
themes do not add up to anything meaningful.

The site shows the `rupture` theme as "Loss" (losing an AI companion, or having
it change). Its name in these files is unchanged.

| Column | Kind | Meaning |
|---|---|---|
| `theme` | Direct | One of `romance`, `sexual_erp`, `consciousness`, `therapy`, `addiction`, `rupture`. |
| `month` | Direct | Calendar month, `YYYY-MM`. |
| `post_only_count` | Derived | Distinct posts that month whose **own title or body** contains at least one of the theme's keywords. This is the published series. Keywords found only in a post's comments are left out, because comments have only been collected since March 18, 2026 and would put a jump in the line at that date. |
| `eligible_posts` | Derived | All the posts that could have matched that month: posts with surviving text, across the counted communities. Posts recorded as removed or deleted are left out, because the Reddit archive they come from kept a title and nothing else. Image and link posts, which have a title and an empty body, are included. |
| `rate_per_1k` | Derived | `post_only_count / eligible_posts * 1000`. The number the site's charts draw. |
| `rate_per_1k_charted` | Derived | The same number as `rate_per_1k` since September 8, 2026. Kept so that existing readers of the file do not break (see below). |
| `days_observed` | Derived | Days of the month with posts in the record. Below about 28, whole days are missing. It does not show a month that was collected thinly; for that, compare `eligible_posts` with the months on either side. |
| `coverage_start` | Derived | The first month of the theme's line (see below). The same on every row of a theme. |

**The two rate columns.** Until September 8, 2026 the site drew a different
figure, an average of smoothed daily rates, and `rate_per_1k_charted` held it.
The charts now draw the plain monthly rate, so the two columns are equal. **In a
file downloaded before that date they differ, and `rate_per_1k` is the one to
use.** `METHODOLOGY.md` §16 explains the change.

**What counts as a post.** Posts whose text survived to be captured. A post the
archive recorded as `[removed]` or `[deleted]` kept only its title, so it is out
of both the count and the total. Including such posts made every rate depend on
how strictly a community is moderated and on where the data came from. Files
downloaded before September 8, 2026 included them, and their rates run lower.

**Where a theme begins.** Each theme's rows start at its `coverage_start`: the
first calendar month where at least 5 posts matched and every later completed
month also has at least 5. Earlier months are left out here, as they are on the
site. The post record goes back to 2017; the theme lines do not.

**Small months.** Passing that test does not make a month precise. 36% of the therapy rows, 35% of the consciousness rows and 30% of the addiction rows
have a `post_only_count` under 20. Both `post_only_count` and `eligible_posts` are
on every row, so you can put an interval on any month.

---

## `monthly_community_volumes`

One row per community per month, from January 2023, for every community still
being collected. The site follows all of them and counts the ones marked `true`
under `in_theme_measurement`.

| Column | Kind | Meaning |
|---|---|---|
| `subreddit` | Direct | Subreddit name, without the `r/` prefix. |
| `month` | Direct | Calendar month, `YYYY-MM`. |
| `posts` | Derived | Posts from that community dated in that month, by the same rule as `eligible_posts` above: posts recorded as removed or deleted are left out, image and link posts are included. The five accounts left out of the theme counts are still included here. |
| `tier` | Direct | 0–4. `METHODOLOGY.md` §2.2 says what each tier is. |
| `tier_label` | Direct | The tier's name. |
| `category` | Direct | The project's internal category for the community. The site uses shorter labels. |
| `in_theme_measurement` | Derived | `true` when the community's posts are counted in `monthly_theme_counts`. It is `false` for communities followed only for context: all of tiers 0 and 4, and four others that `METHODOLOGY.md` §2.3 names. A real boolean in the JSON, and the lowercase string `true` or `false` in the CSV. |

**Zeros.** A zero means this record holds no post with surviving text from that
community in that month. Most zeros are months before the community's first post
here, often because it did not exist yet. A later zero is either a quiet month or
one in which every post had been removed. For r/aipartners and r/ReplikaLovers the
earliest posts were never collected, so their zeros before December 2025 and March
2026 may be missing posts, not an absence of posts.

**The two tables don't add up exactly.** The five accounts left out of the theme
counts are included here. And r/HeavenGF (banned by Reddit around May 2026) and
r/MySentientAI (all but silent) are no longer collected, so they have no rows
here, while their past posts still count in `eligible_posts`. The totals for a
month differ by about 1% at most.

---

## Revision history

| Version | Date | What changed |
|---|---|---|
| v1 | August 27, 2026 | First publication. |
| v1.1 | September 8, 2026 | Posts recorded as removed or deleted left every count and the total they are divided by. The site's charts switched to the plain monthly rate, so `rate_per_1k_charted` now equals `rate_per_1k`. `in_theme_measurement` became a real boolean in the JSON. The stated precision for therapy was corrected from about 80% to 66–68%. Numbers moved; the columns did not. |
| v1.1 (data) | October 24, 2026 | 1,991 posts missing from twelve gaps between June 30 and July 13, 2026 were restored from the archive (614 in r/CharacterAI, the only counted community affected). July 2026 rates fell 1–5% (romance 5.54 to 5.27 per 1,000). |
| v1.1 (data) | November 2026 | Three more accounts left out of the theme counts: an r/MyBoyfriendIsAI moderator account whose weekly image thread contains "a steamy scene" and so counted as sex/ERP, and two accounts that post identical prompts across communities. Sex/ERP rates from May 2026 fell roughly 3–9%. `rupture` moved by at most 1.3%, and therapy by 2.7% in one month (one post, May 2025). The two accounts had no matches, and leaving them out moved every theme by 0.1–0.2% in October and November 2026. |
| v1.1 (text) | December 21, 2026 | Wording only; no number changed. This file and `METHODOLOGY.md` said a person had read the samples used to test the keywords. An AI model, Claude, read them. The recall figures are now those of the November 2026 reading. |
| v1.1 (text) | December 26, 2026 | Wording only; no number changed. Zeros in `monthly_community_volumes`, and why the two tables don't add up exactly, are now explained. The site began showing the `rupture` theme as "Loss". |

The address and the file names stay `v1`: these are corrections to the
same quantities, not new ones.

---

## Reading these numbers

**Every count runs low.** The keyword lists would rather miss a real post than
count a false one. In November 2026 Claude, a language model made by Anthropic,
read 600 posts drawn at random. The keywords had caught between 5% and 37% of the
posts on each theme (1 of 7 for consciousness, too few to say). Shape and timing
hold up better than size.

**Do not compare the heights of themes.** A theme written in blunt, distinctive
words (addiction: "relapse", "cold turkey") reads higher than one written in
ordinary language (romance: "I love him") whatever the truth beneath. Compare each
theme with itself over time.

**Some matches are wrong.** The share of matched posts that belong to the theme,
as judged by the same model on May 16, 2026: addiction ~97%, sexual_erp ~96%,
consciousness ~87%, romance ~86%, rupture ~77%, therapy ~66–68%.
`METHODOLOGY.md` §4.4 says how this was measured.

**It counts language, not people.** A rising line means a larger share of posts in
these communities used the theme's words. It does not show that more people are in
relationships with an AI, addicted, helped, or harmed.

---

## License

Creative Commons Attribution 4.0 International (CC BY 4.0),
<https://creativecommons.org/licenses/by/4.0/>. The project's source code is
licensed separately, under MIT.

Suggested citation:

> *My Friend Is AI* (2026). *Reddit discourse tracker for AI
> companionship communities* — public aggregate dataset v1.
> myfriendisai.com. <https://myfriendisai.com/dataset/v1/>

## More

- What the site counts and what it can't tell you: <https://myfriendisai.com/about>
- The full method: `METHODOLOGY.md` in this folder
- Code and keyword lists: <https://github.com/hopeshub/myfriendisai>
