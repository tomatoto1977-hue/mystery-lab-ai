# Creator Intelligence Analysis Engine v1

Status: merged to `main` through PR #6 on 2026-12-11; not deployed to GitHub Pages.
Original implementation branch: `feat/creator-analysis-engine-v1`

## Why this exists

The previous Creator Intelligence page was a manual observation form and prompt builder. It did not analyze transcript structure. This feature adds an offline-first analysis pass over user-supplied transcript text and timestamped observations.

## v1.1 capabilities

- Pair question markers with later reveal/turn markers as candidates; list unresolved questions for manual review.
- Build a heuristic claim/evidence proximity map and label claims without nearby evidence markers.
- Label line-level story beats (hook, question, evidence, reveal, emotion, CTA, explanation).
- Compare subtitle word density across four duration segments.
- Extract repeated topic/keyword candidates and flag timestamp reversal or timestamps beyond the declared duration.
- Display the deep-analysis outputs in the result panel and include them in Markdown reports.

## v1 capabilities

- Accept a YouTube URL, title, channel name, duration, transcript/captions, and optional visual/audio observation notes.
- Import user-supplied VTT/SRT/TXT subtitle files; convert SRT/WebVTT cue start times into timestamped transcript lines.
- Compare up to 20 recent saved reports with aggregate transcript marker counts and per-video structural-signal summaries.
- Parse timestamp prefixes in [MM:SS] and [HH:MM:SS] forms.
- Detect heuristic markers for opening hooks, questions, reveals/turns, evidence references, transitions, emotional language, and calls to action.
- Produce a provisional four-part timeline (opening, setup, development/turn, conclusion) using duration quartiles.
- Calculate transcript line count, timestamp coverage, token count, rough words per minute, mean timestamp interval, repeated terms, and a structural-signal score.
- Generate improvement prompts based on missing signals and insufficient evidence.
- Save analysis reports in a separate browser-local storage key; export reports as Markdown and the report collection as JSON.
- Preserve old channel/recipe schema and existing records. No migration is needed.

## Evidence and confidence rules

- The engine only analyzes text and observation notes explicitly supplied by the user.
- A video URL is metadata, not proof that the video was fetched or watched.
- Visual and audio characteristics remain unassessed unless observation notes are supplied.
- Keyword hits are clues for human review, not proof of editorial intent.
- The structural-signal score is a heuristic for comparing transcript patterns. It is not a view prediction, retention estimate, or success probability.
- Data sufficiency is labeled from transcript size and timestamp coverage. It is not a truth score.

## Privacy and operational constraints

- No network requests, scraping, YouTube API, external AI API, credentials, API keys, or server-side processing.
- Reports stay in the current browser storage on the current device. They do not sync between devices and may be evicted by browser storage policy.
- Keep JSON backups.
- No automatic posting, public publishing, or external action.

## Known limitations

This is a meaningful first analysis layer, not full audiovisual intelligence. It does not decode video frames, identify shot boundaries, OCR on-screen captions, isolate music/SFX, estimate loudness, or access private creator analytics.

## v1.1 interpretation limits

Question/reveal matching uses line distance and keywords, not semantic understanding. Claim/evidence proximity is not verification. Subtitle word density is not measured speech rate or retention. Topic clusters are repeated-token candidates, not validated themes. The score remains a heuristic and is not a performance prediction.

## Next development phases

1. **Transcript acquisition assist:** iPhone-friendly instructions and safe import of user-provided caption/transcript files (VTT/SRT/TXT), with source and timestamp provenance.
2. **Richer structure analysis:** chapter boundary candidates, question/reveal pairing, claim/evidence mapping, story beat labels, topic/keyword clusters, and cross-video comparisons.
3. **Visual/audio observation workflow:** timestamped observation cards and frame/sound annotations supplied by the user; never fabricate unobserved properties.
4. **Channel intelligence:** compare multiple videos per channel and multiple channels; separate repeatable general patterns from outliers and format-specific effects.
5. **AI-assisted semantic analysis:** only after a free, privacy-safe, user-approved execution path is established. No paid API or key storage in browser without explicit approval.

## Verification

- Unit tests added in tests/creator-analysis-engine.test.mjs.
- Required local command: node --test tests/creator-analysis-engine.test.mjs.
- Also run the existing Research and Creator tests after integration.
- iPhone Safari checks: analyzer panel visibility, long transcript paste, report rendering, Markdown/JSON export, storage persistence, and backup recovery.
- No merge, deployment, GitHub Actions run, paid API, or publishing is included in this change.

## v1.2 additions — timestamped visual/audio observation analysis

- Parse user-entered timestamped observation notes into visual and audio event candidates.
- Visual categories: scene/cut transition, camera movement, captions/on-screen text, evidence/source imagery, and people/expressions.
- Audio categories: BGM, sound effects, silence/pauses, and narration/voice.
- Show classified events in the on-screen analysis report and Markdown report; add review recommendations when observation notes are present.
- This remains human-observation-assisted analysis. It does not inspect pixels, detect cuts, transcribe audio, identify music, or infer actual sound from a video URL.

## Verification record — 2026-12-11

- Engine source evaluated in an isolated JavaScript runtime with browser stubs.
- 10 targeted functional checks passed: timestamp parsing, marker detection, missing-data confidence, provenance/limitations, SRT/VTT conversion, question/reveal matching, claim/evidence proximity, pacing/topics, timestamp warnings, and visual/audio event classification.
- Creator page inline script syntax passed; duplicate HTML IDs: 0.
- UI smoke simulation created and saved two reports and rendered channel-level comparison for two separate channel names.
- These checks are not equivalent to running the committed Node test suite or iPhone Safari acceptance. The test file now contains 10 Node test cases; native Node test runner, actual browser/device, Pages/CDN, and persistence after Safari force-close remain pending.

## v1.2.1 — subtitle timestamp quality guard

- Detect duplicate timestamp values in timestamped transcript rows in addition to timestamp regressions and duration overflow.
- Surface the issue through the existing timestamp warning list and recommendation.
- Added a dedicated Node test case for duplicate timestamps.

## Verification update — 2026-12-11

- Latest source readback: engine SHA `cfde1a40d5d9126d7e9ae68c8a418e1c0bca8432`; tests SHA `612beed94f7950f10b52bca0705f81002fb4e678`; Creator HTML SHA `dd83ed2d982f3a903b6c6a0a29d27918301aae40`.
- 11 targeted isolated JavaScript checks passed, including duplicate timestamp detection. Creator inline script syntax passed; duplicate IDs: none.
- The committed Node suite now has 11 test cases. It has not been executed by the native Node test runner; isolated checks are not represented as a native `node --test` run.
- Feature branch now 22 commits ahead / 0 behind main. No PR, merge, deploy, Pages update, or Actions execution.


## v1.3 — evidence traceability enhancement (2026-12-11)

- Add a per-analysis evidence ledger that maps detected transcript markers back to exact source line numbers and original timestamps.
- Add source-scope and evidence-integrity metadata: transcript line count, timestamped line count, marker-backed line count, and explicit confidence caveats for sparse or untimed input.
- Add the evidence ledger and caveats to Markdown report export. This improves auditability; it does not turn keyword matches into semantic evidence or fact verification.
- Added two regression cases for source-line/timestamp mapping and Markdown provenance export. The committed Node test file now contains 13 cases.
- Isolated JavaScript runtime verification: ledger creation, question marker line 1, timestamp 00:00, Markdown ledger section, and caveat export all passed (5/5 assertions). This is not a native `node --test` run.
- Latest readback SHAs: engine `d7e8805161a9d73cd8d37f27e1da6779b1c40231`; tests `f3951c5161a9d73cd8d37f27e1da6779b1c40231`.
- Remaining: render the ledger in the visible result panel, sample-size-aware channel comparison, native Node runner, real iPhone Safari file import/storage restore, and public Pages/CDN acceptance. No PR, merge, deployment, Actions, external API, or paid service used.

- UI integration: visible analysis results now append the evidence ledger with source line/timestamp and confidence notes; channel comparison appends per-channel sample-size cautions (fewer than three reports is explicitly provisional; mixed duration/format/subtitle volume is still a caveat).
- UI observer script syntax parsed successfully in isolation. Actual iPhone Safari rendering remains pending.

## v1.3.1 — analysis UI wiring and durable local reports (2026-12-11)

- Corrected a prior integration defect: the analysis panel controls were present but no event handlers actually invoked the analysis engine. The previously appended observer also read a key that did not match the app's actual storage key and therefore could not reliably find report data.
- Wired the analysis button to the engine, renders the full result including evidence ledger, confidence caveats, marker groups, recommendations, and limitations.
- Added VTT/SRT/TXT file loading with a 2MB cap and visible confirmation before analysis.
- Added a dedicated report store in browser localStorage, history reopening, per-report Markdown export, and JSON backup export.
- Added JSON restore with 5MB cap, schema validation, max 100 records, ID-based merge, and read-back verification. It does not overwrite the separate channel/recipe database.
- Added channel comparison by report count and average heuristic structural score, with explicit small-sample and input-quality warnings. Scores remain descriptive heuristics, not performance predictions.
- Isolated runtime verification: 9/9 integration assertions passed (engine invocation, evidence row/timestamp, Markdown provenance/caveats, SRT conversion, UI handlers, dedicated persistence key, JSON restore, and history presence). Both inline HTML scripts parse successfully.
- The committed engine unit-test file remains 13 cases; native Node standard test runner has not been executed in this environment. Actual iPhone Safari file selection, localStorage persistence after app close, and browser download/restore acceptance remain pending.
- Latest blob SHAs: engine d7e8805161a9d73cd8d37f27e1da6779b1c40231; tests f3951c5161a9d73cd8d37f27e1da6779b1c40231; HTML a718a0069804e3e7c4b723cee135b2d0b270273d.
- No merge, PR, deployment, GitHub Actions, paid service, external API, or automatic posting performed.
 
## v1.3.2 — strict backup restore validation (2026-12-11)

- Hardened JSON restore validation before any records are merged into local report history.
- Validate required report fields, bounded text lengths, timestamp parseability, score range, evidence counters, opening signals, chapter shape, marker arrays/rows, visual/audio observations, recommendations, limitations, and required deep-analysis arrays.
- Reject duplicate report IDs inside a single backup rather than silently applying ambiguous last-write-wins behavior.
- Keep the existing 5MB file cap, 100-report cap, merge-by-ID behavior across the user's current history, and storage read-back verification.
- Verification on the feature branch: GitHub read-back confirms the updated HTML blob; both inline scripts and the analysis engine pass isolated JavaScript syntax parsing. The committed Node suite remains 13 cases and has not been run with `node --test`; no claim is made that browser restore or iPhone Safari acceptance has passed.
 
## v1.3.3 — regression fixture correction and rerun (2026-12-11)

- Ran all 13 committed regression cases in an isolated JavaScript harness using the current GitHub engine and test sources.
- First run exposed one inconsistent fixture: the final Markdown caveat test supplied a timestamped transcript but asserted that the report should contain the no-timestamp caveat. The engine behavior was correct; the test input was corrected to an untimed transcript so the assertion tests the intended condition.
- Re-ran all 13 cases against freshly fetched branch sources: 13/13 PASS. Both inline scripts in `app/creator-intelligence.html` also pass JavaScript syntax parsing.
- Important verification boundary: this is an isolated harness reproducing the committed test assertions, not the native Node `node --test` runner. It does not replace iPhone Safari, real-file import/export, or public deployment acceptance.


## v1.3.4 — local history integrity guard (2026-12-11)

- Hardened startup loading of browser-local creator analysis history. The loader now validates report structure, bounded text fields, parseable analysis dates, score range, evidence counters, chapter and marker rows, visual/audio notes, recommendation/limitation arrays, and required deep-analysis collections before rendering.
- Reject duplicate report IDs in local history and ignore malformed records rather than allowing one bad entry to break the entire history view. More than 100 stored reports or an invalid top-level schema is treated as an invalid store and prompts backup recovery.
- Verification after GitHub read-back: both inline HTML scripts parse; a focused isolated validator check accepted a valid report and rejected invalid date, out-of-range score, malformed chapter, and missing deep-analysis collection (5/5 checks).
- Verification boundary: this does not simulate Safari's actual localStorage quota/eviction behavior or replace iPhone Safari acceptance. The existing 13 engine regression assertions were not rerun in this UI-only change; native Node runner remains unverified.
- No merge, deployment, GitHub Actions, external API, paid service, or publishing performed.


## v1.3.5 — channel/recipe library validation (2026-12-11)

- Added shared validation for channel and recipe records loaded from localStorage or imported from JSON. Checks bounded text fields, required identifiers, nonnegative safe-integer view counts, metric-kind enum, real calendar dates, HTTPS URL parsing (including rejecting URL userinfo), duplicate IDs, recipe-to-channel references, and collection size limits.
- Channel and recipe form submissions now use the same field/URL/date rules before mutating the in-memory library. JSON import validates the complete dataset before writing it; malformed data is rejected without replacing the current library.
- Invalid localStorage library data is not rendered or silently overwritten. The app displays a recovery warning and leaves the stored bytes untouched until a deliberate subsequent save/import.
- Verification after GitHub read-back: 10/10 isolated validator checks PASS (valid library accepted; javascript: scheme, URL userinfo, impossible date, negative views, duplicate channel ID, orphan recipe, duplicate recipe ID, overlong field, and invalid metric enum rejected). Both inline HTML scripts parse (2/2).
- This is isolated validator and syntax verification, not full browser/iPhone acceptance. No native Node test runner, Safari persistence/quota, or live public URL test was performed. Existing 13 engine regression tests were not rerun in this UI data-validation change.
- No PR, merge, deploy, GitHub Actions, external API, paid service, or publishing performed.


## v1.3.6 — transactional storage and recovery protection (2026-12-11)

- Corrected a recovery safety gap in the channel/recipe library: when existing localStorage bytes are malformed or fail schema validation, the app now enters a write-protected state. Ordinary channel/recipe save, edit, and delete paths cannot overwrite the original bytes. A complete JSON backup must pass full-library validation and successful storage read-back before the protection is cleared.
- Channel/recipe saves now keep a shallow pre-change snapshot and restore it if storage write/read-back fails; forms reset only after a successful save. Delete paths also restore the prior arrays after a failed write.
- Analysis report creation and JSON restore now build a candidate report array, persist and read it back first, and only then replace the in-memory history. A quota/read-back failure therefore does not commit a partial in-memory history.
- Both download helpers sanitize filenames (path separators, control characters, reserved filename characters, leading dots, and excessive length) before setting the browser download attribute.
- Fresh GitHub read-back verification: both inline scripts parse in an isolated JavaScript syntax check; targeted static checks confirm the corrupt-store lock, validated-import unlock, failed-save rollback, analysis candidate-before-commit path, duplicate-ID rejection, textContent-based dynamic report rendering, filename sanitation, and absence of network primitives in the analysis engine. 11/11 targeted checks passed before the final filename/rollback hardening; final syntax/read-back recheck passed after that hardening.
- Verification boundary: these checks do not exercise Safari's actual localStorage quota/eviction behavior, iPhone file picker/download flows, Safari force-close/reopen persistence, or the native Node standard test runner. Existing 13 engine regression cases were not rerun in this UI-only storage change. No claim of iPhone acceptance or full product completion is made.
- Current HTML blob SHA: `baff8ec3d4843144d6b0b55b3fdfec8e8113fb8d`. Development branch remains `feat/creator-analysis-engine-v1`; no PR, merge, deployment, GitHub Actions, paid service, external API, credential use, or publishing was performed.


## v1.3.7 — protect corrupted analysis history (2026-12-11)

- Extended the recovery-protection rule to the separate analysis-report history store. Previously, invalid/duplicate saved reports were filtered from the in-memory list but a later successful analysis could overwrite the original localStorage bytes with only the filtered subset.
- The history loader now enters `historyBlocked` when JSON parsing/schema validation fails or any stored report is invalid/duplicated. Normal analysis writes are blocked while recovery is pending, preserving the original stored bytes.
- JSON restore remains the explicit recovery path: the imported backup must pass the full report schema validation and duplicate-ID check, then the candidate merged history must pass localStorage write/read-back before replacing in-memory history and clearing the lock.
- GitHub read-back verified HTML blob SHA `8a607d72e36b7309ba90cc8a2485bf504e5c7a8a`; both inline scripts parse in isolated JavaScript syntax checks (2/2 PASS). The 13 existing analysis-engine regression cases were executed directly against the current engine source in an isolated V8 harness and passed 13/13. Ten additional targeted static checks covered recovery lock, restore unlock, transactional writes, channel/recipe recovery, filename sanitation, escaping/textContent rendering, and absence of network primitives; the rendering check was refined after its first overly broad pattern falsely flagged safe `innerHTML` templates. Final targeted result: 10/10 PASS.
- Verification boundary remains: no native Node `node --test` runner invocation, no iPhone Safari persistence/quota/reopen test, and no actual Files picker/download/restore acceptance. The V8 harness exercised the same 13 test scenarios but is not represented as a native Node test-runner result.
- No PR, merge, deployment, GitHub Actions, paid service, external API, credential use, or publishing.

## v1.3.8 — nested analysis backup validation (2026-12-11)

- Tightened analysis-report validation for both JSON restore and existing localStorage history loading. Validation now checks the nested shapes and bounded field types for question/reveal pairs, unresolved questions, claim/evidence references, story beats, pacing segments, topic clusters, timestamp issues, visual/audio observations, evidence-ledger entries, signal counters, and evidence-integrity metadata.
- This closes a gap where a backup could have valid top-level arrays but malformed nested entries (for example, an evidence-ledger item without a string marker list), then fail during report rendering after import.
- The same nested validation rules are applied before a saved report is accepted on reload; malformed data is rejected and the existing history write-protection remains active.
- GitHub HTML read-back SHA: `da333d3eae4bb94bf86db76502a6363c6dbb4134`.
- Validation: both inline scripts parse (2/2); an engine-generated report with nested question/reveal, claim/evidence, visual/audio, and ledger data passes the stored-report validator; a malformed nested ledger is rejected; an empty ledger is accepted. These are isolated V8 checks, not native browser/device acceptance.
- Still pending: full iPhone Safari acceptance, localStorage quota/eviction and force-close persistence, real file picker/download/restore round trip, and native `node --test`.
- No PR, merge, deployment, GitHub Actions, external API, paid service, credentials, or publishing.


## v1.3.9 — nullable timestamp backup restore correction (2026-12-11)

- Code review found that nested validators required numeric seconds for claim source references, visual/audio observation events, and evidence-ledger rows. The analysis engine legitimately emits `null` seconds when the user supplies untimed transcript or observation notes.
- Updated both the existing-history loader validator and JSON-import validator to accept either a non-negative number or `null` for those optional timestamp-second fields. Other numeric fields remain strictly validated.
- Added a regression case covering untimed transcript claims, visual/audio observations, and evidence-ledger provenance.
- Verification: all 14 committed test cases passed in an isolated V8 harness against the fetched current engine source; both storage validators accepted generated untimed and timestamped reports; both inline HTML scripts parsed; 76 HTML IDs with zero duplicates.
- This is not a native Node.js `node --test` run or iPhone Safari acceptance. Native Node execution and actual iPhone import/save/reload/force-close/Files round trips remain pending.
- Updated source blobs: Creator HTML `fdca42e9a28c4a4e51602daed4ae6b1f442e2229`; test file `bca524684b789475d1c0f50b642ffa01a6e3e741`; engine remains `d7e8805168c47c00f4ea364dc14fbdd8a5ddc598`.
- No merge, deploy, GitHub Actions, external API, credentials, paid service, or publishing.


## v1.3.10 — remove duplicate UI event wiring (2026-12-11)

- Review found that the analysis engine still contained a legacy DOM initializer. The page already owns the current UI handlers, so the old initializer would register a second click/file/history handler set and write to a separate legacy localStorage key.
- Removed the legacy DOM renderer, storage helpers, and DOMContentLoaded initializer from the engine module. The page remains the sole owner of UI events, browser storage, and rendering; the engine now exports analysis/parser/report functions without touching document, localStorage, or addEventListener.
- Added a regression test that rejects DOM, localStorage, or event-listener references in the engine source.
- Verification: 15/15 cases passed in an isolated V8 harness; engine syntax and both inline page scripts passed; both report validators accept timestamped and untimed generated reports; 76 HTML IDs with no duplicates; 35 referenced DOM IDs with none missing.
- Native Node.js `node --test` and iPhone Safari acceptance remain pending. The harness result is not a native Node test-runner result.
- Latest source blobs: HTML `fdca42e9a28c4a4e51602daed4ae6b1f442e2229`, engine `ab6e053c12767cb95583c742c0e13a6b86a4fc4e`, tests `5a3bf59e18349eb516c93eb35c62e7ea7d71b5aa`.
- No merge, deploy, GitHub Actions, external API, credentials, paid service, or publishing.


## v1.3.10 — main integration and post-merge verification (2026-12-11)

- PR #6 merged to `main` via squash commit `e84a9660c2a89b237833c7b833789ec106009bc0`. The engine, Creator UI integration, docs and 15-case regression suite are in `main`.
- Re-fetched current `main` files and reran all 15 committed Creator engine test cases in an isolated V8 harness: 15/15 PASS. This is not the native Node.js `node --test` runner.
- Standalone engine syntax and both inline Creator UI script syntax checks passed. Creator HTML has 76 unique IDs, 0 duplicate IDs, 35 unique static `$()` references and 0 unresolved references. The HTML loads `creator-analysis-engine.js` as a separate script and calls the exported `analyze`, `parseCaptionFile`, and `reportMarkdown` methods.
- The engine source has no DOM, `localStorage`, event-listener, `fetch`, XHR or WebSocket references. UI storage and event handling remain in the HTML page.
- Current main blobs: engine `ab6e053c12767cb95583c742c0e13a6b86a4fc4e`; Creator HTML `fdca42e9a28c4a4e51602daed4ae6b1f442e2229`; tests `5a3bf59e18349eb516c93eb35c62e7ea7d71b5aa`.
- The `gh-pages/creator-intelligence.html` route remains at older blob `96ec6a12a90c3f6d111ab438d31d13bfc448ab7a`; no Pages update/deployment was performed. Main merge does not publish the engine.
- Remaining acceptance: native Node runner, actual iPhone Safari analysis/file import/export/history reload/force-close recovery, iOS Files JSON round trip, and public HTTPS/CDN delivery. These are not claimed complete.
