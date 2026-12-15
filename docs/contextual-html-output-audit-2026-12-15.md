# Contextual HTML Output Audit — 2026-12-15

## Scope and method

Static review of the exact public `main` source at commit `ecae74579a7b1aca0534d3898d5ce37309cd6a8b`:

- `app/index.html` (Office)
- `app/research-intelligence.html` (Research)
- `app/creator-intelligence.html` (Creator)
- `app/creator-analysis-engine.js` (Creator analysis engine)

Reviewed assignments to `innerHTML`, their nearby interpolation patterns, the escaping helpers, and the Creator channel/recipe validators. This is a source review only; it is not a runtime exploit test, penetration test, CSP review, or security certification.

## Findings

### Research

- The shared `esc()` helper encodes `& < > " '` and is applied to the visible record fields in the primary case/source/market/insight/strategy/claim/handoff/learning lists.
- Option-list values and labels are escaped before interpolation.
- The audit summary escapes dynamically generated claim IDs and labels.
- Several derived labels are static or numeric counts; the review did not identify an obvious unescaped user-controlled HTML interpolation in the sampled Research sinks.
- The imported JSON validator remains deliberately shallow: schema version 1, required `cases/sources/claims` arrays, and count caps. Optional collections are checked for array shape during normalization, but arbitrary nested records and all cross-collection references are not comprehensively schema-validated before import. This is a data-integrity limitation, not by itself an XSS finding.

### Creator

- `esc()` is used for dynamic text, data attributes, and channel/video URL attributes in the two primary list renderers.
- The channel validator requires HTTPS URLs for `url` and optional `metricUrl`; the recipe validator requires HTTPS for `videoUrl`. This reduces unsafe-scheme risk at the stored-data boundary.
- The review did not identify an obvious unescaped user-controlled interpolation in the sampled Creator list sinks.
- Follow-up hardening candidate: keep URL scheme validation close to the rendering boundary as defense in depth, especially if future code bypasses the import validators. No code change was made because current source already validates the persisted records and the requested minimal change should not duplicate validation without a targeted regression test.

### Office

- Multiple HTML templates are assembled from application state and assigned to `innerHTML`.
- The sampled lines include dynamic avatar/name attributes and department/employee/step/record rendering. The available source excerpt did not establish the provenance and sanitization of every interpolated value across all templates.
- Therefore Office output safety is **not cleared** by this audit. A line-by-line data-flow review is still required for every dynamic interpolation, including URL-bearing attributes and values that may later become user-editable/importable.
- Prior PR #28 removes the dormant Gemini/API path but does not constitute an HTML-output security fix.

### Creator analysis engine

- No `innerHTML`, `insertAdjacentHTML`, or `outerHTML` assignment was found in the inspected engine source.

## Required next checks

1. Trace each Office template interpolation back to its source and classify it as immutable code constant, validated record, or user/import-controlled value.
2. For every dynamic URL or image attribute, validate allowed schemes and context at the point of use; HTML escaping alone is not URL validation.
3. Add focused regression tests using hostile strings in text, quoted attributes, and URL schemes for any sink that accepts mutable data.
4. Add Research backup import tests for malformed nested records, duplicate IDs, unresolved references, wrong-case references, and invalid dates/numbers. Preserve legacy schema-v1 compatibility and avoid rejecting valid historical records without an explicit migration rule.
5. Run the native Node test suite when a permitted environment is available; GitHub Actions remains intentionally unused.
6. Complete iPhone Safari acceptance using disposable test data only. Do not import over the user's live workspace.

## Evidence and limitations

- Source URLs:
  - [Office main source](https://github.com/tomatoto1977-hue/mystery-lab-ai/blob/ecae74579a7b1aca0534d3898d5ce37309cd6a8b/app/index.html)
  - [Research main source](https://github.com/tomatoto1977-hue/mystery-lab-ai/blob/ecae74579a7b1aca0534d3898d5ce37309cd6a8b/app/research-intelligence.html)
  - [Creator main source](https://github.com/tomatoto1977-hue/mystery-lab-ai/blob/ecae74579a7b1aca0534d3898d5ce37309cd6a8b/app/creator-intelligence.html)
  - [Creator engine main source](https://github.com/tomatoto1977-hue/mystery-lab-ai/blob/ecae74579a7b1aca0534d3898d5ce37309cd6a8b/app/creator-analysis-engine.js)
- No files were changed in the application runtime.
- No live browser, iPhone Safari, storage, backup import, or malicious payload execution was performed.
- Findings are bounded by the exact source snapshot and reviewed output locations; absence of an obvious issue in reviewed sinks does not prove the whole application is secure.

## Status

Static contextual-output review document only. Office remains open for full interpolation tracing. Research and Creator reviewed sinks have no obvious unescaped user-controlled interpolation in the sampled source, but this is not a blanket security pass.
