# Local-first OSS adoption — 2026-12-29

## Scope and decision

This change strengthens the existing five-domain Mystery Lab workflow (Research Intelligence, Marketing Intelligence, Strategy & Planning, Production Handoff, Performance & Learning). It does not add video rendering, publishing, external APIs, paid services, cloud synchronization, or an always-on server requirement.

The implementation is intentionally dependency-light: the current app is plain HTML/JavaScript, has no established npm build pipeline, and is served with a same-origin CSP. New CDN dependencies would break offline use and conflict with the existing policy.

## Implemented on this branch

1. **CSV ledger import**
   - Added `app/js/csv-import.js`, a small RFC 4180-oriented parser with BOM, CRLF/LF, quoted commas, escaped quotes, embedded newlines, duplicate-header checks, reserved-key rejection, row/column/field limits, and strict malformed-quote handling.
   - Added additive CSV import for all nine existing collections. It never replaces current records. Existing ID collision, same-case relationship, KPI/strategy/source linkage, and storage readback checks are reused through `mergeWorkspace()` and `persistImportedWorkspace()`.
   - Case CSV export now includes `research_stage`, `next_research_action`, and `research_gap`.
   - CSV export already protects spreadsheet formula-leading values; import keeps all fields as strings and does not evaluate formulas.
   - CSV files are imported one collection at a time. Import cases before dependent collections. The UI asks for confirmation and aborts the whole import on validation or persistence failure.

2. **Native PWA/offline shell**
   - Added `app/manifest.json` and `app/sw.js`.
   - Research Intelligence registers a same-origin service worker. The offline cache is limited to the Research Intelligence HTML, manifest, and local CSV parser.
   - The service worker uses network-first navigation with a cached Research Intelligence fallback and cache-first same-origin static resources.
   - This is an offline shell, not cloud sync, background processing, guaranteed permanent storage, or 24/7 uptime. iOS Safari storage eviction remains possible; retain JSON backups.

3. **Strategy map export**
   - Added a Markmap-compatible Markdown outline export across saved customer insights, market observations, strategy cards, handoffs, KPI actuals, and learning records.
   - The export is a data outline, not an AI-generated conclusion or an embedded Markmap runtime.

## OSS candidates assessed and intentionally not bundled

| Candidate | Decision | Reason |
|---|---|---|
| PapaParse (MIT) | Replaced by a small local CSV parser for the current narrow import need; do not load CDN | No npm/bundler pipeline; keep offline, CSP, and dependency surface simple. If future CSV requirements exceed the parser, vendor a pinned release with its MIT notice. |
| DOMPurify (Apache-2.0 / MPL-2.0) | Not added | Current import is structured JSON/CSV, not arbitrary HTML. Existing output escapes text before HTML insertion. Add a pinned local DOMPurify build before introducing user-supplied HTML rendering. |
| Ajv (MIT) | Not added | Existing `valid()`, `normalizeCollections()`, and `mergeWorkspace()` already enforce workspace shape and cross-record links. Adding a second schema runtime now would duplicate validation paths. |
| Dexie.js (Apache-2.0) | Not added | Existing IndexedDB storage and fallback are in use; migration is unnecessary for current scope and would add Safari-specific compatibility risk. |
| Workbox (MIT) | Replaced by a minimal native service worker | Static single-page app has no build pipeline; current shell caching needs no Workbox runtime. |
| Markmap | Markdown-compatible export added; library not bundled | Avoid another runtime/CDN dependency. The generated outline can be opened in a separate Markmap viewer if desired. |
| Chart.js | Keep existing library | Already used by the current dashboard; ECharts would duplicate charting. |
| Evidence Ledger (MIT) | Reuse provenance model, not its Python runtime | Its source/claim provenance and audit ideas align with existing Source Ledger and Claim Ledger. |
| FreshRSS, WeKan, Omnivore, Orpington News, Pug | Do not adopt as application modules | Separate server/database/container stacks, larger operations burden, and licensing/hosting obligations do not fit the free iPhone-first scope. |

## License and cost

No third-party JavaScript package was copied or added by this change. The new parser and service worker are project-local code. Existing third-party notices and licenses remain unchanged. Public repository availability does not imply free hosting, free API usage, or unrestricted commercial rights for external data.

## Acceptance / verification status

- [x] Dedicated feature branch created from PR #64 exact HEAD `cf618ac4d52dec2308b7c99318de97d5d3bef8e1`.
- [x] CSV parser, tests, additive CSV import, PWA manifest/service worker, and Markmap-compatible export committed.
- [x] Existing merge and persistence verification paths reused; no replace-import path added for CSV.
- [ ] Execute `node --test tests/csv-import.test.mjs` against the exact branch HEAD.
- [ ] Browser/iPhone Safari acceptance: CSV import, cancellation, conflict rollback, JSON backup/restore, offline launch, service-worker update.
- [ ] Full five-domain real-data acceptance remains separate and outstanding.

No GitHub Actions, deployment, production change, merge, migration, external API, credential use, or publication was performed.
