# iPhone Acceptance & Recovery Checklist v1

This checklist is the release gate for the local-first Research Intelligence workspace and the Mystery Lab AI office entry point. Source-level checks do not replace these real-device checks.

## Preconditions

- For the current PR #32 integration acceptance, open the isolated preview in an ordinary (non-Private) iPhone Safari tab: https://mystery-lab-ai-integration-pr32-preview.onrender.com/ . Do not use the published app for fixture imports. Render readback on 2026-12-18 19:42 JST: service `srv-dcgqq2dbedkc73c8a450` is on branch `integration/research-office-creator-20261216`, with auto-deploy OFF; deployment `dep-dcigs3on74is7389a8n0` is LIVE and serves branch HEAD `511e98f387d98c18654b04b6dfc7012fd8c0aa2a`, including application/test source commit `f63d3cda30beb696505cc8b42dcd2fe855e72e46`. This is deployment metadata, not browser acceptance; the web inspection tool could not load the URL, so verify the visible route on iPhone before importing disposable fixtures. Use synthetic/disposable data only.
- Open Research Intelligence from the preview entry page.
- Use disposable fixture data only. Export a JSON backup first if any user data exists; never replace real records with fixtures.
- Keep the same ordinary Safari tab/profile for the entire sequence. Do not use Private Browsing for the restart-persistence test, do not close all Private tabs, and do not clear website data/history.
- To test restart recovery, force-quit Safari and reopen the same preview URL in the same ordinary Safari profile. Confirm the disposable test records remain. Record iOS/Safari version and date with results.

## Acceptance sequence

1. **Navigation:** Open the office home page, open an employee card, open Research Intelligence, and return to the home page. Confirm no clipped controls or horizontal overflow at normal iPhone zoom.
2. **Create a disposable case:** Add one research case, one source, and one claim. Attach the source to the claim using the selector. Save, leave the tab, return, and confirm the records remain.
3. **Evidence integrity:** Run the evidence-link audit. Confirm a claim linked to a source in the same case is not reported as broken. Confirm an unlinked test claim is reported as unlinked. Do not interpret a clean reference audit as proof that the source supports the claim.
4. **Marketing/strategy:** Add a customer insight and market observation. Create a strategy/experiment item and link only same-case records. Leave one priority rating blank and confirm no priority score is shown; fill all five ratings and confirm a score appears.
5. **KPI → handoff → learning:** Add a KPI actual result with definition, period and source. Create a production handoff linked to the strategy. Add a learning record linked to the KPI result. Confirm all three appear in the case report.
5a. **Legacy handoff compatibility (disposable workspace only):** Start from a disposable workspace containing an older handoff with no `strategy_id`. Use 「JSONを追加統合」 to add an unrelated valid case. Confirm the old handoff remains and the new case is appended. Then try a newly imported handoff without `strategy_id` and confirm it is rejected before persistence. Confirm a non-empty but broken strategy reference is also rejected. Never perform this check in the live workspace.
5b. **Legacy handoff fixture sequence:** In a disposable persistent profile only, use 「JSON読込」 to seed `tests/fixtures/research-merge-legacy-handoff.json` into an empty test workspace (it contains one case and one Handoff intentionally missing `strategy_id`). Then use 「JSONを追加統合」 with `tests/fixtures/research-merge-valid.json`. Confirm 9 records are added and the original legacy Handoff remains unchanged. Finally import `research-merge-id-conflict.json` and `research-merge-broken-reference.json` as additive fixtures; both must be rejected and all counts remain unchanged. This sequence must never touch the user's real Safari profile.
5c. **New handoff validation fixtures:** Still in the same disposable profile, attempt additive import of `tests/fixtures/research-merge-new-handoff-missing-strategy.json`; it must be rejected with a missing strategy-link error and leave every collection count unchanged. Then attempt `tests/fixtures/research-merge-handoff-broken-strategy.json`; it must be rejected for the missing strategy target and leave counts unchanged. These are additional fixture files added on 2026-12-15 to make the new-record-only Handoff rule directly testable on-device.
6. **JSON backup round trip:** Export a JSON backup to Files. Confirm the file exists. Import it into a disposable empty workspace or a second browser profile only after safeguarding any real records. Confirm counts and links survive.
7. **CSV/Markdown:** Export CSV files and the case Markdown report. Open them in Files/Numbers and check Japanese text, commas, quotes, line breaks and formula-like text (for example `=1+1`) remain safe.
8. **Recovery path:** With a test backup, exercise import while IndexedDB is unavailable or blocked if a safe test profile is available. Confirm the verified localStorage fallback is reported. If both storage paths fail, confirm the current workspace remains unchanged and an error is shown.
9. **Restart recovery:** In the same ordinary (non-Private) Safari profile, force-quit Safari without clearing website data, reopen the same preview URL, and confirm test records restore. A new Private Browsing session is a different storage context and is not a valid persistence test. Repeat after iOS restart only if convenient. Export a fresh JSON backup after acceptance.
10. **Safety:** Confirm no API-key input, no external API execution, no automatic approval, no automatic posting, and no spend/deploy controls are active.

## Result record

Record each item as PASS / FAIL / BLOCKED with evidence (screen recording or screenshots only if the user chooses to retain them). Note that Safari storage may be evicted; a JSON backup is still required. This checklist does not assert cross-device sync, cloud persistence, 24/7 uptime, source-truth validation, or production publishing.


## PR #25 branch-only acceptance gate — 2026-12-15

The published URL above serves the current `gh-pages` branch, not the unmerged PR #25 feature branch. Therefore it can be used for the existing published-app checks, but it **cannot** verify the new `JSONを追加統合` control or the six PR-only fixtures (including the two additional Handoff rejection cases added on 2026-12-15).

For PR #25 acceptance:
- Do not run steps 5a/5b against the published production route unless a separate, approved preview is confirmed to serve the exact PR head commit.
- The preview must be isolated from the live workspace and must identify its exact source commit in the result record.
- No GitHub Pages publication, deployment, merge, or live workspace import is authorized by this checklist.
- **Status update 2026-12-15 JST:** An isolated Render static-site preview is now confirmed LIVE at `https://mystery-lab-ai-pr25-preview.onrender.com/`, serving branch `feat/non-destructive-json-merge-20261213` from deployed source commit `cb85920e584a4a4bdba9b853477da284aec94bc8` (deploy `dep-dcg9h0ks728c73c92lfg`). Subsequent branch commits in this session are documentation-only and do not change the deployed app files; the preview's app source remains the verified PR #25 application revision. Auto-deploy is OFF. The preview uses a separate origin from GitHub Pages, so its browser storage is separate; use disposable test data only and never import the user's production backup. PR #25 steps 5a/5b are now **READY FOR MANUAL IPHONE ACCEPTANCE**, not PASS. Verify the URL and visible branch-only `JSONを追加統合` control before testing. If the page does not load or the control is absent, stop and report BLOCKED.
- **User-device evidence 2026-12-15 JST — preview storage self-test:** The user opened the isolated PR #25 Render preview in iPhone Safari and supplied a screenshot showing the built-in 「保存機能セルフテスト」 result **4 PASS / 0 FAIL / 0 SKIP**. The visible result text reports legacy JSON v0.1 compatibility (required fields supplemented without destroying data), IndexedDB save/read/delete and preservation checks, and localStorage fallback save/read/delete. This is a PASS for the preview's built-in storage self-test only. It does not establish JSON additive merge fixture acceptance (steps 5a/5b), CSV ZIP export/open in Files, force-close/reopen persistence, or full Research workflow acceptance. No user records were entered or imported in this test.
- The ordinary published-app checks above remain separate from PR #25 branch acceptance.


## Current known limits

- Research and office data are stored in the browser on that device; there is no cloud sync.
- Public sources are not automatically ingested or independently verified by the app.
- Production video rendering and posting remain external workflows.
- Human review is required for legal/quality decisions and public release.


## Creator Intelligence acceptance — paired Pages release 2026-12-11

Use the published Creator route and disposable test records only. The app stores data in this browser; export a JSON backup before any test that could affect existing records.

1. Open `https://tomatoto1977-hue.github.io/mystery-lab-ai/creator-intelligence.html` in iPhone Safari. Confirm the page loads without a missing-engine error and that the tabs and controls fit the screen.
2. Add a disposable channel with a clearly marked test name, HTTPS channel URL, sample monthly views, period, source, metric type and checked date. Save, edit, and delete only that disposable record; confirm counts update.
3. Add one disposable editing recipe linked to that channel. Confirm the channel selector and recipe list work.
4. Paste a short timestamped transcript and run analysis. Confirm a report is created with transcript counts, markers, evidence ledger and limitations. Confirm the report does not claim to have watched the linked video or independently verified facts.
5. Import a small test SRT or VTT file (under 2 MB) and confirm timestamp conversion. Test TXT input separately. Do not use copyrighted full transcripts; use a short excerpt you own or have permission to test.
6. Reopen the report from history. Save the top-level 「完全バックアップ(JSON)」 file to Files. Confirm the single schema v2 file contains `channels`, `recipes`, and `reports`. Also export the report as Markdown and channel metrics as CSV; check Japanese text, commas and line breaks in Files.
7. In a disposable empty Safari profile only, restore the schema v2 file with 「JSON読込」 and confirm the replacement prompt. Verify channel, recipe and report counts, then reopen a report. Separately test a legacy schema v1 channel/recipe JSON and confirm existing analysis history remains unchanged. Never test restore by replacing the user's live workspace.
8. Close Safari fully, reopen the same Creator URL, and confirm the disposable records and report history persist. Record PASS / FAIL / BLOCKED with iOS/Safari version and date.

Source-level checks and GitHub branch readback do not replace these device tests. If the route does not load, record the exact error and stop before importing or editing any existing records.

## Creator route first-render evidence — 2026-12-11

- Result: PARTIAL PASS for step 1 only. A user-provided iPhone screenshot shows the Creator Intelligence page rendered in Safari, with the channel registration form, navigation tabs, one registered channel and one editing recipe visible.
- This confirms the route's initial page render on the user's device. It does not prove that the analysis tab executes correctly, that VTT/SRT/TXT import works, that exports can be saved/opened in Files, or that data survives Safari force-close/reopen.
- Existing user data was not edited, deleted, or replaced during this check. No JSON import/restore was performed.
- Next acceptance actions remain: test the analysis tab with a short owned sample transcript, save separate channel/recipe JSON and analysis-history JSON backups to Files, verify CSV/Markdown exports, then test recovery only in a disposable profile.


## Creator Intelligence unified backup v2 — published source status (2026-12-12)

PR #15 is merged to `main`; PR #16 is merged to `gh-pages`. GitHub Contents API readback confirms the published root `creator-intelligence.html` blob matches `main` `app/creator-intelligence.html` exactly (`f0b01d622a0348fdd5078ce4e5137b171ba1184a`). The Creator analysis engine blob also matches (`ab6e053c12767cb95583c742c0e13a6b86a4fc4e`). This proves GitHub branch source parity, not live CDN or iPhone Safari acceptance.

1. The top-level 「完全バックアップ(JSON)」 exports one schema v2 file containing channels, editing recipes, and analysis reports.
2. Save the downloaded file in iPhone Files and confirm it is non-empty. Do not delete the existing schema v1 backup.
3. In a disposable Safari profile, use 「JSON読込」 and select the schema v2 file. Confirm the in-app replacement prompt. Verify all three record counts and reopen at least one report.
4. Import a schema v1 channel/recipe backup in a separate disposable profile. Confirm it restores channels/recipes and leaves analysis history unchanged.
5. Attempt to import a deliberately malformed v2 backup in a disposable profile. Confirm validation rejects it before writing. If storage readback fails, verify both stores roll back and existing data remains intact.
6. Repeat Safari force-close/reopen and verify both channel/recipe and analysis history persist.
7. Keep the separate analysis-history JSON controls available for selective recovery.

Acceptance remains BLOCKED until tested on iPhone Safari. Do not import a backup into the live workspace for this test. The published UI must display 「完全バックアップ(JSON)」; if it does not, stop and reload/check the route before doing anything with stored data.

## Backup validation evidence — 2026-12-12

- User-provided schema v2 JSON was parsed and structurally checked: `schema_version=2`; channels=1; recipes=1; reports=1; IDs unique; recipe channel reference resolves; report required top-level keys present; file below 5 MiB. This confirms structure and record presence, not semantic completeness of every field.
- The included recipe has empty descriptive fields and the report has empty title/video URL/channel metadata. The backup faithfully preserves those blanks; users should complete missing metadata where useful before relying on the records for research.
- The Node test file now extracts and exercises the actual `validStoredReport` function from the application source with one valid fixture and three invalid cases (malformed date, score above 100, missing nested evidence). The full seven test callbacks were executed in an isolated JavaScript runtime with lightweight Node test/assert/fs shims: 7 PASS / 0 FAIL. This is not the native Node test runner and does not simulate Safari storage failures.
- iPhone Safari restore has subsequently been performed by the user on the active browser profile after the backup was supplied. The screenshots establish that the v2 restore and legacy v1 restore completed with the displayed record counts; they do not establish disposable-profile isolation.


## iPhone Safari restore evidence — 2026-12-12 (user screenshots)

- Schema v2 restore: PASS, user-provided Safari screenshot shows the native confirmation prompt followed by success alert reporting 1 channel, 1 editing recipe, and 1 analysis report.
- Legacy schema v1 restore: PASS, user-provided Safari screenshot shows the success alert reporting channel and recipe restored and analysis history unchanged.
- The page remained rendered after each operation; the channel list showed the restored channel. This is direct user-device evidence for both import paths and the visible success messages.
- The restore screenshots do not establish disposable/private-profile isolation, malformed-file rejection, or simulated storage quota/write-failure rollback. A later screenshot supplied on 2026-12-12 after Safari was fully closed and reopened shows the restored channel (1), recipe (1), and a saved analysis report still present. Force-close/reopen persistence is therefore PASS for the visible records.
- User action confirms the replacement warning was displayed before the v2 restore. The test is not evidence that the user created or retained a separate backup of all pre-test browser data.
- Source tests were extended with five additional checks for 5 MiB rejection ordering, parse-before-write, cancel-before-write, legacy analysis-history preservation, and dual-store readback/rollback handling. All 16 test callbacks passed in an isolated JS runtime with lightweight Node test/assert/fs/URL shims. The suite now executes the actual channel, recipe, library, and report validators against valid/invalid fixtures, in addition to import-order and rollback guards. This is not native `node --test` and not a Safari storage-failure simulation.
- Current acceptance: first render PASS; schema v2 restore PASS; legacy schema v1 compatibility PASS; Safari force-close/reopen persistence PASS for visible channel/recipe/report records. Analysis workflow and caption-file inputs, CSV/Markdown export round-trip through iOS Files, malformed JSON rejection on-device, and storage quota/write-failure rollback fault injection remain unverified.

- Additional validator coverage: actual `validChannel`, `validRecipe`, and `validateLibrary` functions accept linked valid fixtures and reject duplicate IDs, unresolved channel references, insecure URLs, and invalid calendar dates. Total isolated test callbacks: 16 PASS / 0 FAIL.


## Safari restart persistence — 2026-12-12 (user screenshot)

- User supplied an iPhone Safari screenshot after force-closing and reopening Safari. Creator Intelligence displayed 1 registered channel, 1 editing recipe, and a saved analysis report card in the report list.
- Result: PASS for persistence and redisplay of these visible records after Safari restart. This is direct user-device evidence; it does not prove every report field is intact or that a fresh analysis can be rerun.
- The screenshot does not verify CSV/Markdown export or opening those files in iOS Files. Those remain open.


## Research Intelligence Safari restart persistence — 2026-12-15 (user screenshot)

- User supplied the screen immediately after step 3 (force-quit Safari and reopen the same preview in the same ordinary Safari profile).
- The reopened Research Intelligence page displays 1 investigation case, 1 source/material, 1 claim, and the registered record `PR #25 disposable merge acceptance fixture` (`ML-PR25-FIXTURE-CASE-20261214-A`).
- Result: PASS for persistence and redisplay of these visible Research Intelligence records after Safari restart, following the documented ordinary-profile procedure. This screenshot confirms visible counts and the case title/ID; it does not prove every field in each record or all other storage collections.
- CSV ZIP extraction was separately confirmed in iOS Files (nine CSV items). At the time of this earlier note, CSV content viewing was unverified; the later nine-file screenshot inspection is recorded below.


## iPhone CSV content inspection — 2026-12-15 (user screenshots)

- User supplied nine iPhone screenshots showing CSV table previews from the exported ZIP. The visible headers/fixture rows correspond to all nine exported files: `cases.csv`, `sources.csv`, `customer-insights.csv`, `market-observations.csv`, `strategy-items.csv`, `kpi-actual-results.csv`, `production-handoffs.csv`, `learning-records.csv`, and `claims.csv`.
- Result: PASS for opening/viewing all nine CSVs and confirming that each displays a header row plus the disposable fixture record(s). The screenshots show only the horizontally visible portion of wide tables; they do not prove every column/value, complete row counts, formulas/import behavior in Numbers, or semantic correctness of the fixture data.
- The fixture rows intentionally contain placeholder text such as `Fixture only`, `Fixture segment`, and `unassessed`. They are test data, not researched market facts, verified evidence, or assessed KPIs.
- Combined with the earlier iOS Files ZIP extraction screenshot (nine items) and ordinary Safari force-quit/reopen screenshot (visible case/source/claim counts restored), the user-device checks now establish: ZIP extraction PASS; nine CSV files opened and previewed PASS (visible portions only); Safari restart persistence PASS for visible Research case/source/claim records. Full-column inspection, actual Numbers import/edit round-trip, and complete record-field comparison remain unverified.


## Latest PR #25 preview readback — 2026-12-15 JST

The isolated Render preview now serves the exact PR #25 HEAD `355a81340de3853fad7fb22db5a324acc609bba6` (LIVE deploy `dep-dcgjklq9lscs73d1tdig`; service `srv-dcg6r93ncjis73fpfg10`; autoDeploy OFF). This supersedes the earlier branch-only preview note that listed commit `cb85920e584a4a4bdba9b853477da284aec94bc8` as the served app revision. User-provided iPhone screenshots confirm 4/4 storage self-tests, restart redisplay of visible disposable records, ZIP extraction, and all nine CSV table previews (visible columns only). Exact-HEAD native Node tests, full-column/Numbers round-trip, and complete browser DOM acceptance remain unverified. Test fixtures only are expected at this stage; no real research data is required for completion.


## PR #32 integration acceptance route — 2026-12-17

- Current isolated preview: `https://mystery-lab-ai-integration-pr32-preview.onrender.com/` (Render service `srv-dcgqq2dbedkc73c8a450`, autoDeploy OFF).
- Verified branch: `integration/research-office-creator-20261216`; verified source commit: `978d9331862e0bcd3cf8127438a606f91d052c18`. GitHub branch-to-commit comparison is identical (ahead 0 / behind 0); Render LIVE deploy metadata identifies the same commit (`dep-dch4nketlv9c73809jd0`). This confirms source/deploy metadata parity, not browser acceptance.
- Use this route for the Research/Office integration sequence above and the Creator sequence below, with synthetic/disposable records only. The preview allowlist is `0.0.0.0/0`; never enter personal, confidential, or production records.
- PR #25 URLs and acceptance evidence elsewhere in this document are historical records and must not be used as the current PR #32 test route.
- Current status: READY FOR MANUAL IPHONE ACCEPTANCE, not PASS. Record iOS/Safari version, date, each result as PASS/FAIL/BLOCKED, and evidence. Stop if the visible app does not match the Office/Research/Creator integration or if the deployed commit cannot be verified.
- No production publish, merge, GitHub Actions run, or automatic deployment is authorized by this checklist.


## Current PR #32 acceptance evidence and release gate — 2026-12-17 JST

### Exact source and preview identity
- Repository: `tomatoto1977-hue/mystery-lab-ai`; PR #32 remains OPEN / DRAFT / UNMERGED.
- Branch: `integration/research-office-creator-20261216`; current documentation HEAD before this update: `ceb9a3b2d8255176cc6ae2d039da12bf03371201` (README status refresh); app baseline: `a28c2bc5483b14a0e0de46837bbb36d7ca0d7115`.
- App blobs read from current branch: Office `3e7024657f8654b0a3653d7e2d52b247d95545e2`, Research `bcfad95eb27042b303e3091eedb8dce2a3ff4e85`, Creator `90c90a5caf9c01cfdcb6765b6e1bc8db411ae9a6`, Creator engine `1458abe7612ac8f2b85809c428d1eb35bc9d360b`.
- Render isolated preview: https://mystery-lab-ai-integration-pr32-preview.onrender.com/ ; service `srv-dcgqq2dbedkc73c8a450`, autoDeploy OFF. Latest deployment `dep-dchniak0916s73du8r7g` is LIVE and reports app commit `a28c2bc...`. Deployment metadata is not a substitute for full browser acceptance.
- Preview IP allowlist is `0.0.0.0/0`; use synthetic/disposable records only. No personal, confidential, or production data.

### User-device acceptance evidence — 2026-12-17
- Creator detail report: PASS. User screenshot shows channel 「あるごめとりい」, title 「生配信で実力を証明するはずだった韓国の天才受験生」, analysis timestamp 2026/12/17 14:48:44, data sufficiency 「十分」, 124 caption rows, 124 timecodes, 2,133 words, estimated 113 words/min.
- Creator reload persistence: PASS for visible history record. After Safari reload, the same report card and details remained visible. Evidence files: IMG_7977.png (detail), IMG_7979.jpeg (history list after reload), IMG_7980.png (same detail redisplayed after reload).
- The 100/100 structural signal is explicitly marked 「比較用」; it is not a quality certification score. The screenshots do not expose the complete history-card quality predicate or prove every stored field.
- Earlier Research device evidence remains scoped: Safari restart redisplay of visible disposable records; ZIP extraction and opening all nine CSV files in iOS Files. Full Numbers edit/import round-trip, hidden columns and complete value parity remain unverified.

### Current test-source inventory
- Creator: 23 test definitions; Research: 53; Office HTML safety: 10; navigation: 1 definition covering two routes. Total: 87 definitions. These are source counts, not execution results.
- Native `node --test`: NOT RUN. GitHub Actions intentionally unused.
- Earlier isolated V8 harness results are historical and must not be represented as native Node suite results or as proof that all current-head test definitions were executed.

### Static and security review status
- Last exact-source syntax scan: Office, Research and Creator inline scripts parsed; duplicate HTML IDs were zero.
- Office references Tailwind CDN, Chart.js CDN, Lucide CDN and Google Fonts. No Content-Security-Policy meta was found in the three HTML documents.
- Full browser DOM/XSS execution, source-wide sink audit, CSP compatibility design, CDN/supply-chain integrity review, privacy, offline behavior and storage-expiry assessment remain OPEN.

### Remaining release blockers
1. Run native `node --test` for the four current suites in a supported local/test environment without invoking GitHub Actions.
2. On the current app baseline, finish Creator sample import, incomplete-recipe generation rejection, schema-v2 JSON save/re-import, CSV save/open, and analysis-history empty/unregistered-channel behavior.
3. Reconfirm Research additive merge/replacement and nine-file CSV export on the current preview; do not overstate the earlier visible-fixture evidence.
4. Complete security/privacy/CDN/CSP review and record owner release decision.

### Safety boundary
- PR #32 remains OPEN / DRAFT / UNMERGED. No merge, production publication, auto-deploy enablement, GitHub Actions, credential use, paid service, external API or automatic posting.
- This checklist records verified results and open gaps; it does not authorize release.
- Source/evidence date: 2026-12-17 JST. User-provided screenshots and GitHub/Render readbacks are the evidence sources.


## Additional source security review — 2026-12-17 JST

- Re-read the exact current app blobs (Office `3e7024657f8654b0a3653d7e2d52b247d95545e2`, Research `bcfad95eb27042b303e3091eedb8dce2a3ff4e85`, Creator `90c90a5caf9c01cfdcb6765b6e1bc8db411ae9a6`).
- Static sink inventory: Office has 22 `.innerHTML =` sites; Research 28; Creator 4. No `insertAdjacentHTML`, `eval(`, `new Function`, or `document.write` found in these three app files. Research defines `esc()` encoding ampersand, angle brackets, both quote types and uses it for user-controlled HTML fragments. Creator uses `esc()` for dynamic text/attribute values; channel/recipe URLs are constrained to HTTPS by validation. Office dynamic render paths use `escapeHtml()` for editable/user-controlled text and `safeAvatarUrl()` restricts avatar sources to embedded JPEG data URLs.
- Current Office safety suite contains 10 named tests for escaping, nullish input, avatar allowlist, dynamic sinks, archive/prompt/step output, department duties, invalid department selection, and dormant API/approval paths. Test definitions only; suite not executed natively.
- External script inventory: Office loads Tailwind CDN `3.4.17`, Chart.js `4.4.1`, Lucide `0.460.0`; Research has no external script tags; Creator loads local `creator-analysis-engine.js`. Three app HTML files have no CSP meta policy. No source-level unescaped dynamic HTML sink was confirmed in this pass, but the large Office/Research DOM surface requires browser-level adversarial testing.
- Status: static review only. Full DOM/XSS execution, CSP design, CDN integrity/SRI and supply-chain review, privacy/network audit and browser regression remain OPEN. Do not infer security certification from the static scan.
- Current source review commit baseline remains app commit `a28c2bc5483b14a0e0de46837bbb36d7ca0d7115`; documentation HEAD before this entry `0e2a52d59544cd727c51dfa9e700c4f3d8098779`. Date: 2026-12-17 JST.


## Supplemental compatibility execution — 2026-12-17 JST

- Re-fetched exact current source blobs for Office, Research, Creator, Creator analysis engine, and current test files from PR #32 branch.
- An isolated V8 compatibility harness was used to exercise Research, Office and navigation test callbacks without GitHub Actions. It reported 68 passed out of 73 instantiated cases. Five cases could not be treated as product failures because the compatibility harness did not reproduce Node's `vm`, filesystem fixture path, and `TextEncoder` semantics sufficiently; the Office suite also could not be fully loaded in this harness. This is diagnostic evidence only, not a native Node.js test run.
- Creator suite was not counted in that 68/73 result because the harness could not parse/load it reliably. Do not extrapolate a pass rate to the complete repository suite.
- Native `node --test` remains NOT RUN. Read-only query of GitHub Actions workflow runs for PR HEAD `7464a4c20023cf9d2a25d3db927a88d11e364f04` returned no runs. No workflow was dispatched.
- This run exposed the exact blocker: a real Node.js runtime with the repository fixture files is required to certify the test suites. No safe remote shell or native Node execution endpoint is available in the current connected tools.
- PR #32 remains OPEN / DRAFT / UNMERGED. Current branch comparison at this check: main behind 0, branch ahead 152. No merge, production deployment, GitHub Actions, paid action, credential use, or automatic posting.


## Native Node.js acceptance suite — 2026-12-17 JST

- User-supplied PR #32 ZIP was received and CRC-checked with Python zipfile: 42 entries, 36 files, testzip PASS. SHA-256: `0dcff5b6b47c8a8ccc7da219f44e765cbe6f0f769a647b5dcadd6e91f6efeb7b`.
- Extracted into an isolated temporary directory and executed with Node.js v22.16.0 using the native `node --test` runner across all 7 `tests/*.test.mjs` files (139 declared test cases).
- Initial run exposed test-suite issues: escaped newline/regex literals in Creator test, incomplete mock elements/context and cross-realm assertion in Research tests, a non-persistent localStorage test double, and a stale composite-backup test that assumed adjacent declarations. These were test-fixture/assertion defects; app implementation was not changed.
- Minimal corrections were committed to the existing PR branch in three test files only:
  - `tests/creator-intelligence.test.mjs` blob `a43d69357cd380c5db630f1bc482b1f4f9b0eca8`
  - `tests/research-intelligence.test.mjs` blob `9325e0782e2174dc35da2a8636ebbf450013b45f`
  - `tests/creator-composite-backup.test.mjs` blob `394ee842113af565148272f05c7cf6a60bc2b1f5`
- Re-ran the full suite on the extracted ZIP with those exact test changes. Result: **139 passed / 139 total / 0 failed**, exit code 0. The three patched test files' computed Git blob SHA-1 values match the GitHub branch readbacks exactly. Key app blobs also match the current branch: Creator HTML `90c90a5caf9c01cfdcb6765b6e1bc8db411ae9a6`, Research HTML `bcfad95eb27042b303e3091eedb8dce2a3ff4e85`, Creator engine `1458abe7612ac8f2b85809c428d1eb35bc9d360b`.
- Scope: native automated Node test suite only. This does not establish iPhone Safari end-to-end acceptance, production readiness, external CDN/SRI/CSP/privacy audit, or owner sign-off.
- No app code changed in this pass; no GitHub Actions, deploy, merge, main change, public release, paid service, credentials, or auto-posting.
- PR #32 remains OPEN / DRAFT / UNMERGED. At live recheck it was 158 commits ahead / 0 behind; GitHub's mergeable field returned false. Do not merge; investigate mergeability and obtain owner approval before any release action.


## 2026-12-17 JST — independent ZIP rerun and static preflight

- Re-opened the exact user-uploaded ZIP in the current working session. SHA-256 remained `0dcff5b6b47c8a8ccc7da219f44e765cbe6f0f769a647b5dcadd6e91f6efeb7b`; 42 archive entries / 36 files; `zipfile.testzip()` returned no CRC errors.
- Re-ran the untouched archive tests first: 119 runtime cases, 114 passed / 5 failed. Failures were confined to three test files (Creator test syntax escaping, Research test fixtures/mocks/cross-realm assertion, composite-backup test's stale adjacent-declaration expectation).
- Applied the already-reviewed test-only corrections in an isolated temporary extraction (no change to the uploaded ZIP or app files), then ran Node.js v22.16.0 `node --test tests/*.test.mjs`: **139 passed / 139 / 0 failed**, exit code 0. The 20 additional cases are the already-present test suite declarations that became loadable once the Creator test syntax was corrected.
- Independently parsed all inline scripts with Node `new Function`: Office 1/1, Research 1/1, Creator 2/2, Video Studio 1/1, safe demo 1/1; total 6/6 syntax PASS. Parsed all five app HTML files and found 0 duplicate IDs.
- Static security preflight remains incomplete: no CSP meta policy found in the scanned app documents; Office/safe demo use external Tailwind, Chart.js, Lucide and Google Fonts resources without a completed SRI/supply-chain review. No unsafe unescaped dynamic sink was proven by this pass; that is not a DOM-XSS clearance.
- Attempted local headless Chromium startup for browser-runtime checks; it timed out even on `about:blank`, so no browser DOM/XSS result is claimed. iPhone Safari remains the authoritative user-device acceptance path.
- Fresh Render readback: isolated preview service `srv-dcgqq2dbedkc73c8a450`, autoDeploy=no, branch matches PR #32, publishPath=app, IP allowlist 0.0.0.0/0. Latest LIVE deploy `dep-dchniak0916s73du8r7g` serves app commit `a28c2bc5483b14a0e0de46837bbb36d7ca0d7115`; it does not automatically follow later docs/test-only PR commits. Preview metadata is not a browser acceptance result. Use synthetic data only.
- Fresh PR #32 metadata is read from the live GitHub API rather than pinned in this document, because each documentation commit advances the branch. Latest separate read confirmed OPEN / DRAFT / UNMERGED; no merge or release.
- Remaining blockers: iPhone Safari Creator full backup/restore, recipe rejection, CSV save/open, real subtitle analysis persistence; Research current-preview 9 CSV/export and merge regression; browser DOM-XSS, CSP/SRI, privacy/network/offline/storage-retention audit; owner acceptance. Release remains NO-GO.
- No app code changed, no GitHub Actions, no deploy, no main update, no merge, no public release, no spending, no credentials, no external API, no auto-post.


## Creator editing-recipe save gate — 2026-12-17 JST

- Save-time validation now requires a registered channel, HTTPS reference URL, title, observed view count, observation date, video duration, and all 11 observation/learning fields to be non-empty.
- Incomplete recipe submission must show a validation alert and must not add a recipe or increment the recipe count. A disposable VM regression test covers this exact behavior; it does not touch the user's browser storage.
- Imported legacy/incomplete recipes remain readable so existing backups are not discarded. They are visibly marked incomplete and remain blocked from prompt generation until corrected.
- iPhone manual acceptance remains pending on the deployed preview: use only a disposable channel/recipe in a separate test profile. Submit one missing observation field and confirm rejection/count unchanged; then submit a complete fixture and confirm it saves. Do not edit or delete the user's existing recipe.


## Current test-source inventory clarification — 2026-12-18 JST

- Re-read all seven test files from the current PR branch and counted top-level Node `test()` declarations directly: Creator Analysis Engine 19; Creator composite backup 22; Creator download/export 6; Creator Intelligence UI 24; navigation 1; Office HTML output safety 10; Research Intelligence 53. Total: **135 top-level test declarations**.
- Exact branch blob SHAs at this readback: `b1d687dd0d47340cc36762a195bb3ca2590a5c62`, `394ee842113af565148272f05c7cf6a60bc2b1f5`, `590c490e7efe51a530cb56d4d2f46f5af96f142e`, `c39ec3d867883661eedf4d9590b1d4a57ce1eeec`, `b4186bcb92459b167b6905826252bfb9f6b73321`, `584fc2f08e3e022e2833bec000e66bd9f2da11ac`, `9325e0782e2174dc35da2a8636ebbf450013b45f`.
- The previously recorded **142/142** is the isolated V8 compatibility harness's reported check count, not the number of top-level `test()` declarations. Keep those metrics separate. The historical native Node.js v22.16.0 139/139 run came from an earlier user-supplied ZIP plus test-only corrections; it is not proof of execution on the current exact HEAD.
- Current exact-HEAD native `node --test` remains unverified. GitHub direct download and DNS access were unavailable in the execution environment; GitHub Actions remain intentionally unused. Do not claim native full-suite PASS from the V8 count.
- Release remains NO-GO pending exact-HEAD native suite in an approved no-Actions environment, remaining iPhone Safari acceptance, browser security/privacy/storage audit, and owner release decision.
- Source: GitHub branch file readbacks for all seven test files; 2026-12-18 JST.

## Exact-source Native Node acceptance — 2026-12-18 JST

- User supplied `mystery-lab-ai-integration-research-office-creator-20261216.zip` for the current PR #32 branch. The archive passed path/symlink safety checks and contained all seven Node test files and their fixtures.
- Recomputed Git blob SHA-1 for the four application source files; all matched the branch's recorded blobs exactly: Office `3e7024657f8654b0a3653d7e2d52b247d95545e2`, Research `bcfad95eb27042b303e3091eedb8dce2a3ff4e85`, Creator `337a8b3bb6852ff96ba2d5ffcf31309dc5a6a126`, Creator Analysis Engine `9cba1a71da62a4215c567a8994b2439d8939c5c6`. All seven test-file blob SHAs also matched the branch readbacks.
- Ran the complete native suite with Node.js v22.16.0: `node --test tests/*.test.mjs`. Result: **142 tests PASS / 0 FAIL / 0 skipped**. Per-file TAP totals: Creator engine 19; composite backup 22; download/export 6; Creator UI 22; navigation 2; Office safety 18; Research 53. No npm dependency installation was needed.
- The earlier source inventory of 135 `test()` declarations is a different metric from the native TAP execution total; nested subtests are included in the TAP total. The 142 native test passes are now independently verified and supersede the prior “native suite not run” statements in older dated checkpoints.
- Browser runtime remains unverified. A headless Chromium attempt timed out before rendering the first page; no browser DOM/XSS result is claimed. iPhone Safari remains required for the remaining device acceptance items listed in the current PR #32 section above.
- This run changed no application source and touched no user data. No GitHub Actions, merge, main update, deployment, production publication, credentials, paid service, or automatic posting was performed.
- Release remains **NO-GO** until remaining iPhone Safari acceptance, browser/security/privacy/CDN/CSP/offline/storage review, and owner release decision are complete.


## 2026-12-18 JST — supplemental hostile-import rendering regression

- Added a Research UI regression test that injects hostile HTML into imported customer-insight segment and problem fields, then exercises the initiative selector renderer. The output contains escaped text and no raw executable tag.
- Native Node.js v22.16.0 full suite after the test addition: `node --test tests/*.test.mjs` — **143 PASS / 0 FAIL / 0 skipped**. The previous 142-case suite plus one new regression case. No dependency installation and no GitHub Actions.
- No application source changed. The test exercises the existing `esc()` call in `renderInitiativeOptions()`; it is regression coverage, not a claim of full browser DOM-XSS certification.
- Rechecked source inventory: Office 22, Research 28, Creator 4 `innerHTML` assignments; no `fetch`, XHR, WebSocket, EventSource or `sendBeacon` calls in the four app source files. This does not imply no network access: Office loads Tailwind/Chart.js/Lucide from CDNs and Google Fonts; Creator provides external YouTube/Google links. CSP meta and SRI attributes remain absent.
- Chromium headless retry with `--no-sandbox`, isolated profile and disabled background networking still timed out on `about:blank`; browser-runtime DOM/XSS verification remains blocked. iPhone Safari acceptance remains open for Creator import/recipe/JSON/CSV/report and Research merge/replace/nine-CSV checks.
- Current GitHub PR #32 API readback before this documentation sync: OPEN / DRAFT / UNMERGED; mergeable=false. Do not infer merge readiness. Keep main unchanged; no merge, deploy, Actions, credentials, spending, or publication.
- Release remains NO-GO pending device acceptance, browser/security/privacy and hosting-header review, and explicit owner release decision.


## Supplemental exact-branch source checks — 2026-12-18 JST

- Re-read the four application source files at the current PR branch and confirmed their Git blob identities: Office `3e7024657f8654b0a3653d7e2d52b247d95545e2`, Research `bcfad95eb27042b303e3091eedb8dce2a3ff4e85`, Creator `337a8b3bb6852ff96ba2d5ffcf31309dc5a6a126`, Creator Analysis Engine `9cba1a71da62a4215c567a8994b2439d8939c5c6`.
- Fresh syntax check: all four inline JavaScript blocks (Office 1, Research 1, Creator 2) and the separate Creator Analysis Engine parsed successfully (5/5). HTML ID scan: Office 98, Research 207, Creator 76; duplicate IDs 0 in all three pages.
- Targeted isolated runtime check supplied hostile imported KPI measurement value and unit strings (`<img>` / `<svg>`) to Research `renderHandoffLearning()`. Both were HTML-escaped in the generated option text; no raw tags appeared. This is a targeted helper check, not browser DOM-XSS certification.
- Source-level scan of the three app pages found no direct `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, or `sendBeacon` calls. This does **not** mean the pages are network-independent: Office loads Tailwind CDN, Chart.js CDN, Lucide CDN, and Google Fonts. CSP/SRI, CDN supply-chain, browser network/privacy, offline, and storage-retention review remain open.
- Creator JSON import validation checks channel and reference-video URLs as HTTPS and rejects non-HTTPS URLs; existing regression coverage includes a `javascript:` channel URL rejection. This source/test evidence does not replace iPhone Safari import acceptance.
- No application source was changed in this supplemental pass. No GitHub Actions, merge, deployment, Render configuration change, credential use, paid action, or production publication occurred.
- Release remains **NO-GO** pending the listed real-device acceptance, browser/hosting security review, and explicit owner release decision.


## Supplemental KPI hostile-field regression — 2026-12-18 JST
- Extended the Research handoff/learning KPI selector regression so both imported `value` and `unit` fields contain hostile HTML payloads (`<img>` and `<svg>`). The test asserts both are escaped and neither raw tag is emitted.
- Exact current branch test file blob: `eb55397ca7c896ed2183366d216897e8a7662fa0`; commit: `64ef74be0925adc459c5a8dcf4bcae698f6517db`.
- Reconstructed the current branch test source from the user-supplied ZIP and verified the changed test file's Git blob SHA matches GitHub exactly. Native Node.js v22.16.0: `node --test tests/*.test.mjs` — **143 PASS / 0 FAIL / 0 cancelled / 0 skipped**. No dependencies installed.
- This is automated helper-level regression coverage only; it does not certify browser DOM-XSS or real iPhone Safari behavior. App source blobs remain unchanged.
- PR #32 remains OPEN / DRAFT / UNMERGED. Release remains NO-GO pending real-device acceptance, browser/hosting security and privacy review, and owner approval. No merge, production publish, GitHub Actions, Render configuration change, or manual deployment was initiated in this step.


## User-provided iPhone screen evidence — 2026-12-18 JST

- Four screenshots received from the user show the Mystery Lab AI office/dashboard and the Research Intelligence and Creator Intelligence pages rendered on an iPhone-sized display.
- Research screen evidence: the page header and local-operation warning are visible; counters show 2 cases, 0 sources/materials, and 0 verified claims; two registered case cards are visible; the case-entry form and controls for JSON backup, JSON restore, additive JSON merge, CSV ZIP export, and storage self-test are rendered.
- Creator screen evidence: the page header and local-operation warning are visible; counters show 1 registered channel, 0 channels meeting the 30-million monthly-view threshold, and 1 editing research recipe; a channel card is visible with 7,731,090 monthly views, period 2026-11-11–2026-12-10, metric type "third-party estimate", and checked date 2026-12-10. The number is a displayed third-party estimate, not independently reverified measured data.
- Dashboard screenshot shows the office landing page and employee/department cards rendered. These screenshots provide partial visual evidence for iPhone layout and route rendering only.
- The user explicitly confirmed on 2026-12-18 JST that these screenshots were captured from the PR #32 isolated preview. This establishes the user-reported environment attribution, although the screenshots themselves do not display the URL or source commit. The images still do not prove that backup/restore, additive merge, CSV export/open, storage self-test, force-quit/reopen persistence, or any save action was executed successfully.
- Acceptance result: **PARTIAL PASS — PR #32 visual render confirmed; functional operations remain unverified**. The PR #32 iPhone screen-render check is now attributed to the isolated preview based on the user's confirmation. Keep JSON/CSV/save/merge/persistence and other functional acceptance items open until operation results are supplied.
- No app source was changed by this evidence update. PR #32 remains OPEN / DRAFT / UNMERGED; release remains NO-GO. No merge, deploy, Actions, publication, credentials, paid service, or existing user-data mutation was performed.
- Evidence source: four user-provided iPhone screenshots; reviewed 2026-12-18 JST.


## Research Intelligence storage self-test — user iPhone screenshot 2026-12-18 JST

- User supplied a screenshot from the PR #32 isolated preview and confirmed the preview attribution in the immediately preceding exchange.
- The visible built-in 「端末保存のセルフテスト」 result is **4 PASS / 0 FAIL / 0 SKIP**.
- The visible result summary covers: legacy JSON compatibility (required fields supplemented without destroying existing data); IndexedDB save/read/delete and preservation checks; localStorage fallback save/read/delete. This is a PASS for the built-in storage self-test only.
- This screenshot does not establish JSON backup file download to iOS Files, restore into a separate/disposable browser profile, additive JSON merge/replacement, CSV ZIP download/extraction/content inspection, or force-quit/reopen persistence.
- Acceptance result: **PASS — Research built-in storage self-test**. Keep all separate file-export/import, merge, CSV, and end-to-end persistence items open until their own evidence is supplied.
- No application source changed. No user records were edited/deleted/imported by this check. PR #32 remains OPEN / DRAFT / UNMERGED; release remains NO-GO.
- Evidence source: user-provided iPhone screenshot IMG_8093.png; reviewed 2026-12-18 JST.


## Research JSON backup file download — user iPhone evidence 2026-12-18 JST

- User supplied an iPhone Safari screenshot showing the native download confirmation for `mystery-lab-research-backup.json` from `mystery-lab-ai-integration-pr32-preview.onrender.com`, with the user selecting/confirming download as evidenced by the subsequently attached JSON file.
- The user-uploaded file `mystery-lab-research-backup 12.json` was opened and parsed successfully as JSON. It is 1,490 bytes, schema_version 1, updated_at `2026-12-17T03:31:45.844Z`, and contains 2 cases, 0 sources, 0 claims, and 0 records in market_observations, customer_insights, strategy_items, kpi_results, handoffs, and learning_records.
- The two case IDs are `CASE-mxpf2ses-korxa` and `CASE-mxr06981-d041x`; the file's collection counts match the Research page screenshot (2 cases, 0 sources/materials, 0 verified claims).
- Acceptance result: **PASS — Research JSON backup download and file readability**. This establishes that the JSON backup was downloaded to the user-provided file attachment and is parseable. It does not establish import/restore, additive merge/replacement, or cross-session persistence.
- No app source changed and no restore/import was performed. PR #32 remains OPEN / DRAFT / UNMERGED; release remains NO-GO pending remaining acceptance items.
- Evidence sources: user-provided screenshot IMG_8094.png and uploaded JSON file `mystery-lab-research-backup 12.json`; reviewed 2026-12-18 JST.


## Research JSON restore/import — user iPhone screenshot 2026-12-18 JST

- User supplied iPhone screenshots from the PR #32 isolated preview. The success dialog explicitly reports: JSON backup imported (2 cases / 0 sources / 0 claims / IndexedDB write and readback verified). The page immediately after the dialog displays 2 cases, 0 sources/materials, and 0 verified claims.
- Acceptance result: **PASS — Research JSON backup import into IndexedDB with write/readback verification**. This is a successful restore/import operation, distinct from the previously recorded download and JSON parseability check.
- A separate subsequent screenshot shows a confirmation dialog warning that current data will be replaced by backup contents. That dialog alone does not establish that replacement was confirmed or completed. Do not count replacement-mode behavior as tested; if no further replacement test is intended, cancel rather than confirming a destructive overwrite.
- Still unverified: additive merge behavior, explicit replacement-mode success, CSV ZIP download/extraction/content inspection, and Safari force-quit/reopen persistence beyond the import dialog's IndexedDB readback.
- No app source changed. No merge, deploy, Actions, or publication performed. PR #32 remains OPEN / DRAFT / UNMERGED; release remains NO-GO.
- Evidence source: user-provided iPhone screenshots IMG_8096.png, IMG_8097.png, IMG_8095.png; reviewed 2026-12-18 JST.


## Research CSV ZIP export — user iPhone download and uploaded archive 2026-12-18 JST

- The user supplied the iPhone Safari download prompt screenshot IMG_8099.png showing `MysteryLab-CSV-Export-fixed.zip` from the PR #32 preview host, and then supplied the downloaded ZIP archive `MysteryLab-CSV-Export-fixed 7.zip` for inspection.
- Archive integrity check (`ZipFile.testzip`) passed. Archive contains exactly 9 CSV files; all files decoded as UTF-8 with BOM handling and parsed successfully. Header widths: cases 13, sources 14, customer-insights 16, market-observations 15, strategy-items 33, kpi-actual-results 11, production-handoffs 17, learning-records 24, claims 13.
- Parsed data rows: cases 2; each of the other eight CSV files 0 rows. These counts match the Research UI state (2 cases, 0 sources, 0 claims); empty dependent collections are expected for this test dataset.
- Acceptance result: **PASS — Research CSV ZIP download, archive integrity, all 9 CSV entries and CSV parsing**. This verifies the exported archive itself. It does not claim that the user opened/extracted it in iOS Files; the archive was programmatically inspected after user upload.
- Still unverified: JSON additive merge behavior, explicit replacement-mode success, and Safari force-quit/reopen persistence. No need to repeat completed JSON download/import or built-in storage self-test.
- No app source changed; no user data was modified. PR #32 remains OPEN / DRAFT / UNMERGED; release remains NO-GO pending remaining gates.
- Evidence sources: user screenshot IMG_8099.png; uploaded archive `MysteryLab-CSV-Export-fixed 7.zip`; local ZIP CRC and CSV parse verification; reviewed 2026-12-18 JST.


## Source-level merge and browser security review — 2026-12-18 JST

- Read current PR #32 branch sources `app/research-intelligence.html`, `app/creator-intelligence.html`, `app/creator-analysis-engine.js`, `app/index.html`, plus `tests/research-intelligence.test.mjs`, `tests/creator-intelligence.test.mjs`, and `tests/office-html-output-safety.test.mjs`.
- Research additive merge implementation was reviewed. It clones existing/incoming data, rejects duplicate IDs and conflicting same IDs, checks case ownership and cross-collection references, validates KPI/handoff/learning links, confirms before mutation, and only switches active data after IndexedDB write/readback or verified localStorage fallback. This is source review, not a real iPhone merge execution.
- Current Research test file contains 54 tests, including 23 merge-related tests covering append/keep-existing, idempotency, conflicts, broken links, duplicate/orphan/cross-case records, legacy compatibility, import-mode capture, and persistence error reporting. Previously recorded whole-suite native result remains 143 PASS / 0 FAIL.
- Static browser-security review: no direct `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, or `sendBeacon` usage was found in the three app HTML pages. Research and Creator have no external script/link tags in the inspected markup. Office (`app/index.html`) loads Tailwind 3.4.17, Chart.js 4.4.1, Lucide 0.460.0, and Google Fonts from external CDNs. No CSP meta policy or SRI integrity attributes were found in the inspected HTML pages. Dynamic HTML sinks exist, but inspected Research/Creator record renderers escape user-controlled fields; existing regression tests cover selected hostile HTML payloads. This is not a browser penetration test or full XSS certification.
- Security/release disposition: **PARTIAL — source review only**. CDN supply-chain, CSP/response-header configuration, offline behavior, browser storage retention, and real iPhone Safari restart acceptance remain open. Do not add a simplistic CSP meta tag: Office relies on inline scripts/styles and external CDN assets, so a compatible header policy requires hosting-level review and browser validation.
- iPhone merge acceptance remains pending. A safe idempotency check is to choose the same previously imported JSON backup via 「JSONを追加統合」; expected preview is 0 added / 2 identical. If any ID conflict or different count appears, cancel and send the message; the existing data should remain unchanged. This check should be done only on the PR #32 disposable preview profile.
- No app source changes, merge, deploy, GitHub Actions, publication, credential use, spending, or user-data mutation performed during this review.


## Real-backup additive merge smoke verification — 2026-12-18 JST

- Re-extracted the user-provided Research backup `mystery-lab-research-backup 12.json` from the current conversation mount and ran the exact `mergeWorkspace` function from current branch `app/research-intelligence.html` in an isolated Node VM (no browser storage or app records touched).
- Self-merge of the supplied backup: **0 added / 2 identical**. Synthetic independent case appended: **1 added**, total 3 cases, original 2-case input remained unchanged. Same-ID/different-content collision was rejected and original input remained unchanged.
- This establishes deterministic merge-function behavior against the supplied backup data shape and synthetic cases; it is not a Safari file-picker/IndexedDB end-to-end acceptance.
- Re-ran the ZIP's bundled Node test suite. The ZIP's test file is older than the current branch test file; its 142 tests passed on a clean rerun (one earlier run had a timing-sensitive fake IndexedDB test fail, which passed on isolated and full reruns). Added the current branch's final hostile imported insight selector regression test to a local-only test copy, then verified **143 PASS / 0 FAIL**. The local-only reconstructed test file was not committed; current branch's exact test blob remains `eb55397ca7c896ed2183366d216897e8a7662fa0`.
- Render read-only status: preview static site remains `autoDeploy=no`, `autoDeployTrigger=off`, public IP allowlist `0.0.0.0/0`, and not suspended. Latest LIVE deployment is `dep-dci8hhk0916s73at7hjg` at app commit `333a3cf9c2b3a7bc941e32d6f51a530621e50d80`, manual trigger; actor is not identified. Current PR HEAD `c7ca43ea1ca8eb7e83102670caca1c421e833817` is newer documentation-only; application source is unchanged. No deploy initiated.
- User's iPhone UI additive-merge confirmation and Safari force-quit/reopen persistence remain open. No browser automation is available in this session to operate the user's Safari session. PR #32 remains OPEN / DRAFT / UNMERGED; release NO-GO.
- No app source change, deployment, merge, Actions, public production release, spending, credentials, or user data mutation was performed.


## iPhone Safari additive merge acceptance — 2026-12-18 JST

- User-provided iPhone Safari screenshots show the exact duplicate-merge confirmation: **0 added / 2 same ID and same content**, then success notice **0 added / 2 same / IndexedDB write and read-back verified**.
- After success, the Research page visibly retained the two existing cases. This closes the iPhone Safari additive-merge UI acceptance item for the supplied backup.
- Evidence is user-provided screenshots in the 2026-12-18 conversation. This does not establish Safari force-quit/reopen persistence, browser storage quota/eviction behavior, or full release readiness.
- Next outstanding device acceptance: preserve the existing data and backup; close Safari fully, reopen the same preview URL, and verify both existing Research cases remain. Do not clear website data or delete records.
- PR remains OPEN / DRAFT / UNMERGED; release NO-GO until remaining acceptance/security gates close. No app code, deployment, merge, Actions, or user data were changed for this evidence record.


## Safari force-quit/reopen persistence — user screenshot 2026-12-18 JST

- Following the request to fully close Safari and reopen the same PR #32 preview URL, the user supplied an iPhone screenshot showing the Research page with the two previously imported case cards still present (dashboard: 2 cases / 0 sources / 0 claims).
- Acceptance result: **PASS — visible Research case persistence after the requested Safari close/reopen cycle**. No JSON re-import, new case entry, or data clearing is indicated in the screenshot sequence.
- Scope limitation: screenshot proves the two visible records remained available after the reported reopen; it does not independently prove browser process termination mechanics, long-term storage durability, quota/eviction resistance, or every record collection.
- This closes the outstanding Research Safari restart persistence UI acceptance item for the two existing cases. Research core iPhone acceptance is now complete for the tested scope: built-in storage self-test, JSON backup download/parse, JSON restore with IndexedDB readback, CSV ZIP export (9 CSV files), additive merge idempotency, and visible two-case persistence after Safari reopen.
- Remaining release gates are broader security/privacy/CDN/CSP/offline/storage-retention review and Creator Intelligence iPhone acceptance. PR #32 remains OPEN / DRAFT / UNMERGED; release NO-GO until these are resolved and owner explicitly approves release.
- Evidence source: user-provided iPhone screenshot IMG_8105.png, received 2026-12-18 JST, after requested Safari reopen.


## iPhone Safari restart persistence — user screenshot 2026-12-18 JST

- After the prior instruction to fully close Safari and reopen the same PR #32 preview URL, the user supplied a fresh Research Intelligence screenshot. It shows the same two existing registered cases still present (2 cases / 0 sources / 0 claims), with the normal case form and records list rendered.
- Acceptance result: **PASS — user-reported Safari close/reopen persistence**, based on the user's screenshot and the preceding explicit restart instruction. No JSON re-import or record recreation was requested or performed in this step.
- This closes the outstanding iPhone restart persistence observation for the two visible Research case records. It does not establish long-term storage durability under iOS eviction, quota pressure, private browsing, or browser/site-data clearing.
- No app source changed. No records edited/deleted, no deploy, merge, Actions, or publication. PR #32 remains OPEN / DRAFT / UNMERGED pending remaining Creator and security/release gates.
- Evidence source: user-provided screenshot IMG_8105.png; reviewed 2026-12-18 JST.


## Creator source/test exact-match and native regression audit — 2026-12-18 JST

- Re-extracted user-provided PR #32 ZIP `mystery-lab-ai-integration-research-office-creator-20261216.zip`; ZIP integrity (`testzip`) passed. Recomputed Git blob SHA-1 for the four application files and all four Creator test files; every one matches the current PR #32 branch readback exactly:
  - app/index.html `3e7024657f8654b0a3653d7e2d52b247d95545e2`
  - app/research-intelligence.html `bcfad95eb27042b303e3091eedb8dce2a3ff4e85`
  - app/creator-intelligence.html `337a8b3bb6852ff96ba2d5ffcf31309dc5a6a126`
  - app/creator-analysis-engine.js `9cba1a71da62a4215c567a8994b2439d8939c5c6`
  - Creator tests: engine `b1d687dd0d47340cc36762a195bb3ca2590a5c62`; composite backup `394ee842113af565148272f05c7cf6a60bc2b1f5`; download/export `590c490e7efe51a530cb56d4d2f46f5af96f142e`; UI `c39ec3d867883661eedf4d9590b1d4a57ce1eeec`.
- Node.js v22.16.0 exact user ZIP run: **142 PASS / 0 FAIL / 0 skipped**. Creator-focused subset (engine + composite backup + download/export + UI) independently: **69 PASS / 0 FAIL**.
- Covered Creator behavior in these tests: schema-v2 complete backup includes channels/recipes/analysis reports; legacy schema-v1 compatibility; validation-before-write and rollback of both local stores; malformed/oversized/insecure-URL/duplicate-ID rejection; CSV BOM/quoting/formula neutralization/Japanese metadata and mobile-Safari Blob URL lifetime; incomplete recipe prompt generation and save rejection; unknown monthly-view values not presented as zero; analysis report quality requires registered channel identity; sample-mode storage namespace separation; sourced fixture channel/recipe link round-trip.
- Source review: Creator's four `innerHTML` assignments are built from `esc()`-escaped text/attributes; analysis report rendering uses DOM `textContent` nodes. Analysis history is stored separately in localStorage, validates schema/IDs and caps at 100 reports, readback-verifies writes, blocks normal writes on corrupt history, supports validated JSON restore, and displays an empty-state message when there are no reports. Unregistered channel identity is marked as incomplete/mismatch in report history; the app still permits a named channel string so the report can be retained with a warning rather than silently treated as a verified channel.
- Fresh static audit: Office 98 IDs, Research 207, Creator 76; duplicate IDs 0. `innerHTML` assignments: Office 22, Research 28, Creator 4. No `fetch`, XHR, WebSocket, EventSource or `sendBeacon` calls in the three pages. Office loads Tailwind 3.4.17, Chart.js 4.4.1, Lucide 0.460.0 and Google Fonts from external CDNs; Research/Creator have no external script/link assets. No CSP meta or SRI attributes found; repository has no `_headers`, Render config, or equivalent response-header policy file. Render service is public (`0.0.0.0/0` allowlist), static site, autoDeploy disabled. This is a source/config review, not a remote HTTP header scan or browser penetration test.
- Safety: no header policy was changed and no deploy was triggered. Do not add a simplistic CSP: Office uses inline scripts/styles and external CDNs; a compatible CSP/SRI rollout needs a separately reviewed hosting-header plan and browser regression. Keep preview inputs synthetic/disposable; do not use the test fixture containing real public channel names in the public preview.
- Still required from actual iPhone Safari: Creator disposable-profile acceptance of incomplete recipe save/generation rejection, synthetic complete recipe save, schema-v2 full backup download/re-import, CSV save/open in iOS Files, empty/unregistered analysis-history behavior, and persistence after Safari close/reopen. Automated tests and source inspection do not substitute for these device checks.
- PR #32 remains OPEN / DRAFT / UNMERGED; release NO-GO pending Creator iPhone acceptance, hosting/browser security/privacy review, and explicit owner release approval. No app source change, deploy, merge, Actions, spending, credentials, or publication performed.


## Creator recipe validation feedback fix — 2026-12-18 JST

- User reported tapping the empty “編集レシピを保存” button on iPhone Safari produced no message. Readback of the current Creator form showed native HTML constraint validation (required on the channel select, reference URL, and observation date) could prevent the submit event from reaching the app's custom alert validation handler. This is consistent with the reported no-visible-custom-message behavior.
- Minimal fix: add novalidate only to #recipeForm, allowing the existing custom validation handler to run and list missing fields. No other form or existing records are changed.
- Regression added: empty recipe submission must show the app validation message, identify the missing target channel, and write no data. The test also asserts the form has novalidate.
- Local Node.js v22.16.0 run after fix: Creator UI test file 23 PASS / 0 FAIL; complete seven-file suite 144 PASS / 0 FAIL / 0 skipped.
- App commit: 52afb7c474be96a46c27eeaba9a9a513be8ee9ac, blob 7b023f35da7c680fda8e8d23b2d14d244786ea97. Test commit: c31d8603d066b4557da252128057e3d49b868230, blob 90639452994df1448ccab480e5bea8a6cabd54fd. Both updates target the existing integration branch; no merge, deploy, Actions, or production publication.
- iPhone Safari retest is still needed against a served build. Render auto-deploy remains disabled; no deploy was triggered. PR remains OPEN / DRAFT / UNMERGED, release NO-GO.


## Creator validation fix Preview deployment and follow-up audit — 2026-12-18 JST

- User reported that tapping the empty Creator editing-recipe Save button produced no visible message. The root cause was native HTML constraint validation intercepting submit before the custom validator. The minimal application change adds `novalidate` only to `#recipeForm`; the existing custom validator then reports missing fields. Existing records and other forms are unaffected.
- The app change is in commit `52afb7c474be96a46c27eeaba9a9a513be8ee9ac` (Creator HTML blob `7b023f35da7c680fda8e8d23b2d14d244786ea97`); regression test commit `c31d8603d066b4557da252128057e3d49b868230` (Creator UI test blob `90639452994df1448ccab480e5bea8a6cabd54fd`). Native Node.js v22.16.0 suite recorded after the change: **144 PASS / 0 FAIL / 0 skipped**; Creator UI file 23 PASS.
- Owner approved the isolated Preview deployment. Render readback confirms deployment `dep-dcibfnon74is73fngkng` is **LIVE**, trigger `api`, commit `446ce128eaefbed59e7c7452a513fcd762bab42c` (the documentation checkpoint containing the app and test commits in its ancestry). Service `srv-dcgqq2dbedkc73c8a450`; auto-deploy remains OFF. The Preview is publicly reachable with allowlist `0.0.0.0/0`; use synthetic/disposable data only. This is not a production release.
- Fresh GitHub readback: PR #32 head `446ce128eaefbed59e7c7452a513fcd762bab42c`, OPEN / DRAFT / UNMERGED, mergeable=true; no review submissions, no combined status entries, and no pull_request workflow runs. GitHub Actions were not started. Mergeability is not owner release approval.
- Fresh source review confirmed Research `renderInitiativeOptions()` wraps the entire concatenated case/segment/ID/problem label in `esc(...)`; its hostile-import regression is consistent with the implementation. No additional Research change was needed. Across Office/Research/Creator, static inventory found 22/28/4 `innerHTML` assignments, no `eval`, `new Function`, `document.write`, direct fetch/XHR/WebSocket/EventSource/sendBeacon calls, or duplicate HTML IDs in the earlier verified inventory. Dynamic sinks were inspected; this remains static review, not browser DOM-XSS certification.
- Office still loads Tailwind CDN 3.4.17, Chart.js 4.4.1, Lucide 0.460.0 and Google Fonts. No CSP or SRI was found. A simplistic CSP was not added because inline scripts/styles and CDN dependencies require a compatible response-header and browser-regression plan. Privacy/network behavior, CDN/SRI supply chain, offline behavior, storage eviction/retention, and real-browser DOM-XSS testing remain open.
- Actual iPhone Safari confirmation against this newly deployed Preview remains outstanding. Retest the empty recipe Save button and verify the Japanese missing-fields message; then continue Creator synthetic complete-recipe save, schema-v2 backup/re-import, CSV save/open, and empty/unregistered analysis-history checks. Research additive merge/replacement and nine-CSV export still need current-preview device confirmation. Do not use the real-channel sample fixture on this public Preview.
- Correction to the preceding section's historical statement: the earlier entry was written before the owner's Preview deployment approval. The deployment above was subsequently triggered and verified LIVE; the historical entry is retained as a time-of-writing record.
- Release remains **NO-GO** pending actual iPhone Safari acceptance, browser/security/privacy review, and explicit owner release approval. No merge, main update, production publication, Actions, credentials, paid service, auto-post, or existing user-data modification was performed.


## Creator empty-recipe validation — iPhone Safari screenshot — 2026-12-18 JST

- User supplied screenshot `IMG_8109.png` from the isolated PR #32 Render Preview, showing the app's Japanese alert after tapping 「編集レシピを保存」 with required fields empty.
- Visible alert begins 「保存できません。次の必須項目を確認してください」 and enumerates the missing channel, reference URL, video title, view count, duration, hook, story structure, editing tempo/cuts, visual/inset assets, captions/text, audio/BGM/SFX, zoom/transitions/screen changes, retention mechanism, ending/CTA, reusable editing principles, and originality policy.
- Result: **PASS — empty recipe submission produces the intended Japanese missing-fields feedback on iPhone Safari**. This closes the device retest item for the `novalidate` fix.
- Evidence boundary: this screenshot proves the empty-submit feedback only. It does not prove successful complete-recipe persistence, schema-v2 backup/re-import, CSV save/open in iOS Files, or analysis-history empty/unregistered-channel behavior.
- No user data was entered, replaced, deleted, or exported in this screenshot check. No app source, Render configuration, production release, merge, or GitHub Actions were changed.


## PR #32 continuation audit — exact-source syntax and Creator success-path coverage — 2026-12-18 JST

- Re-fetched the four current application assets from branch `integration/research-office-creator-20261216`. Exact blobs: Office `3e7024657f8654b0a3653d7e2d52b247d95545e2`; Research `bcfad95eb27042b303e3091eedb8dce2a3ff4e85`; Creator `7b023f35da7c680fda8e8d23b2d14d244786ea97`; Creator analysis engine `9cba1a71da62a4215c567a8994b2439d8939c5c6`.
- Re-ran V8 parse-only checks against every inline script in the exact fetched HTML: Office 1/1 PASS, Research 1/1 PASS, Creator 2/2 PASS. Static ID scan: Office 0 duplicate IDs, Research 0, Creator 0. Static token scan found no direct fetch/XHR/WebSocket/EventSource/sendBeacon, eval/new Function/document.write in these four assets. These checks do not execute the UI, DOM, storage, or browser security behavior.
- Creator success-path source inspection: the submit handler validates all 17 required recipe fields; constructs a recipe linked to the selected channel; inserts/updates the recipe; then calls the existing `save(previous)` routine, which serializes to localStorage, reads back the exact value, renders, and only then resets the form. The source path is present, but this is not proof of successful iPhone persistence.
- Test-coverage gap found: current Creator UI suite has 23 tests. It covers empty/incomplete recipe rejection and recipe-based prompt generation, but has no dedicated UI submit test asserting that a fully completed recipe is saved, linked to the selected channel, and survives a storage readback. Do not infer this success path is regression-tested from the existing 144-test aggregate.
- Next safe engineering gate: add a dedicated complete-recipe form success/readback regression and execute the full seven-file native Node suite before treating the Creator success path as code-verified. Do not use GitHub Actions. Until that exact test run and the iPhone disposable-data save/backup/export checks are complete, Creator acceptance remains partial.
- Current Preview service remains static, branch-linked, autoDeploy OFF and publicly reachable. Its verified LIVE deployment remains `dep-dcibfnon74is73fngkng` at commit `446ce128eaefbed59e7c7452a513fcd762bab42c`; this is the already-approved Preview, not production. No deployment or Render setting was changed in this audit.
- Source: GitHub Contents readback of the four exact branch assets and Creator UI test file; Render service/deploy readback; 2026-12-18 JST.


## Creator complete-recipe save regression — 2026-12-18 JST

- Added a dedicated UI regression to `tests/creator-intelligence.test.mjs`: create a synthetic channel, submit a fully populated 17-field recipe, then assert that exactly one recipe is persisted, its `channelId` matches the selected channel, its title/reference URL are preserved, and the rendered recipe list contains the saved ID.
- Branch commit: `c0109eec1f28b0f07adb514fd993cda62496a177`; current branch test blob: `09dcc2b0bae98e529a329e11b58c36c5c56e346f`.
- Local native Node.js v22.16.0 run against the user-provided ZIP snapshot plus this regression: Creator UI **23/23 PASS**; all seven test files **143/143 PASS**, 0 failures, 0 skipped. ZIP SHA-256: `9d013845ca5cdccf0fe1d7d7fbec767950d3db41a54dd99a30d13ad54045be63`.
- Important source boundary: the supplied ZIP's Creator app blob is `337a8b3bb6852ff96ba2d5ffcf31309dc5a6a126`, whereas the current PR branch Creator app blob is `7b023f35da7c680fda8e8d23b2d14d244786ea97`. Therefore 143/143 is a successful native run on the supplied ZIP snapshot and added test, **not** an exact-current-HEAD run. The latest branch test file was updated separately; current-HEAD native rerun remains required.
- The test uses synthetic fixture values only and an isolated VM localStorage mock; no user browser storage or existing records were changed.
- Remaining: exact-current-HEAD native suite, iPhone Preview complete recipe save/reload, schema-v2 backup/re-import, CSV save/open, Research current-Preview merge/export device checks, and browser/security/privacy review. Release remains NO-GO.
- No Actions, merge, production deployment, credentials, spending, or auto-posting.

## Safe Demo storage isolation hardening — 2026-12-18 JST

- Static source audit found that `app/Mystery_Lab_AI_safe-demo_v1.1.html` used the same localStorage keys as the non-demo Office page for model, prompts, archive, weekly records, and checkpoint. The Safe Demo also removed `mystery_lab_api_key` on startup. On the same origin, this could mix demo data with existing app data and delete a pre-existing API key.
- Minimal isolation fix committed on the existing integration branch: Safe Demo now uses `mystery_lab_safe_demo_*` keys for all five stored data groups. It no longer reads or writes the original app's keys and no longer reads or deletes `mystery_lab_api_key`.
- Regression added to `tests/office-html-output-safety.test.mjs` to assert all five isolated keys are present, all five legacy keys are absent as direct storage keys, and the API-key read/delete calls are absent.
- App commit: `6b7d6057e507686880e84e226c2a87c3e92e700d`; app blob `2380ed2ff6506c240d5cfc4d365a67f3dc3f3caf`.
- Regression commit: `cf6192bad10a7156c137b67b5d62fd4fc4d594d1`; test blob `82b20fb5f657ba0c5b53b61406f721012d7fdc8c`. A subsequent documentation checkpoint commit is `bf06334bf24f292c0966d32c884a470d9b05f775`.
- GitHub branch readback confirms the exact HEAD and parent chain. File readback confirms the expected isolated keys and absence of legacy key access/API-key deletion. These are source-level assertions only; the Node test suite has not yet been executed against this exact HEAD.
- Existing legacy keys and stored values are intentionally left untouched. No migration, deletion, browser storage mutation, or existing-user-data modification was performed.
- Preview has not been redeployed to this new HEAD. The previous approval covered the earlier exact commit; obtain explicit approval before a new deploy. Current deployed Preview remains on `729d56a...`.
- PR #32 remains OPEN / DRAFT / UNMERGED; release NO-GO pending exact-HEAD native tests, current-preview iPhone acceptance, and browser/security/privacy review.
- No GitHub Actions, merge, production release, credentials, paid action, or auto-posting.


## Consolidated iPhone acceptance update — 2026-12-18 JST

### Research Intelligence
- Research iPhone acceptance is complete for the tested scope: JSON backup/restore and IndexedDB write/readback; additive merge idempotency; Safari close/reopen persistence of two cases; nine-file CSV ZIP integrity/parse and individual `cases.csv` table display; disposable private-browsing JSON replace-mode confirmation and readback.
- These results do not certify long-term storage durability under iOS eviction/quota pressure or browser/site-data clearing.

### Creator Intelligence
- PASS: synthetic channel save and list rendering; schema-v2 full JSON backup generation and parsing; JSON replacement restore with success message and expected counts (1 channel / 0 recipes / 0 reports); CSV export parsing (10 columns, UTF-8 Japanese, one record) and iPhone table display; analysis-history empty-state and insufficient-comparison guidance; same-tab reload persistence; user-confirmed full Safari quit/reopen with the synthetic channel still present.
- PASS scope is the single synthetic record `テストチャンネル001` in the `creator-sample=1` localStorage namespace. It does not establish cloud sync or cross-device persistence.
- Empty recipe validation feedback was separately confirmed on iPhone. Complete 17-field recipe save success has a native regression in the branch test file, but no complete recipe was created in the user's browser during this device acceptance sequence.
- An earlier screenshot showed zero records after a reopen; subsequent same-tab reload and user-confirmed full Safari restart showed the synthetic record present. The earlier zero state's cause is unresolved and should remain recorded as an anomalous observation, not silently erased.

### Current verification and release gates
- Current PR HEAD at the time of this update: `8452872978c9cdebc60706bc637b1dfca94e43c6`. PR #32 remains OPEN / DRAFT / UNMERGED; main remains unchanged.
- Exact-current-HEAD native Node.js full test suite has not been freshly executed in this session. Earlier 144/144 and 143/143 results belong to earlier snapshots and are historical evidence only. Do not label them exact-HEAD results. GitHub Actions remain intentionally unused.
- Render Preview is a public static site with allowlist `0.0.0.0/0`, autoDeploy OFF. `creator-sample=1` only selects a separate browser-local storage key; it is not authentication or access control. Use synthetic data only.
- Open security/release gates: authenticated/restricted Preview access (requires explicit owner approval to change sharing/access); actual response-header/CSP policy; CDN/SRI/supply-chain review for Office dependencies; browser-runtime DOM-XSS validation; privacy/network review; offline behavior; iOS storage-retention/eviction limits; final owner review.
- No deploy, Render access-control change, merge, production publication, GitHub Actions, spending, credential use, or auto-post was performed by this update. Release remains NO-GO.
