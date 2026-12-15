# Mystery Lab AI — Static Security & Privacy Review

- Review date: 2026-12-15 JST
- Reviewed source ref: `feat/non-destructive-json-merge-20261213`
- Reviewed commit: `cb85920e584a4a4bdba9b853477da284aec94bc8`
- Review type: read-only static source inspection; no runtime penetration test, dependency scan, or iPhone device test.
- Scope: office entry page, Research Intelligence, Creator Intelligence, Creator Analysis Engine.

## Executive result

No active API-key persistence or direct network API call was found in the reviewed Research Intelligence, Creator Intelligence, or Creator Analysis Engine source. The office page contains a Gemini call path, but the function exits immediately with an explicit disabled message before the old network implementation; the network code is commented out. Startup also attempts to remove the legacy `mystery_lab_api_key` localStorage item. The visible API modal describes the integration as stopped and says key entry/storage/use are unavailable.

This is a source-level finding only. It does not prove that every deployed route serves these exact blobs, that browser extensions are absent, or that no browser request occurs from third-party assets.

## Findings

### S1 — Legacy API-mode code remains in the office page

- `app/index.html` initializes the app in demo mode and `callGeminiForStep()` throws an explicit disabled error before the commented-out Gemini fetch implementation.
- The old `state.apiKey` field and an API-mode guard remain in `runSingleStep()`; the old endpoint code is commented out. Startup removes the legacy `mystery_lab_api_key` localStorage key.
- The API settings modal is informational/read-only in the reviewed source.
- Risk: dormant code paths and stale state/UI concepts increase maintenance risk and could be accidentally re-enabled in a later change.
- Recommended follow-up: remove the unused API-mode branch, key state, legacy prompt remnants that no longer match the Research/Marketing/Strategy company direction, and dead API endpoint code in a separate narrowly scoped code PR. Add regression tests proving the app cannot enter API mode or persist/use a key.

### S2 — Third-party runtime assets are loaded by the office page

- `app/index.html` loads Tailwind CDN, Chart.js, Lucide, and Google Fonts resources.
- Risk: page rendering depends on third-party availability and causes browser requests to those providers. This is a privacy/supply-chain consideration even though the app's own business data APIs are disabled.
- Recommended follow-up: inventory exact assets and licenses; pin immutable versions/integrity where supported; consider self-hosting or removing nonessential runtime dependencies. Do not introduce paid services or new external services without approval.

### S3 — Browser-local persistence is not cloud backup

- Research and Creator apps use browser-local storage mechanisms; the current documentation correctly states that data is device/browser-local and may be evicted.
- Risk: loss of Safari website data, private browsing, storage pressure, or device loss can remove the only copy unless the user exports backups.
- Recommended follow-up: retain visible backup reminders, verify restore only in a disposable profile, and never imply cloud sync or permanent retention.

### S4 — Dynamic HTML rendering needs ongoing context-sensitive review

- The reviewed apps use `innerHTML` for rendering lists and option controls. The inspected snippets show escaping helpers used for many interpolated text fields, but this static pass did not trace every call site and every input origin.
- Risk: any unescaped user-controlled value in an HTML template could create DOM injection/XSS.
- Recommended follow-up: systematically trace every `innerHTML` interpolation; prefer `textContent` and DOM node construction for user-controlled text; add adversarial fixtures for HTML/script-like strings and URL attributes. No claim is made that all sinks are safe.

## Checks performed

| Check | Office | Research | Creator | Creator engine |
|---|---:|---:|---:|---:|
| API-key persistence patterns | 0 active writes found; legacy key removal found | 0 | 0 | 0 |
| `eval()` / `new Function()` | 0 | 0 | 0 | 0 |
| Direct fetch/XHR/WebSocket patterns | 1 fetch occurrence, inside disabled/commented Gemini path | 0 | 0 | 0 |
| `innerHTML` assignments | 22 | 28 | 4 | 0 |
| External script tags | 3 | 0 | 1 paired local engine script | 0 |

Counts are literal source-pattern matches, not proof of exploitability or complete behavioral coverage.

## Release blockers / not tested

- No dynamic browser security test, CSP assessment, dependency vulnerability scan, or external penetration test.
- No verification of deployed CDN bytes/cache parity for every route in this review.
- No Safari private-browsing, quota-exhaustion, storage-eviction, or malicious-input device test.
- No claim of formal security certification or full privacy compliance.

## Safe next work

1. Remove dormant Gemini/API-mode code in a separate code-only PR with regression coverage.
2. Trace and test every HTML injection sink in Research/Creator/office.
3. Decide whether third-party CDN dependencies are necessary; document privacy and license implications.
4. Run disposable-profile storage failure and backup/restore acceptance.
5. Re-run the full iPhone acceptance checklist against the exact published source.

## Safety boundary

This review made no application-code change, did not enable APIs, did not use credentials, did not import user data, did not deploy, did not run GitHub Actions, and did not publish or merge anything.
