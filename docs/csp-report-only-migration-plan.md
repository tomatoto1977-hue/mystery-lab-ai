# CSP Report-Only Migration Plan

**Status:** implementation plan only; no policy enforcement or deployment is authorized by this document.
**Baseline:** main merge commit `e748ec843da111a0b2147d514be98b0c5adcbcad` (2026-12-23 JST).
**Purpose:** make CSP observation measurable before tightening policy, without breaking the existing iPhone Safari workflows.

## Current verified inventory

| Entry point | Inline scripts | External scripts | Inline style blocks | style attributes |
|---|---:|---:|---:|---:|
| `app/index.html` | 1 | 3 | 1 | 16 |
| `app/Mystery_Lab_AI_safe-demo_v1.1.html` | 1 | 3 | 1 | 16 |
| `app/research-intelligence.html` | 1 | 0 | 1 | 3 |
| `app/creator-intelligence.html` | 2 | 2 | 1 | 5 |
| `app/video-studio.html` | 1 | 0 | 1 | 2 |

The Office and Safe Demo documents reference Tailwind CDN, jsDelivr, unpkg, Google Fonts CSS and Google Fonts assets. Creator contains user-navigation links to YouTube and Google; those links must not automatically be treated as page-load dependencies. Dynamic URL creation and actual requests require browser observation.

## Phase A — Report-Only telemetry (no enforcement)

1. Keep the response header as `Content-Security-Policy-Report-Only`.
2. Add a per-response cryptographically random nonce for each HTML response, including the generated login page. Apply the nonce to every executable inline script and inline style block. Never reuse a nonce between responses.
3. Add a reporting endpoint and both `report-uri` and a modern `Reporting-Endpoints` / `report-to` configuration if supported by the target Safari versions. Accept only POST, cap the request body (suggested 16 KiB), validate JSON/content type, and return 204 for valid reports. Reject oversized or malformed payloads.
4. Treat report payloads as untrusted. Do not log cookies, authorization headers, submitted form data, or full query strings. Normalize/truncate document and blocked URLs before logging. Do not store reports in browser storage.
5. Confirm Render's log retention/access behavior and whether the endpoint is reachable before calling telemetry operational. No third-party reporting service or paid service is assumed.
6. Keep the current compatible source allowlist during observation; do not infer an enforceable least-privilege policy from static HTML alone.

## Phase B — Browser inventory and policy design

- On iPhone Safari, inspect page load and user-triggered actions for Office, Research, Creator, Video Studio, and login/logout.
- Record actual script, stylesheet, font, image, fetch/XHR, worker, and navigation destinations. Distinguish passive requests from links clicked by the user.
- Resolve every CSP report by source and action. Classify false positives, browser extensions, inline handlers, dynamically generated styles, and genuine application dependencies.
- Decide whether to self-host/pin CDN assets or permit exact origins. Use SRI for immutable third-party script/style assets where technically supported; do not use broad wildcard origins.
- Choose an explicit style-attribute strategy. Current UI has 42 style attributes. If retaining them, document the residual risk and the browser support implications of `style-src-attr`; otherwise refactor to classes/CSS.
- Do not put secrets or user content into CSP reports.

## Phase C — Enforce only after zero unexplained violations

1. Prepare a narrowly scoped enforcing policy with nonces/hashes and explicit resource origins.
2. Test all five entry points and the generated login page on current iPhone Safari.
3. Verify authentication, logout, navigation, chart rendering, local persistence, JSON/CSV import/export, Research-to-Creator manual file handoff, and video-studio preview.
4. Verify CSP reports, console, Network panel, storage behavior, offline behavior, and reload/reopen persistence.
5. Roll back to Report-Only immediately if any core flow breaks. Enforcement requires a separately reviewed change and owner approval.

## Separate hosting/security gates

- Render allowlist currently includes `0.0.0.0/0`; application Basic Auth is not a substitute for edge abuse controls.
- The current login failure counter is process-local and keyed to the configured username. It is not a per-client or distributed limiter.
- Verify Render ingress rate limiting and trusted-proxy behavior with authoritative evidence; do not trust arbitrary forwarding headers.
- Verify behavior under more than one instance before relying on in-memory controls.
- Verify current deploy SHA and response headers from the real service, not from source configuration alone.

## iPhone acceptance checklist — only previously unverified actions

- [ ] Open the authenticated Preview and confirm the current build identity.
- [ ] Use the app's actual primary action buttons in Office and navigate to Research and Creator (screenshots already prove page load; do not repeat only page-load evidence).
- [ ] Generate one disposable Research handoff JSON, import it once in Creator, and confirm the handoff record appears. Do not repeat Research/Creator backup/restore tests already recorded as PASS.
- [ ] Open Video Studio and verify its primary preview/render interaction.
- [ ] Observe network/CSP reports during those actions.
- [ ] Verify logout, then confirm a protected route requires authentication again.

## Release decision

Current decision remains **NO-GO for public production release**. This document is a plan and inventory, not evidence that telemetry, browser tests, CSP enforcement, edge rate limiting, or deployment are complete. No production deployment or public publication is authorized by this plan.

## Render platform evidence — 2026-12-23

- Render documents that inbound requests pass through Cloudflare and its load balancers; the `CF-Ray` header is supplied to the app for request tracing. Render's DDoS protection does not replace application-level defenses against credential stuffing and login brute force. The Render article recommends distributed storage (for example, Redis-compatible Key Value) for rate-limit counters when running multiple instances. Source: https://render.com/articles/how-render-handles-ddos-attacks
- Render's scaling documentation states that Free services are limited to one instance; multiple instances are available on eligible paid plans and each instance incurs compute billing. The current one-instance Free configuration therefore avoids cross-instance counter divergence today, but does not create an edge rate limiter or prove production-grade abuse protection. Source: https://render.com/docs/scaling
- Render's Web Services documentation confirms the public service is reachable through its onrender.com hostname and that the Render load balancer terminates inbound TLS before forwarding to the app. Source: https://render.com/docs/web-services
- No Render dashboard/API setting or evidence found in this review establishes a configurable per-route edge rate-limit rule for this service. Do not claim one exists. Do not upgrade or add paid services to obtain distributed limiting without explicit approval.


## Phase A implementation update — 2026-12-23

- PR branch now generates a cryptographically random 18-byte nonce for every HTML response, including unauthenticated/login/error login HTML. The matching nonce is added to inline script/style blocks and to the response-specific Report-Only `script-src` and `style-src` directives. External scripts do not receive a nonce. Nonce is per response and is not stored.
- CSP report receiver now has an instance-local global ceiling of 120 requests per 60-second window, independent of untrusted forwarding headers. Excess requests receive HTTP 429 and Retry-After. This is a log-volume guard for the current single-instance Preview, not an edge/network DDoS control and not distributed across multiple instances.
- Added deterministic limiter unit coverage and HTTP route integration coverage for method, content type, malformed JSON, oversized body, valid 204 response, per-response nonce/header matching, and nonce rotation.
- The policy remains Report-Only. Inline style attributes (42 across the five HTML pages), external origins, browser compatibility, Render ingress protections, real Safari CSP reports and application flows still require observation; no enforcement or deployment is authorized.
