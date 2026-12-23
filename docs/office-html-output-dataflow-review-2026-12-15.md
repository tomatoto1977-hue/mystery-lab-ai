# Office HTML Output Data-Flow Review — 2026-12-15

## Scope
Static review of `app/index.html` at exact main commit `ecae74579a7b1aca0534d3898d5ce37309cd6a8b`. Enumerated 22 assignments matching `.innerHTML =`. No page execution or browser-storage mutation.

## Summary
The page has a central `escapeHtml()` helper and several safe render paths, but some dynamic interpolations remain unescaped. Many values appear to originate in built-in department configuration or local archive records. localStorage may be stale, malformed, or manually modified; do not assume persisted values are trusted. This is a source-level hardening finding, not proof of remote exploitability.

## Findings by sink

### Character cards — `renderCharacterCards()` (around lines 1016–1049)
- `d.workBubble` is interpolated into a span without escaping (around 1029).
- `d.avatar` enters img `src`; `d.fullName`, `d.dept`, and `d.aiName` enter attributes/text without escaping (around 1041–1044).
- Restrict avatar URLs to known local assets or explicitly approved HTTPS origins; HTML escaping alone is not URL validation.

### Pipeline steps — `renderPipelineSteps()` (around lines 1170–1189)
- `d.avatar`, `d.aiName`, `d.dept`, and `d.fullName` enter image attributes/text without escaping (around 1180–1183).
- `badge` is built from fixed literals and fixed status branches in this function.

### Step detail — `renderStepDetail()` (around lines 1201–1249)
- `d.avatar`, `d.fullName`, `d.step`, `d.dept`, `d.duties.join(' / ')`, `d.deliverables`, and `res.updatedAt` are interpolated without escaping (around 1209–1235).
- `res.content` is escaped before textarea insertion (around 1238), which is the correct pattern for this HTML-string context.
- Badge and conditional legal label are fixed internal markup.

### Organization cards — `renderOrgCards()` (around lines 1305–1335)
- `d.id` enters a data attribute; `d.fullName` enters aria-label and image alt; `d.avatar` enters img src; `d.dept`, `d.step`, `d.duties`, and `d.deliverables` enter markup without escaping (around 1308–1324).
- `d.prompt` is escaped before textarea insertion (around 1331). Its edit handler changes this user-editable value, but this sink already escapes it.

### Archive — `renderArchive()` (around lines 1450–1474)
- `item.createdAt` is interpolated without escaping (around 1463).
- `item.id` enters download/delete data attributes (around 1468–1469).
- `item.topic` and `item.humanMemo` are escaped (around 1465 and 1472).
- Archive records are persisted locally and must be treated as untrusted at render time.

### Other reviewed sinks
- Room-panel and employee-detail duties use `escapeHtml()`.
- Reviewed mini-bar/radar insight and empty-state strings are fixed internal markup; record title is escaped and numeric metrics are coerced with `Number()`.
- CEO schedule/pending templates contain fixed strings.
- Dashboard department chips use escaped labels and numeric progress counts.
- Creator analysis engine had no HTML-string insertion sinks in the prior review.

## Recommended minimal remediation
1. Apply `escapeHtml()` to every dynamic text and quoted attribute interpolation above, including `data-*` and `aria-label`.
2. Add a `safeAvatarUrl()` boundary accepting only known app avatar paths or an enumerated safe origin; otherwise use a known local fallback.
3. Constrain IDs to the expected identifier format and still escape their final value.
4. Add regression tests for quotes, angle brackets, ampersands, and `javascript:`/unexpected URL schemes. Assert text remains text and invalid avatar URLs fall back.
5. Do not change persisted schema or user data. Use disposable test storage, not the user's normal Safari profile.

## Verification limits
Static source review only. No DOM/browser execution, payload execution, CSP test, dependency audit, iPhone Safari test, or native Node test runner. This report does not establish remote exploitability. No application code, user storage, main branch, deployment, or public release changed.

## Source
- [Office source at reviewed commit](https://github.com/tomatoto1977-hue/mystery-lab-ai/blob/ecae74579a7b1aca0534d3898d5ce37309cd6a8b/app/index.html)
- Related broad review: [PR #29](https://github.com/tomatoto1977-hue/mystery-lab-ai/pull/29)
