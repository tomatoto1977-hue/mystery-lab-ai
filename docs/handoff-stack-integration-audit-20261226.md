# Mystery Lab AI — Handoff PR stack integration audit

**Audit date:** 2026-12-26 JST  
**Repository:** `tomatoto1977-hue/mystery-lab-ai`  
**Main baseline:** `d7a769d60fcfb5daeaa550add5635e03d956417c` (PR #48 merge; 2026-12-22T22:15:46Z)  
**Status:** analysis only; no branch rewrites, merges, Actions, deployments, migrations, or publication performed.

## Scope boundary

The product acceptance path is the five-domain business workflow: Research Intelligence → Marketing Intelligence → Strategy & Planning → Production Handoff → Performance & Learning. Video generation, editing, narration, subtitles, BGM, rendering, export, and posting are outside this repository's product completion criteria. Office demo KPI values are not production evidence.

## Verified pull-request graph

| PR | Head SHA | Base branch / recorded base SHA | Changed files | Current state |
|---|---|---|---:|---|
| #49 | `de37fa0f1e3a251a906030c75347bab571909042` | main / `d7a769d60fcfb5daeaa550add5635e03d956417c` | 2 | OPEN, DRAFT, unmerged |
| #51 | `e2a40327564ac757c850c172bbcac9fece08b580` | #49 branch / recorded `fe2f7c950ace10256ff81e2aaf294aa343bb718f` | 2 | OPEN, DRAFT, unmerged |
| #52 | `8fc709819d632631ab4c047e0249eab86302e54e` | #51 branch / `e2a40327564ac757c850c172bbcac9fece08b580` | 2 | OPEN, DRAFT, unmerged |
| #53 | `4f64bed2a2c60de89db71a64fba572b3b89aa106` | #49 branch / `de37fa0f1e3a251a906030c75347bab571909042` | 1 | OPEN, DRAFT, unmerged |
| #54 | `770934e84ac69b49066574ac31c7b60e56d77a64` | #53 branch / `4f64bed2a2c60de89db71a64fba572b3b89aa106` | 1 | OPEN, DRAFT, unmerged |

### Critical ancestry finding

GitHub compare for #49 HEAD → #51 HEAD returns **diverged**, common merge base `fe2f7c950ace10256ff81e2aaf294aa343bb718f`, with #51 **5 commits ahead and 6 behind** current #49 HEAD. The compare lists both `app/research-intelligence.html` and `tests/research-intelligence.test.mjs` as modified. Therefore PR #51 is not a clean descendant of the current PR #49 head, despite targeting the #49 branch name. Do not merge #51 as though it were a current linear stack; it needs a reviewed rebase/reconstruction against the current #49 content.

PR #52 is a clean descendant of #51 (3 commits ahead, 0 behind; same two files). Its diff removes the orphaned legacy Markdown-export expression and adds a guard requiring exactly one download call. Its correctness depends on the #51 exporter change.

PR #53 is a clean descendant of current #49 (2 commits ahead, 0 behind) and adds only `tests/handoff-draft-runtime.test.mjs` (92 lines). PR #54 is a clean descendant of #53 (2 commits ahead, 0 behind) and adds only `tests/handoff-persistence-roundtrip.test.mjs` (98 lines). These are test-only additions, but both PR bodies explicitly say tests have not been run.

## Change intent by branch

- **#49:** adds same-case customer-insight source IDs to the handoff draft, deduplicated in insertion order; adds regression coverage.
- **#51:** adds case-scoped provenance to Production Handoff Markdown, including source records, insights, market observations, KPI results and learning records; escapes Markdown table separators, backslashes and line breaks. Also changes the existing Research test file.
- **#52:** removes the orphaned legacy Markdown exporter expression and adds a single-exporter regression guard.
- **#53:** runtime tests for selected same-case insight lineage, source-ID deduplication, cross-case exclusion and protection of an edited handoff.
- **#54:** runtime fallback-storage save/reload and edit/resave/reload tests preserving handoff and strategy provenance keys. It is not an IndexedDB, iPhone Safari, or UI Markdown-download test.

## Safe integration recommendation (not executed)

1. Keep #49 as the first application change because #53 is already based on its exact current head.
2. Reconstruct/rebase the #51 provenance delta on top of the current #49 head in a **new branch** (do not force-push the existing #51 branch). Review the resulting app and existing test-file diff.
3. Apply #52's exporter-tail correction after the reconstructed #51 change, then inspect the complete handler and test guard.
4. Add the independent #53 and #54 test files to that resulting stack (or recreate them as new commits on a new integration branch). Do not claim those tests pass until actually executed against the final exact HEAD.
5. Before any merge, obtain the user's individual approval. No PR in this graph is authorized to merge by this audit.

## Other relevant open PRs

- **#47 CSP Report-Only telemetry:** head `902ae9ff536016d4f930738c503af06abd8b4112`, base recorded at old main `e748ec843da111a0b2147d514be98b0c5adcbcad`. Compare against current main is diverged, 28 ahead / 1 behind. Its PR body records an exact-head GitHub Actions result of 224 PASS / 0 FAIL / 0 SKIP for that SHA. This is valid evidence for that PR SHA only, not current main or runtime acceptance. CSP remains Report-Only; runtime/header/privacy review remains separate.
- **#50 and #55 README documentation proposals:** both are based on main `d7a769d...` and diverge by one commit while changing README. #50 adds a historical note but embeds a stale #49 SHA in its note; #55 directly corrects the false current statement that PR #32 is still OPEN/DRAFT/UNMERGED. Prefer the narrower factual correction in #55 for review; do not merge either without approval. #55 is documentation-only (one line added, one removed).

## Verification ledger

- PR metadata and diffs fetched from GitHub on 2026-12-26 JST.
- Commit comparisons:
  - #49 → #51: diverged; ahead 5 / behind 6; merge base `fe2f7c950ace10256ff81e2aaf294aa343bb718f`.
  - #51 → #52: ahead 3 / behind 0.
  - #49 → #53: ahead 2 / behind 0.
  - #53 → #54: ahead 2 / behind 0.
  - current main → #47: diverged; ahead 28 / behind 1.
- Tests executed during this audit: **0**. No PASS/FAIL/SKIP claims are made for #49–#55.
- Existing completed evidence (Research 144 PASS, Research→Creator handoff, Creator schema-v3 backup/restore, authenticated Safari page display) was not repeated.
- No code/runtime change was made; no Actions, merge, deploy, DB migration, credential use, spend, auto-post, permission change, or publication occurred.

## Next critical path

Resolve the #49/#51/#52 application-change ancestry without rewriting existing PR branches, then place #53/#54's independent test files on the reconstructed stack and run focused tests against its exact HEAD in an approved environment. After that, continue with JSON/Markdown provenance and escaping validation, iPhone Safari persistence/recovery acceptance, five-domain real-data E2E, and the remaining security/privacy review.


## Run 11 addendum — exact PR #57 stack verification (2026-12-26 04:28 JST)

- Current main is still exactly `d7a769d60fcfb5daeaa550add5635e03d956417c` (latest main commit timestamp 2026-12-22T22:15:46Z). Repository pushed_at is 2026-12-25T17:26:03Z because PR #57 was updated; this does not mean main advanced.
- PR #57 is OPEN / DRAFT / unmerged, head `7338e915d42b0dc14a848952add911a71ced388b`, base PR #54 head `770934e84ac69b49066574ac31c7b60e56d77a64`, mergeable=true.
- Crucial new compare: current PR #49 head `de37fa0f1e3a251a906030c75347bab571909042` → PR #57 head `7338e915d42b0dc14a848952add911a71ced388b` is **ahead 5 / behind 0**, with #49 itself as merge base. Only two files are added: `tests/handoff-draft-runtime.test.mjs` (92 lines) and `tests/handoff-persistence-roundtrip.test.mjs` (99 lines). Therefore #57 already carries the complete #53→#54→#57 test-only stack as a clean descendant of current #49; no manual recreation of these two test files is needed.
- #49→#51 remains diverged (5 ahead / 6 behind), and #51→#52 remains clean (3 ahead / 0 behind). The only remaining ancestry reconstruction before combining application and test changes is the #51/#52 provenance-exporter delta against #49. Keep the existing #51/#52 branches untouched.
- PR #57 exact-head combined status: no statuses; pull_request workflow runs: 0. Tests executed this run: 0; PASS 0 / FAIL 0 / SKIP 0 (not run). The workflow has workflow_dispatch but the connected GitHub toolset exposes no dispatch action; only read and rerun operations are available. No workflow was started.
- Updated next critical path: reconstruct only #51/#52 app + Research test delta on top of #49 in a new branch; then attach the already coherent #57 test stack, inspect conflicts and run focused tests at one exact final HEAD. No merge, branch rewrite, deployment, or migration was performed.
