# PR #76 — five-domain scope and dependency map

Date: 2027-01-02 JST
Audit base: main `d7a769d60fcfb5daeaa550add5635e03d956417c`
Audited head: PR #76 `65b30522ddeded2c4c418570cc186389482a898f`
Compare: 131 commits ahead, 0 behind; 29 changed files.
This is a source-scope classification, not a runtime acceptance or security certification.

## Product boundary

Mystery Lab's product scope is Research Intelligence, Marketing Intelligence, Strategy & Planning, Production Handoff, and Performance & Learning. Video generation, editing, audio, subtitles, BGM, rendering, export, and posting are out of scope.

## File classification

| File | Classification | Reason / gate |
|---|---|---|
| `app/research-intelligence.html` | Core: Research | Research UI and integration surface; inspect data flow and persistence. |
| `app/js/csv-import.js` | Core: Research/Marketing input | Shared CSV parsing/import; verify validation, provenance and failure behavior. |
| `app/vendor/papaparse.min.js`, `app/vendor/PAPAPARSE-LICENSE.txt` | Core dependency | CSV parser runtime and license. |
| `app/vendor/purify.min.js`, `app/vendor/DOMPURIFY-APACHE-LICENSE.txt`, `app/vendor/DOMPURIFY-MPL-LICENSE.txt` | Core dependency/security | Sanitizer runtime and license provenance; verify exact use and license choice. |
| `server.js`, `csp-reporting.js` | Cross-cutting security/runtime | Preview auth/logout/CSP report endpoint; not proof of five-domain E2E. |
| `tests/research-intelligence.test.mjs` | Core tests: Research | Native regression coverage. |
| `tests/csv-import.test.mjs` | Core tests: input | CSV parsing/import behavior. |
| `tests/marketing-preview-fail-closed.test.mjs` | Core tests: Marketing | Fail-closed preview behavior; tests are not live external data evidence. |
| `tests/handoff-draft-runtime.test.mjs` | Core tests: Handoff | Draft runtime behavior. |
| `tests/handoff-markdown-runtime.test.mjs` | Core tests: Handoff | Markdown export/runtime behavior. |
| `tests/handoff-persistence-roundtrip.test.mjs` | Core tests: Handoff/persistence | Persistence round-trip test definition. |
| `tests/csp-reporting.test.mjs` | Cross-cutting security tests | CSP helper behavior. |
| `tests/preview-logout.test.mjs` | Cross-cutting security tests | Authenticated preview/logout and cleanup behavior. |
| `app/manifest.json`, `app/sw.js`, `app/offline.html` | Optional cross-cutting PWA | Offline shell/navigation; verify cache boundaries and iPhone behavior before inclusion. |
| `docs/iphone-ish-csv-focused-test.md` | Supporting test documentation | iPhone/iSH test instructions; not execution evidence. |
| `docs/local-first-oss-adoption-20261229.md` | Supporting architecture documentation | OSS/local-first adoption rationale; review dependency and licensing claims. |
| `docs/security-dependency-inventory-and-csp-gates.md` | Security documentation | CSP inventory and enforcement gates. |
| `README.md` | Project status documentation | Must remain aligned with current user-defined five-domain scope and exact test evidence. |
| `agents/youtube-agent-ja/SKILL.md` | EXCLUDE: video agent | Not part of Mystery Lab five-domain product acceptance. |
| `scripts/youtube_schedule.py` | EXCLUDE: video scheduling | Posting/scheduling workflow is out of scope. |
| `tests/test_youtube_schedule.py` | EXCLUDE: video scheduling tests | Tests for excluded scheduler. |
| `docs/youtube-agent-ja-integration.md` | EXCLUDE: video agent documentation | Separate agent integration documentation. |

## Dependency map and acceptance implications

1. Research/Marketing input path: `app/js/csv-import.js` → Papa Parse dependency → Research UI and Marketing preview. DOMPurify is a separate output-sanitization dependency. Exact call sites and data persistence edges still require source-level review.
2. Research persistence and offline path: Research UI → service worker/manifest/offline shell. This is optional PWA scope and must not be conflated with the existing accepted Research 144 PASS evidence.
3. Handoff path: Research/Marketing outputs → Handoff draft/Markdown/persistence tests. These test files define coverage but do not by themselves prove a single real-case workflow through Strategy and Performance/Learning.
4. Security path: server.js + csp-reporting.js → CSP helper and preview/logout tests. The PR #76 body says 24 tests are defined; exact-head source currently contains 26 `test()` definitions (7 CSP helper + 19 logout/server integration). The native tests remain unexecuted; no PASS is claimed here.
5. Strategy & Planning and Performance & Learning: no separately named new source file in this 29-file compare directly establishes complete implementation/real-data acceptance for these domains. Their integration may live in existing main assets or other PRs; this map does not infer completeness from filenames.

## Safe integration conclusion

- Do not merge PR #76 as a single five-domain feature unit: it mixes core workflow, optional PWA, cross-cutting security, docs, and excluded YouTube scheduling.
- First validate the core dependency edges and identify which existing-main assets/other PRs supply Strategy & Planning and Performance & Learning.
- Keep CSP Report-Only. The URL sanitizer currently removes query/fragment but preserves pathname; decide a documented privacy contract before changing it.
- Execute exact-HEAD tests locally under Node 22 before claiming test results. Do not use Actions in this audit.
- No PR retarget, rebase, merge, deploy, database migration, credential use, paid operation, or public release is authorized by this document.

## Evidence

- PR #76: https://github.com/tomatoto1977-hue/mystery-lab-ai/pull/76
- Audited commit: https://github.com/tomatoto1977-hue/mystery-lab-ai/commit/65b30522ddeded2c4c418570cc186389482a898f
- main baseline: https://github.com/tomatoto1977-hue/mystery-lab-ai/commit/d7a769d60fcfb5daeaa550add5635e03d956417c


## 2027-01-02 follow-up — PR scope accounting and KPI dependency

A fresh PR metadata check distinguishes the PR's own file set from the cumulative branch comparison:

- PR #76 itself reports 6 changed files (not 29): `app/research-intelligence.html`, `csp-reporting.js`, `docs/security-dependency-inventory-and-csp-gates.md`, `server.js`, `tests/csp-reporting.test.mjs`, and `tests/preview-logout.test.mjs`.
- The 29-file figure is the cumulative `main...PR #76 HEAD` comparison. It includes ancestor-stack changes such as CSV import, PWA, Handoff tests, YouTube agent/scheduling, and related docs. Do not describe all 29 as files directly changed by PR #76.
- PR #77 is based on PR #76's branch, not main. Its one-file audit commit therefore inherits the PR #76 stack. A fresh compare of main to the audit branch is 132 commits ahead / 0 behind. This is not an independently mergeable one-file patch against main.
- PR #64 is an independent KPI-alignment gate in the earlier serial chain: it requires the saved actual-result metric to align with the linked Strategy primary KPI and a same-case evidence source. PR #64 remains Open/Draft/Unmerged at HEAD `cf618ac4d52dec2308b7c99318de97d5d3bef8e1`; its 75 native tests were not run in this check. This is relevant to Performance & Learning acceptance, but it does not prove the entire five-domain workflow.

Evidence refreshed 2027-01-02 JST:
- PR #76 metadata and exact six-file list: https://github.com/tomatoto1977-hue/mystery-lab-ai/pull/76
- PR #77 metadata: https://github.com/tomatoto1977-hue/mystery-lab-ai/pull/77
- PR #64 KPI alignment: https://github.com/tomatoto1977-hue/mystery-lab-ai/pull/64
- main baseline: https://github.com/tomatoto1977-hue/mystery-lab-ai/commit/d7a769d60fcfb5daeaa550add5635e03d956417c

No tests were executed in this follow-up. No runtime source changed. No Actions, merge, deployment, migration, credentials, or paid operation.


## 2027-01-02 follow-up — existing main workflow source trace

A source-level read of the current main `app/research-intelligence.html` corrects the earlier uncertainty: Strategy & Planning and Performance & Learning are not absent from main. They are implemented in the existing Research Intelligence single-page application and share one case-scoped local data model.

- Audited main commit: `d7a769d60fcfb5daeaa550add5635e03d956417c`
- File blob: `f75d5d268231c9cd68c6cd61869c6957e7862cc9`
- Initial data collections include `cases`, `sources`, `claims`, `market_observations`, `customer_insights`, `strategy_items`, `kpi_results`, `handoffs`, and `learning_records`.
- Strategy save records `case_id` plus source, customer-insight, and market-observation IDs. It validates linked evidence and requires linked insight/market records to belong to the same case.
- KPI result save derives `strategy_id` and `case_id` from the selected strategy and stores measurement dates, value, unit, source ID, decision, and notes. On current main, the source is optional and the KPI name is not checked against the Strategy primary KPI. PR #64 adds those stricter gates; its native suite is still unexecuted.
- Handoff save derives strategy/case IDs from the selected strategy. The prepare action carries customer problem, alternative, insight IDs, source IDs, promise/differentiation, KPI definition, baseline/target/window, stop rule, and falsification notes into a human-editable brief. The UI states that transfer is manual; no automatic external send is claimed.
- Learning save derives KPI-result, strategy, and case IDs and copies the measured value, unit, period, source and decision into the learning record, alongside observation, interpretation, alternatives, next action, and next experiment fields.
- Persistence uses IndexedDB first and localStorage fallback, both browser-local. JSON backup/restore is provided; this is not cloud persistence or cross-device synchronization.
- `app/operating-hub.html` describes the five-step workflow and explicitly says the data is browser-local and the Research-to-Creator handoff is manual JSON. It is a navigation/operating guide, not independent proof of end-to-end acceptance.

## Updated acceptance gap

The remaining blocker is now narrower and more concrete: the main source contains the five-domain data structures and same-case Strategy → KPI → Handoff → Learning linkage, but the repository evidence does not yet prove that a real case was entered, persisted, backed up/restored, handed off, measured with real external results, and fed back into learning on iPhone Safari. No external KPI connector is established by this source trace. Office/demo values remain excluded as actual results.

PR #64 is the next focused validation gate for KPI identity and same-case evidence enforcement. Its source-level changes are visible in its two changed files, but the 75 native tests have not been run. This audit did not execute tests.

Evidence:
- main Research UI: https://github.com/tomatoto1977-hue/mystery-lab-ai/blob/main/app/research-intelligence.html
- main Operating Hub: https://github.com/tomatoto1977-hue/mystery-lab-ai/blob/main/app/operating-hub.html
- Marketing/Strategy specification: https://github.com/tomatoto1977-hue/mystery-lab-ai/blob/main/docs/marketing-intelligence-strategy-planning-v0.4.md
- PR #64: https://github.com/tomatoto1977-hue/mystery-lab-ai/pull/64

This follow-up is a static source trace only: no native tests, iPhone runtime test, or real-data E2E was executed. No runtime code changed; no Actions, PR retarget, rebase, merge, deploy, migration, credentials, or paid operation.


## 2027-01-02 03:25 JST follow-up — PR #77 cumulative compare correction and PR #64 test inventory

- Refreshed GitHub PR #77 metadata: Open / Draft / Unmerged, base remains PR #76 head `65b30522ddeded2c4c418570cc186389482a898f`, head `c7da28181fb4fe42f7c57e3fd914b4dafc9e594d`, 3 commits, 1 changed file. This is a stacked audit PR, not an independent main-based patch.
- Fresh `main...PR #77 HEAD` comparison: main `d7a769d60fcfb5daeaa550add5635e03d956417c`; 135 commits ahead / 0 behind; 30 cumulative files. The previous Run 31 figure of 133 ahead is superseded. PR #77's own changed-file count remains 1.
- PR #64 remains Open / Draft / Unmerged at `cf618ac4d52dec2308b7c99318de97d5d3bef8e1`. Its native test file is 1,302 lines and contains 75 `test(...)` declarations by static source count. The PR description says 75 native tests; the source-count discrepancy needs reconciliation before claiming a definitive suite count. No test was executed.
- Exact PR #64 blobs read: test `45c619b8fe12d0997013b44c625b7d265b08d4f8`; app source `be9f5db4cbf3b9c7a6adc8536586bffd5096f66a`.
- Static content checks against the exact PR #64 app source: {"kpiMetricMatches":true,"sameCaseEvidence":true,"handlerMetricGuard":true,"handlerSameCaseGuard":true,"testDefinitions":75}. These are string-presence checks only, not runtime tests or proof that handlers behave correctly.
- Current public web search for the repository name did not return the GitHub repository; authoritative repository state was obtained through the connected GitHub source. No Actions, merge, deployment, migration, credential use, paid operation, or Production change.


## 2027-01-02 05:25 JST follow-up — authoritative cumulative compare refresh

- Exact main baseline remains `d7a769d60fcfb5daeaa550add5635e03d956417c`.
- Current PR #77 head remains `44fd04a30c392e719ac67532b249e23842115abe`; base remains PR #76 head `65b30522ddeded2c4c418570cc186389482a898f`. PR #77 is Open / Draft / Unmerged; GitHub metadata reports mergeable=true. This metadata is not test or acceptance evidence.
- A fresh connected-GitHub compare of main to branch `audit/pr76-five-domain-scope-20270102` returns **136 commits ahead / 0 behind / 30 cumulative changed files**. This supersedes the earlier 135/30 value. The 30-file listing still includes the excluded YouTube agent/scheduling files; do not treat this as PR #77's own file count.
- PR #76 remains Open / Draft / Unmerged at HEAD `65b30522ddeded2c4c418570cc186389482a898f`, based on `5f710d765d24f653f214806fafe0ef4201fc7b46`; metadata reports mergeable=true.
- PR #64 remains Open / Draft / Unmerged at HEAD `cf618ac4d52dec2308b7c99318de97d5d3bef8e1`, base `65c881296b42acd9fd8f4bfb05765fc69ce646ec`; metadata reports mergeable=true. Its 75 test declarations remain static inventory only; no native test was run.
- The prior map's 132/135 cumulative comparison figures are historical snapshots and must not be used as current. PR #77 is stacked on PR #76, not an independent main-based patch.
- Test execution this run: 0 (PASS 0 / FAIL 0 / SKIP 0). No source/runtime code change, Actions, merge, deploy, migration, credentials, paid action, or publication.

Evidence refreshed 2027-01-02 05:25 JST:
- PR #77: https://github.com/tomatoto1977-hue/mystery-lab-ai/pull/77
- PR #76: https://github.com/tomatoto1977-hue/mystery-lab-ai/pull/76
- PR #64: https://github.com/tomatoto1977-hue/mystery-lab-ai/pull/64
- main baseline: https://github.com/tomatoto1977-hue/mystery-lab-ai/commit/d7a769d60fcfb5daeaa550add5635e03d956417c
- branch comparison: https://github.com/tomatoto1977-hue/mystery-lab-ai/compare/main...audit/pr76-five-domain-scope-20270102


## 2027-01-02 06:26 JST follow-up — exact current branch comparison

- Re-fetched the authoritative main branch object: main HEAD remains `d7a769d60fcfb5daeaa550add5635e03d956417c`.
- Re-fetched PR #77 metadata: Open / Draft / Unmerged; base is PR #76 HEAD `65b30522ddeded2c4c418570cc186389482a898f`; current head is `51971f81386c1ec5b1f810dc68670bd1c920a70d`; PR #77 itself reports 1 changed file and 6 commits. Do not reuse the earlier `44fd04a...` head.
- Fresh compare `main...51971f81386c1ec5b1f810dc68670bd1c920a70d`: **137 commits ahead / 0 behind / 30 cumulative changed files**. This is the current branch-stack comparison, not PR #77's own changed-file count. The 30-file cumulative set includes YouTube agent/scheduling files outside the five-domain product boundary.
- PR #76 remains Open / Draft / Unmerged at `65b30522ddeded2c4c418570cc186389482a898f`, base `5f710d765d24f653f214806fafe0ef4201fc7b46`, 6 changed files / 22 commits, mergeable metadata true.
- PR #64 remains Open / Draft / Unmerged at `cf618ac4d52dec2308b7c99318de97d5d3bef8e1`, base `65c881296b42acd9fd8f4bfb05765fc69ce646ec`, 2 changed files / 17 commits, mergeable metadata true. Its 75 native test declarations remain unexecuted; no PASS is claimed.
- Corrected the prior map's latest compare snapshot with this append-only note. The document remains a source-scope map, not runtime acceptance or a security certification.

Evidence:
- main branch: https://github.com/tomatoto1977-hue/mystery-lab-ai/tree/main
- PR #77: https://github.com/tomatoto1977-hue/mystery-lab-ai/pull/77
- PR #76: https://github.com/tomatoto1977-hue/mystery-lab-ai/pull/76
- PR #64: https://github.com/tomatoto1977-hue/mystery-lab-ai/pull/64
- current branch compare: https://github.com/tomatoto1977-hue/mystery-lab-ai/compare/main...audit/pr76-five-domain-scope-20270102

Test execution this run: 0 (PASS 0 / FAIL 0 / SKIP 0). No runtime code changed. No Actions, merge, deploy, migration, credential use, paid operation, publication, auto-post, permission change, or deletion.


## 2027-01-02 06:54 JST — exact-head CSP/logout static audit

- Re-read PR #76 exact-head files: `server.js` blob `9625c30427f4742ab13c959415b1fbf9e695c120`; `csp-reporting.js` blob `9f8554d572a4f372dabdfbe939acaf18538791dd`; `tests/csp-reporting.test.mjs` blob `2ec1338a0b275bae8b3a6bad59aa24ff2df5fed2`; `tests/preview-logout.test.mjs` blob `ab9bea838d3bea8502466040df9773094cfe1d6e`.
- Exact source contains 26 native `test()` declarations: 7 CSP helper + 19 logout/server integration. This corrects the PR #76 body and earlier scope-map text that said 24.
- Static JavaScript parse check: `server.js` PASS; `csp-reporting.js` PASS. This is syntax parsing only, not native test execution.
- URL normalization removes query strings and fragments but retains `origin + pathname`. Path segments may contain identifiers; the privacy contract remains unresolved. Do not change behavior silently because current tests assert pathname retention.
- The public `/csp-report` route is handled before preview authentication and uses a process-local 120-request/minute limiter. This bounds local log volume but is not distributed/edge DDoS protection.
- Logout cleanup verifies Service Worker and owned-cache postconditions before redirecting; exact-head tests define false-return and retained-resource failure cases.
- Native `node --test` was not run; GitHub Actions were not run. PR #76 remains Draft/unmerged, and PR #75 Live Preview was not changed.
