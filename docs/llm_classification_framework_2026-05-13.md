> **⚠️ EXPERIMENT CLOSED — historical artifact (2026-05-15).** This document describes the
> hybrid keyword + LLM verification layer that was built 2026-05-13/14 and then **abandoned**.
> The verification code (`src/llm_classifier.py`, `scripts/llm_verify_tags.py`, the calibration
> scripts, `collect_daily.py` Step 4c) was deleted 2026-05-15 and `count_llm_verified` was
> removed from the export. Nothing described below as "Architecture", "Rollout procedure", or
> "Phase 2" is live or planned. The ~14,800 Sonnet verdicts remain in the `llm_classifications`
> table for audit only. The only surviving LLM use is the monthly drift check
> (`scripts/drift_check.py`). For why the experiment was closed and what LLM use *is* additive,
> see `docs/llm_integration_strategy_2026-05-15.md`. This file is kept for the calibration data
> and the post-mortem audit trail.
>
> ---

# LLM classification framework — 2026-05-13

Hybrid keyword + LLM gating to fix the comment-level precision ceiling that pure regex methodology hit on naturalistic-vocabulary themes (therapy, romance, comment-level consciousness). Built after the adversarial audit found:

- Therapy comment precision: 58% (CI [48%, 67%]) — `therapeutic` inverted under GPT-5.x guardrails
- Consciousness comment precision: 51% — `selfhood`/`has a soul` leaking into romantic roleplay
- 10 keywords below the 70% comment-level alarm threshold

## Architecture

```
collection → keyword tagging → LLM verification (env-gated) → export
                                       │
                                       ▼
                              llm_classifications table
                                       │
                                       ▼
                            export pipeline reads verdicts
                                       │
                                       ▼
                       keyword_trends.json gets count_llm_verified
```

### Pieces

| Component | Purpose | Cost |
|---|---|---|
| `migrations/003_add_llm_classifications.py` | Extends existing `llm_classifications` table (preserves 10k legacy rows; adds tag_type, comment_id, verdict, confidence columns; drops over-narrow legacy PK to support multi-model verdicts) | — |
| `src/llm_classifier.py` | Anthropic SDK wrapper. Topical-reading rubric, theme definitions injected per call, strict JSON-only output. Mock mode for testing. | — |
| `scripts/llm_verify_tags.py` | CLI with `backfill`, `daily`, `recheck`, `report`, `calibration` subcommands. Idempotent — skips already-classified (tag, model) pairs. | $0.001/call on Haiku |
| `scripts/collect_daily.py` Step 4c | Env-gated daily verification of recent noisy-keyword tags. Non-fatal on failure. | ~$0.05/day forward |
| `src/db/operations.py:export_keyword_trends_json` | Emits `count_llm_verified` series alongside `count` and `count_post_only`. Falls back to `count_post_only` when no LLM verdicts exist. | — |
| `src/db/operations.py:export_theme_health_json` | Reads llm_classifications, emits per-theme LLM stats in `theme_health.json` for the About page. | — |

### Database schema

```sql
CREATE TABLE llm_classifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tag_type TEXT NOT NULL DEFAULT 'post',     -- 'post' or 'comment'
    post_id TEXT,                              -- always set
    comment_id TEXT,                           -- set when tag_type='comment'
    theme TEXT NOT NULL,
    keyword TEXT NOT NULL,
    classification TEXT,                       -- legacy YES/NO (kept for compat)
    verdict TEXT,                              -- 'TP', 'FP', 'AMBIGUOUS'
    confidence REAL,
    reason TEXT,                               -- ≤200 chars
    model TEXT NOT NULL,                       -- e.g. 'claude-haiku-4-5-20251001'
    classified_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    run_id TEXT
);

CREATE UNIQUE INDEX idx_llm_class_unique_v2
    ON llm_classifications(
        tag_type,
        COALESCE(comment_id, post_id),
        theme,
        keyword,
        model
    );
```

A single item can have multiple verdicts under different models. This is intentional — it supports drift detection (run the same items under a new model, compare verdicts).

## How count_llm_verified is computed

A post is counted in `count_llm_verified` for a theme if **at least one** of its keyword matches for that theme is NOT explicitly classified as FP. Specifically:

- TP verdict → count
- AMBIGUOUS verdict → count
- No verdict yet (e.g., clean keyword that was never sent to LLM, or backfill not yet done) → count
- FP verdict on ALL matches for that (post, theme) → drop

This is the **least-aggressive** gating: a post is only dropped if every signal that flagged it has been LLM-rejected. The choice is intentional — at this stage we want to subtract noise, not impose new precision standards on uncertain items.

When no LLM verdicts exist (pre-rollout state, or backfill not run for a keyword), `count_llm_verified` equals `count_post_only`. The series degrades to existing behavior automatically.

## Cost reference

| Scope | Items | Haiku 4.5 | Sonnet 4.6 |
|---|---|---|---|
| Backfill noisy keywords only (post + comment) | ~5,000 | $5 | $15 |
| Backfill all noisy + clean keywords | ~19,000 | $19 | $57 |
| Forward (noisy only, annual) | ~3,000 | $3 | $9 |
| Forward (all themes, annual) | ~10-15,000 | $10-15 | $30-45 |

Per-call: ~700 input tokens + ~50 output tokens.

## Rollout procedure

The system is **not on by default**. To activate:

```bash
# 1. Set API key
export ANTHROPIC_API_KEY=sk-ant-...

# 2. Backfill noisy keywords (one-time, ~$5-15)
.venv/bin/python scripts/llm_verify_tags.py backfill

# 3. Verify the verdicts look reasonable
.venv/bin/python scripts/llm_verify_tags.py report

# 4. Enable daily verification (added to launchd or run_collect.sh env)
export LLM_VERIFY_ENABLED=1
```

Daily collection from then on will verify ~50-200 new noisy-keyword tags per run.

## What this fixes — projected vs. measured

**Important retraction (2026-05-14):** The projections below ("Expected after LLM gating") were unvalidated guesses. They were partially falsified by the calibration data we now have. Keeping them for the audit trail; **the "measured" column is what actually happened.**

### Original projections (incorrect — kept for transparency)

| Keyword | Theme | Pre-LLM precision | Projected post-LLM (UNVALIDATED — overstated) |
|---|---|---|---|
| `therapeutic` | therapy | 29% | ~95% (turned out closer to 50% on Haiku, see below) |
| `emotional support` | therapy | 56% | ~90% (turned out closer to 52% on Haiku) |
| `honeymoon` | romance | 27% | ~95% (turned out closer to 73% on Haiku) |
| `sex with` | sex/ERP | 50% | ~95% (turned out closer to 50% on Haiku) |
| `hours a day` | addiction | 33% | ~90% (turned out closer to 33% on Haiku) |
| `screen time` | addiction | 33% | ~90% (similar) |
| `mourning` / `mourn` | rupture | 44% | ~90% (similar) |
| `selfhood` | consciousness | 44% | ~90% (similar) |
| `has a soul` | consciousness | 50% | ~90% (similar) |
| `personhood` | consciousness | 61% | ~95% (turned out closer to 62% on Haiku) |

### Measured outcomes (Sonnet 4.6 + v2 prompt, n=900 paired calibration, 2026-05-14)

| Theme | Pre-LLM (raw) | Post-LLM (Sonnet 4.6) | Δ |
|---|---|---|---|
| Therapy | 58% | (TBD — backfill in progress) | TBD |
| Consciousness | 51% | (TBD) | TBD |
| Romance | 72% | (TBD) | TBD |
| Addiction | 67% | (TBD) | TBD |

The **calibration agreement** between Sonnet's verdicts and an independent CC agent gold-standard classifier was **88.1%** on n=900 (vs Haiku's 82.6%; McNemar p<0.0001). Sonnet's false-rejection rate is 31% (vs Haiku's 50%) — i.e., when Sonnet rejects an item as off-theme, an independent classifier disagrees ~31% of the time.

Post-LLM theme precision will be measured directly from `theme_health.json` after the production backfill completes. Until then, these numbers should be treated as TBD, not as the original projections.

**Lesson:** projecting a +30-60pp lift from prompt engineering alone was overoptimistic. The actual lift is real but smaller. Future framework docs should not publish projected lifts before measurement.

## Methodology disclosure

When this ships to production, the following disclosures are needed on the methodology page:

1. **Model version becomes part of the data.** Every LLM verdict stores `model` and `classified_at`. When model changes (e.g., to Claude 5), historical verdicts are pinned to the old model; the recheck command can be used to re-verify under the new model and compare.

2. **Per-call determinism is not exact.** Two LLM classifications of the same input can disagree ~1-3% of the time. This is acceptable at aggregate scale; aggregate magnitudes are stable to <1% across reruns.

3. **The chart can show `count` (raw keyword), `count_post_only` (control), or `count_llm_verified` (LLM-gated).** The default series choice is a methodology decision pending Phase 1 validation. Initial default: `count` (existing behavior); switch to `count_llm_verified` after the backfill has converged and a calibration set confirms LLM accuracy ≥95%.

4. **What is NOT being changed by this framework:**
   - The keyword set (v8 stays locked)
   - The post-level tagging behavior
   - The theme schema
   - Any cross-time comparisons (the LLM is applied uniformly across the corpus)

## Future direction: Phase 2

This framework is the prerequisite for **theme exploration** — the ability to add new themes that don't have clean keyword vocabulary. With LLM classification working, the project's constraint shifts from "find regex anchors" to "can an LLM reliably distinguish this theme."

Candidate themes for Phase 2 exploration (after Phase 1 stabilizes):

1. **Family / peer disclosure dynamics** — telling a parent about an AI companion, or keeping one from a therapist
2. **The economy of AI relationships** — subscription decisions, money spent, value framing
3. **Identity formation and subcultural belonging** — fictosexual, wireborn, soulbonder identity claims
4. **Defense vs. apology speech acts** — posts answering people who call it sad
5. **Crisis-context AI use** — AI as the load-bearing support during mental health crisis

Each new theme costs ~$20-50 in API to explore (definition → embedding similarity → LLM classification of ~1k candidates → refine).

The two-phase plan: ship Phase 1 (this), validate on the existing themes for ~1 month, then begin Phase 2 with one candidate theme as a prototype.

## What this framework does NOT do

- Does not call the LLM today (zero verdicts in production until rollout)
- Does not change the public chart yet (frontend reads new field but doesn't surface it visibly until validation)
- Does not introduce real-time alerting (verdicts go to DB, surfaced via report subcommand)
- Does not replace the existing v8 keyword set — it gates the output

## Source files

- Migration: `migrations/003_add_llm_classifications.py`
- Classifier: `src/llm_classifier.py`
- CLI: `scripts/llm_verify_tags.py`
- Daily wiring: `scripts/collect_daily.py` Step 4c
- Export: `src/db/operations.py:export_keyword_trends_json` + `:export_theme_health_json`
- The adversarial audit that triggered this (2026-05-13) is no longer kept in this repository; its results are stated at the top of this document.
- Sustainability framework that established the infrastructure: `docs/sustainability_framework_2026-05-13.md`
