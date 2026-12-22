

## Expanded static route inventory — 2026-12-22

The complete Git tree at audited revision `b912bd28f2c71298c6aacb69304c8b7c6c099b06` returned `truncated=false` and contained five HTML files under `app/`:

- `app/index.html`: Office shell; the external script/style/font dependencies listed above. Inline script/style blocks are present.
- `app/Mystery_Lab_AI_safe-demo_v1.1.html`: same Tailwind 3.4.17, Chart.js 4.4.1, Lucide 0.460.0, and Google Fonts declarations as the Office shell; inline script/style blocks are present. Treat this as a separately addressable HTML entry point even if it is a legacy/safe-demo artifact.
- `app/research-intelligence.html`: no external script, stylesheet, iframe, or image URL declarations found in the inspected HTML; one inline script block and one inline style block are present.
- `app/creator-intelligence.html`: no external script/stylesheet/iframe declarations found. Two HTTPS links point to YouTube and Google search pages for user-initiated navigation; these are links, not automatically loaded third-party assets. One inline style block and two inline script blocks are present.
- `app/video-studio.html`: no external script, stylesheet, iframe, or image URL declarations found in the inspected HTML; one inline script block and one inline style block are present.

Local supporting scripts inspected: `app/creator-research-handoffs.js` and `app/creator-analysis-engine.js`; neither declares external origins in the source inspected. This is a static source inventory only. It does not capture runtime requests, dynamically constructed URLs, browser extensions, redirects, or user-triggered navigation.

## Updated scope limits

- The earlier Office-only external dependency list is also present in the legacy safe-demo HTML. It is not accurate to treat the Office shell as the only HTML entry point using those dependencies.
- Research, Creator, and Video Studio still contain inline script/style blocks. A strict `script-src 'self'; style-src 'self'` policy would block those inline blocks absent a nonce/hash or refactor, even where no third-party asset is declared.
- Creator's YouTube/Google links are user-click navigation and should not be mistaken for passive page-load requests.
- The repository has no `package.json` or package-manager lockfile in the complete tree at this revision; this only means there is no lockfile-based npm dependency graph to export from these files. CDN assets remain a separate browser dependency inventory.

## Remaining validation

The following require an instrumented browser or a real iPhone Safari session and are not inferred from static HTML: actual request destinations and timing, CSP violation events, local-storage/IndexedDB behavior under iOS eviction conditions, and privacy/network behavior during user interactions. Do not mark those gates complete based on this inventory.
