# Mystery Lab AI — 初回監査と実装計画（方針更新）

記録日：2026-12-08 JST

## 正式な事業コンセプト

ユーザーの明示的な方針：動画生成は別の場所で行う。Mystery Lab AIは **Research・マーケティング・戦略企画会社** として設計する。動画編集/レンダリングを本体の中心機能にしない。

Mystery Lab AIの役割は、市場・顧客・競合・トレンドを調査し、事業/コンテンツ戦略とマーケティング施策を企画し、外部制作環境へ実行可能な制作ブリーフを渡し、公開後の実績から学習して改善提案すること。

## 初回監査

基準HTMLは9部署の画面、デモ文章生成、Gemini API直接呼び出し、localStorage保存、Markdown/JSON書き出し、手動実績入力を備える。一方、デモ出力に架空の再生数/CTR/維持率が含まれ、文字列判定で法務・品質ゲートを通過でき、自動アーカイブ、ブラウザlocalStorageへのAPIキー保存があった。安全化版ではこれらの危険なデモ動作を停止したと作業記録にある。iPhone実機テストは未実施。

## 本体の中核機能

1. **Research Intelligence**：市場・需要・検索トレンド・顧客課題・競合・代替手段の調査、一次資料の収集、出典台帳、調査日/対象期間/確度の記録。
2. **Marketing Intelligence**：顧客セグメント、ペルソナ仮説、顧客導線、チャネル特性、ポジショニング、価値提案、メッセージ、キャンペーン案。
3. **Strategy & Planning**：機会評価、優先順位、事業モデル仮説、競争戦略、コンテンツポートフォリオ、編集計画、KPI、実験計画、資源配分、リスク評価。
4. **Production Handoff**：外部動画制作環境へ渡す企画書、構成/台本、シーン/素材要件、字幕/CTA案、タイトル/説明文/タグ、品質チェックリストを生成・管理する。動画ファイル自体は別環境で制作する。
5. **Performance & Learning**：制作/公開後の実測値を取り込み、事前仮説との比較、成功/失敗要因、次の実験・改善を提示する。

## 仕事の流れ

Research → Evidence Review → Audience/Market Insight → Strategy Decision → Campaign/Content Plan → Production Handoff → Human Review → External Production & Publishing → Actual Results → Learning Loop

## Research品質基準

- 事実/推定/仮説/提案を区別。
- 数値は出典、取得日、対象期間、定義、単位を記録。裏付けのない数値を生成しない。
- 一次資料優先。重要な結論は独立した複数根拠で照合。
- 競合比較は同じ評価軸と対象期間を使い、不明値は不明とする。
- 各提案に対象、目的、仮説、KPI、期限、必要資源、リスクを付ける。
- 実績データと目標/予測値を混同しない。

## 動画生成の扱い

動画の生成・編集・音声/BGM/字幕合成・レンダリングは外部の制作環境で実施する。Mystery Lab AIは企画/調査/マーケティング/戦略/制作指示/成果分析に専念する。既存の `app/video-studio.html` は初期プロトタイプとして残すが、今後の本体開発の優先対象にはしない。外部制作環境との連携は、まず標準化したJSON/Markdown制作ブリーフの受け渡しから設計する。

## iPhone・無料運用・安全性

- iPhone優先、無料-first。
- APIキー/認証情報はPublic repoやブラウザlocalStorageに置かない。
- 課金、有料プラン、認証情報利用、自動投稿、デプロイ、GitHub Actions、マージは明示承認なしに実行しない。
- 公開・支出・外部操作の前は人間承認。
- 無料枠だけで24時間365日の無停止稼働は保証しない。停止後の再開と作業データ保全を優先する。

## 実装優先順

1. 9部署の役割をResearch/Marketing/Strategy/Production Handoff/Performanceの業務体系に整理する。
2. 出典台帳・調査案件・競合比較・顧客インサイトを保存できるデータ構造を作る。
3. 戦略企画書と外部制作ブリーフの標準テンプレートを作る。
4. KPI台帳と実績入力/分析の学習ループを実装する。
5. iPhone UI、チェックポイント、JSON/Markdownの入出力を整備する。
6. 実データ取得は利用条件と無料枠を確認したうえで、ソース別に追加する。

## 未検証事項

- iPhone Safari実機操作、PWA、保存/復旧
- 外部データソースの利用条件、無料枠、取得頻度
- 外部制作環境とのファイル受け渡し
- 実績データ取り込みとKPI計算の検証
- 無料枠の停止/再開試験

状態：安全化デモと基本的な保存/復元の開発ブランチあり。Research・Marketing・Strategy会社としての本体再設計はこれから。


## Safe Demo provider-code removal — 2026-12-19 JST

- On the integration branch, removed the commented-out legacy Gemini endpoint, API-key interpolation, and `fetch(endpoint)` implementation from `callGeminiForStep()`. The function retains its immediate fail-closed exception; no external AI provider connection is enabled.
- Removed the unused `apiKey` state field and the stale API-key guard in `runSingleStep()`. This prevents the Safe Demo from referencing a key field that the UI does not accept or store.
- Added `tests/network-boundary.test.mjs` from the secure-preview hardening work. It checks application scripts for active network APIs and asserts that the Safe Demo contains neither the old Gemini endpoint nor the old API-key access pattern.
- App blob: `1b14f0e644c3739a0b64f660e1e45b1bc874957b`; test blob: `9088379973735694a07ae042c6b55dd57d92a8aa`; integration branch commit: `62c93f5abb0e9358944113f43a06c67657410881`.
- V8 parse-only check: five app HTML files, six inline scripts, 6/6 parse PASS. Static scan found no active `fetch()` in those HTML files, no Gemini endpoint, and no API-key guard in the Safe Demo. This is not browser execution or a complete network/XSS audit.
- Native full suite and the new network-boundary test have not been executed on this branch. PR #32 remains OPEN / DRAFT / UNMERGED. No Actions, merge, deployment, public release, credential use, or spending.
- Release remains NO-GO pending full native test execution, browser/iPhone acceptance, and remaining security/privacy gates.


## 2026-12-19 JST — owner-supplied ZIP exact-source native suite

- The owner supplied the integration branch ZIP. SHA comparison against GitHub branch readback matched all six application files and all eight native test files (14/14 blobs).
- Initial `node --test tests/*.test.mjs` on Node.js v22.16.0: 151 PASS / 1 FAIL. The failing assertion in `tests/creator-intelligence.test.mjs` used an over-escaped word-boundary regex for the existing `novalidate` attribute. The application markup and custom validation implementation were already correct.
- Corrected only the test regex to `/\bnovalidate\b/`; commit `eee004f478d37db5718eb5b3d3b514528521ae7e`. No runtime source changed.
- Re-run: 152 PASS / 0 FAIL / 0 skipped. This closes the native Node.js test-suite gate for the exact app/test source set represented by the supplied ZIP and verified against the branch.
- Remaining: iPhone/browser end-to-end cross-department workflow; enforced CSP, CDN/SRI, complete DOM-XSS review, privacy/network, offline, and iOS storage checks; owner release approval. PR #32 remains OPEN / DRAFT / UNMERGED. No GitHub Actions, merge, or production publication.
- Sources: owner-supplied ZIP; local Node.js v22.16.0 test output; GitHub blob SHA readback; 2026-12-19 JST.


## 2026-12-19 JST — security boundary recheck

- Office pages load Tailwind, Chart.js, Lucide and Google Fonts from external CDNs; no SRI `integrity` attributes were found on those external script references. Assets are not self-hosted.
- Authenticated gateway currently emits `Content-Security-Policy-Report-Only`, not enforced CSP. Its restrictive policy is not compatible with current external CDN and inline-script usage; enforcing it unchanged would likely break the app. CSP-compatible asset/script refactor plus browser verification is required.
- Static scan counted 65 `.innerHTML =` assignments across app HTML/JS. Native suite includes escaping regressions, but the complete context-by-context sink review is not yet done. Test pass is not a DOM-XSS certification.
- Release remains NO-GO pending complete sink review, CSP/SRI strategy with Safari verification, privacy/network/offline/iOS storage review, and full cross-department browser workflow acceptance.


## 2026-12-19 JST — HTML output safety follow-up

- A context-specific review of the safe-demo organization-card template found one raw dynamic interpolation: `d.step` was inserted into HTML without `escapeHtml()`. The value is currently a fixed workflow step, but the sink was hardened rather than relying on that assumption.
- Minimal fix: `工程 ${escapeHtml(d.step)}` in `app/Mystery_Lab_AI_safe-demo_v1.1.html`.
- Regression coverage added to `tests/office-html-output-safety.test.mjs`: assert the organization-card sink contains the escaped interpolation and that the raw interpolation is absent.
- GitHub commits: app `a91a05c7273d19869fdc89117b1b65395100e0be`; test `4468eeb7fc7ea743369385a644da434e42dd9c44`.
- Local Node.js v22.16.0 full suite rerun after the change: 152 PASS / 0 FAIL / 0 skipped. The change adds assertions to an existing test, so the total test count remains 152.
- GitHub readback blob hashes match the locally tested files: app `c00cf845170ee76a7c9d0ba217e7a92c2f389700`; test `f3a02ebf8a3d8e6496e8bd6f7b33ac59fc5c350c`.
- Scope: this closes one identified raw interpolation, not all 65 previously inventoried `innerHTML` sinks. External CDN/SRI and enforced CSP work, complete DOM-XSS review, privacy/network/offline/iOS storage review, and cross-department browser E2E remain open. PR #32 remains OPEN / DRAFT / UNMERGED; no deploy, merge, Actions, or public release.


## 2026-12-19 JST — Safe-demo avatar source allowlist
- Further defense-in-depth review found that safe-demo avatar values were HTML-escaped in `src` attributes but not constrained to an allowed URL scheme.
- Added `safeDemoAvatarUrl()` to accept only bounded JPEG base64 data URLs (maximum 2 MiB) and fall back to the embedded CEO image for every other value.
- Applied the validator to all four dynamic department-avatar image sinks.
- Added regression coverage for valid JPEG data URLs, JavaScript/remote/HTML data URLs, malformed base64, wrong MIME type, and oversized input.
- Node.js v22.16.0 full native suite on the updated local package: **153 PASS / 0 FAIL / 0 skipped** (584 ms). The exact app source blob matches GitHub; the packaged test file has the equivalent test additions, but its local blob hash differs from the GitHub file due to a packaging-side text transformation, so the GitHub test file should be treated as authoritative.
- App commit: `3b8614f162c19a7cc578490d1955e5ccccb2ae92`; app blob: `7e43fd23da9ef1cd58d5b01de49f0f86ae5800e9`.
- Test commit: `c4b8e5cb8dcf9e46a17c4fc77d58d3f1324e0274`; GitHub test blob: `6ffff3498fe149ea4b4b3826928b0b69b5e0f6dc`.
- Remaining CSP/CDN-SRI, full cross-sink review, iPhone E2E, privacy/offline/storage and owner release approval remain open. No deploy, Actions, merge or public release.


## 2026-12-19 JST — Research backup schema bounds

- Research Intelligence schema-v1 validation previously bounded only the core case/source/claim collections and did not reject malformed or unbounded optional collections before normalization/rendering.
- Added per-collection caps (3,000 cases; 10,000 each for sources, claims, market observations, customer insights, strategy items, KPI results, handoffs and learning records) and requires each present record to be a non-null, non-array object. Legacy omission of the six optional collections remains supported.
- Added regression cases for non-array optional collections, null/primitive records, over-limit optional/core collections, and valid legacy handoff records.
- App commit: `876be38c7c9d6d049db755b02418f21dd871cd7d`; app blob: `169d3f3ebf0890ecae85149d4cab481298266e8b`.
- Test commit: `d1048c611a6ae269c4ec899b8afe46335808f5dc`; test blob: `80f81d1c614a070128ed5e5eff2af57d153680a9`.
- Local Node.js v22.16.0 suite: 154 PASS / 0 FAIL / 0 skipped (559.6 ms). One initial full-suite run had a transient IndexedDB mock timing failure; isolated rerun and subsequent full rerun passed. Local package application file is not byte-identical to the remote app blob, so this result is local regression evidence, not a claim of full exact-blob remote suite execution.
- PR #32 remains OPEN / DRAFT / UNMERGED. No Actions, deploy, merge, publication, credentials or spending. This closes an import-shape/resource-boundary gap only; CSP/CDN-SRI, full dynamic sink audit, privacy/network/offline/iOS storage, Safari cross-department E2E and owner approval remain open. Release NO-GO.


## 2026-12-19 JST — Office avatar input size hardening

- Re-read the current PR #32 branch source and reviewed the Office `safeAvatarUrl()` path. The helper already restricted avatars to JPEG base64 data URLs, but it did not bound the persisted input length before regex validation and coerced non-string values to strings.
- Updated `app/index.html` to accept only string values, reject candidates longer than 2 MiB before parsing, and retain the existing non-empty canonical-base64 JPEG validation with the embedded fallback avatar.
- Added a regression test in `tests/office-html-output-safety.test.mjs` for null/object values and oversized data URLs.
- GitHub commits: app `3e4d903eb653c0f59f5d80dcd03debc381db0e3f` (blob `c1e3d4dea93e33c9aebf0b2515eac1df4f2ab2be`); test `960851260828abaa936f7fe22118354bc321b571` (blob `4449becd8ffd8b26e7f5f1303e4622827d835580`).
- GitHub readback verified both blobs and the expected guard/test text. Focused behavior checks passed for valid JPEG, JavaScript URL, wrong MIME, non-string, and oversized inputs. The full native Node.js suite was not run against this updated exact branch snapshot; no test result is claimed.
- This is one targeted input-boundary fix, not completion of the DOM-XSS audit or overall release. CSP remains Report-Only; CDN/SRI, privacy/network/offline/iOS storage and full Safari workflow gates remain open. PR #32 stays OPEN / DRAFT / UNMERGED. No deploy, GitHub Actions, merge, publication, or paid action.


## 2026-12-19 JST — Safe-demo numeric HTML interpolation hardening

- Continued the context-by-context review of dynamic HTML sinks in `app/Mystery_Lab_AI_safe-demo_v1.1.html`. Several numeric values were inserted into HTML template strings without the common `escapeHtml()` helper. The values were intended to be numeric and already normalized, but the output boundary now escapes them consistently as defense in depth.
- Applied `escapeHtml()` to the department completion count, score, archive count, weekly comparison metrics, and weekly-video CTR/retention/views values. Static conditional CSS class strings and validated avatar URLs remain unchanged.
- Added regression assertions for all changed interpolation patterns to `tests/office-html-output-safety.test.mjs`.
- GitHub commits: app `0738f8eece7316c0bd183e48c7ad52d521b1081c` (blob `4b292275f33f9d1ed917275130e71f3704b390aa`); test `2f853fc2466d9c1008881da1efb0a5a8febe9d1a` (blob `f9cda24587e98d2a539a274b5931fc77660f4728`).
- GitHub writes succeeded. Exact post-write readback and test execution are still required; no test pass is claimed yet.
- Scope: this closes the identified numeric interpolation cases in the safe-demo template only. It is not completion of the full DOM-XSS audit, CSP/CDN-SRI work, privacy/network/offline/iOS storage review, iPhone cross-department E2E, or release approval. PR #32 remains OPEN / DRAFT / UNMERGED; no Actions, deployment, merge, public release, credential use, or spending.


## 2026-12-19 JST — Video Studio dynamic HTML sink review

- Reviewed the sole innerHTML assignment in app/video-studio.html (renderEditor()). The template contains fixed markup and the generated numeric scene index only; imported/user-controlled title, subtitle, image filename/data, color, and duration are assigned after parsing through form-control properties or textContent, not interpolated into the HTML string.
- Added a regression assertion that the editor template does not interpolate those scene fields and that title/subtitle values are assigned through input value properties.
- Test commit: f2d47fd8147a8eb8d2c4e203247cf9eca597000c (blob 7f1940f66086f67a756fd8645657f5b65dd979ed).
- This is a focused source-level regression guard; the Node test suite has not been executed in this session. It does not close the remaining application-wide HTML sink review or establish browser/iPhone runtime safety.
- PR #32 remains OPEN / DRAFT / UNMERGED. No Actions, deployment, merge, publication, credential use, or spending.


## 2026-12-19 JST — Native suite rerun and Video Studio regression correction

- User-provided/local candidate archive `mystery-lab-ai-security-followup-v4-153-tests.zip` was unpacked in a disposable workspace. Baseline `node --test tests/*.test.mjs`: 153 PASS / 0 FAIL / 0 skipped (Node.js v22.16.0).
- Added the Video Studio editor HTML sink regression test. Its first focused execution exposed an over-escaped regex in the new test itself (the test could not locate the template). Corrected the regex to match the literal `box.innerHTML=``...``;` source and reran the focused test: 25 PASS / 0 FAIL.
- Re-ran the full local candidate suite after the correction: 154 PASS / 0 FAIL / 0 skipped (365.7 ms, Node.js v22.16.0).
- Corrected GitHub test commit: `c87ecbf50fe471327231bd701d9ea8ff186abba3`; test blob `6bfcfaca4bf5742183a4545385c5b7a6090d4a75`. The previous test commit `f2d47fd8147a8eb8d2c4e203247cf9eca597000c` contained the faulty regex and is superseded by this correction.
- Evidence boundary: the local archive is not byte-identical to the current PR branch for `app/index.html`, `app/Mystery_Lab_AI_safe-demo_v1.1.html`, `app/research-intelligence.html`, and the test file. `app/video-studio.html` and `app/creator-intelligence.html` match their fetched branch blobs. Therefore 154/154 validates the local candidate plus the added regression test against matching Video Studio/Creator files; it is not a full-suite pass for the exact current PR HEAD.
- PR #32 remains OPEN / DRAFT / UNMERGED; no GitHub Actions, deployment, merge, or publication. Release NO-GO remains until the exact current PR source is tested and browser/iPhone acceptance gates pass.
## 2026-12-19 JST — Additional application HTML sink review

- Re-fetched the current PR #32 branch files directly from GitHub at branch HEAD `99b70be9c9ba9e075a3273e40df95460297b42a3`; this review is based on branch source, not the older local ZIP.
- Reviewed dynamic HTML sinks in `app/index.html`, `app/Mystery_Lab_AI_safe-demo_v1.1.html`, `app/research-intelligence.html`, and `app/creator-intelligence.html`. The sampled dynamic values in the inspected renderers are escaped with `escapeHtml()` / `esc()`, assigned via `textContent` or form properties, or passed through constrained avatar URL helpers. Creator Intelligence validates entered URLs as HTTPS and rejects URL credentials. Its static external links use `rel="noopener"` with `_blank`.
- Research Intelligence's customer-insight option label and KPI result option label wrap the complete user-controlled label in `esc(...)`; strategy option labels also escape both IDs and labels. Added a branch-source regression test for these three patterns.
- Test update commit: `08a5bde08eedb40c84ccf65eb415e40852236e72`; exact test blob readback: `e3c62cbd4d8e2729119fd90d6974d398ce5a0615`. Readback confirmed the new test is present.
- This was a source-level review of the listed sinks and URL handling, not a complete formal DOM-XSS certification. Full exact-HEAD native suite execution remains outstanding because the available local ZIP is not byte-identical to several current branch files. CSP is still Report-Only; external CDN/SRI, privacy/network, offline, storage durability, and full iPhone workflow acceptance remain open.
- PR #32 remains OPEN / DRAFT / UNMERGED. No GitHub Actions, deployment, merge, public release, credential use, or spending.
## 2026-12-19 JST — Creator Intelligence URL validation regression coverage

- Added a focused regression test that extracts the production `validText` and `validHttpsUrl` helpers from `app/creator-intelligence.html` and verifies accepted HTTPS URLs, rejection of javascript:/data:/HTTP/protocol-relative URLs, rejection of embedded URL credentials, the 2,048-character bound, and optional-empty handling.
- Test commits: `0689ebba021813487d15b29e407dc3b150934695` (initial test), followed by source-string correction `0299cf5a4c4028e1b21f8b0042dbc4623ab87e33` and removal of a non-security URL-normalization assumption `2a2d057447e0dd8651011572030de798e32a7f8b`. Latest test blob: `f32cd5f865d12c5acce8b1684d60ab733a5fc0cf`.
- Independently executed the extracted URL helper logic with Node.js: 2 valid URLs accepted, 6 invalid URLs rejected, and optional empty URL handling passed. This is a focused helper check only; it is not a run of the repository's complete Node test suite.
- Current full repository test execution remains blocked by the absence of an exact-HEAD local source snapshot; no GitHub Actions were run. PR #32 remains OPEN / DRAFT / UNMERGED. CSP enforcement, CDN/SRI, broader security review, privacy/offline/iOS storage, and iPhone end-to-end acceptance remain open.

## 2026-12-19 JST — Research Intelligence customer insight HTML sink correction
- Re-read all five primary app HTML files at the then-current PR #32 HEAD and counted 75 `.innerHTML =` assignments across those five files (index 22, safe demo 19, Research Intelligence 28, Creator Intelligence 4, Video Studio 2). This is a refreshed source inventory; it supersedes the earlier 65 count for this five-file scope and does not claim every sink is fully audited.
- Found a concrete unescaped value in `app/research-intelligence.html`: `x.insight_problem` was concatenated into an option label after other label fragments had been escaped. Escaped that field with `esc(x.insight_problem)`.
- App commit: `86091d1cccaa5e3af002f9b567545ef55a35a3c7`; blob `06d72d102fa7b68827bda3f349bec1cbe4383a24`.
- Added regression assertions requiring the escaped field and rejecting the raw interpolation. Test commit: `3036ce14aa97149cbba7ed26be4956604409a590`; blob `d677a3e0eb33be43bff9d895998061f0c7538e20`.
- GitHub branch readback confirmed both updated blobs and the latest PR #32 HEAD `3036ce14aa97149cbba7ed26be4956604409a590`. Full Node suite has not been run against this exact HEAD in this session; no full-suite PASS is claimed.
- Remaining: context-by-context review of all remaining HTML sinks, CSP/CDN/SRI and browser security, privacy/network/offline/iOS storage, full iPhone Safari cross-department acceptance, exact-HEAD native suite, and owner release approval. PR remains OPEN / DRAFT / UNMERGED. No Actions, deploy, merge, or publication.


## 2026-12-19 JST — Research Intelligence option rendering follow-up
- Continued the exact-source HTML sink review. Rechecked the Research Intelligence customer initiative option after the prior security fix. The full concatenated option label is escaped once at the final HTML boundary; removed the redundant nested escape to preserve literal display of already-safe entity text while retaining XSS protection.
- Regression test now asserts the complete final-boundary escape, rejects raw `x.insight_problem` interpolation, and rejects the redundant nested escape.
- App commit `dc65d277a6753e7b570739129ba3c8ea8145e571`, blob `169d3f3ebf0890ecae85149d4cab481298266e8b`; test commit `2694873702f9e1647347bf2898373f3e69b7e04f`, blob `8ea8fff98edf76074544bd43e525a6d23175d7ef`.
- GitHub readback confirmed the app and test blobs. Latest PR #32 HEAD at this checkpoint: `2694873702f9e1647347bf2898373f3e69b7e04f`, OPEN / DRAFT / UNMERGED.
- Source review inventory: the five main app HTML files contain 75 `.innerHTML =` assignments in total. In the reviewed template-literal sinks, user-controlled text is passed through `esc`/`escapeHtml`, avatar sources use bounded data-URL helpers, Creator URLs are validated as HTTPS, and Video Studio's image filename is assigned through `textContent`. This remains a static source review, not browser-runtime DOM-XSS certification; concatenated HTML and all remaining sinks still require a complete contextual review.
- No exact-HEAD full Node test suite was executed. No Actions, deployment, merge, publication, credential use, or spending. Release remains NO-GO pending exact-HEAD suite, full sink review, CSP/CDN/SRI, privacy/network/offline/iOS storage, full Safari workflow acceptance, and owner approval.


## 2026-12-19 JST — Attribute-sink and safe-demo contextual review

- Re-read the current branch versions of the five primary HTML applications: `app/index.html` (blob `c1e3d4dea93e33c9aebf0b2515eac1df4f2ab2be`), `app/Mystery_Lab_AI_safe-demo_v1.1.html` (`4b292275f33f9d1ed917275130e71f3704b390aa`), `app/research-intelligence.html` (`169d3f3ebf0890ecae85149d4cab481298266e8b`), `app/creator-intelligence.html` (`7b023f35da7c680fda8e8d23b2d14d244786ea97`), and `app/video-studio.html` (`e400ab8aa950a48bf06f7538cb5653436487a7ff`).
- Reviewed all discovered `innerHTML` assignments in the two office HTML files and checked dynamic `src` / `href` sinks across all five files. In the inspected templates, user-controlled topic, archive, performance-title, and department display values use `escapeHtml`; avatar sources use constrained `safeAvatarUrl` / `safeDemoAvatarUrl`; image data in Video Studio is handled through its image-data validation path; download links use locally created Blob URLs. Research Intelligence and Creator Intelligence have no `innerHTML` assignments in the fetched versions; their download anchors use generated Blob URLs.
- No additional concrete unescaped user-input HTML injection was identified in this review slice. This is a source-level review only: it does not certify every runtime path, all attribute contexts, or DOM-XSS resistance. The review does not replace a browser security test.
- The safe-demo chart interpolation reviewed at lines 1112–1116 uses computed numeric score/count values; department identity fields interpolated in the inspected templates come from the fixed department catalogue. Dynamic topic and archived content remain escaped.
- No application source change was justified by this review slice. CSP remains Report-Only; external CDN dependencies and missing SRI remain unresolved. Exact-current-HEAD native suite and full iPhone Safari E2E remain unverified. Release stays NO-GO. No GitHub Actions, deployment, merge, publication, credentials, or spending.
- Source: exact-ref GitHub file readbacks for the five files above; 2026-12-19 JST.


## 2026-12-19 JST — Supplied ZIP native-suite provenance recheck

- Re-ran the supplied archive `mystery-lab-ai-security-followup-v4-153-tests.zip` locally with Node.js v22.16.0 using `node --test tests/*.test.mjs`: **153 PASS / 0 FAIL / 0 skipped** (692.8 ms).
- Compared Git blob SHA-1 for all 14 application/test files in that archive against fresh GitHub Contents API readbacks from the current PR #32 branch. Nine of 14 match exactly; five do not: `app/index.html`, `app/Mystery_Lab_AI_safe-demo_v1.1.html`, `app/research-intelligence.html`, `tests/office-html-output-safety.test.mjs`, and `tests/research-intelligence.test.mjs`. The other nine exact matches are `app/creator-intelligence.html`, `app/video-studio.html`, `app/creator-analysis-engine.js`, `tests/creator-analysis-engine.test.mjs`, `tests/creator-composite-backup.test.mjs`, `tests/navigation-links.test.mjs`, `tests/creator-intelligence.test.mjs`, `tests/network-boundary.test.mjs`, and `tests/creator-download-export.test.mjs`.
- Therefore 153/153 is valid evidence for the supplied ZIP snapshot only, **not** the exact current PR #32 HEAD. Do not upgrade the exact-HEAD full-suite gate to PASS. The current branch HEAD is `7a6123bcc50a6a77d2e4a97de70012de6be97da4`; the audit-doc update is the latest branch write in this session.
- PR #32 remains OPEN / DRAFT / UNMERGED; PR #33 remains OPEN / DRAFT / UNMERGED. No Actions, merge, deploy, production release, credentials, or paid action.
- Source: supplied ZIP at session-mounted `/mnt/data`; GitHub exact-ref blob SHA readbacks; local Node.js v22.16.0 native test runner; 2026-12-19 JST.


## 2026-12-19 JST — Exact-current-HEAD native suite verified from supplied ZIP

- Source archive: `mystery-lab-ai-integration-research-office-creator-20261216 3.zip`, supplied by the owner in this conversation.
- The archive's 14 application/test files were compared against GitHub branch blobs at PR #32 HEAD `ce9f9b059398215d187088161d7657ae48f3b4d3`. The two test files that had advanced after the ZIP was created were updated in the disposable local test workspace to match the exact GitHub blobs: `tests/office-html-output-safety.test.mjs` (commit `76998a300327ad25cbfa541be05ec3bf17fe0bbc`) and `tests/research-intelligence.test.mjs` (commit `ce9f9b059398215d187088161d7657ae48f3b4d3`). No application source was changed.
- All 14 app/test Git blob SHA-1 values then matched the current PR #32 branch readbacks. Native command `node --test tests/*.test.mjs`, Node.js v22.16.0: **158 PASS / 0 FAIL / 0 skipped** (508.9 ms).
- This closes the exact-source native test gate for the 14 app/test files represented in the supplied archive and current branch. It does not establish browser/iPhone end-to-end acceptance or security certification.
- Static review of discovered `innerHTML` sinks and dynamic URL/attribute assignments found no additional concrete unescaped user-input injection in the reviewed contexts. This remains source review, not complete DOM-XSS certification.
- CSP remains Report-Only. The Office HTML still depends on inline scripts/styles and external Tailwind, Chart.js, Lucide, and Google Fonts resources; enforcing the current restrictive self-only policy without a compatible asset/script refactor would break functionality. CDN/SRI, CSP enforcement, privacy/network, offline and iOS storage review remain open.
- Preview drift recheck: PR #33 remains OPEN / DRAFT / UNMERGED, based on `dd211811dc5c12440ef5ca4523a7da9e84b0fd87`; PR #32 HEAD is 43 commits ahead. Render service `srv-dcihn65bedkc73eu01p0` remains on `feat/pr32-authenticated-preview-20261219`, auto-deploy OFF, with live gateway deployment `dep-dciq4enlot8c73adeqk0` at `cd2d6677d0acfb62e17d4ddcc62618c8a766e0fa`. The deployed gateway therefore cannot be assumed to serve the latest PR #32 application source. Service IP allowlist remains `0.0.0.0/0`; Basic Auth variable names exist, values were not read. No deployment or access-control change was made.
- PR #32 remains OPEN / DRAFT / UNMERGED; Release NO-GO pending current authenticated preview alignment and acceptance, remaining security/privacy review, full iPhone workflow acceptance, and owner release approval. No GitHub Actions, merge, deployment, public release, credential use, or spending.
- Sources: owner-supplied ZIP; exact-ref GitHub blob readbacks and commit diffs; Render service/deploy readbacks; Node.js v22.16.0 native test output; 2026-12-19 JST.
