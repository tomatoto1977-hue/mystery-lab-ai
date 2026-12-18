# Mystery Lab AI — Security Review v1

**Review date:** 2026-12-19 JST (incremental checkpoint)  
**Scope:** isolated branch `feat/secure-preview-basic-auth-20261218`; gateway source and regression tests read back from the branch on 2026-12-19. The original application source review below remains based on its recorded snapshots and is not a fresh exhaustive audit.  
**Decision:** An older Preview Gateway deployment is known to be live, but the latest hardening-branch changes are not confirmed deployed (Render autoDeploy is OFF); application release remains **NO-GO**. This is a static source triage, not a penetration test or security certification.

## Confirmed implementation

- The Node.js preview gateway protects application routes with Basic Authentication and fails closed with HTTP 503 if the username is absent or the password is shorter than 20 characters.
- `/healthz` is intentionally unauthenticated and returns only `ok` for platform health checks.
- Authenticated application requests are limited to GET/HEAD; path normalization and root containment are enforced.
- Responses include `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, `Cross-Origin-Resource-Policy: same-origin`, and a restrictive `Permissions-Policy`. HSTS is added only when the forwarded protocol is HTTPS.
- Gateway integration tests: 10/10 PASS in an isolated local Node.js fixture reconstructed from GitHub-readback source/test files on 2026-12-19. Coverage includes health GET/HEAD and POST rejection, unauthenticated 401, valid/invalid Basic Auth, response headers, method restriction, dotfile/traversal/encoded-backslash/symlink denial, MIME type, malformed percent-encoding, and authenticated HEAD. This is focused gateway evidence only; it does not cover the complete application or constitute a full-repository test run.

## Application source review

| File | Reviewed source facts | Assessment |
|---|---|---|
| `app/index.html` | Four inline script blocks were previously counted as four; current exact extraction finds one inline application script plus three external scripts (Tailwind CDN, Chart.js CDN, Lucide CDN). 22 `innerHTML` assignment occurrences in prior static scan. | Dynamic values appear to use `escapeHtml` in sampled template paths. Full sink-to-source review remains open. |
| `app/research-intelligence.html` | One inline application script; 19 `innerHTML` assignments in current scan; `esc()` encodes ampersand, angle brackets, quotes and apostrophes. | Sampled list and option renderers escape user-controlled fields. Some generated HTML and attribute contexts still require complete contextual review. |
| `app/creator-intelligence.html` | Two inline scripts and one local external script; four `innerHTML` assignment occurrences; `esc()` helper present in both inline blocks. | Sampled channel/recipe renderers escape user-controlled fields. Complete contextual review remains open. |
| `app/video-studio.html` | One inline script; one `innerHTML` assignment in scene editor using numeric loop index for data attributes. | Sampled template uses generated index, not user-provided string interpolation. Runtime review remains open. |

The presence of `innerHTML` alone does not prove exploitable XSS. The sampled render paths use HTML escaping, but this review did not exhaustively trace every persisted/imported field through every HTML, attribute, URL, and script context. Do not describe the application as XSS-safe.

## External dependencies and browser policy

- The Office page loads Tailwind, Chart.js, and Lucide from external CDNs. The inspected tags do not carry Subresource Integrity hashes.
- Google Fonts is loaded externally.
- Existing pages use inline scripts and inline event handlers. A strict CSP cannot be safely switched on without first removing/refactoring inline execution or adopting a tested nonce/hash strategy and enumerating required origins.
- The preview gateway now emits a deliberately restrictive `Content-Security-Policy-Report-Only` baseline (`default-src 'self'`, no inline script/style allowances, `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`). Report-only does not block content; it is a diagnostic baseline intended to surface inline-script/style and CDN/font violations in browser developer tools. It has not yet been observed in iPhone Safari, and no violation report collector is configured. Do not switch to enforcement until the violations are triaged and compatibility is tested.
- Pin and self-host dependencies where practical, or use verified SRI hashes for immutable assets. Do not apply SRI to a moving/dynamic CDN URL.

## Data and privacy boundaries

- Research Intelligence and Creator Intelligence disclose browser-local persistence and provide JSON backup/export; they do not provide cloud sync.
- Video Studio states that rendering is local and currently exports silent video; narration, BGM, effects, cloud save, and iPhone Safari acceptance are not yet implemented/verified.
- Do not enter secrets or personal/sensitive records into these local demo tools. Browser data can be removed by device/browser cleanup or storage eviction; maintain user-controlled backups.
- Render service network allowlist is `0.0.0.0/0`; application-level Basic Auth is the access gate. The health endpoint is public. This is not network-private hosting.
- The previous static preview remains public and is not protected by the new gateway.

## Remaining release gates

1. Exhaustive DOM-XSS taint review for imported and persisted data, including URL and attribute contexts; add regression payload tests.
2. Inspect CSP report-only violations in a real browser (especially inline scripts/styles and CDN/Google Fonts), then design and test a compatible enforced policy.
3. CDN dependency pinning/SRI or self-hosting and license review.
4. Live HTTP verification of unauthenticated 401, authenticated 200, and all response headers from an independent client. Web retrieval from this environment could not reach the Render hostname; the owner previously confirmed successful iPhone login and app rendering, which is a separate acceptance signal.
5. Exact-current-HEAD full app regression suite and iPhone acceptance for each module. The 7/7 gateway tests are not a substitute.
6. Privacy/network review, storage/backup/restore lifecycle checks, offline behavior, and a user-facing data-handling notice.
7. Separate owner approval before merging PR #32, changing the public static preview, or publishing production.

## Operational state

- Authenticated preview: https://mystery-lab-ai-secure-preview.onrender.com
- Render service: `srv-dcihn65bedkc73eu01p0`, Free plan, autoDeploy OFF.
- Branch: `feat/secure-preview-basic-auth-20261218`.
- Existing PR #32 remains OPEN / DRAFT / UNMERGED; main is unchanged.
- No credentials or secret values are included in this document.


## Follow-up hardening — Research import record structure (2026-12-18)

- The Research Intelligence import/local-load validator now checks all required and optional collections that are present. Collection entries must be non-array objects; collection sizes are bounded (cases 3,000; other collections 10,000).
- Nested record values are limited to JSON-like primitives, arrays and plain objects; non-finite numbers, unsupported value types, oversized strings, excessive nesting, excessive object key counts/key lengths, and prototype-sensitive keys (`__proto__`, `prototype`, `constructor`) are rejected.
- This is a structural safety/robustness layer, not a complete per-field business schema. It does not prove every field has the expected domain-specific type, valid relationship, URL, or semantic content. Full taint review remains open.
- Added regression cases in `tests/app-security.test.mjs` for a valid legacy-shaped dataset, invalid collection rows, non-array optional collections, prototype-sensitive keys, oversized strings and excessive nesting.
- GitHub commit: `7c0b1b55a8e9e72d5abd8a66ab975e7a7f6d344b` (app validator); `a94f19557e7991323632246f563d3b6a7bc62e7c` (security regression tests). Both files were fetched back from GitHub and blob SHAs verified.
- Test execution remains pending: GitHub raw source retrieval from the available container failed due DNS, and GitHub Actions was not run. The new tests are written but not PASS until executed on the exact branch HEAD.
- Render autoDeploy remains OFF; this app change has not been deployed. The currently live authenticated preview still runs prior commit `1b31a264bbe0d88f7069fc47ff7639dd3ea8ce2c`.


## Research import boundary follow-up — 2026-12-18

- Corrected the `sources` and `claims` maximum from 9,999 to the documented inclusive limit of 10,000, matching the other non-case collections.
- Added regression cases for missing required collections, invalid source/claim rows, optional learning-record structure, acceptance at 10,000 records, and rejection at 10,001 records.
- Commits: app `17743599897d1f26b997e250a570299954c56d8b`; tests `268068a0eeed884e53dd65c0fbd86a0b226bc453`.
- These tests are added but have not been executed on the current branch in this environment. No PASS claim is made; release remains NO-GO.


## Backup restore relationship validation — 2026-12-18

- The replace/restore path now calls `validateWorkspaceReferences()` before confirmation and persistence. It checks non-empty unique record IDs, valid case ownership for every non-case row, and all present cross-record links for claims, market observations, customer insights, strategy items, KPI results, handoffs, and learning records.
- Optional links remain optional so older backups are not rejected merely for omitting newer relationship fields. Any supplied link must resolve to a record in the same case; malformed link-field types are rejected.
- Added regression cases for a fully linked workspace, legacy optional-link omission, missing source/case references, cross-case references, duplicate IDs, invalid strategy links, and malformed link fields.
- Commits: app `0cebaeef7596dabe359908fc05a858a473040523`; tests `df8719625b324da3ea1f80c21f8bb7fa65803410`.
- These new tests have not been executed in the repository runtime. They are written, not verified PASS. The release remains NO-GO pending exact-HEAD test execution and the other release gates above.


- Additional consistency check: when a learning record supplies both a KPI result and strategy/source links, the supplied strategy and source must match the KPI result's own references. Legacy rows that omit these optional fields remain accepted. Regression cases added for both mismatch directions and legacy omission.
- Follow-up commits: app `a3c6a2e9386dac5048c0eb0133380909ee9d1882`; tests `e8e0b694941f6708471ecf71a683dd053435c809`. Test execution remains pending.


## Cross-page static validation checkpoint — 2026-12-18

- Re-fetched the Office, Research Intelligence, Creator Intelligence, Video Studio HTML and Creator Analysis Engine from the isolated branch. All five inline JavaScript blocks (Office 1, Research 1, Creator 2, Video Studio 1) compiled successfully with the available V8 syntax compiler; this is a source parse check, not browser execution or the repository Node test suite.
- Re-executed the exact fetched `validateWorkspaceReferences()` function in an isolated V8 context against seven cases: complete valid dataset, legacy optional-link omission, missing case, missing evidence source, duplicate IDs, learning-strategy mismatch, and learning-source mismatch. All seven manual checks behaved as expected. This does not substitute for `npm test`.
- Confirmed Creator Intelligence uses `validateLibrary()` with unique IDs, schema/array caps, field-length checks, HTTPS URL validation, and fail-closed behavior on malformed local storage. Creator's external analysis engine is a local app script, not a remote script.
- Confirmed Office's API modal explicitly states that API-key entry/storage/use are disabled; the API mode control is disabled and legacy localStorage API-key value is removed at startup. Office, Research, Creator, and Video Studio each visibly label demo/local-only limitations.
- External CDN scripts in Office remain without Subresource Integrity, and strict CSP is not yet enabled because the app contains inline scripts/handlers. These remain release blockers, along with live HTTP auth verification, exact-HEAD repository test execution, browser/iPhone acceptance, and storage/recovery checks.
- No production deployment, PR merge, Actions run, paid service, API call, or external publishing was performed. Release remains NO-GO.


## Video Studio project restore hardening — 2026-12-18

- Replaced the Video Studio JSON restore's permissive inline coercion with `validateProjectData()`. The complete project is normalized and validated before any live editor state is changed, so malformed later scenes no longer leave a partially changed title or scene state.
- Validation now requires the expected app/version, bounded title, 24/30 fps, 1–20 scene records, bounded title/subtitle/image-name strings, integer duration 1–30 seconds, canonical six-digit hex color, PNG/JPEG/WebP/GIF base64 data URLs only, per-image 7 MiB cap, and aggregate image-data 20 MiB cap. Malformed image payloads are rejected instead of silently dropped. The enclosing JSON file remains capped at 25 MiB.
- Added regression cases for valid project/image, null scene, invalid/fractional duration, unsafe color, HTML data URL, malformed base64, unsupported FPS, and >20 scenes. Tests are committed but not run via Node in this environment.
- Directly re-executed the exact fetched validator in an isolated V8 context: 10/10 manual cases behaved as expected. Re-parsed all app inline scripts: 5/5 syntax compile. These checks are not browser execution or the repository test suite.
- GitHub commits: app `d1a6fa9329ce64a1fc26a59fdebea8784a1a2476`, regex correction `f6782ac93b75e6b056a9f349e59aa71591f4db72`, tests `e8e58aafc8c8eae99e1f8cbef5186fd1fe0c32a4`. Latest file blobs were read back from GitHub after the commits.
- Remaining: run `npm test` on exact branch HEAD, browser/iPhone Safari acceptance, export/render/download verification, live authenticated preview 401/200/header verification, CDN SRI/CSP strategy, and privacy/storage/offline review. Release remains NO-GO; no merge, production deployment, Actions, API connection, paid operation, or publishing.


## Office demo pipeline failure recovery — 2026-12-18

- Fixed `runAutoPilot()` so a failed department step stops the current batch and all later batches, rather than silently continuing. Batch count is bounded to 1–3. The UI status distinguishes stopped/failed from completed draft generation.
- Added `try/catch/finally` cleanup so the running flag and both demo controls are restored after expected failure or unexpected exceptions. Completion messages remain explicit that this is demo draft output, not factual approval, publication approval, or finished video.
- Fixed `runAllSteps()` with equivalent failure-specific status and `finally` cleanup for its running flag/button.
- Added two regression tests for first-failure stop, batch upper bound, error status, and control restoration. Test cases committed but full `npm test` is still not run in this environment.
- Directly invoked the exact fetched `runAutoPilot()` function in an isolated JS context with a simulated first-step failure: one step invoked, no second batch, running flag reset, both controls re-enabled, stopped status shown, render/archive refresh executed. This is a focused manual harness, not browser acceptance or Node test runner.
- GitHub app commits: `8ff1603bd43bbb460d0bf8960a1a30dbbc3cb71f`, `c2a651a726488f1ac4fe6c8788d16f4ec6d65381`; test commit `7853f1b5f9e18d5b704fcfc7d1872aad23561a53`.


## Symlink containment follow-up — 2026-12-19

- Additional source review identified that lexical `path.resolve` containment does not, by itself, prevent a symlink stored under `app` from targeting a file outside the app directory.
- The preview gateway now resolves both the app root and the requested file with `fs.realpathSync` and rejects any target whose resolved path is outside the resolved app root. The existing lexical traversal check remains in place.
- Added a regression fixture that creates an app-local symlink to a file outside the app root and asserts a 404 response with no leaked file contents.
- Current verified GitHub blobs: `server.js` `c05787b0dccd2069ed4d123c0cf0ae1184c2e665`; `tests/preview-gateway.test.mjs` `5b80ca0e7141672c25edc77bf9151affee8029bd`.
- Code commit: `df275d15a8e311f78aeaa62b0547f3649ccc1ef7`; test commit: `79add14e9c0170208994ce38cbd6c9b3e47d4c1f`.
- The symlink test is committed and read back, but has not been executed by the native Node test runner. It is not claimed PASS. Exact-HEAD `npm test` and all previously listed release gates remain outstanding. Release remains NO-GO.


## Focused gateway runtime verification — 2026-12-19

- Retrieved the exact current `server.js` and `tests/preview-gateway.test.mjs` blobs from the hardening branch and reproduced those two files in an isolated local fixture; no production data or credentials were used.
- `node --check server.js`: PASS.
- `node --test tests/preview-gateway.test.mjs`: 8/8 PASS, covering public health GET/HEAD, health POST rejection, unauthenticated 401, valid Basic Auth and headers, invalid credentials, authenticated method restriction, dotfile/traversal/symlink denial, and static asset MIME type.
- This is the focused preview-gateway suite only. The complete `node --test tests/*.test.mjs` suite across all 10 test files / 165 declared cases has not been executed on the exact branch HEAD. Do not generalize 8/8 into full-suite PASS.
- Browser/iPhone acceptance, independent live HTTP verification, exhaustive application DOM-XSS review, CSP/CDN/SRI, and privacy/storage/offline review remain outstanding. Release remains NO-GO.


## Canonical-path streaming follow-up — 2026-12-19

- After resolving and validating the real file path, the gateway now streams from that canonical `realFile` path rather than reopening the original request path. This narrows the symlink-swap time-of-check/time-of-use window between validation and file opening.
- Re-ran the exact gateway fixture after this change: `node --check server.js` PASS and `node --test tests/preview-gateway.test.mjs` 8/8 PASS. The full 10-file / 165-case suite remains unrun.
- GitHub server commit: `a1db2067ab8d2848902713f7b489e8b644c405a4`. The source change is limited to streaming the already-validated canonical path.
- This does not close application DOM-XSS, CSP/CDN/SRI, live-host, iPhone acceptance, privacy/storage/offline, or full-suite gates. Release remains NO-GO.


## Encoded single-backslash path hardening — 2026-12-19

- Source inspection found the path guard compared against two consecutive backslash characters. On the Linux preview host this was not a demonstrated traversal exploit, but it was weaker than the intended cross-platform path-separator rejection.
- Tightened the guard to reject any decoded backslash (pathname.includes with a single backslash) and added a regression request using encoded single backslashes (%5c..%5cserver.js).
- Verified exact updated GitHub blobs after write: server source and gateway test are read back from the hardening branch. Local isolated Node verification: node --check server.js PASS; focused gateway tests 8/8 PASS, including encoded backslash traversal and symlink escape denial.
- This is focused gateway evidence only; the full 10-file / 166-case app suite remains unexecuted. Application DOM-XSS, CSP/CDN/SRI, independent live-host HTTP verification, full iPhone module acceptance, privacy/storage/offline review remain release gates. Release remains NO-GO.


## Malformed URL and authenticated HEAD regression coverage — 2026-12-19

- Added gateway regression cases for malformed percent-encoding (expected HTTP 400) and authenticated HEAD (expected HTTP 200 with headers and an empty body).
- Exact GitHub-readback gateway source and test fixture were reproduced in an isolated local Node.js fixture. `node --check server.js` PASS; `node --test tests/preview-gateway.test.mjs` 10/10 PASS. Coverage includes health GET/HEAD and POST rejection, unauthenticated 401, valid/invalid Basic Auth, response headers, method restriction, dotfile/traversal/encoded-backslash/symlink denial, MIME type, malformed percent-encoding, and authenticated HEAD.
- The repository now contains 10 test files / 168 declared test cases. The full `node --test tests/*.test.mjs` suite has NOT been executed on exact current branch HEAD; 10/10 applies only to the isolated gateway fixture.
- Current application security review, CSP/CDN/SRI, full DOM-XSS source-to-sink audit, independent live HTTP verification, full iPhone Safari acceptance, and privacy/storage/offline review remain open. Release remains NO-GO.


## Strict Basic Auth encoding validation — 2026-12-19

- Node.js `Buffer.from(value, 'base64')` accepts some malformed Base64 input by ignoring invalid characters. To avoid permissive parsing, the gateway now requires canonical standard Base64 syntax, verifies round-trip canonical encoding, and rejects invalid UTF-8 byte sequences before comparing credentials.
- Added a regression case for wrong credentials and malformed Basic Auth values (invalid characters, appended garbage, and leading whitespace).
- GitHub commits: `server.js` `ff8d7d942f16caaca078fa444ddebea3538a32b7`; gateway tests `d7767c5424f2e1adbdb976884dc5bdfc29e07939`. Readback blobs: server `622c4f376ddd91ad025803b875974e9e4a3bcc66`; test `85e6b4cc745cc50f555ced45dd05756f6a79a6b7`.
- Reconstructed an isolated fixture from the current GitHub-readback gateway source and test behavior. `node --check server.js` PASS; `node --test tests/preview-gateway.test.mjs` 10/10 PASS. This is gateway-only verification; the repository-wide suite has not been executed at the exact current branch HEAD.
- Render autoDeploy remains OFF; this hardening is not confirmed live. Release remains NO-GO pending full suite, app-wide DOM-XSS/CSP/CDN review, independent live HTTP checks, iPhone Safari acceptance, privacy/storage/offline checks, and owner approval.


## CSP dependency inventory — 2026-12-19 JST

Source inspection covered all five HTML files on `feat/secure-preview-basic-auth-20261218` at source HEAD `d96499f5bee1f433248f58a2693b1d0e3c1b0d0f` (inventory unchanged by following documentation-only commit).

| HTML file | External dependencies | Inline script blocks | Inline style blocks |
|---|---|---:|---:|
| `app/index.html` | Tailwind CDN, Chart.js/jsDelivr, Lucide/unpkg, Google Fonts | 1 | 1 |
| `app/Mystery_Lab_AI_safe-demo_v1.1.html` | Same as Office | 1 | 1 |
| `app/creator-intelligence.html` | Local `creator-analysis-engine.js` | 2 | 1 |
| `app/research-intelligence.html` | None found in static src/href scan | 1 | 1 |
| `app/video-studio.html` | None found in static src/href scan | 1 | 1 |

- Inline style attributes also exist (Office 16, Safe Demo 16, Creator 4, Research 3, Video Studio 2). Static scan found no inline `on*=...` event-handler attributes and no iframe elements.
- Office and Safe Demo external origins: `https://cdn.tailwindcss.com`, `https://cdn.jsdelivr.net`, `https://unpkg.com`, `https://fonts.googleapis.com`, `https://fonts.gstatic.com`.
- The active Report-Only policy has `script-src 'self'` and `style-src 'self'`; therefore it will report inline script/style violations across all five pages, plus the external script/font violations on Office and Safe Demo. Report-Only does not block execution.
- This is a static markup inventory, not an exhaustive audit of dynamically constructed URLs, fetch/XHR/WebSocket destinations, imported resources, runtime violations, SRI integrity, DOM-XSS, or browser behavior. No live CSP report endpoint exists. Do not enforce the current policy yet.
- Next safe steps: decide whether to self-host pinned CDN assets, remove inline code into local files or implement nonces/hashes, add explicit required-origin policy only after reviewing runtime network calls, then run browser and iPhone Safari acceptance before enforcement.


## CSP Report-Only response regression — 2026-12-19 JST

- Exact GitHub-readback `server.js` and `tests/preview-gateway.test.mjs` were reproduced in an isolated Node.js fixture. `node --check server.js`: PASS. `node --test tests/preview-gateway.test.mjs`: 10/10 PASS, including the new assertion that a static CSS asset response carries `Content-Security-Policy-Report-Only`.
- This is a focused gateway suite only. The full repository suite (10 files / 166 declared test cases) remains NOT RUN. Browser runtime and iPhone Safari CSP violation capture remain NOT RUN.
- The source inventory above confirms that the present Report-Only policy will generate expected inline and CDN/font violations. It remains diagnostic only; enforcement is not safe until dependencies and nonce/hash strategy are resolved.
- Latest documentation checkpoint references branch HEAD after the inventory commit; no app code changed in that documentation-only commit.


## Application network boundary review — 2026-12-19 JST

- Re-read all five HTML files and the local Creator Analysis Engine from the current hardening branch. No active `fetch()`, XMLHttpRequest, WebSocket, EventSource, or `navigator.sendBeacon()` call was found in executable app scripts by the static scan.
- The Safe Demo still contains a legacy Gemini endpoint/fetch implementation only inside a block comment after an unconditional throw in `callGeminiForStep()`. The live provider path therefore fails closed; this is source inspection, not runtime proof. No API key or credential value was found in the inspected source segment.
- Added `tests/network-boundary.test.mjs` to guard the five pages against newly introduced active network APIs and assert the Safe Demo provider adapter remains disabled. The test file was fetched back from GitHub and inspected; it has NOT been executed.
- This check does not cover browser navigation from user-clicked links, image loads, CSS imports, browser extensions, dynamically generated content not represented in the static source, or runtime network traffic. External CDN and Google Fonts dependencies remain as listed in the CSP inventory.
- Latest implementation checkpoint before this documentation correction: `833fdc74b63ca0cefae04074bcdc05722429f7db`. Current documentation commit updates this record only. Exact-current-HEAD full suite and both new CSP/network tests remain NOT RUN. Release remains NO-GO.


## Safe Demo provider code removal — 2026-12-19 JST

- Removed the dormant, commented Gemini endpoint/fetch implementation from `app/Mystery_Lab_AI_safe-demo_v1.1.html`. The active `callGeminiForStep()` fail-closed throw remains; no API provider call is implemented in this Safe Demo build.
- Updated `tests/network-boundary.test.mjs` to assert that the legacy Gemini endpoint and API-key access string do not reappear.
- GitHub readback confirms the endpoint string and `await fetch(endpoint)` are absent, the fail-closed throw remains, and the test includes the regression assertion. This is source readback only; the regression test has not been executed.
- App HTML commit: `f2a28cde30b5a61c135b0a79f382233232d12e30`. Current branch HEAD at the start of this documentation update: `f2a28cde30b5a61c135b0a79f382233232d12e30`.
- No provider credentials were used, no external API was called, and no paid action or deployment occurred. Release remains NO-GO pending test execution, browser/iPhone acceptance, and remaining security gates.


## Safe Demo dead API-path cleanup — 2026-12-19 JST

- Exact-HEAD source review found a stale `state.apiKey.trim()` guard in `runSingleStep()` even though the Safe Demo provider adapter already fails closed and no API-key entry/storage is offered. This dead branch was inconsistent with `tests/network-boundary.test.mjs`, which explicitly asserts that the legacy API key access is absent.
- Removed the unused `apiKey` state property and the unreachable API-key guard. The demo remains API-disabled; no endpoint, key storage, or network provider call was added.
- App source commit: `2c458cfae45bbd51397149e834ef13fa9dbc0bf9` (exact blob readback pending). This is a source correction, not a test pass. The full native test suite remains unexecuted due to local GitHub network/DNS isolation.
