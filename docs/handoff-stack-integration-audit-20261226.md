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


## Run 99 addendum — updated Handoff stack through PR #63 (2026-12-28 JST)

This addendum supersedes the earlier proposed reconstruction sequence for #51/#52. Subsequent PR #58 records that the provenance/exporter corrections were applied on top of the current #49 line, while retaining the #53/#54/#57 test-only stack. The original #51/#52 branches remain separate historical proposals and must not be merged independently into this newer stack.

### Current linear stack (GitHub PR metadata read 2026-12-28 JST)

| PR | Base branch / exact base SHA | Head branch / exact head SHA | State |
|---|---|---|---|
| #49 | main / `d7a769d60fcfb5daeaa550add5635e03d956417c` | `fix/handoff-insight-source-trace-20261223` / `de37fa0f1e3a251a906030c75347bab571909042` | OPEN, DRAFT, unmerged |
| #58 | #49 head / `de37fa0f1e3a251a906030c75347bab571909042` | `integration/handoff-provenance-on-handoff-tests-20261226` / `6abdbd15831fb55e1881aff8c4473efbdb53a7a6` | OPEN, DRAFT, unmerged |
| #59 | #58 head / `6abdbd15831fb55e1881aff8c4473efbdb53a7a6` | `fix/handoff-markdown-body-escaping-20261226` / `e003cfe70af25878f300b78396bb0f807891366f` | OPEN, DRAFT, unmerged |
| #60 | #59 head / `e003cfe70af25878f300b78396bb0f807891366f` | `fix/handoff-provenance-markdown-escaping-20261226` / `12771f59370804bffa13ff3484d5d8792ad13e3c` | OPEN, DRAFT, unmerged |
| #61 | #60 head / `12771f59370804bffa13ff3484d5d8792ad13e3c` | `fix/handoff-export-runtime-order-20261226` / `9cd663790f927aa70375efb59307f8568861f4e7` | OPEN, DRAFT, unmerged |
| #62 | #61 head / `9cd663790f927aa70375efb59307f8568861f4e7` | `test/handoff-markdown-provenance-assertions-20261226` / `65ddcc36f1c92b91cbb2d860da8cb8a0c170bb7f` | OPEN, DRAFT, unmerged |
| #63 | #62 head / `65ddcc36f1c92b91cbb2d860da8cb8a0c170bb7f` | `test/handoff-markdown-runtime-cases-20261228` / `65c881296b42acd9fd8f4bfb05765fc69ce646ec` | OPEN, DRAFT, unmerged |

### Current test evidence — keep exact scope

- Research focused test run: 72 PASS / 0 FAIL / 0 SKIP on user-provided iPhone/a-Shell evidence; do not rerun as part of this Handoff work.
- PR #62 handoff focused runtime evidence: draft lineage 2 PASS and persistence round-trip 2 PASS, from earlier user-provided screenshots; not rerun in Run 99.
- PR #63 Markdown runtime tests: 4 PASS / 0 FAIL / 0 SKIP, duration 7.649083 ms, from user-provided iPhone/a-Shell screenshot on 2026-12-28 JST.
- PR #58's five provenance regression tests and the full native test suite at the final stacked HEAD are not established as passing by these screenshots. Do not infer aggregate suite status from the separate focused runs.
- PR #63 app HTML blob remains `69a7c9a445d7b9d5642a5cd7294473d3291c364e`; test file blob is `64a0ccb1ccff290e148c69321ed26388534c83e7`. No application runtime code was changed in #63.

### Integration decision and remaining gates

- The currently coherent Handoff path is #49 → #58 → #59 → #60 → #61 → #62 → #63. Keep the chain intact for review; do not separately merge #51/#52 or cherry-pick the already incorporated deltas.
- #56 remains a documentation-only proposal based on main and does not itself authorize any merge.
- PR #47 CSP Report-Only telemetry remains a separate security branch; its 224 PASS evidence applies only to its recorded exact SHA. Preview runtime validation, CSP compatibility, DOM-XSS/privacy review, and owner acceptance remain open.
- Product completion remains NO-GO until real-data five-domain E2E, iPhone Safari UI export/Files acceptance, persistence/recovery, exact final-stack focused + full-suite evidence, security/privacy review, and explicit owner acceptance are complete.
- No Actions, merge, deploy, migration, credential access, spending, publication, auto-post, permission change, or deletion was performed in this addendum.
- Next critical path: complete user-operated Safari download/Files acceptance for Markdown and Creator JSON on an available authorized Preview, then validate actual saved artifacts and their case/source/provenance links. The assistant's connected tools cannot operate the user's iPhone Safari UI or Files app; source-level tests are not a substitute.


## Run 100 addendum — reproducible iPhone/a-Shell test retrieval (2026-12-28 05:32 JST)

### Purpose and exact source pin

The remaining immediately actionable Handoff gate is to run the four PR #63 tests against the exact source pair, without Git CLI, GitHub Actions, npm install, credentials, or network APIs beyond downloading two public source files.

- Test commit: `65c881296b42acd9fd8f4bfb05765fc69ce646ec`
- Test file blob: `64a0ccb1ccff290e148c69321ed26388534c83e7`
- Required app HTML blob: `69a7c9a445d7b9d5642a5cd7294473d3291c364e`
- Test file imports only Node built-ins (`node:test`, `node:assert/strict`, `node:fs`, `node:vm`, `node:path`, `node:url`); no package install is required.

### Reproducible a-Shell commands

Run in a disposable folder, not over any user's working project data:

```sh
mkdir -p ~/mystery-lab-pr63/tests ~/mystery-lab-pr63/app
cd ~/mystery-lab-pr63
curl -fL https://raw.githubusercontent.com/tomatoto1977-hue/mystery-lab-ai/65c881296b42acd9fd8f4bfb05765fc69ce646ec/tests/handoff-markdown-runtime.test.mjs -o tests/handoff-markdown-runtime.test.mjs
curl -fL https://raw.githubusercontent.com/tomatoto1977-hue/mystery-lab-ai/65c881296b42acd9fd8f4bfb05765fc69ce646ec/app/research-intelligence.html -o app/research-intelligence.html
shasum -a 1 tests/handoff-markdown-runtime.test.mjs app/research-intelligence.html
node --version
node --test tests/handoff-markdown-runtime.test.mjs
```

Expected SHA-1 output, in order: `64a0ccb1ccff290e148c69321ed26388534c83e7` and `69a7c9a445d7b9d5642a5cd7294473d3291c364e`. If either differs, stop and do not attribute the test result to PR #63. Expected test count is 4; report actual pass/fail/skip and process exit code. This procedure is documented, not executed by this run; no new test PASS is claimed.

### Run 100 status

- GitHub source readback reconfirmed the PR #63 test file blob and exact app HTML dependency; no source-code mutation or new test execution was performed.
- No Actions, merge, deploy, migration, credentials, paid service, or public release.
- Current blocker remains user-operated a-Shell execution and Safari/Files UI acceptance; connected tools cannot control the user's iPhone UI.
