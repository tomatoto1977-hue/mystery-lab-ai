# PR #25 — Non-destructive JSON merge acceptance

Status: acceptance procedure only. This document does not claim the full Node suite or iPhone Safari acceptance has passed.

## Source identity

- Repository: `tomatoto1977-hue/mystery-lab-ai`
- Branch: `feat/non-destructive-json-merge-20261213`
- Feature: separate `JSONを追加統合` action; the existing replacement import remains separate.
- Current baseline at document creation: PR #25 head `49a07b69637788381ec26ad66ad6784938eeae40`.
- Node test file: `tests/research-intelligence.test.mjs` (36 test cases at the recorded baseline).
- App: `app/research-intelligence.html`.

## Free, Actions-free Node test

Run from the repository root in an environment with Node.js installed:

```sh
node --version
node --test tests/research-intelligence.test.mjs
```

Acceptance criteria:

1. Process exits with code 0.
2. All 36 tests pass; zero failures, cancellations, or skips.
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

This is a focused execution of the merge logic, not the repository's full `tests/research-intelligence.test.mjs` suite. The full 36-case Node test suite remains pending until the exact repository files can be run together in a local checkout.
