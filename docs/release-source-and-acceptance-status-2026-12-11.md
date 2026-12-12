# Mystery Lab AI — Release source and acceptance status

確認日：2026-12-11 JST

## Scope

Mystery Lab AI is the Research, Marketing and Strategy Planning workspace. Video generation, editing, narration, rendering and posting remain in separate production environments. The app is iPhone-first and free-first; external services, credentials, paid execution and public publishing are not enabled by this status record.

## Verified GitHub state

Repository: tomatoto1977-hue/mystery-lab-ai (Public; default branch main).

- PR #1 merged 2026-12-09. Merge commit: b8dd5b818b79148d19f6547394c91c3c967b219b.
- PR #3 merged 2026-12-09. Merge commit: e77faed8b8dd7674bcc4a37f8ef74223d87e9123.
- PR #4 was merged to `main` on 2026-12-10 (merge commit `75977fda00c014c0719d78841f6da4137c64c35e`). It is documentation-only and does not represent a product-code release.
- PR #5's README and release-status correction was merged to `main` on 2026-12-11 (merge commit `6a9cf8e8d676884489c95616fddf6faace617487`). PR #6's Creator Analysis Engine v1.3.10 implementation was merged to `main` on 2026-12-11 (merge commit `e84a9660c2a89b237833c7b833789ec106009bc0`).

## Source parity readback

| Feature | main source | gh-pages route | Matching blob SHA |
|---|---|---|---|
| Office | app/index.html | index.html | a1d3b5e4ed4cd156cfada413f6ffeebbb9b87af5 |
| Research | app/research-intelligence.html | research-intelligence.html | f888b28995a4a81e756694a306611fb1f670647a |
| Creator | app/creator-intelligence.html | creator-intelligence.html | MATCHED — `fdca42e9a28c4a4e51602daed4ae6b1f442e2229` |
| Creator engine | app/creator-analysis-engine.js | creator-analysis-engine.js | MATCHED — `ab6e053c12767cb95583c742c0e13a6b86a4fc4e` |

The older gh-pages/research/index.html is a legacy path with a different blob. It must not be confused with the current Research route.

Source blob equality proves the Git branch contents match; it does not prove public CDN/HTTP availability, cache freshness, browser execution, or iPhone Safari acceptance.

## Product functionality represented in source

Research Intelligence has eight navigation areas: cases, sources, claims, market observations, customer insights, strategy, handoff, and reports. The local data model includes case/source/claim/market/customer/strategy/KPI/handoff/learning collections. The source includes IndexedDB persistence, localStorage fallback with readback verification, JSON backup import/export, CSV export, claim-evidence validation, and handoff/learning workflows.

The app is browser-local. It does not provide cross-device sync or cloud persistence. It does not automatically ingest/verify public sources, and it does not render or publish videos.

## Static source audit performed 2026-12-11

Read-only GitHub fetch of the three current main and gh-pages route files. Final scoped checks: 19/19 PASS.

- Office, Research and Creator main-source blob SHAs match their corresponding gh-pages route blobs: 3/3 PASS.
- Office, Research and Creator HTML IDs are unique: 3/3 PASS (98, 205 and 60 IDs respectively; zero duplicates).
- Research navigation has exactly eight tabs and eight corresponding sections: PASS.
- Office → Research, Research → Creator, and Creator → Research links exist: 3/3 PASS.
- Exact input-element inspection found no password/API-key/token/credential input controls in Office or Creator: PASS. (A broader text-only keyword scan was discarded because ordinary explanatory copy triggered a false positive.)
- Research source includes IndexedDB and localStorage fallback: PASS.
- JSON/CSV export and Handoff/Learning source features are present: PASS.
- Research page has no direct fetch(), XMLHttpRequest, or WebSocket call: PASS.
- Office approval handler is hard-locked with a warning and early return: PASS.
- PR #4 branch contains the corrected README and this release-status document: PASS.
- The focused Node suite contains 12 test definitions. The suite was read but was NOT executed in this audit.

Result: 19/19 scoped static assertions PASS. This is source inspection only; it is not a browser runtime, security penetration test, HTTP/CDN test, or iPhone Safari acceptance. Do not describe the 12-test Node suite as passed based on this read.

## Acceptance evidence

Previously recorded iPhone evidence: Japanese text displayed without garbling; JSON import showed IndexedDB write/readback success; CSV/JSON Japanese display was confirmed by the user. A source self-test and Node unit tests are not a substitute for full real-device acceptance.

## Remaining release gates

1. Live URL HTTP/CDN fetch and cache freshness.
2. iPhone Safari: create/edit a disposable case, source/claim evidence linking, strategy, KPI, handoff and learning in one case.
3. Export JSON, CSV and Markdown; open in iOS Files/Numbers; verify encoding and expected contents.
4. Close Safari fully, reopen the same URL, and verify persisted test records restore.
5. Test backup restore only with a disposable profile or a fresh backup; never overwrite the user's live workspace during acceptance.
6. Confirm API controls remain disabled, no credentials are stored, no automatic approval/posting is possible, and no spend/deploy action is triggered.

Record each item as PASS / FAIL / BLOCKED with dated evidence. Do not mark the release complete while any required gate remains BLOCKED or unverified.

## Safety boundary

PR #5 and PR #6 were merged to `main` on 2026-12-11; PR #8 was explicitly approved and merged to `gh-pages` on 2026-12-11 to publish the paired Creator assets. No GitHub Actions workflow was manually run. No paid service, API key, credential use, automatic posting, or other production external action was performed. Human approval remains required before any further public publishing.


## Verification update — 2026-12-11

- Current `main` Research Intelligence test source (`tests/research-intelligence.test.mjs`, blob `865f7b697a302538597b5b072a92c70b252050cd`) was executed case-by-case in an isolated V8 harness against the fetched `app/research-intelligence.html` inline functions (blob `f888b28995a4a81e756694a306611fb1f670647a`): 12/12 PASS. This is not the native Node.js `node --test` runner.
- The separate Creator Analysis Engine branch test source (`tests/creator-analysis-engine.test.mjs`, blob `5a3bf59e18349eb516c93eb35c62e7ea7d71b5aa`) was executed in the same isolated V8 harness against engine blob `ab6e053c12767cb95583c742c0e13a6b86a4fc4e`: 15/15 PASS.
- Combined focused harness results: 27/27 PASS across the two separate suites (Creator 15/15; Research 12/12). These were executed in an isolated V8 harness against freshly fetched `main` sources; do not treat them as native Node `node --test`, a single integrated suite, or full app/iPhone acceptance.
- Source parity recheck after PR #6: Office and Research routes still match main and `gh-pages` (2/2). Creator route intentionally does not match: main contains the new analysis engine UI; `gh-pages` remains the older page because no Pages update was authorized. Main HTML unique-ID checks: Office 98, Research 205, Creator 76; zero duplicates. Inline script syntax passed for Office (1), Research (1), Creator (2), plus the standalone Creator engine. Research static DOM references: 185 unique, unresolved 0; Creator: 35 unique, unresolved 0. Research navigation has 8 tabs and 8 corresponding sections. Research inline script has no direct fetch/XHR/WebSocket calls; Creator engine has no DOM/localStorage/event-listener or network primitive references.
- Remaining release gates: native Node test-runner execution, public HTTPS/CDN response, Safari force-close/reopen recovery, complete real-case Research→Marketing→Strategy→KPI→Handoff→Learning acceptance, and iOS Files JSON/CSV round trips. PR #5 and PR #6 are merged; no GitHub Actions, Pages update/deploy, API, credentials, paid service, or auto-posting was performed.


## Creator Analysis Engine Pages asset publication — 2026-12-11

- User explicitly approved publishing the paired Creator assets. PR #8 was squash-merged to `gh-pages` at 2026-12-11T14:29:46Z; merge commit `3e116a043951918bfd5702afddd685b01cbd99d6`.
- GitHub readback confirms `gh-pages/creator-intelligence.html` blob `fdca42e9a28c4a4e51602daed4ae6b1f442e2229` and `gh-pages/creator-analysis-engine.js` blob `ab6e053c12767cb95583c742c0e13a6b86a4fc4e`. The HTML references the paired relative script; both files are present at the Pages root.
- Branch/file presence is verified. Public HTTPS/CDN response, cache freshness, browser execution, and iPhone Safari acceptance are not yet verified. A web access attempt could not retrieve the public route; do not claim live delivery is healthy until an actual client can open it.
- PR #8 changed only the paired Creator HTML and engine assets. No GitHub Actions workflow was manually run; no credentials, paid service, external API, or auto-posting were used.


## Creator iPhone Safari first-render evidence — 2026-12-11

- User-provided screenshot confirms the published Creator route rendered in iPhone Safari. Visible: Creator Intelligence header and local-only notice, three navigation tabs, channel registration form, one saved channel and one editing recipe.
- Acceptance result: first-render/UI visibility = PARTIAL PASS. The screenshot does not verify the Creator Analysis Engine runtime, transcript analysis, SRT/VTT/TXT file import, JSON/CSV/Markdown file delivery, backup restore, or Safari restart recovery.
- No existing user data was edited, deleted, imported over, or replaced. The user has not yet provided a downloaded backup file for structural validation.
- The public route is therefore confirmed to render on the user's device, while independent CDN/cache diagnostics and the remaining workflow gates stay open.


## Creator backup scope — 2026-12-11 source audit

- Creator channel/recipe library uses localStorage key `mystery-lab-creator-intelligence-v1` and its top-level JSON backup/import controls.
- Analysis history uses a separate localStorage key `mystery-lab-creator-analysis-reports-v1` and separate 「分析データJSON保存 / 分析データJSON復元」 controls in the analysis tab.
- The top-level JSON backup does not include analysis-history reports. There is no single combined Creator backup file in the current source. Channel metrics CSV and per-report Markdown are also separate exports.
- Acceptance must save and restore both JSON files independently in a disposable profile. Do not import either backup over the user's live workspace during testing.
- Source refs: Creator HTML blob `fdca42e9a28c4a4e51602daed4ae6b1f442e2229`; channel/recipe and report storage keys read from the current HTML. Confirmed by source inspection 2026-12-11 JST.


## Creator JSON restore safety — 2026-12-12

- PR #10 was explicitly approved and squash-merged to `main` on 2026-12-11; merge commit `e8642c3ba446372b5498b81d0b53e2817cf447dd`.
- The Creator JSON restore path now snapshots the prior localStorage value, verifies the imported value by readback, rolls back on mismatch, and blocks editing/deletion if the rollback cannot be verified.
- A follow-up audit found the UI test fixture selected the first (external, empty) script tag and supplied an incomplete URL mock and incomplete recipe fixture. Corrections are isolated in draft PR #11; the fetched main app files were not changed.
- A local V8 harness executed the five Creator UI test cases against the fetched main HTML and the corrected test fixture: 5/5 passed. This is not the native Node `node --test` runner and does not establish iPhone Safari acceptance.
- Remaining acceptance: native Node runner, iPhone Files backup/restore in a disposable profile, CSV/Markdown output, Safari restart recovery, and end-to-end analysis with a user-owned sample.


## Creator restore and regression-test status — 2026-12-12

- PR #10 merged to main after explicit user approval; merge commit `e8642c3ba446372b5498b81d0b53e2817cf447dd`. Rollback/readback safeguards are present in the current Creator UI.
- Draft PR #11 corrects three issues in the Creator UI regression fixture: external empty script selection, missing URL constructor in the VM sandbox, and omitted required recipe reference fields.
- Re-fetched current main HTML and PR #11 test source were executed in an isolated V8 harness: 5/5 Creator UI cases passed. Engine syntax passed. Do not label this native Node test-runner success.
- iPhone acceptance remains partial: initial route render is evidenced by the user's screenshot; analysis, SRT/VTT/TXT import, separate JSON backups, CSV/Markdown delivery, disposable restore, and Safari restart recovery remain open.
- No GitHub Actions, deploy, paid service, credentials, external API, auto-post, or live-data import/overwrite was performed.


## Creator Intelligence v2 acceptance update — 2026-12-12

### Published source and backup contract

- Current main Creator HTML: `app/creator-intelligence.html`, blob `f0b01d622a0348fdd5078ce4e5137b171ba1184a`.
- Current gh-pages root Creator HTML was re-fetched and has the same blob SHA: `f0b01d622a0348fdd5078ce4e5137b171ba1184a`.
- Current main and gh-pages Creator engine JS both have blob SHA `ab6e053c12767cb95583c742c0e13a6b86a4fc4e`.
- The primary JSON backup is schema v2 and contains channels, editing recipes and analysis reports in one file. Legacy schema v1 channel/recipe backups remain importable without replacing analysis history. README's previous statement that no unified backup exists was stale and is corrected in this branch.

### iPhone Safari acceptance evidence

- User screenshots confirm schema v2 restore success: 1 channel, 1 editing recipe, 1 analysis report.
- User screenshots confirm legacy schema v1 restore success for channel/recipe, with analysis history unchanged.
- A later screenshot after Safari force-close/reopen shows 1 registered channel, 1 editing recipe and a saved analysis report card. Result: PASS for visible-record persistence across Safari restart.
- These screenshots do not establish CSV/Markdown export round trips through iOS Files, malformed JSON rejection on device, or storage quota/write-failure fault injection. These remain open.

### Test evidence and limits

- `tests/creator-composite-backup.test.mjs` contains 16 test callbacks, including actual application report, channel, recipe and library validators with valid/invalid fixtures.
- All 16 callbacks passed in an isolated JavaScript runtime with lightweight test/assert/fs/URL shims. Both Creator inline application scripts compile in the isolated syntax check.
- This is not native Node.js `node --test`; no GitHub Actions were run. Safari storage fault injection is not represented by the harness.
- No claim is made that analysis workflow, caption-file ingestion, CSV/Markdown Files round-trip or full Research→Marketing→Strategy→KPI→Handoff→Learning E2E is complete.

### Safety and release state

- PR #15 merged to main (Creator schema v2); PR #16 merged to gh-pages (published Creator v2 HTML).
- PR #17 remains Draft/Open/Unmerged. It carries regression tests and acceptance-document updates only; it must not be merged without explicit approval.
- No GitHub Actions, new Pages publication, deploy, paid service, credentials, external API, live-data deletion, or automatic posting was performed in this checkpoint.
- Remaining gates: native Node test runner (without GitHub Actions), iOS Files CSV/Markdown round-trip, on-device malformed JSON rejection, storage failure/rollback injection, analysis/caption E2E, and full Research workflow acceptance.


### Focused regression harness rerun — 2026-12-12

Fresh GitHub readback followed by isolated JavaScript execution against the fetched sources:

| Suite | Source under test | Result |
|---|---|---:|
| Creator Analysis Engine | `app/creator-analysis-engine.js` | 15/15 PASS |
| Research Intelligence | `app/research-intelligence.html` | 12/12 PASS |
| Creator composite backup | `app/creator-intelligence.html` + branch test | 16/16 PASS |
| **Total** | **3 separate suites** | **43/43 PASS** |

- The Creator Analysis Engine suite covers timestamp parsing, SRT/VTT conversion, transcript signal analysis, evidence ledger, Markdown provenance, visual/audio observations and timestamp anomalies.
- Research Intelligence suite covers schema validation, legacy normalization, priority scoring, same-case evidence links, audit output, CSV formula neutralization, IndexedDB readback, localStorage fallback and storage failure refusal.
- Creator composite-backup suite covers schema v2 export/import, schema v1 compatibility, actual report/channel/recipe/library validators, malformed input ordering, confirmation cancellation, size limits and dual-store rollback guards.
- Execution used an isolated JavaScript harness with lightweight test/assert/fs/vm/URL shims. This is not native `node --test`, not a full browser DOM run, and not Safari storage fault injection. No GitHub Actions were run.


### Creator export regression tests — 2026-12-12

- Added `tests/creator-download-export.test.mjs` with five checks against the actual inline application functions extracted from `app/creator-intelligence.html`.
- Refactored channel CSV generation into the named pure helper `buildChannelCsv(channels)`; the UI button now calls that helper and downloads its output. CSV remains UTF-8 BOM + quoted cells + CRLF, with formula-prefix neutralization.
- Extracted the existing download filename sanitizer as `safeDownloadFilename(name)`; the shared download helper uses it for both Creator UI sections.
- Fresh isolated run: 5/5 PASS (BOM/header, quoting/line breaks, formula neutralization, reserved/path filename cleanup, 120-character filename bound).
- Re-ran Creator composite-backup suite against the modified HTML: 16/16 PASS; both inline application scripts parse.
- Together with the previously rerun Creator Analysis Engine 15/15 and Research Intelligence 12/12 suites, current focused regression total is **48/48 PASS**. All are isolated JS harness runs with shims, not native Node `node --test` or full Safari UI tests.
- The CSV file's actual save/open behavior in iOS Files is still an on-device acceptance gate; source-level CSV generation passing does not claim that device round-trip is verified.


### iPhone CSV file round-trip evidence — 2026-12-12

- User uploaded the CSV exported from the iPhone workflow. The exact file was inspected from the conversation attachment: 401 bytes; UTF-8 BOM present; one CRLF data row; no bare LF; 10 header columns and one data record; UTF-8 decoding and CSV parsing succeeded with Japanese channel metadata, URL, period, source, estimated metric type, checked date and format intact.
- This confirms the uploaded CSV file itself is readable and structurally valid. It does not prove that Numbers/Excel renders every field as intended or that every possible CSV input round-trips.
- Added a sixth focused regression test using a non-personal fixture to verify Japanese channel metadata across all ten exported columns. Latest isolated run: **6/6 PASS**.
- Earlier focused total was 48/48; with the new Japanese metadata test the updated total is **49/49 isolated regression callbacks** (15 Creator engine + 12 Research + 16 composite backup + 6 CSV/download).
- The new run used an isolated JS harness with lightweight Node test/assert/fs shims, not native `node --test`, full browser DOM, or iOS Numbers/Excel rendering.


### Caption-file parser regression coverage — 2026-12-12

- Added two focused tests against the actual `CreatorAnalysisEngine.parseCaptionFile`: plain TXT with UTF-8 BOM + CRLF normalization, and empty/untimed TXT safety.
- The complete Creator Analysis Engine suite now runs **17/17 PASS** in an isolated JavaScript harness.
- Updated focused total: **51/51 PASS** (Creator Engine 17, Research 12, Creator composite backup 16, CSV/download 6).
- This confirms source-level parser behavior for SRT, WebVTT and TXT fixtures. Actual iPhone file-picker selection, 2 MiB limit behavior, and analysis report creation from a user-owned file remain device acceptance items.


### Caption picker / file-size guard tests — 2026-12-12

- Added three checks to the Creator composite backup suite: picker advertises VTT/SRT/TXT only; files above 2 MiB are rejected before `File.text()` and the picker resets; successful parse populates the transcript only after parser completion and reports errors.
- The expanded Creator composite suite ran **19/19 PASS** in an isolated JavaScript harness using URL and Node-test shims.
- Updated focused total: **54/54 isolated regression callbacks** (Creator Analysis Engine 17, Research Intelligence 12, Creator composite backup + caption picker 19, CSV/download 6).
- These are source-level checks, not a native Node runner or actual iPhone file-picker / transcript-analysis E2E.


### iPhone Safari analysis-report persistence — 2026-12-12

- User supplied an iPhone screenshot after reloading Creator Intelligence and reopening the 「編集パターン研究」 tab.
- The post-reload screen visibly contains the 「分析結果」 section with two saved report cards and their metadata, plus the explanatory empty-state note for additional results. This is direct device evidence that analysis reports remain available after a Safari page reload.
- Combined with the earlier user screenshot showing the generated analysis report content, this closes the previously listed Creator report save/reload acceptance gate.
- Scope is limited to the visible saved reports in this browser profile. It does not prove persistence after clearing Safari website data, private browsing, a different device/browser, or storage quota exhaustion.


### Caption picker hardening + fresh source audit — 2026-12-12

- Hardened the actual Creator file-picker handler: it now rejects extensions other than VTT/SRT/TXT, rejects zero-byte files, retains the 2 MiB pre-read limit, resets the input on rejection, and does not replace the existing transcript before a successful parse.
- Added two regression cases for unsupported extensions and empty files. Fresh isolated run of the complete Creator composite-backup + caption-picker suite: **21/21 PASS**.
- The focused combined count is now **56/56 callbacks** across Creator Analysis Engine 17, Research Intelligence 12, Creator composite backup/caption picker 21, and Creator CSV/download 6. The 21-case composite suite was rerun after the latest code change; the other three suite counts are carried forward from the previous recorded runs, not newly rerun in this checkpoint.
- Fresh static audit of current branch and the unchanged Office/Research source assets: Office JS 1/1, Research JS 1/1, Creator JS 2/2 parse; unique HTML IDs 98/98, 205/205, 76/76; unresolved static element references 0 across all three apps.
- Remaining real-device gates: select a real VTT/SRT/TXT through iPhone Files and analyze it; open Creator Markdown and CSV in Files/Numbers; complete Research Intelligence end-to-end case/source/claim/evidence/strategy/report flow on iPhone. Native Node `node --test`, storage-quota fault injection, and public CDN/device-cache verification also remain open.
- No GitHub Actions, merge, deploy, credential, paid API, external service, or auto-post was used.


### iOS Files picker compatibility follow-up — 2026-12-12

- User-provided iPhone screenshot shows the downloaded `mystery-lab-caption-test.srt` visible in Files but not selectable from the web file picker.
- Removed the HTML `accept` filter from the Creator caption file input. iOS/Safari may classify SRT with an inconsistent MIME type and filter it out even when the extension is allowed; letting Files show all files avoids relying on that MIME classification.
- Kept strict post-selection validation for `.vtt`, `.srt`, and `.txt`, plus the empty-file and 2 MiB checks. The selected file is still rejected unless its extension is supported.
- Source re-read confirms the input no longer has an `accept` filter and extension validation remains in place. Commit: `b7da6e99d616970fe095cfa91e66ab7730707c9e`.
- This is a source-level compatibility fix, not yet confirmed on the user's iPhone. Public deployment remains unchanged; PR #17 remains Draft/Open/Unmerged.


### iPhone caption-picker usability follow-up — 2026-12-12

- Added visible inline guidance directly beneath the caption file picker: if iPhone Files does not allow selecting an SRT item, users can paste the subtitle body into the existing 「字幕・文字起こし」 field. Supported file types remain VTT/SRT/TXT and 2 MiB maximum.
- Added a regression assertion that the picker has no HTML `accept` filter (avoids iOS MIME classification filtering SRT) and that the paste fallback remains visible.
- Existing strict post-selection extension, zero-byte, 2 MiB, and successful-parse-before-transcript-replacement checks remain unchanged.
- Source commits created on PR #17 branch; awaiting fresh suite execution and iPhone confirmation. No merge or deployment performed.


### Caption-picker regression test correction — 2026-12-12

- A source review found one stale assertion that still expected the removed HTML `accept` filter, conflicting with the iOS Files compatibility fix. Replaced it with an assertion that the input remains unfiltered and the post-selection VTT/SRT/TXT extension allowlist remains active.
- Corrected the regex to test the actual `accept` attribute token (word boundary), not a literal backslash sequence.
- Re-ran all 22 callbacks in `tests/creator-composite-backup.test.mjs` against the freshly re-fetched current app source in an isolated JavaScript harness: 22 PASS / 0 FAIL. This harness is not native Node `node --test`; four validator cases used a lightweight URL shim.
- No production deployment or merge. PR #17 remains Draft/Open/Unmerged.


### Research Intelligence regression audit — 2026-12-12

- Corrected the case Markdown report's final review heading from a duplicate section 9 to section 13, preserving the existing 13-section report order and data content.
- Expanded `tests/research-intelligence.test.mjs` from 12 to 19 cases. New coverage includes tab/section parity, form/submit-handler parity, Marketing Brief source/section contracts, KPI → Production Handoff/Learning relationship preservation, sequential report headings, actual Marketing Brief filtering against mixed-case/mixed-segment fixtures, and duplicate-ID/static-selector integrity.
- A first run exposed a stale Marketing Brief test expectation (it expected sections 9/10 where the actual report correctly uses 8/9). Corrected the test to match the existing output and added explicit checks for sections 10 and 11; no production behavior was weakened to make the test pass.
- Freshly fetched branch source passed inline JavaScript syntax compilation. All **19/19 test callbacks PASS** in an isolated V8 harness using compatibility shims for `node:test`, `assert/strict`, and `vm`. This is not native Node `node --test` and is not a browser/iPhone end-to-end test.
- DOM audit: 205 HTML IDs, 0 duplicates; 185 unique static script selectors, 0 unresolved IDs; 8 navigation tabs map to 8 sections; 9 forms have 9 submit handlers.
- PR #21 remains Draft/Open and unmerged. It targets `main`; source branch is 5 commits ahead / 0 behind at the latest compare. No merge, deployment, GitHub Actions, paid service, credentials, external API, automatic posting, or live-user-data modification was performed.
- Remaining release gates: native Node runner, iPhone Safari disposable-case Research workflow, real iPhone VTT/SRT/TXT file picker and analysis, JSON/CSV/Markdown round trips through iOS Files, storage-failure fault injection, and live HTTPS/CDN verification. Existing live records must not be overwritten for tests.


### Cross-module regression and Pages source parity audit — 2026-12-12

- Re-ran all five current application regression suites against freshly fetched `main` sources in isolated V8 execution harnesses: Research Intelligence 19/19, Creator Analysis Engine 17/17, Creator composite backup/caption picker 22/22, Creator UI 5/5, Creator CSV/download 6/6. Combined result: **69/69 callbacks PASS**.
- Harnesses used compatibility shims for Node test/assert/VM and, where needed, a minimal URL shim. This is not native `node --test`, not GitHub Actions, and not real-browser/iPhone acceptance.
- Re-fetched main and gh-pages for four deployed source assets. Blob SHA parity: Office `a1d3b5e4ed4cd156cfada413f6ffeebbb9b87af5`; Research `f888b28995a4a81e756694a306611fb1f670647a`; Creator `2d7fbb485b7efeca2e8ef6f04530a05eac270900`; Creator Analysis Engine `ab6e053c12767cb95583c742c0e13a6b86a4fc4e`.
- Fresh syntax compilation: Office 1/1, Research 1/1, Creator 2/2 inline scripts, Engine 1/1. HTML ID audit: Office 98/98 unique, Research 205/205 unique, Creator 76/76 unique. Static DOM selector audit: Research 185 unique selectors / 0 missing IDs; Creator 35 unique selectors / 0 missing IDs.
- GitHub branch parity does not establish that the public HTTPS URL or CDN cache is serving the same bytes to every device. Live URL/CDN and iPhone Safari acceptance remain open.
- No source changes were made to Office, Creator, or the Creator Analysis Engine in this audit. No merge, deploy, GitHub Actions, credentials, external API, paid service, automatic posting, or real-data mutation was performed.
