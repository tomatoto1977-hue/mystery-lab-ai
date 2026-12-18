## Latest secure-preview hardening checkpoint — 2026-12-19 JST

- Branch: `feat/secure-preview-basic-auth-20261218`; latest security code commit: `df275d15a8e311f78aeaa62b0547f3649ccc1ef7`; regression test commit: `79add14e9c0170208994ce38cbd6c9b3e47d4c1f`.
- Additional security correction: after lexical path containment, the gateway now resolves the requested file and app root with `fs.realpathSync` and rejects any resolved file outside the real app root. This closes the symlink-escape path that lexical `path.resolve` checks alone do not prevent.
- Added a regression fixture that creates an app-local symlink to an outside file and asserts the gateway returns 404 without disclosing its contents. The test file also retains public health GET/HEAD and POST rejection coverage.
- GitHub readback verified current blobs: `server.js` `c05787b0dccd2069ed4d123c0cf0ae1184c2e665`; `tests/preview-gateway.test.mjs` `5b80ca0e7141672c25edc77bf9151affee8029bd`.
- Test inventory: 10 files, 165 declared test cases (164 previously recorded plus the symlink regression). The full native command `node --test tests/*.test.mjs` has NOT been run on this exact branch HEAD. The new test is written and read back, not claimed as executed PASS.
- Branch is 35 commits ahead / 0 behind PR #32 integration HEAD `1ce224c4bcfcab4d509c8a497173c4fea7c972be`. Existing PR #32 remains OPEN / DRAFT / UNMERGED; main is unchanged.
- Release remains NO-GO pending exact-HEAD native suite, full app security/browser review, independent live HTTP verification, iPhone Safari acceptance, privacy/storage/offline review, and owner approval. No Actions, merge, deploy, publication, credential use, or spending.

## Current secure-preview hardening candidate — 2026-12-19 JST

- Canonical hardening branch: `feat/secure-preview-basic-auth-20261218`; source HEAD before this README-only checkpoint: `242d47227e8867afb612f8608e0ccdbeb169b9c5`.
- This branch descends directly from PR #32 integration HEAD `1ce224c4bcfcab4d509c8a497173c4fea7c972be` and is 30 commits ahead / 0 behind it. It contains the current Research import/restore validation, Video Studio atomic JSON validation, Office demo failure recovery, app security helper tests, inline-script parse test, and the Basic Auth preview gateway.
- Preview route: https://mystery-lab-ai-secure-preview.onrender.com/ (Render service `srv-dcihn65bedkc73eu01p0`). The documented live deployment is still an earlier source commit `1b31a264bbe0d88f7069fc47ff7639dd3ea8ce2c`; auto-deploy is OFF. Do not infer that the latest branch HEAD is deployed.
- Native test command: `node --test tests/*.test.mjs` (Node >=20). The current tree contains 10 test files and 163 declared test cases. The full native suite has NOT been run on this exact HEAD; GitHub Actions remain intentionally unused.
- Focused verification in the current review: six inline HTML script blocks compile; nine direct V8 runtime checks passed for Office escaping/avatar validation, Research import structure and cross-record references, Creator HTTPS URL validation and transcript/evidence analysis, Video Studio project validation, and Office failure recovery. These are focused checks, not the native Node suite, browser acceptance, or a security certification.
- Release remains NO-GO. Remaining gates: exact-HEAD native Node suite; exhaustive DOM source-to-sink review; CSP/report-only and CDN/SRI or self-host strategy; independent live HTTP 401/200 and header verification; full iPhone Safari module acceptance; privacy, offline, storage/recovery review; and owner release approval.
- PR #32 remains OPEN / DRAFT / UNMERGED; main is unchanged. This README update does not merge, deploy, publish production, run Actions, change access controls, use credentials, or incur costs.

---

## Current PR #32 integration status — 2026-12-18 JST

- Repository: `tomatoto1977-hue/mystery-lab-ai` (Public). Integration branch: `integration/research-office-creator-20261216`; verified source HEAD: `f63d3cda30beb696505cc8b42dcd2fe855e72e46`. PR #32 is OPEN / DRAFT / UNMERGED; mergeability is not release approval.
- Current application blobs read back from that exact HEAD: Office `3e7024657f8654b0a3653d7e2d52b247d95545e2`; Research `bcfad95eb27042b303e3091eedb8dce2a3ff4e85`; Creator `7b023f35da7c680fda8e8d23b2d14d244786ea97`; Creator Analysis Engine `9cba1a71da62a4215c567a8994b2439d8939c5c6`; Video Studio `e400ab8aa950a48bf06f7538cb5653436487a7ff`; Safe Demo `2e6086dae827bb299fae1019e3f6df50f2c7c139`.
- Latest Safe Demo hardening on this branch isolates model/prompts/archive/weekly/checkpoint storage under `mystery_lab_safe_demo_*`, avoids reading or deleting the legacy API key, escapes dynamic HTML output, and validates saved weekly metrics before rendering. Video Studio now renders imported filenames as text, accepts only bounded PNG/JPEG/WebP/GIF data URLs, and caps each imported image payload at 7 MiB.
- Exact-source static verification at application HEAD `b935180b8b76f12ce91e1207e74e640257af8e6e`: five HTML pages' inline scripts parse-only PASS (six scripts total); Creator Analysis Engine parse PASS; all seven test source files syntax-compile PASS; 481 HTML IDs with zero duplicates. Follow-up Safe Demo step-label fix at `b6afef1d802f9f0847fb0830a3757ca725cb27dc` adds `escapeHtml(d.step)` at the remaining dynamic HTML sink; regression test commit/current source HEAD `f63d3cda30beb696505cc8b42dcd2fe855e72e46` adds coverage. Latest Safe Demo script and regression test syntax-compile PASS; hostile HTML probe output is escaped. These are syntax/static and focused helper checks, not browser execution, native test-suite results, or a security certification.
- **Exact-current-HEAD native Node.js `node --test tests/*.test.mjs` remains NOT RUN.** Earlier 142/142 and 143/143 runs were on older supplied/local snapshots and are not proof for this HEAD. GitHub Actions are intentionally not used.
- Isolated Render Preview: https://mystery-lab-ai-integration-pr32-preview.onrender.com/ (service `srv-dcgqq2dbedkc73c8a450`, autoDeploy OFF). Render readback on 2026-12-18 19:42 JST confirms deployment `dep-dcigs3on74is7389a8n0` is LIVE and serves PR branch HEAD `511e98f387d98c18654b04b6dfc7012fd8c0aa2a`; that HEAD includes the Safe Demo HTML-escaping fix and regression test at application/test source commit `f63d3cda30beb696505cc8b42dcd2fe855e72e46` plus a README-only status commit. This is deployment metadata only; browser/iPhone rendering is not independently verified. Preview is public; use synthetic/disposable data only. No further deployment is authorized by this status update.
- iPhone acceptance: Research JSON backup/restore readback, additive-merge idempotency, two-case persistence after Safari reopen, and nine-CSV ZIP parsing are recorded PASS. Individual CSV open in iOS Files and replacement-mode success remain unverified. Creator empty-recipe validation feedback is PASS; complete recipe save/reload, schema-v2 backup/re-import, CSV save/open, and empty/unregistered analysis-history checks remain open.
- Browser/security review remains partial: DOM/XSS execution, CSP/actual response headers, CDN/SRI/supply-chain, privacy/network, offline, and iOS storage-retention review remain open.
- **Release status: NO-GO** pending exact-HEAD native tests, remaining iPhone acceptance, security/privacy review, and explicit owner approval before merge or publication.
- No GitHub Actions, merge, `main` changes, new deploy, production publication, paid action, credentials, automatic posting, or existing user-data modification was performed.

# Mystery Lab AI


## Creator Intelligence v1 — merged to main (2026-12-11 status)

- iPhone-first research module: `creator-intelligence.html` on GitHub Pages (source: `app/creator-intelligence.html`).
- Record YouTube channel candidates and monthly views with period, source URL, checked date, and metric type.
- Distinguish creator-provided Analytics from third-party estimates. The confirmed 30M+ badge is reserved for owner-provided Analytics; estimates remain candidates.
- Capture representative-video editing observations and generate original video-production prompts from abstracted principles.
- The primary 「完全バックアップ(JSON)」 exports a single schema v2 file containing channels, editing recipes, and analysis reports. Import remains compatible with legacy schema v1 channel/recipe backups; legacy import leaves analysis history unchanged. Channel metrics export to CSV and individual analysis reports export to Markdown. Data remains local to the current browser; keep the JSON backup in iPhone Files. No YouTube API, scraping, paid service, automatic generation, upload, or posting.
- Specification: `docs/creator-intelligence-v1.md`.
- Integration: PR #3 was merged to `main` on 2026-12-09 (merge commit `e77faed8b8dd7674bcc4a37f8ef74223d87e9123`). PR #6 added Creator Analysis Engine and was merged to `main` on 2026-12-11 (merge commit `e84a9660c2a89b237833c7b833789ec106009bc0`). PR #8 then published the paired Creator route assets to `gh-pages` on 2026-12-11 (squash merge commit `3e116a043951918bfd5702afddd685b01cbd99d6`). The Pages root now contains `creator-intelligence.html` (blob `fdca42e9a28c4a4e51602daed4ae6b1f442e2229`) and its matching `creator-analysis-engine.js` (blob `ab6e053c12767cb95583c742c0e13a6b86a4fc4e`). GitHub branch/file readback confirms both files. User-provided iPhone Safari evidence on 2026-12-11 confirms that the Creator route rendered and displayed the channel/recipe dashboard. Analysis execution, file round trips, restart recovery and independent cache/CDN checks remain separate acceptance items.
- Browser-local data only; iPhone Safari storage/recovery acceptance remains pending.

## Current release and acceptance status — 2026-12-11

### GitHub source state (read back 2026-12-11 JST)

- PR #1 — merged to main on 2026-12-09; merge commit: b8dd5b818b79148d19f6547394c91c3c967b219b. It contains the Research Operations, checkpoint, office entry point and strategy foundation work.
- PR #3 — merged to main on 2026-12-09; merge commit: e77faed8b8dd7674bcc4a37f8ef74223d87e9123. Creator Intelligence is included in main.
- Main and Pages source parity was verified by matching Git blob SHA for current routes:
  - Office: main/app/index.html = gh-pages/index.html — a1d3b5e4ed4cd156cfada413f6ffeebbb9b87af5.
  - Research: main/app/research-intelligence.html = gh-pages/research-intelligence.html — f888b28995a4a81e756694a306611fb1f670647a.
  - Creator: main/app/creator-intelligence.html = gh-pages/creator-intelligence.html — `fdca42e9a28c4a4e51602daed4ae6b1f442e2229`; paired engine `main/app/creator-analysis-engine.js` = `gh-pages/creator-analysis-engine.js` — `ab6e053c12767cb95583c742c0e13a6b86a4fc4e`.
- The older gh-pages/research/index.html is a separate legacy route and does not represent the current research-intelligence.html route.
- PR #4 was merged to `main` on 2026-12-10 (merge commit `75977fda00c014c0719d78841f6da4137c64c35e`). It was a documentation-only correction; it did not release new product code.

### User-facing routes

- Public entry: https://tomatoto1977-hue.github.io/mystery-lab-ai/
- Research workspace: https://tomatoto1977-hue.github.io/mystery-lab-ai/research-intelligence.html
- Creator Intelligence: https://tomatoto1977-hue.github.io/mystery-lab-ai/creator-intelligence.html

### Acceptance still required

- Earlier iPhone evidence confirms Japanese text is readable and JSON import displayed IndexedDB write/readback success; the user also confirmed JSON/CSV were not garbled. This is partial acceptance only.
- Partial iPhone acceptance: the Creator route rendered on the user's iPhone Safari (screenshot evidence, 2026-12-11). Still not accepted: Creator analysis/history and VTT/SRT/TXT file flow; Safari force-close/reopen recovery; complete real-case Research → Marketing/Insights → Strategy → KPI → Handoff → Learning workflow; iOS Files JSON/CSV export/import round trips; independent cache/CDN verification; full safety review on the live routes. See `docs/iphone-acceptance-v1.md` for the Creator-specific steps.
- Browser-local data is not cloud-synchronized. Export JSON backups regularly. No claim of 24/7 uptime or cross-device recovery.
- The focused source suite currently present in main is tests/research-intelligence.test.mjs (12 tests). It does not replace full iPhone Safari acceptance.
- A separate read-only static audit of the three current gh-pages HTML routes passed 14/14 source assertions on 2026-12-11; details are in docs/release-source-and-acceptance-status-2026-12-11.md. This is not runtime or iPhone acceptance.
- Full steps: docs/iphone-acceptance-v1.md. Do not import a full replacement JSON backup into the user's live workspace for testing; use a disposable test profile or a separately exported backup.
- PR #5 (documentation correction) and PR #6 (Creator Analysis Engine) were merged to `main` on 2026-12-11. PR #8 was explicitly approved and merged to `gh-pages` to publish the paired Creator HTML and engine files. No GitHub Actions workflow was manually run; no paid API, credentials, or automatic posting was used. Human approval remains required before any further public release.

**Research・Marketing・Strategy Planning Company — iPhone-first, free-first**

Mystery Lab AIは動画をレンダリングする工場ではありません。市場・顧客・競合・トレンドを調査し、事業/コンテンツ戦略とマーケティング施策を企画し、外部の制作環境へ実行可能なブリーフを渡し、実績を分析して次の意思決定につなげるAI戦略会社です。

## 役割分担

- **Mystery Lab AI（本体）**：Research、マーケット/競合分析、顧客理解、ポジショニング、事業/コンテンツ戦略、キャンペーン企画、KPI設計、成果分析、改善提案。
- **外部の動画制作環境**：撮影、画像/動画生成、ナレーション、BGM、字幕、編集、レンダリング、書き出し。
- **連携方法**：Mystery Lab AIが制作ブリーフ、台本/構成案、素材要件、字幕/CTA案、投稿メタデータ、検証指標をまとめ、外部制作環境へ引き渡す。制作結果と公開後の実測値を受け取り、学習・改善に使う。

## 中核機能（開発優先順）

1. **Research Intelligence** — 市場規模/需要の兆候、検索トレンド、顧客課題、競合、代替手段、一次資料・出典台帳。
2. **Marketing Intelligence** — 顧客セグメント、ペルソナ仮説、顧客導線、チャネル特性、ポジショニング、メッセージ、キャンペーン案。
3. **Strategy & Planning** — 機会評価、優先順位、事業モデル仮説、コンテンツポートフォリオ、編集計画、KPI/実験計画、リスクと資源配分。
4. **Production Handoff** — 外部制作向けの企画書、構成/台本、シーン/素材指示、CTA、タイトル/説明文/タグ案、品質チェックリスト。
5. **Performance & Learning** — 公開後の実測値を取り込み、仮説との差、勝ち/負け要因、次の実験を整理する。

## Research Intelligence（ローカル運用版）

- `app/research-intelligence.html` — iPhone向けの調査案件・出典台帳・主張台帳の入力/編集、案件別Markdownレポート、JSONバックアップ/復元、CSV出力。IndexedDB優先・localStorageフォールバック。ブラウザ内保存のみでクラウド同期ではありません。
- 同画面に市場・競合観測と顧客インサイト記録を追加。顧客の悩み、発生状況、望む結果、不安、代替手段を出典と紐付けて記録し、案件別レポート/CSVへ出力できます。
- 使い方と制約：`docs/research-intelligence-v0.1.md`

## 登録済みファイル

- `app/Mystery_Lab_AI_safe-demo_v1.1.html` — 安全化したAIオフィスのデモ
- `app/video-studio.html` — 初期検討時の動画編集プロトタイプ。動画生成は別環境で行うため、Mystery Lab AI本体の中核開発対象ではありません。
- `docs/strategy-company-blueprint.md` — 正式な事業/製品コンセプトと機能設計
- `docs/audit-and-implementation-plan.md` — 初回監査と方針更新
- `docs/checkpoint-resume-v1.md` — 保存・復元機能の仕様

## Research品質ルール

- 事実、推定、仮説、提案を明確に分ける。
- 数値には出典、取得日、対象期間、定義を付ける。確認できない数値を作らない。
- 重要な結論は複数の独立した根拠で照合し、一次資料を優先する。
- 競合分析では比較条件を揃え、観測できない情報は不明と記録する。
- 施策には対象顧客、目的、仮説、KPI、期間、必要資源、リスクを含める。
- 公開・支出・外部操作は人間承認を必須にする。

## 安全・運用方針

- iPhone優先、無料-first。APIキー、トークン、パスワード、個人情報をPublicリポジトリに登録しない。
- ブラウザのlocalStorageへAPIキーを保存しない。
- 課金、有料プラン、認証情報利用、自動投稿、デプロイ、GitHub Actions、マージは明示承認なしに実行しない。
- 無料枠で24時間365日の無停止稼働を保証しない。停止後の再開可能性を優先する。


## Research Operations v1

Research case management and claim-level evidence traceability are the first core capability. The operating model records source provenance, publication/access dates, exact locators, methodology, limitations, independence groups, claims, supporting/contradicting/qualifying evidence, confidence, and review triggers.

- `docs/research-operations-v1.md` — research workflow, source/claim ledger fields, quality gates, market research fields and report format
- `templates/source-ledger.csv` — source register starter
- `templates/claim-ledger.csv` — claim-to-evidence starter

Research records distinguish verified facts, estimates, hypotheses, interpretations and recommendations. Search snippets and AI summaries are discovery leads, not final evidence. Key claims should be traceable to the original material and its exact page/table/section.


## Marketing Intelligence & Strategy Planning v0.4

- `docs/marketing-intelligence-strategy-planning-v0.4.md` — 顧客課題パターン、セグメント別ニーズ、競合差別化、ポジショニング仮説、施策カード、KPI/実験計画、優先順位付けの運用仕様。
- 実データがない項目は未確認/未計測とし、仮説と事実を分離。施策実行・支出・公開は人間承認必須。

- `app/research-intelligence.html` — Research Case / Source / Claim / Market / Customer Insightに加え、Strategy & Experiments（課題パターン、ポジショニング、施策、KPI/検証計画）を端末内で管理。JSON/CSV/Markdown出力に対応。

- Strategy & Experimentsに、顧客価値・根拠強度・実行可能性・戦略適合度・リスクを用いた説明可能な優先度スコアを追加（未評価項目がある場合はスコアを出さない）。

- Strategy & ExperimentsでKPI実測履歴を記録（実測値・単位/定義・測定期間・同一案件の出典・判断・限界）。案件別Markdown、JSONバックアップ、`kpi-actual-results.csv`へ出力。旧JSONは `kpi_results` を空配列として移行。

- 「制作引き渡し・学習」タブで、Strategyカードに紐づく外部制作ブリーフを作成しMarkdown出力。KPI実測結果に紐づく観測事実・解釈・反証・次の実験を学習記録として保存。動画制作/公開/外部送信は行わない。CSV一括出力と案件別Markdownに両履歴を含む。


## Acceptance hardening — 2026-12-08

- Fixed the missing navigation registration for the Production Handoff & Learning tab.
- Added an IndexedDB transaction-abort fallback to localStorage/memory handling.
- Latest static verification: embedded JavaScript V8 syntax PASS; 179 HTML IDs with no duplicates; no missing static element references; all eight navigation tabs match their sections; priority-score fixtures 60/100/null as expected.
- iPhone Safari end-to-end interaction, IndexedDB persistence/restart recovery, and file download/share behavior remain unverified. PR #1 was merged to main on 2026-12-09 (merge commit b8dd5b818b79148d19f6547394c91c3c967b219b). iPhone Safari end-to-end and restart-recovery checks remain separate acceptance gates.


## Storage diagnostics (v0.9)

The Research Intelligence screen includes a 「保存機能セルフテスト」 control. When running the v0.9 app build in a browser, it checks:

- schema-v1 compatibility for older JSON backups that do not contain newer optional collections;
- the current in-memory collection structure;
- a temporary IndexedDB write/read/delete transaction, if IndexedDB initialized;
- a temporary localStorage write/read/delete operation.

The probes use unique temporary keys and do not replace the real workspace record. Results are shown as PASS / FAIL / SKIP. This is a diagnostic, not a backup or proof of cross-device sync / browser-restart recovery. Export a JSON backup before importing or replacing any real data.

**Release status (checked 2026-12-11):** Research Intelligence is merged to main through PR #1 (merge commit b8dd5b818b79148d19f6547394c91c3c967b219b). The current public Pages source path gh-pages/research-intelligence.html has the same blob SHA as main/app/research-intelligence.html (f888b28995a4a81e756694a306611fb1f670647a). The older gh-pages/research/index.html path is a separate legacy file, not the current public route. GitHub source parity does not prove CDN/HTTP delivery or Safari acceptance. The storage self-test is a diagnostic, not proof of backup, cross-device sync, or browser-restart recovery.


## iPhone-first app entry point

- `app/index.html` is the AI Office home screen, matching the intended office dashboard with CEO room, nine AI employee cards, today's schedule, approval queue, and work-status columns.
- The home screen links to `app/research-intelligence.html` for Research Case, Source Ledger, and Claim Ledger workflows.
- Open `app/index.html` first; use the Research Intelligence link when entering the research workspace. The two tools remain separate pages and their local browser data is not automatically synchronized.
- The office entry point is merged to main through PR #1 (merge commit b8dd5b818b79148d19f6547394c91c3c967b219b). The gh-pages/index.html source blob matches main/app/index.html (a1d3b5e4ed4cd156cfada413f6ffeebbb9b87af5). iPhone Safari end-to-end navigation remains a separate human acceptance check.

## Safety and recovery hardening — 2026-12-09

- Both app/index.html (iPhone entry point) and app/Mystery_Lab_AI_safe-demo_v1.1.html now remove the disabled Gemini API credential/model controls. External API access remains off; legacy cleanup code is retained, and no credentials are used.
- Both AI Office pages now validate and persist a candidate checkpoint before changing the visible workspace. If local storage fails, the current screen state remains unchanged. Checkpoint autosave also verifies the value by reading it back.
- Both AI Office pages hard-lock the approval action in the event handler as well as keeping the button disabled. The safe demo cannot mark a case approved or add it to the approved archive.
- Research Intelligence CSV export prefixes formula-leading user values with a text marker to reduce spreadsheet formula injection risk. Backup imports retain strict collection validation and storage readback checks; failed persistence does not switch the active workspace.
- Verified after fresh GitHub fetch: embedded JavaScript syntax PASS in all three HTML apps; duplicate HTML IDs = 0; API credential controls absent from both AI Office pages; approval handlers hard-locked; checkpoint success/failure fixture checks PASS; CSV formula-neutralization fixture PASS.
- These are source-level and isolated-function checks, not iPhone Safari acceptance. IndexedDB transaction behavior, iOS file downloads/imports, browser restart recovery, CDN/offline behavior, and a real research-to-strategy case remain unverified.
- Branch feat/checkpoint-resume-v1 was merged through PR #1 on 2026-12-09 (merge commit b8dd5b818b79148d19f6547394c91c3c967b219b). No new deploy, GitHub Actions, paid API, credentials, or auto-post was performed as part of this documentation update.

## Creator Analysis Engine extension — verification snapshot (2026-12-11)

- The Creator Analysis Engine extension was merged to `main` through PR #6 on 2026-12-11 (squash merge `e84a9660c2a89b237833c7b833789ec106009bc0`). Its source/UI/tests/docs are now in `main`; the existing `gh-pages` route has not been updated or deployed as part of that merge.
- Read-back source: `app/creator-analysis-engine.js` blob `ab6e053c12767cb95583c742c0e13a6b86a4fc4e`; UI `app/creator-intelligence.html` blob `fdca42e9a28c4a4e51602daed4ae6b1f442e2229`; test source `tests/creator-analysis-engine.test.mjs` blob `5a3bf59e18349eb516c93eb35c62e7ea7d71b5aa`.
- Focused engine tests: 15/15 PASS in an isolated V8 harness that loaded the fetched engine and executed each existing test case. This is not the native Node.js `node --test` runner and is not iPhone Safari acceptance.
- Engine exports four functions (`analyze`, `parseTranscript`, `parseCaptionFile`, `reportMarkdown`) and its source contains no `fetch`, `XMLHttpRequest`, or `WebSocket` calls. The branch was merged to `main` through PR #6 on 2026-12-11 (squash merge `e84a9660c2a89b237833c7b833789ec106009bc0`). No GitHub Pages update/deploy, GitHub Actions, external API, credentials, or paid service was used.


## Creator JSON restore safety — 2026-12-12

- PR #10 was explicitly approved and squash-merged to `main` on 2026-12-11; merge commit `e8642c3ba446372b5498b81d0b53e2817cf447dd`.
- The Creator JSON restore path now snapshots the prior localStorage value, verifies the imported value by readback, rolls back on mismatch, and blocks editing/deletion if the rollback cannot be verified.
- A follow-up audit found the UI test fixture selected the first (external, empty) script tag and supplied an incomplete URL mock and incomplete recipe fixture. Corrections are isolated in draft PR #11; the fetched main app files were not changed.
- A local V8 harness executed the five Creator UI test cases against the fetched main HTML and the corrected test fixture: 5/5 passed. This is not the native Node `node --test` runner and does not establish iPhone Safari acceptance.
- Remaining acceptance: native Node runner, iPhone Files backup/restore in a disposable profile, CSV/Markdown output, Safari restart recovery, and end-to-end analysis with a user-owned sample.


## Creator restore and UI test status — 2026-12-12

- PR #10 was explicitly approved and squash-merged to `main`; merge commit `e8642c3ba446372b5498b81d0b53e2817cf447dd`. Creator JSON restore now snapshots the prior localStorage value, verifies imported data by readback, rolls back on mismatch, and blocks editing/deletion if rollback cannot be verified.
- A follow-up audit repaired the Creator UI test fixture in draft PR #11: it now selects the first non-empty inline application script, provides a URL constructor in the VM sandbox, and supplies all required recipe reference fields.
- The five Creator UI test cases passed in an isolated V8 harness against the fetched main HTML and corrected fixture. This is not native Node `node --test` and does not replace iPhone Safari acceptance.
- Remaining: native Node test runner, separate channel/recipe and analysis-history JSON backup round trips in a disposable iPhone Safari profile, CSV/Markdown export, Safari restart recovery, and real sample transcript analysis.


## 2026-12-18 JST — supplemental hostile-import rendering regression

- Added a Research UI regression test that injects hostile HTML into imported customer-insight segment and problem fields, then exercises the initiative selector renderer. The output contains escaped text and no raw executable tag.
- Native Node.js v22.16.0 full suite after the test addition: `node --test tests/*.test.mjs` — **143 PASS / 0 FAIL / 0 skipped**. The previous 142-case suite plus one new regression case. No dependency installation and no GitHub Actions.
- No application source changed. The test exercises the existing `esc()` call in `renderInitiativeOptions()`; it is regression coverage, not a claim of full browser DOM-XSS certification.
- Rechecked source inventory: Office 22, Research 28, Creator 4 `innerHTML` assignments; no `fetch`, XHR, WebSocket, EventSource or `sendBeacon` calls in the four app source files. This does not imply no network access: Office loads Tailwind/Chart.js/Lucide from CDNs and Google Fonts; Creator provides external YouTube/Google links. CSP meta and SRI attributes remain absent.
- Chromium headless retry with `--no-sandbox`, isolated profile and disabled background networking still timed out on `about:blank`; browser-runtime DOM/XSS verification remains blocked. iPhone Safari acceptance remains open for Creator import/recipe/JSON/CSV/report and Research merge/replace/nine-CSV checks.
- Current GitHub PR #32 API readback before this documentation sync: OPEN / DRAFT / UNMERGED; mergeable=false. Do not infer merge readiness. Keep main unchanged; no merge, deploy, Actions, credentials, spending, or publication.
- Release remains NO-GO pending device acceptance, browser/security/privacy and hosting-header review, and explicit owner release decision.
