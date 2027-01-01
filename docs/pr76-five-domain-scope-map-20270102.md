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
4. Security path: server.js + csp-reporting.js → CSP helper and preview/logout tests. PR description says 24 tests are defined and unexecuted; no PASS is claimed here.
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
