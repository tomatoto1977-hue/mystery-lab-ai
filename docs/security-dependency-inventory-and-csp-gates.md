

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

## CSP implementation detail confirmed in `server.js`

The response helper applies `Content-Security-Policy-Report-Only` to HTML and non-HTML responses. The policy is held in a single constant:

`default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'`

There is no `report-uri` or `report-to` directive in this constant. Report-Only without a reporting destination does not provide a central violation telemetry stream. The login page is generated inline by the server and includes inline CSS; the same response helper applies the policy there as well. Do not infer that the current header provides effective violation monitoring.

Static inline block counts in the inspected app HTML (counts are block tags, not inline event attributes):

| Entry point | Inline script blocks | Inline style blocks |
|---|---:|---:|
| `index.html` | 1 | 1 |
| `Mystery_Lab_AI_safe-demo_v1.1.html` | 1 | 1 |
| `research-intelligence.html` | 1 | 1 |
| `creator-intelligence.html` | 2 | 1 |
| `video-studio.html` | 1 | 1 |

The strict current `script-src 'self'` and `style-src 'self'` directives do not authorize these inline blocks. Since the policy is Report-Only, this is a reported-policy mismatch rather than proof that the current Preview is actively blocking them. An enforcing migration must account for the generated login page as well as every app entry point.

## Remaining validation

The following require an instrumented browser or a real iPhone Safari session and are not inferred from static HTML: actual request destinations and timing, CSP violation events, local-storage/IndexedDB behavior under iOS eviction conditions, and privacy/network behavior during user interactions. Do not mark those gates complete based on this inventory.


## CI applicability for this documentation PR — 2026-12-22

The repository workflow `.github/workflows/pr39-node-tests.yml` currently runs on `workflow_dispatch` or pushes to four explicitly named feature branches. It does not include `docs/security-dependency-inventory-20261222`, and it has no `pull_request` trigger. Therefore a missing Actions run for this documentation branch is expected from the checked workflow configuration; it is not a passing test result. No workflow was manually dispatched. The feature PR #42's successful run #34 remains separate evidence for its own exact HEAD and does not validate this documentation-only commit.

## Integration follow-up — 2026-12-22

This document was copied as the sole changed file onto `docs/pr43-csp-inventory-kpi-integration-20261222`, based on `feat/research-kpi-readiness-warning-20261222`. No application code, workflow file, or test file was copied from the divergent source branch. The documentation-only PR targets the KPI integration branch so the two previously approved integration lines can converge without reapplying PR #42's code changes. The workflow has a push trigger for the KPI integration branch, but no `pull_request` trigger; verify CI on the target-branch merge commit rather than treating a PR check as guaranteed. CSP runtime and real-device gates remain open.


## 2026-12-22 security correction — do not trust unverified client-IP headers

The Preview server previously keyed its IP login limiter directly from the request's `CF-Connecting-IP` header. Application code did not verify that the TCP peer was an authorized Cloudflare proxy, so the header alone was not sufficient evidence of a trusted client address. The prior test also supplied this header directly from a local test client and therefore proved only header parsing, not the production ingress trust boundary.

The integration branch removes that IP-header trust path. The Preview login throttle is scoped only to the configured account name: five incorrect-password attempts for that exact account within 15 minutes trigger a 429 response for that account. Failed attempts using arbitrary, non-configured usernames do not consume the configured account's lockout budget, so username rotation cannot exhaust a process-wide counter and deny service to the legitimate account. Client-IP forwarding headers remain untrusted and are not used for identity or throttling. This is a narrow single-account Preview control, not a distributed or per-client IP rate limiter; production deployments still need a verified edge rate-limiting control appropriate to their ingress.

Production readiness still requires a verified edge rate-limiting control or a documented trusted-proxy configuration for the actual Render ingress, plus multi-instance behavior. The aggregate counter is in-memory and per process. No claim is made that it is distributed or that it identifies individual clients. The revised test rotates both `CF-Connecting-IP` and `X-Forwarded-For` values and verifies they cannot evade the aggregate limit.

CSP remains Report-Only pending a separate browser-observed migration plan; no strict enforcement change is included here.


## Clarification — final login-throttle implementation at PR #46 HEAD

This clarification supersedes the earlier wording above that refers to an aggregate failure counter or says the revised test evades an aggregate limit. At commit `ee6588c2b76df248f1df2b71b3f86e6ed245f54c`, the aggregate counter and all client-IP keyed counters have been removed. The only application-level throttle is a process-local counter keyed to the configured Preview username: five incorrect-password attempts for that configured username within 15 minutes return 429. Attempts using arbitrary usernames do not consume that counter. Neither `CF-Connecting-IP` nor `X-Forwarded-For` is used to identify or rate-limit a client.

This avoids trusting unverified forwarding headers and avoids a global lockout caused by arbitrary usernames. It is not a per-client IP limiter, not a distributed limiter, and not a production-grade edge abuse control. Production still requires an independently verified edge rate limiter or a documented and tested trusted-proxy design, including multi-instance behavior.

The test at this HEAD verifies that 160 arbitrary usernames with spoofed forwarding headers do not block a successful login for the configured Preview account, and separately verifies that five wrong passwords for the configured username trigger 429. It does not claim to test an aggregate or per-IP limit.

CSP remains Report-Only. Static inventory shows inline script/style blocks across the app entry points, so enforcing the current strict policy would break existing pages without nonce/hash or refactoring. Browser-observed CSP violations and runtime network/storage behavior remain open release gates.


## Full app HTML inline-style inventory — 2027-01-01

Static inventory of every HTML file recursively under `app/` at PR #76 source HEAD `7973fe4c347b74d132b8d869a8b899d2d3dd9c93`. Counts are source-text matches, not browser-observed CSP violation counts.

| HTML file | Inline `style=` attributes | Inline script blocks | Inline event-handler attributes |
|---|---:|---:|---:|
| `Mystery_Lab_AI_safe-demo_v1.1.html` | 16 | 1 | 0 |
| `creator-intelligence.html` | 5 | 2 | 0 |
| `index.html` | 16 | 1 | 0 |
| `offline.html` | 0 | 0 | 0 |
| `operating-hub.html` | 1 | 0 | 0 |
| `research-intelligence.html` | 0 | 1 | 0 |
| `video-studio.html` | 2 | 1 | 0 |
| **Total** | **40** | **6** | **0** |

The server's nonce injection covers inline `<script>` and `<style>` elements in served HTML. It does not authorize `style=` attributes under the current nonce-only `style-src` directive. Therefore the 40 attributes remain expected Report-Only findings until refactored or otherwise explicitly addressed. Do not enable enforcement based on this inventory.

This inventory is static and scoped to HTML files under `app/`; it does not establish browser behavior, third-party runtime markup, or CSP report delivery. CSP remains Report-Only. Runtime Node tests and iPhone Safari acceptance remain separate release gates.
