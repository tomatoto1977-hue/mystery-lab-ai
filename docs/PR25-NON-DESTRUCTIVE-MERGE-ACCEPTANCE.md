# PR #25 — Non-destructive JSON merge acceptance

Status: iPhone acceptance is substantially complete for the disposable workspace, and the actual 3,273-byte JSON backup has passed independent read-only structural/reference validation. Remaining release gates: exact-HEAD native Node suite, individual confirmation of all nine CSV downloads, and final release review. This document does not declare final release readiness.

## Source identity

- Repository: `tomatoto1977-hue/mystery-lab-ai`
- Branch: `feat/non-destructive-json-merge-20261213`
- Feature: separate `JSONを追加統合` action; the existing replacement import remains separate.
- Latest verified branch head at this update: `d782d6a5d22b3db1896adfd08d710f15932ae9c2` (57 commits ahead / 0 behind `main`; `main` SHA `ecae74579a7b1aca0534d3898d5ce37309cd6a8b` unchanged).
- Node test file: `tests/research-intelligence.test.mjs` (49 test definitions; see the latest verification section below).
- App: `app/research-intelligence.html`.

## Free, Actions-free Node test

Run from the repository root in an environment with Node.js installed:

```sh
node --version
node --test tests/research-intelligence.test.mjs
```

Acceptance criteria:

1. Process exits with code 0.
2. All 49 tests pass; zero failures, cancellations, or skips.
3. Record the exact Node version, test summary, and commit SHA.
4. Do not run GitHub Actions as a substitute; this project keeps Actions unused unless the owner explicitly changes that instruction.
5. Do not describe syntax checks or isolated helper checks as a full-suite pass.

No npm install is required by this test file: it imports only Node built-ins (`node:test`, `node:assert/strict`, `node:fs`, `node:vm`, `node:path`, and `node:url`). The repository currently has no root `package.json`; use the direct Node command above.

## iPhone acceptance — protect the existing workspace

Do not test the import against the only copy of the user's real workspace.

1. Open the deployed Research Intelligence route and confirm its visible version/route. A feature branch is not live until a separately approved release has been made.
2. In the existing browser profile, export the full JSON backup to iPhone Files. Confirm the file exists in Files and note its name and approximate size.
3. Create an isolated browser storage context on the iPhone (prefer a separate Safari profile or a separate browser app). Do not use Private Browsing as the persistence test.
4. Open the same deployed route in that isolated context. Confirm it starts without the production workspace.
5. Import a disposable fixture into the isolated context only. Confirm case/source/claim counts and linked records.
6. Export JSON, CSV, and Markdown. Open each file from Files and confirm it is non-empty and readable.
7. Close all tabs for the isolated context, fully quit the browser app, reopen it, and confirm the disposable workspace is restored.
8. Re-import the same fixture using `JSONを追加統合`. Confirm it is idempotent (no duplicate rows).
9. Test an ID collision and a missing/cross-case reference using disposable fixtures. Each must be rejected before persistence; the existing workspace must remain unchanged.
10. Confirm the original browser profile still shows its original workspace and counts. Do not import into it as part of this acceptance.

If an isolated persistent context is unavailable, stop before importing. Report the blocked step rather than improvising with production data.

## Release boundary

- PR review and full Node suite are prerequisites to marking the code candidate verified.
- iPhone Safari storage, Files round-trip, and restart recovery are separate acceptance gates.
- Merge, Pages publication/deployment, and public release require explicit owner approval.
- No paid service, credentials, auto-posting, or GitHub Actions is authorized by this checklist.

## Result record template

- Tested commit SHA:
- Node version:
- Node test result (passed / failed / skipped):
- iPhone model and iOS version:
- Browser and isolated profile:
- Backup filename and verified file size:
- JSON export/import:
- CSV export:
- Markdown export:
- Full quit/reopen recovery:
- Original workspace unchanged:
- Remaining blockers:


## Additional isolated merge-logic check — 2026-12-14

A temporary Node.js v22.16.0 regression harness was run against verbatim copies of the current branch's `normalizeCollections`, `stableJson`, and `mergeWorkspace` function bodies. Result: **13 passed, 0 failed, 0 skipped**.

Covered: fully linked incoming graph, idempotent re-import, conflicting IDs, key-order-independent equality, duplicate incoming/existing IDs, orphaned case references, cross-case source references, missing handoff strategy, learning/KPI strategy mismatch, learning/KPI source mismatch, input immutability, and malformed optional collections.

This is a focused execution of the merge logic, not the repository's full `tests/research-intelligence.test.mjs` suite. At the earlier checkpoint, the full 36-case Node test suite remained pending. Required-reference regression additions later expanded the suite to 41 cases; the disposable-fixture integration regression then expanded the current suite to 42 cases. The full 42-case native Node `node --test` run remains pending until the exact repository files can be run together in a local checkout.

## Required KPI/Learning reference validation — 2026-12-14

- New records added by JSON merge must include a KPI result's `strategy_id`, and a learning record's `kpi_result_id` and `strategy_id`.
- A newly imported learning record's `kpi_source_id` must exactly match the linked KPI result's `source_id`, including the empty/empty case.
- Existing legacy learning records are not retroactively rejected solely because those fields are absent; the stricter required-field gate applies to newly appended records.
- Added five Node regression cases: missing KPI strategy, missing Learning KPI reference, missing Learning strategy, missing/mismatched Learning KPI source, and preservation of existing legacy Learning records.
- Test helper now explicitly injects `normalizeCollections` and `stableJson` into the isolated VM context when loading `mergeWorkspace`.
- Updated fixtures to avoid ID collisions and to assert the actual seven non-case records added by the complete incoming graph.

## Custom V8 compatibility harness — 2026-12-14

- At the earlier 41-case checkpoint, those 41 test definitions were registered and executed in a custom V8 compatibility harness using lightweight shims for Node's `node:test`, `node:assert/strict`, `fs`, `path`, and `vm` interfaces.
- Result: **41 passed, 0 failed** in that compatibility harness.
- This is not the native Node.js `node --test` execution. The direct Node command above remains the required final local-suite gate and is still pending.

## Disposable iPhone acceptance fixtures — 2026-12-14

The following synthetic fixtures contain no user workspace data and are stored in the PR branch:

- `tests/fixtures/research-merge-valid.json`: one complete linked graph (case, source, claim, market observation, customer insight, strategy, KPI, handoff, learning).
- `tests/fixtures/research-merge-id-conflict.json`: intentionally reuses the valid fixture's case ID with different content; import after the valid fixture must be rejected as an ID conflict.
- `tests/fixtures/research-merge-broken-reference.json`: includes a claim linked to a deliberately missing source; it must be rejected before persistence.

Use only in an isolated persistent browser profile after the approved Research route is available. Import the valid fixture twice with `JSONを追加統合`: the first import should add 9 records (1 in each of the 9 collections), and the second should add 0 and report 9 identical records. Then import the ID-conflict and broken-reference fixtures separately; both must be rejected and the disposable workspace counts must remain unchanged. Never import these fixtures into the user's original Safari profile. These branch-only fixtures are not yet deployed or directly accessible from the public route.

## Current 42-case compatibility run — 2026-12-14

- Added an automated Node test that loads the three repository fixtures and checks schema validity, first import (9 added), idempotent re-import (0 added / 9 identical), ID-conflict rejection, and broken-reference rejection.
- Current test file: 42 test definitions. Exact branch app/test/fixture snapshots were registered and executed in a custom V8 compatibility harness: **42 passed, 0 failed**.
- The harness uses lightweight shims and is not native Node.js. The native `node --test tests/research-intelligence.test.mjs` command remains pending.


## Current 43-case compatibility run — 2026-12-15

- Added regression coverage for backward compatibility of legacy Handoff records: an existing handoff with no `strategy_id` is preserved during an unrelated additive import; a newly imported handoff without `strategy_id` is rejected; an existing non-empty but broken strategy reference is rejected.
- Updated the iPhone acceptance checklist to include these three paths in a disposable workspace only.
- Re-fetched the exact feature-branch app, test module, and all three synthetic fixture files. The full test module's **43 test callbacks were executed in an isolated V8 compatibility runner: 43 passed, 0 failed**.
- The runner used lightweight compatibility shims for Node built-ins. This is not the native `node --test tests/research-intelligence.test.mjs` run.
- Native Node v22.16.0 is present in the available container, but network DNS resolution for GitHub source endpoints fails and no local checkout or attached source archive is available. Therefore the exact branch files could not be staged for native Node execution. GitHub Actions remain intentionally unused.
- The real user JSON import pack was not recovered from the project page's file references, Notion search, Files search, or the first 1,000 Library items. No claim is made about the real workspace's legacy Handoff distribution.
- PR #25 remains OPEN / Draft / Unmerged. Main remains unchanged (32 commits ahead / 0 behind at latest comparison). Native Node suite, real JSON pack inspection, and iPhone Safari acceptance remain release blockers.


## Current 44-case compatibility run — 2026-12-15

- Added `tests/fixtures/research-merge-legacy-handoff.json`, a synthetic schema-v1 backup containing one case and one Handoff with no `strategy_id`.
- Added a regression test that validates the fixture as a legacy backup, uses it to seed a disposable workspace, then additively imports the complete valid fixture. Expected and asserted: 9 records added; the original Handoff remains present and still has no `strategy_id`.
- Extended the iPhone acceptance checklist with the exact fixture sequence: replacement-import the legacy fixture only into an empty disposable persistent profile, then additive-import the valid fixture, then test conflict and broken-reference rejection. Never use the live Safari profile.
- Test module now contains **44 test definitions**. Full native Node test execution remains pending; compatibility-runner result will be recorded separately after execution.


## 44-case isolated V8 rerun — 2026-12-15

- The first execution of the new legacy-fixture test exposed an incorrect test expectation: the incoming complete fixture legitimately contributes its own Handoff, so the merged workspace must contain both the original legacy Handoff and the new fixture Handoff.
- Corrected only the test assertion; application code was not changed.
- Re-fetched the exact feature-branch test module, application HTML, and all four synthetic fixture files. Re-executed all **44 test callbacks: 44 passed, 0 failed** in the isolated V8 compatibility runner.
- The new test confirms: legacy backup is schema-valid; the legacy Handoff starts without an own `strategy_id` property; unrelated valid merge adds 9 records; both the old legacy Handoff and the new fixture Handoff remain; the legacy Handoff still has no `strategy_id`.
- Exact readback blob SHAs: test `655a8b2b00ffed340f00512680aa92ee059eb260`; app `b951b919f9cec555f5dbdc91c60c3795cf316baf`; legacy fixture `9eb606014dff6592e18d5cac38a03287aed1873d`; valid fixture `7b6bee1efa89c2b8715ccd2872ddacd7c95df7b4`; ID-conflict fixture `6773126076e7c22f76a5c416fc81165f9441ecfe`; broken-reference fixture `bd64b00107255c34ab92dbd8b9c70729588dec92`.
- This remains a compatibility-runner result, not native `node --test`. Native Node runtime is present but GitHub endpoint DNS is unavailable from the container; Actions remain unused.


## Current 45-case compatibility run — 2026-12-15 (latest checkpoint)

- Exact source snapshots fetched from this feature branch: app blob `4f165b8e3a41aa37135117e6b67338a703888c3b`, test blob `16c0ec4c0d62570d489e4c224edf54099dea14fe`; all four synthetic JSON fixtures were also fetched from the same branch and parsed successfully.
- Executed all **45 test callbacks: 45 passed, 0 failed** in an isolated V8 compatibility runner. The runner uses shims for Node's test/assert/fs/vm/path interfaces and executed the fetched test module against the fetched app and fixtures.
- This is a full callback run in the compatibility harness, but **not** native Node.js `node --test`. The native Node 22 run remains pending.
- No app/test source changes were made for this run. The previous PR description's statement that the 45-case suite was unexecuted is now superseded by this record.
- Current PR #25 comparison: **43 commits ahead / 0 behind** main (base SHA `ecae74579a7b1aca0534d3898d5ce37309cd6a8b`; feature head at test execution `35e3cc4eb69ccd7160e946d0a07ec726842755fb`).
- Still BLOCKED: native Node test due to exact-source staging limitation; actual user backup read-only audit because no backup file has been retrieved; iPhone PR-branch test because no approved exact-head isolated preview is available.
- No GitHub Actions, merge, deploy, publication, live Safari import, paid service, or credential use.


## Native Node full-suite result — 2026-12-15

- Tested source archive: user-provided ZIP for `feat/non-destructive-json-merge-20261213`. Node.js: `v22.16.0`. No npm install and no GitHub Actions.
- Initial native run of the two relevant suites found 8 failures: six `deepStrictEqual` comparisons of cross-realm VM objects in Research Intelligence merge count assertions, and two Creator Intelligence restore tests whose VM fixture omitted the browser `window` / `CreatorAnalysisHistory` mock.
- Applied a test-only patch to `tests/research-intelligence.test.mjs` (compare numeric count fields rather than cross-realm object prototypes) and `tests/creator-intelligence.test.mjs` (supply the browser mock used by restore handlers). No application HTML or runtime logic changed.
- Re-ran `node --test tests/research-intelligence.test.mjs tests/creator-intelligence.test.mjs`: 50/50 PASS.
- Re-ran the complete repository test glob `node --test tests/*.test.mjs`: **95 tests, 95 passed, 0 failed, 0 skipped**.
- The two test-only fixes were committed to the existing PR branch. Readback confirms PR #25 remains OPEN / Draft / Unmerged and its head advanced to `125a7d90477580b42355841b55701e11747a8cf7`. Changed paths are test files only.
- This is native Node execution on the supplied source archive with the test-only corrections. It does not prove the uncorrected initial archive passes, and it is not an iPhone Safari acceptance result.
- Still BLOCKED: read-only inspection of the user's real JSON backup (not supplied), isolated persistent iPhone Safari acceptance, and verification of a separately approved exact-head preview. The public `gh-pages` route is not a substitute for the PR branch.
- Release boundary unchanged: no merge, deployment, publication, GitHub Actions, paid service, credential use, or import into the user's original browser workspace.


## Latest correction and preview status — 2026-12-15

- Latest branch head: `f0134a89a662917f9448ed086e17f01d0985292d`; app blob `f01acb43206e32c452753794b8a9249cbe77ca2d`; Research test blob `e1baf5ac8e416526bb3c267afb9e342f8668c971`.
- Research test module now has 49 definitions. Exact latest app and test files parse successfully. A custom isolated V8 compatibility runner executed 48/49 callbacks; one storage-diagnostics test did not pass under its custom timer/IndexedDB shim. Do not treat that one shim result as an application failure, and do not report the suite as fully passed.
- Latest-source direct execution of the actual app functions against the exact branch fixtures: first valid import 9 added; repeat import 0 added / 9 identical; ID conflict rejected; broken evidence reference rejected; legacy Handoff without `strategy_id` retained. New import error-message checks passed 4/4. These are targeted isolated V8 checks, not the native Node test runner.
- App improvement: merge validation failures now tell the user that additive import was stopped and existing data was not changed. Persistence failures are reported separately from malformed JSON. This replaces the earlier generic error that could incorrectly imply a browser storage problem.
- The previously recorded 95/95 native Node result belongs to a different supplied source archive and earlier head; it is not evidence for this latest head. Native `node --test tests/research-intelligence.test.mjs` on this exact source remains pending. GitHub Actions are not used.
- The earlier “branch preview blocked” statement is superseded by the separately approved Render preview created for this PR. Render service `srv-dcg6r93ncjis73fpfg10`, URL [https://mystery-lab-ai-pr25-preview.onrender.com/](https://mystery-lab-ai-pr25-preview.onrender.com/), branch `feat/non-destructive-json-merge-20261213`, publish path `app`, auto-deploy OFF. Latest manual deploy `dep-dcg7qqbncjis73fta8ig` is LIVE and serves exact head `f0134a89a662917f9448ed086e17f01d0985292d`.
- Earlier iPhone screenshots confirmed 4/4 storage self-test, valid import 9 added, repeat 0 added / 9 identical, rejection paths, unchanged visible 1/1/1 counts after invalid imports, and reload retention. The new explanatory error messages were added after those screenshots; recheck them on iPhone in a disposable persistent profile.
- Remaining acceptance: exact-head native Node suite; updated iPhone conflict/broken-reference messages; JSON/CSV/Markdown Files export; full Safari quit/reopen recovery; read-only audit of the separate user import pack (the Library backup found so far is empty); final diff review. No merge or production publication without explicit owner approval.


## Latest iPhone acceptance and release gate — 2026-12-15 JST

- Supersedes earlier remaining-iPhone-acceptance statements above: user-provided iPhone Safari screenshots on the exact PR #25 preview show ID-conflict rejection and broken evidence-reference rejection with explicit Japanese messages stating that additive import stopped and existing data was unchanged.
- iPhone Files evidence: a new JSON backup download was visible at 8:51 (3 KB); a Markdown report was generated, Safari prompted to download `mystery-lab-research-report.md`, and a new report file was visible in Files at 8:54 (4 KB). CSV output is confirmed for one CSV file only; all nine sequential CSV downloads have not been individually verified.
- Safari was fully quit and reopened. The app then showed 1 case, 1 source, and 1 claim, with the same disposable PR #25 fixture visible in the case list and report. Persistence across full Safari restart: PASS for that disposable workspace.
- The on-device storage diagnostics were executed and showed **4 PASS / 0 FAIL / 0 SKIP**, covering schema-v1 legacy collection compatibility, IndexedDB save/read/delete, localStorage fallback save/read/delete, and backup/restore-path checks. This is the app's own diagnostics result, not an independent byte-level audit of the downloaded JSON file.
- Current PR branch head: `3ba5030aeb3f1795e25b67b84dceea76b480e580`; app blob `f01acb43206e32c452753794b8a9249cbe77ca2d`; Research test blob `e1baf5ac8e416526bb3c267afb9e342f8668c971`. Compare: 54 ahead / 0 behind; main SHA `ecae74579a7b1aca0534d3898d5ce37309cd6a8b` unchanged.
- PR metadata readback: OPEN / Draft / Unmerged; mergeable=true; no submitted reviews and no review threads. Combined commit status contains no checks. GitHub Actions were not run.
- Latest Research test module has 49 definitions. The latest-source isolated V8 compatibility run previously executed 48/49 callbacks; one storage-diagnostics callback did not pass under the custom timer/IndexedDB shim. This is not a native Node result and does not establish an application defect. Native `node --test tests/research-intelligence.test.mjs` on this exact HEAD remains unverified. The prior 95/95 native result was from a different source archive/head and is not evidence for this HEAD.
- The available container has Node.js v22.16.0, but direct network access to GitHub is unavailable (DNS resolution fails), and no exact-HEAD source checkout is staged locally. Do not substitute GitHub Actions.
- Files search recovered only an older 262-byte schema-v1 JSON backup with every collection empty. It is not the newly downloaded 3 KB iPhone backup and cannot substitute for the user's real import pack. The downloaded backup's bytes have not been independently retrieved or audited.
- Remaining release gates: (1) exact-HEAD native Node suite; (2) independent read-only audit / safe round-trip of the actual 3 KB JSON backup; (3) individual confirmation of all nine CSV files; (4) final diff review. iPhone ID conflict, broken reference, JSON/Markdown download, Safari restart persistence, and storage diagnostics are now accepted.
- Safety: PR remains OPEN / Draft / Unmerged; main unchanged; no GitHub Actions, merge, production deploy, public release, credentials, or paid services.


## Final review checkpoint — 2026-12-15 JST

- PR #25 remains OPEN / Draft / Unmerged, mergeable=true, 57 commits ahead / 0 behind; base main SHA `ecae74579a7b1aca0534d3898d5ce37309cd6a8b`; head `d782d6a5d22b3db1896adfd08d710f15932ae9c2` (documentation-only update after implementation HEAD `860fc73f32e002d6a01b098575a1fa7e454789a0`). Nine changed files: app HTML, acceptance docs, iPhone acceptance docs, one Creator test adjustment, four JSON fixtures, and Research Intelligence tests.
- Exact branch app blob: `f01acb43206e32c452753794b8a9249cbe77ca2d`. Exact Research test blob: `e1baf5ac8e416526bb3c267afb9e342f8668c971` (49 test definitions). Exact Creator test blob: `1501b80d0ff80f874718da61e39f16230dd6b17a` (5 test definitions). All three source files passed V8 syntax parsing.
- Re-executed 12 focused checks against verbatim helper bodies from the exact branch app and exact four PR fixtures: schema validation; nine-record first import; idempotent repeat; ID conflict rejection; broken evidence reference rejection; legacy Handoff preservation; required new KPI/Handoff/Learning references; conflict copy; malformed JSON copy. Result **12/12 PASS**. This is an isolated V8 check, not the native Node suite.
- Full PR patch reviewed across all nine changed paths. Runtime app change is limited to additive JSON merge UI/validation/import flow; the Creator test change is one assertion-line adjustment. No production code changes in the Creator app. All four JSON fixtures parse.
- Actual iPhone backup audit: `mystery-lab-research-backup 7.json`, 3,273 bytes, schema v1, nine records across nine collections, no duplicate IDs, no missing references. It is a disposable PR fixture, not real research records. Audit was read-only; no app import or data mutation.
- CSV handler defines nine files and invokes nine downloads sequentially from one user click. Code path reviewed, but iOS Safari Files evidence establishes only a subset; all nine have not been individually confirmed.
- Render preview remains LIVE: `dep-dcg7rd3l550s73e51300`, commit `3ba5030aeb3f1795e25b67b84dceea76b480e580`. App blob served is identical to current branch app blob; later head changes are documentation-only. Auto-deploy OFF.
- Native `node --test tests/research-intelligence.test.mjs` on exact HEAD remains blocked: Node v22.16.0 is installed, but container DNS cannot resolve `raw.githubusercontent.com`; GitHub connector can read source but does not provide a local checkout or executable artifact. GitHub Actions remain unused. Earlier 48/49 custom compatibility harness is not native Node.
- Remaining release gates: (1) exact-HEAD native Node test in an environment with repository checkout; (2) individually verify all nine CSV downloads on iPhone Safari (or improve export packaging if Safari blocks downloads); (3) final release review. JSON audit is no longer pending.
- Safety: no merge, main-branch write, GitHub Actions, production deploy, public release, credentials, or paid actions. Preview remains unauthenticated and for synthetic fixture use only.


## iPhone CSV export hardening — 2026-12-15 JST

- Replaced the nine sequential browser download calls with one ZIP download named `mystery-lab-research-csv.zip`, containing the same nine UTF-8/BOM CSV exports. This avoids relying on iOS Safari accepting nine downloads from one gesture.
- ZIP is generated locally in the browser using the ZIP store method (no compression dependency, CDN, API, or server upload). Each entry includes CRC-32 and local/central directory records; the archive uses UTF-8 filename flags. Existing CSV column definitions and formula-injection neutralization are retained.
- Added a Research test definition for ZIP integrity: known CRC-32 vector, local header, end-of-directory, nine central-directory entries, and exact expected filenames. Research test definitions now total 50.
- Exact current app blob: `e5f5acf719b413ec4dbbbd3d3ced9a9971410a3e`. Exact current Research test blob: `823b7dea7d7090c48bb25be0ef6f9129847e77ee`.
- Focused runtime verification using the exact fetched helper bodies: app inline script syntax PASS; generated archive MIME `application/zip`; archive parsed with nine expected CSV entries; local header, central directory, end record, and standard CRC-32 test vector PASS. This is an isolated V8 test with browser API shims, not native Node test and not iPhone Safari acceptance.
- iPhone acceptance still required: tap CSV一括出力（ZIP） once, confirm a single ZIP download in Files, open it, and confirm all nine CSV files are present. No user data needs to be uploaded to the public preview; use the disposable fixture only.
- Render preview has autoDeploy OFF. Existing manual deploy authorization covers the temporary preview; after this app change a manual preview deploy is needed and will be verified by deploy commit. No production service is involved.
- Remaining release gates: exact-HEAD native Node suite; iPhone confirmation of the single ZIP and its nine entries; final review. PR remains Draft/Open/Unmerged; no merge, main write, GitHub Actions, production deployment, or paid action.


## ZIP format hardening — 2026-12-15 JST

- Set a valid DOS timestamp (1980-01-01) in both local and central ZIP headers. Store-only ZIP format remains dependency-free.
- Expanded the new test to validate each of the nine entries: matching local header, UTF-8 flag, store method, valid DOS date, CRC-32, UTF-8 BOM, and CSV content marker.
- Latest app blob: `c12f27c4a6437a8906ec1c64ec312025ac953eff`. Latest Research test blob: `15d6487239e13498581c8ea0297a868caaef8e24`. Research test definitions: 50.
- Re-ran focused exact-source V8 validation after the format change: app inline script syntax PASS; test module syntax PASS; ZIP archive 1,191 bytes in the small fixture check; all 9 central entries, 9 local headers, 9 CRCs, 9 UTF-8 BOMs, 9 DOS dates, and end-of-directory PASS. Browser APIs were shimmed in the isolated runtime; this is not native Node and not iPhone Safari acceptance.
- The previous preview deployment predates this latest app change. A new manual preview deploy must be checked against the exact latest branch commit before the user tests the ZIP.


## Uploaded ZIP audit and UTF-8 BOM correction — 2026-12-15 JST

- User-provided `MysteryLab-CSV-Export.zip` was inspected directly (4,618 bytes). ZIP CRC/integrity passed; all 9 expected CSV filenames were present, each with one fixture data row.
- Defect found: each CSV began with the literal six-character sequence `\\ufeff` rather than the actual UTF-8 BOM bytes `EF BB BF`. This is a real export defect despite valid ZIP CRCs.
- Fixed the export content prefix in `app/research-intelligence.html` from a double-escaped JavaScript string to the actual JavaScript Unicode escape `'\\ufeff'` (runtime U+FEFF). Updated the ZIP regression fixture in `tests/research-intelligence.test.mjs` so its existing byte-level BOM assertion now exercises a real BOM rather than escaped text.
- New app blob SHA: `83f2ec233d4f1f76f6987e23fd8893504370e511`. New Research test blob SHA: `0c9788f3a0dc6fbc1dd7db89fefec100c284fe24`.
- Re-fetched exact latest source. App inline script syntax PASS; Research test module syntax PASS. Focused ZIP test executed in isolated V8 with browser API shims: 9/9 real BOM prefixes, 9/9 CRC, UTF-8 flag, store method, valid DOS date, exact expected names, central directory PASS. This is not a native Node suite or iPhone acceptance.
- User upload audit evidence: archive `MysteryLab-CSV-Export.zip`, 4,618 bytes, nine CSV files, ZIP integrity PASS; defect confirmed in all nine CSV headers. The user was not asked to repeat export before this source correction.
- Next gate: deploy this correction to the already-approved temporary Render preview and verify exact HEAD LIVE; then user can download the corrected archive and attach it for byte-level verification.
- Safety: PR #25 remains Draft/Open/Unmerged; main unchanged; no GitHub Actions, production deploy, credentials or paid actions.

- Follow-up iPhone usability improvement: changed the corrected archive filename to `MysteryLab-CSV-Export-fixed.zip` so it is visibly distinct from the previously downloaded defective archive. Confirm the iPhone preview is LIVE at the latest HEAD before asking for another download.


## iPhone visual evidence — nine CSV exports — 2026-12-15 JST

- The user supplied nine iPhone screenshots after the ZIP export flow. The visible table headers/fixture identifiers correspond to the nine exported collections: cases, strategy items, market observations, customer insights, sources, learning records, claims, handoffs, and KPI results.
- Each screenshot shows a header row and the disposable PR #25 fixture row in a spreadsheet/table view. This is accepted as **visual content-open confirmation for 9/9 CSV collections** on the iPhone.
- The first screenshot also shows the Research Intelligence screen with the disposable fixture case registered. No production research records are shown.
- Evidence boundary: the screenshots do not expose the downloaded ZIP filename, full CSV contents, all columns beyond the visible horizontal crop, or binary CRC/BOM bytes. Those properties remain covered by the separate ZIP/source tests and uploaded-archive audit; this visual evidence alone does not prove every cell or file byte.
- Updated acceptance status: iPhone visual opening of all nine CSV collection outputs = PASS (screenshot evidence); exact-HEAD native Node suite and final product-wide review remain pending. Do not mark PR #25 fully released.


## Comparison-output HTML escaping regression — 2026-12-15 JST

- A current-source sink audit found one unescaped user-controlled value path in the comparison result: geography/segment/currency/period warning values were concatenated into `compareOutput.innerHTML`.
- Fixed by HTML-escaping the complete warning text with `esc(warnings.join('；'))` before interpolation. The comparison rows already escaped their displayed fields individually.
- Added a regression test with hostile `<img src=x onerror=alert(1)>` geography text. The test asserts that the raw tag is absent and the escaped text is present in rendered output.
- Exact app blob: `472837ec6930be45d7b8c1448de9726ae7c9e6b4`. Exact Research test blob: `686d0f9b71bfb740ac856321bf982a09d1db8012`. Test definitions: 51.
- Current app inline JavaScript and test module parse checks: PASS. These are syntax/static checks only; the newly added test has not yet been run with native `node --test`.
- PR #25 description updated to current source identity. PR remains OPEN / Draft / Unmerged. No merge, main write, Actions, deployment, or public release.
- Remaining: native Node full suite at exact HEAD; verify the fix on an updated isolated iPhone preview; real-data operational acceptance and final security/privacy review.


- Regression-fixture refinement: two observations with mismatched geography now force the hostile value through the comparison-warning branch itself (not only the comparison-row renderer). Exact-source isolated V8 runtime check confirms the warning contains escaped `&lt;img ...&gt;` and no raw `<img>`; app inline JS and test-module parse checks PASS.
- Latest Research test blob after this refinement: `ee0af0c624f705791f5741238103ad144a3e9374`. Test definitions remain 51.


## Latest reconciled checkpoint — 2026-12-15 JST

- Exact PR #25 HEAD: `355a81340de3853fad7fb22db5a324acc609bba6`; Research test module contains 51 test definitions. Native `node --test` on this exact HEAD has **not** been run. Historical native/compatibility results above refer to earlier source archives/heads and must not be treated as current-HEAD evidence.
- Render readback: isolated service `mystery-lab-ai-pr25-preview` (`srv-dcg6r93ncjis73fpfg10`) is autoDeploy OFF. Latest LIVE deploy `dep-dcgjklq9lscs73d1tdig` serves the exact current PR HEAD `355a81340de3853fad7fb22db5a324acc609bba6`. This supersedes older statements above that the preview predates the current HEAD.
- User-provided iPhone evidence on the preview: save self-test 4 PASS / 0 FAIL / 0 SKIP; ordinary Safari force-quit/reopen restored the visible disposable case/source/claim records; JSON additive merge/rejection evidence was previously supplied; ZIP extraction and all nine CSV table previews were shown. The screenshots cover visible portions only, not every column/value.
- Current fixture-only stage is intentional and user-confirmed; real research records are not a completion prerequisite. The nine CSVs are synthetic acceptance data, not researched findings.
- Still open: exact-HEAD native Node Research + Creator suite without Actions; full browser DOM/payload testing; all-column/cell and Numbers round-trip checks; product-wide privacy/security review; final owner review and explicit release approval. No merge, main write, GitHub Actions, new deploy, production publication, or live user-data import.


## Branch/app revision distinction — 2026-12-15 JST

After the latest app preview deployment, two documentation-only commits updated the acceptance records. Current branch HEAD is `f4e8b27d6697a5e714e2c9330a1cab8bac0ebcb3`; the app blob remains `472837ec6930be45d7b8c1448de9726ae7c9e6b4` and the Research test blob remains `ee0af0c624f705791f5741238103ad144a3e9374` (51 definitions). The LIVE Render preview serves app commit `355a81340de3853fad7fb22db5a324acc609bba6`, which contains those same app/test sources; the later commits changed documentation only. Do not describe the deployed app commit as the current branch HEAD.
