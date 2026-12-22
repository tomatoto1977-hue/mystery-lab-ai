# Security dependency inventory and CSP rollout gate

**Audit date:** 2026-12-22 JST  
**Audited revision:** `b912bd28f2c71298c6aacb69304c8b7c6c099b06`  
**Scope:** Static entry-point inventory for the current Preview branch. This is not a complete SBOM, runtime network capture, or security certification.

## Observed third-party browser dependencies

The current `app/index.html` loads these external resources:

| Resource | Pinned URL/version in source | Purpose indicated by source | Current integrity metadata |
|---|---|---|---|
| Tailwind CSS browser CDN | `https://cdn.tailwindcss.com/3.4.17` | Utility CSS generation | No SRI `integrity` attribute observed |
| Chart.js | `https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js` | Chart rendering library | No SRI `integrity` attribute observed |
| Lucide UMD | `https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js` | Icon library | No SRI `integrity` attribute observed |
| Google Fonts stylesheet | `https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=M+PLUS+Rounded+1c:wght@400;500;700;800&display=swap` | Inter and M PLUS Rounded 1c fonts | External stylesheet; no SRI observed |
| Google Fonts font origin | `https://fonts.gstatic.com` | Font file delivery (preconnect declared) | Runtime font file URLs are stylesheet-controlled |

This table records source declarations, not proof that each remote request succeeds in every browser or that every library is exercised on every route. Research and Creator standalone pages must be inventoried separately before claiming the whole app is covered.

## Current response policy observed in `server.js`

- `Content-Security-Policy-Report-Only` is sent; it is not an enforcing CSP.
- The policy currently uses `script-src 'self'` and `style-src 'self'`.
- It does not allow the external script, stylesheet, or font origins listed above.
- The HTML also contains inline script/style content; these are not allowed by the current policy's script/style source lists.
- No `report-uri` or `report-to` destination is configured in the inspected policy. Therefore do not assume violations are centrally collected.
- Switching this policy directly to enforcement would be expected to break at least some current page behavior or styling until the inline and external dependencies are addressed.

## Safe remediation sequence

1. **Inventory all routes first:** inspect Office, Research, Creator, and any other HTML entry point for external scripts, stylesheets, fonts, inline script/style blocks, dynamic imports, workers, images, and network APIs.
2. **Choose a dependency strategy:** prefer self-hosted, version-pinned assets where redistribution terms permit. Keep license notices and provenance. If an external origin remains necessary, document the exact origin and operational reason.
3. **Add integrity where appropriate:** use SRI only for immutable, byte-stable resources with verified hashes; pair cross-origin scripts/styles with the required CORS behavior. Do not invent hashes or pin mutable CDN endpoints.
4. **Reduce inline execution:** move inline JavaScript and CSS into same-origin files where practical. If nonces or hashes are selected instead, generate and test them per response; do not use broad `unsafe-inline` as a shortcut.
5. **Observe before enforcing:** introduce a deliberate Report-Only reporting path with payload size limits, privacy review, rate limiting, and retention policy. Avoid collecting sensitive URL/query data. Confirm reports arrive before changing enforcement.
6. **Test on every route:** verify layout, charts, icons, fonts, navigation, Research/Creator handoff, backup/restore, and iPhone Safari behavior with the policy in Report-Only.
7. **Enforce gradually:** only after violations are understood and resolved, deploy an enforcing policy behind a reviewed change with a rollback path.

## Release gates

- [ ] All HTML entry points and runtime origins inventoried.
- [ ] Third-party asset licenses and self-hosting/redistribution terms checked.
- [ ] SRI hashes independently computed from the exact immutable bytes where applicable.
- [ ] Inline script/style dependencies reduced or covered by per-response nonce/hash.
- [ ] Report-Only reporting endpoint implemented, privacy-reviewed, and observed.
- [ ] Browser checks completed on iPhone Safari for Office, Research, and Creator.
- [ ] Enforcing CSP passes route-level regression checks and has a rollback path.

## Explicit non-claims

- This inventory is not an SBOM and does not enumerate transitive dependencies.
- It does not prove the absence of other network requests or data exfiltration.
- It does not certify XSS resistance or privacy compliance.
- No production deployment, PR merge, GitHub Actions run, or paid service was performed as part of this inventory.
