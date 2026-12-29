# Local-first OSS adoption — 2026-12-29

## Scope and decision

This change strengthens the existing five-domain Mystery Lab workflow (Research Intelligence, Marketing Intelligence, Strategy & Planning, Production Handoff, Performance & Learning). It does not add video rendering, publishing, external APIs, paid services, cloud synchronization, or an always-on server requirement.

The implementation is intentionally dependency-light: the current app is plain HTML/JavaScript, has no established npm build pipeline, and is served with a same-origin CSP. New CDN dependencies would break offline use and conflict with the existing policy.

## Implemented on this branch

1. **CSV ledger import**
   - Vendored Papa Parse 5.7.2 locally at `app/vendor/papaparse.min.js` (MIT) and retained its MIT notice. No CDN is used.
   - `app/js/csv-import.js` wraps Papa Parse with fixed limits, duplicate/reserved header checks, strict error handling, and string-only values. The app can work offline with the parser cached by the service worker.
   - Added additive CSV import for all nine existing collections. It never replaces current records. Existing ID collision, same-case relationship, KPI/strategy/source linkage, and storage readback checks are reused through `mergeWorkspace()` and `persistImportedWorkspace()`.
   - Case CSV export now includes `research_stage`, `next_research_action`, and `research_gap`.
   - CSV export already protects spreadsheet formula-leading values; import keeps all fields as strings and does not evaluate formulas.
   - CSV files are imported one collection at a time. Import cases before dependent collections. The UI asks for confirmation and aborts the whole import on validation or persistence failure.
   - Recommended order: cases → sources → claims / market observations / customer insights → strategy items → KPI results / handoffs → learning records. Each file is independently validated against the already-imported related records.

2. **HTML sanitization**
   - Vendored DOMPurify 3.4.12 locally at `app/vendor/purify.min.js`; retained both Apache-2.0 and MPL-2.0 license texts.
   - The generated Marketing Brief preview is sanitized before being assigned to `innerHTML`. Existing text escaping remains in place as defense in depth.

3. **Native PWA/offline shell**
   - Added `app/manifest.json` and `app/sw.js`.
   - Research Intelligence registers a same-origin service worker. The offline cache is limited to the Research Intelligence HTML, manifest, and local CSV parser.
   - The service worker uses network-first navigation with a cached Research Intelligence fallback and cache-first same-origin static resources.
   - Cache requests are restricted to an explicit five-file static allowlist; same-origin API and user-data GET responses are never cached.
   - The existing on-device Storage Diagnostics now also exercises the actual vendored Papa Parse parser, quoted CSV edge cases, formula-string preservation, parser limits, and additive-merge ID-conflict rollback using synthetic data only.
   - This is an offline shell, not cloud sync, background processing, guaranteed permanent storage, or 24/7 uptime. iOS Safari storage eviction remains possible; retain JSON backups.

4. **Strategy map export**
   - Added a Markmap-compatible Markdown outline export across saved customer insights, market observations, strategy cards, handoffs, KPI actuals, and learning records.
   - The export is a data outline, not an AI-generated conclusion or an embedded Markmap runtime.

## OSS candidates assessed and intentionally not bundled

| Candidate | Decision | Reason |
|---|---|---|
| PapaParse (MIT) | Vendored locally at v5.7.2 | Full CSV parser is useful for quoted fields, embedded line breaks, and export/import interoperability; pinned local copy avoids CDN and CSP problems. |
| DOMPurify (Apache-2.0 / MPL-2.0) | Vendored locally at v3.4.12 | Sanitizes the generated Marketing Brief HTML preview; both license texts retained. |
| Ajv (MIT) | Deferred | The app currently uses focused shape checks and cross-record validation, not a full JSON Schema engine. Ajv's npm package did not expose a ready browser bundle at the pinned path checked, and adding a build pipeline solely for it is disproportionate. Revisit with a generated standalone validator if schema complexity grows; do not describe current checks as equivalent to full Ajv validation. |
| Dexie.js (Apache-2.0) | Not added | Existing IndexedDB storage and fallback are in use; migration is unnecessary for current scope and would add Safari-specific compatibility risk. |
| Workbox (MIT) | Replaced by a minimal native service worker | Static single-page app has no build pipeline; current shell caching needs no Workbox runtime. |
| Markmap | Markdown-compatible export added; library not bundled | Avoid another runtime/CDN dependency. The generated outline can be opened in a separate Markmap viewer if desired. |
| Chart.js | Keep existing library | Already used by the current dashboard; ECharts would duplicate charting. |
| Evidence Ledger (MIT) | Reuse provenance model, not its Python runtime | Its source/claim provenance and audit ideas align with existing Source Ledger and Claim Ledger. |
| FreshRSS, WeKan, Omnivore, Orpington News, Pug | Do not adopt as application modules | Separate server/database/container stacks, larger operations burden, and licensing/hosting obligations do not fit the free iPhone-first scope. |

## License and cost

Papa Parse 5.7.2 (MIT) and DOMPurify 3.4.12 (Apache-2.0 / MPL-2.0) are vendored locally under `app/vendor/`; their license texts are included alongside the files. Ajv is not vendored because the repository has no browser bundle/build pipeline and existing schema/relationship validation is already in use. No CDN dependency was introduced. Public repository availability does not imply free hosting, free API usage, or unrestricted commercial rights for external data.

## Acceptance / verification status

- [x] Dedicated feature branch created from PR #64 exact HEAD `cf618ac4d52dec2308b7c99318de97d5d3bef8e1`.
- [x] CSV parser, tests, additive CSV import, PWA manifest/service worker, and Markmap-compatible export committed.
- [x] Existing merge and persistence verification paths reused; no replace-import path added for CSV.
- [ ] Execute `node --test tests/csv-import.test.mjs` against the exact branch HEAD; the current environment cannot access GitHub raw files from the local shell and no GitHub Actions run is authorized.
- [ ] Run the in-app Storage Diagnostics on the iPhone Safari preview and capture PASS/FAIL output.
- [ ] Browser/iPhone Safari acceptance: CSV import, cancellation, conflict rollback, JSON backup/restore, offline launch, service-worker update.
- [ ] Full five-domain real-data acceptance remains separate and outstanding.

No GitHub Actions, deployment, production change, merge, migration, external API, credential use, or publication was performed.
