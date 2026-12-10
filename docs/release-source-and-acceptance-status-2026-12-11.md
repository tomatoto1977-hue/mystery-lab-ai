# Mystery Lab AI — Release source and acceptance status

確認日：2026-12-11 JST

## Scope

Mystery Lab AI is the Research, Marketing and Strategy Planning workspace. Video generation, editing, narration, rendering and posting remain in separate production environments. The app is iPhone-first and free-first; external services, credentials, paid execution and public publishing are not enabled by this status record.

## Verified GitHub state

Repository: tomatoto1977-hue/mystery-lab-ai (Public; default branch main).

- PR #1 merged 2026-12-09. Merge commit: b8dd5b818b79148d19f6547394c91c3c967b219b.
- PR #3 merged 2026-12-09. Merge commit: e77faed8b8dd7674bcc4a37f8ef74223d87e9123.
- PR #4 is an open Draft documentation-only PR; it is not merged.
- The current main README still contains stale statements that Creator Intelligence is unpublished and PR #1 is Draft/unmerged. The corrected README is present on PR #4's Draft branch only. Do not describe the README correction as live on main until the PR is reviewed and merged.

## Source parity readback

| Feature | main source | gh-pages route | Matching blob SHA |
|---|---|---|---|
| Office | app/index.html | index.html | a1d3b5e4ed4cd156cfada413f6ffeebbb9b87af5 |
| Research | app/research-intelligence.html | research-intelligence.html | f888b28995a4a81e756694a306611fb1f670647a |
| Creator | app/creator-intelligence.html | creator-intelligence.html | 96ec6a12a90c3f6d111ab438d31d13bfc448ab7a |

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

No GitHub Actions, deployment, merge, paid service, API key, credential use, automatic posting, or production external action was performed for this status correction. Human approval remains required before merging follow-up changes or publishing.
