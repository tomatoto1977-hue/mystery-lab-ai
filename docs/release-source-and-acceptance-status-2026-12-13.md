# Mystery Lab AI — Release and acceptance status

**Checked:** 2026-12-13 JST  
**Repository:** [tomatoto1977-hue/mystery-lab-ai](https://github.com/tomatoto1977-hue/mystery-lab-ai)  
**Branch baseline:** `main` at `ecae74579a7b1aca0534d3898d5ce37309cd6a8b`  
**Scope:** iPhone-first, free-first Research / Marketing / Strategy Planning workspace. Video creation, narration, editing, rendering and posting remain in separate production environments.

## Verified source state

- Public repository; default branch `main`.
- Latest commit at inspection: `ecae74579a7b1aca0534d3898d5ce37309cd6a8b`, PR #23 merge.
- PR #21, #22 and #23 are merged and closed.
- PR #9 and #14 are still open Draft PRs. Their base SHAs predate the current main HEAD; both currently report `mergeable=false`. They are historical work items, not evidence of current main acceptance. Do not merge them without reviewing/rebasing their diffs against current main and receiving explicit approval.
- Fresh source fetch in this session succeeded for README (blob `928ad6831fa42e0161d41ae721fdafcb1db59e20`), Research HTML (blob `6e60289ffe38b7ccf192a17b481f63210d027877`), Research tests (blob `ae746cb7695c6924dffcc0b814470d1843bb67eb`), and strategy blueprint (blob `f5a38aaaf63d6aa3929c5e8bfc5b9b119f807f34`).
- Research test file currently contains 22 test definitions. This is a source count only; native `node --test` has not been run.
- Latest recorded cross-module verification on 2026-12-12: 69/69 isolated V8 callback tests passed across Research, Creator Engine, Creator backup/caption, Creator UI and Creator CSV/download. These were not executed by native Node's test runner and do not replace iPhone acceptance.
- Latest recorded main/Pages source parity was 4/4 on 2026-12-12. Git branch parity does not prove live HTTPS/CDN response or cache freshness.

## Product scope and implementation status

1. **Research Intelligence:** core case, source, claim, market observation, customer insight, strategy, KPI, handoff and learning records exist. Save-failure input retention and storage self-test cleanup fixes are merged. Full disposable-case workflow on iPhone remains unverified.
2. **Marketing Intelligence:** customer insights and market observations are represented in the Research workspace; full real-case segmentation and insight-to-strategy acceptance remains open.
3. **Strategy & Planning:** strategy/experiment records and prioritization logic exist; end-to-end decision workflow and real-case review remain open.
4. **Production Handoff:** handoff records and Markdown reporting exist; external production handoff round trip remains open.
5. **Performance & Learning:** KPI actuals and learning records exist; real-case KPI → handoff → learning validation remains open.

## Remaining acceptance gates

| Gate | Current evidence | Remaining work |
|---|---|---|
| Native test runner | 22 Research test definitions; isolated harness history | Run `node --test` locally/offline without GitHub Actions; capture exact output and Node version |
| Research E2E | UI rendered and existing records loaded on iPhone in prior screenshot | Use a disposable case; complete case → source/claim → insight/market → strategy → KPI → handoff → learning → report |
| Creator file flow | Creator page first-render evidence; engine isolated tests | Select user-owned sample VTT/SRT/TXT in iPhone Safari, run analysis, inspect report/history |
| Files round trips | Partial prior JSON/CSV display evidence | Export actual app JSON/CSV/Markdown to Files, reopen and inspect Japanese text, values and links; restore only in a disposable profile |
| Recovery | Save/readback logic and fallback source checks | Force-close Safari, reopen, verify disposable records; exercise storage failure safely |
| Live delivery | main/Pages source parity 4/4 on 2026-12-12 | Open all public routes on iPhone and verify current build; independent CDN check if available |
| Safety | Credential controls disabled; approval handlers locked in prior source audit | Recheck live UI: no API credentials, auto-approval, auto-posting or spending controls |

## Staged completion forecast (planning estimate, not a guarantee)

- **2026-12-20 — 80% practical MVP target:** reconcile release documentation, establish a no-Actions native Node test path, fix any deterministic test failures, and complete the disposable Research workflow plus the highest-priority iPhone file-flow checks. If a device-only gate cannot be verified without the user, record it as blocked rather than claiming PASS; ship the completed subset with a clear limitation list.
- **2027-01-10 — 100% acceptance target:** close remaining iPhone Safari recovery, Creator file import/analysis, Files round trips, live route verification and final safety review. This date assumes the iPhone acceptance steps can be performed promptly and that GitHub/Pages remain accessible without paid services or credential changes.
- If a gate misses its date, preserve the 80% usable deliverable and continue the remaining items as maintenance; do not leave the project with only a “blocked” status and no usable result.

## Safe execution boundaries

- No GitHub Actions, paid services, new credentials, API usage, automatic posting, merge, or Pages publication was performed for this status update.
- This branch contains documentation only. Merge/publication requires separate explicit approval.
- Do not modify or overwrite the user's live browser data during acceptance. Use disposable records/profiles and preserve backups.
- Keep source code and implementation originals in GitHub; keep durable context and dated status in Notion.

## Sources

- GitHub main README, Research HTML, Research test file and strategy blueprint fetched 2026-12-13 JST.
- PR #9 and #14 metadata fetched 2026-12-13 JST; PR #21/#22/#23 merge records in the existing AI development log.
- Existing Notion project plan and AI development log; last device and source audit evidence dated 2026-12-12 to 2026-12-13 JST.


## 2026-12-13 follow-up — source retrieval and native test execution gate

- GitHub REST Git Trees API returned the complete `main` tree with `truncated=false`: 25 tracked files. The repository source path is now reproducible through the connected GitHub API (tree inventory plus Contents API file fetch), rather than relying on an intermittent local `git clone`.
- All five test files were fetched from current `main` and their imports inspected. They use Node built-ins only; no external npm package import or package.json is present. Inventory: Creator Analysis Engine 17, Creator composite backup/caption 22, Creator download/export 6, Creator UI 5, Research Intelligence 22 = **72 test declarations**. These are definitions, not pass results.
- The five source test files and relevant app assets are present in the Git tree: `app/creator-analysis-engine.js`, `app/creator-intelligence.html`, `app/research-intelligence.html`. All five test sources were read back successfully via GitHub Contents API.
- Runtime check: local Node.js v22.16.0 and npm 10.9.2 are installed. However, `git ls-remote https://github.com/tomatoto1977-hue/mystery-lab-ai.git refs/heads/main` fails with DNS resolution error (`Could not resolve host: github.com`). The repository archive cannot be downloaded into the local runtime through this network path, so **native `node --test` has not yet been executed**. Do not mark the 72 tests PASS based on source inspection or previous isolated V8 harness results.
- Once the source tree is available locally, run from the repository root: `node --test tests/*.test.mjs`. No `npm install` is expected from the inspected imports. Capture Node version, full summary and exit code. GitHub Actions remains unused.
- The local runtime has no direct DNS path to GitHub, but the connected GitHub API path has been confirmed for both recursive tree inventory and all 25 file listings. The stable fallback is API-based file retrieval; a binary ZIP/archive transfer into this runtime remains unresolved.
- iPhone-only gates still require real Safari/Files interaction and cannot be truthfully marked PASS by source inspection: full Research workflow across the five functional areas; Creator VTT/SRT/TXT selection and analysis; actual JSON/CSV/Markdown export and re-open from Files; live HTTPS/CDN delivery; and live safety review. Existing browser records must remain untouched; use a disposable profile/case.


## 2026-12-13 follow-up — static source and Pages branch parity

- Parsed the inline application scripts from current main: Office 1/1, Research 1/1, Creator 2/2; all compiled successfully in the available JavaScript isolate.
- Parsed all five Node test source files after removing ESM import declarations and replacing `import.meta.url` only for parser compatibility: 5/5 syntax checks passed. This is syntax validation only; it does not execute imports, filesystem reads, assertions, or native Node's test runner.
- Re-fetched the four live-source branch counterparts from `gh-pages` and compared exact Git blob SHA against `main`: Office 1/1, Research 1/1, Creator 1/1, Creator Analysis Engine 1/1. Current parity is **4/4**. This confirms branch content, not HTTPS/CDN delivery.
- PR #24 remains Draft/Open and unmerged; GitHub pull request metadata now reports `mergeable_state=clean`, `mergeable=true`, base SHA `ecae74579a7b1aca0534d3898d5ce37309cd6a8b`, head SHA `0f925b82782f08c485cd8be05077835dd429048e`, 2 files changed. No merge or publication was performed.
- Public HTTPS routes were attempted through the available web retrieval path but were not accessible there. The container also cannot resolve GitHub's host. Live URL/CDN remains **unverified**, not failed.


## 2026-12-13 follow-up — native Node.js test execution

- User supplied the repository ZIP, which was extracted into the local runtime. Runtime: Node.js v22.16.0, npm 10.9.2. No package.json or external npm dependencies are present; the five test suites use Node built-ins.
- First native run: 70/72 passed, 2 failed in the Creator UI suite because the test VM did not model the browser's window global and the harness did not execute the external analysis engine plus the second inline history script.
- A focused test-only correction now loads the external engine and all inline scripts in browser order, aliases window to the VM global, and expands the DOM test doubles for the UI's initialization. A storage mock was also narrowed to the channel/recipe key; its previous broad interception falsely made the independent analysis-history store appear to fail rollback.
- The application HTML and production JavaScript were not changed. Only tests/creator-intelligence.test.mjs was corrected.
- Final native command: node --test tests/*.test.mjs — 72 tests, 72 pass, 0 fail, exit code 0. This is the native Node test runner, not an isolated V8 callback harness. It still does not establish real iPhone Safari, Files, live HTTPS/CDN, or full Research-to-Learning acceptance.
- GitHub PR #24 branch is updated with the test harness correction and this result. PR remains Draft/Open/Unmerged. No GitHub Actions, merge, Pages publication, deployment, paid service, credentials, or external API was used.
- Source: user-provided mystery-lab-ai-main 2.zip; local Node v22.16.0 execution log; GitHub branch readback. Verification date: 2026-12-13 JST.


## ZIP provenance cross-check — 2026-12-13

- The uploaded ZIP contains 25 files, matching the 25-file main tree inventory by count. Blob SHA cross-check against current main confirms exact matches for the four core application assets (`app/index.html`, `app/research-intelligence.html`, `app/creator-intelligence.html`, `app/creator-analysis-engine.js`) and four of the five test files.
- Exception: `tests/creator-intelligence.test.mjs` in the uploaded ZIP has a different blob SHA from the current `main` version. The ZIP version was used as the local test input; the PR #24 branch now contains the corrected browser VM harness version and was read back from GitHub. Do not describe the ZIP as byte-for-byte identical to all current main files.
- This discrepancy does not affect the four core application source matches. It is recorded as source provenance, not a production application change.
