# Research Intelligence UI v0.1

記録日：2026-12-08 JST  
対象：Mystery Lab AI / iPhone Safari優先 / 無料・外部API不要

## 目的

Research Operations v1で定義したResearch Case、Source Ledger、Claim Ledgerを、iPhoneから入力・編集・再利用できる最小実用画面として提供する。動画生成機能は含めない。

## 実装

- `app/research-intelligence.html` の単一HTMLアプリ。
- 案件：タイトル、意思決定、調査質問、対象市場/地域/顧客、調査範囲、期間、方法、状態、制約。
- 出典：案件ID、発行主体、タイトル、資料種別、一次/二次/発見用区分、URL、公開日等、locator、短い引用/データ、方法、確認範囲、制約、検証状態。
- 主張：案件ID、検証可能な主張、種類、指標定義、支持/反証/限定/背景資料ID、不足証拠、確度、結論、再確認トリガー。
- 出典IDは `SRC-YYYYMMDD-連番`、主張IDは `CLM-連番` で自動採番。
- 主張の支持/反証/限定/背景出典は複数選択UIで紐付け。選択肢は同一案件の出典に限定し、保存時に存在確認・案件一致を検証。
- 参照中の出典は削除をブロックし、参照整合性を保つ。
- 案件別Markdownレポート生成・保存。
- JSON全件バックアップ/復元、3種類のCSV出力。
- 既存データとの重複編集はIDを維持。案件削除時は関連資料/主張が残る場合にブロックする。

## 保存と安全

- IndexedDBを優先し、利用できない場合はlocalStorageへフォールバック。
- 保存範囲は同一ブラウザ/端末内。サーバー保存、クラウド同期、端末間共有は行わない。
- ブラウザデータ消去、プライベートブラウズ、容量制限、OSによるストレージ整理等でデータを失う可能性があるため、JSONバックアップを推奨。
- JSON復元は現在の全データを置き換える。復元前のバックアップを推奨。
- APIキー、認証情報、秘密情報は入力しない。
- データの真偽、法務判断、調査品質、公開承認は自動保証しない。

## 追加実装・簡易検証（2026-12-08）

- 主張台帳に出典リンク監査を追加。参照切れ/別案件参照、未検証の出典リンク、出典未登録の主張を一覧化。監査は台帳の整合性確認であり、証拠の正しさや十分性を保証しない。
- 監査関数のテストデータで、参照切れ1件・未検証1件・根拠未登録0件の分類を確認。

- 出典ID `SRC-YYYYMMDD-連番`、主張ID `CLM-連番` の自動採番を追加。
- 主張の支持/反証/限定/背景出典を複数選択UIに変更。同一案件の出典のみを選択候補に表示。
- 保存時に出典IDの存在と案件一致を検証。参照中の出典削除はブロック。
- JavaScript構文検査：PASS（GitHubから取得したHTML内scriptをV8コンパイル）。ID採番ヘルパー簡易テスト：SRC-20261208-0003, CLM-000005 を確認。
- ブラウザDOM操作・IndexedDB実保存・iPhone Safari実機テストは未実施。

## 未検証

- iPhone Safari実機での入力、保存、復元、ファイル共有/ダウンロード。
- 長文・大量レコードでの性能、ストレージ上限。
- ブラウザ再起動後の保持、プライベートブラウズ時の挙動。
- CSVのExcel/Numbersでの文字コード・列互換性。
- 実案件データでの運用テスト。

## 次の改善

1. iPhone実機テストと不具合修正。
2. 出典IDと主張IDの自動採番を読みやすい形式へ統一。
3. 台帳間リンクのID選択UI・基本的な参照整合性検査は実装済み。残りは参照一覧の詳細表示、重複/矛盾の監査レポート。
4. 競合比較・顧客インサイト・KPI・戦略企画・外部制作ブリーフへ展開。
5. ローカル保存からユーザー承認済みの安全な同期方式を検討（費用/認証/公開範囲の確認が前提）。

## 参考

- WebKit, Updates to Storage Policy (2023-08-10): https://webkit.org/blog/14403/updates-to-storage-policy/
- web.dev, Storage for the web: https://web.dev/articles/storage-for-the-web
- Apple Developer, Importing data exported from Safari: https://developer.apple.com/documentation/safariservices/importing-data-exported-from-safari

参考資料はブラウザ保存が無制限・永続保証ではない点を踏まえた設計判断の背景。iPhone実機検証の代替ではない。


## 市場・競合観測の追加（2026-12-08）

- Research Case単位で競合企業/商品、顧客セグメント、地域、価格・数値、通貨/単位、期間/条件、販売/集客チャネル、観測日、同一案件の出典ID、メモを登録・編集・削除できる。
- 競合観測の出典IDは既存Source Ledgerから複数選択し、保存時に存在と案件一致を検証。参照中の出典削除をブロックする。
- 比較可能性チェックは地域、顧客セグメント、通貨/単位、期間/条件の入力一致と未記録を警告する簡易点検。数値の自動順位付け・市場事実の認定は行わない。指標定義、調査方法、対象範囲の同等性は人間が確認する。
- CSV一括出力に `market-observations.csv` を追加。案件別Markdownレポートにも競合観測を含める。
- 旧JSONバックアップは `market_observations` がなくても読めるよう初期値を補う。
- 検証：埋め込みJavaScriptをV8でコンパイルし構文PASS。主要UI/保存/CSV/レポート/旧データ移行/同一案件出典検証の実装存在を確認。
- 未検証：iPhone Safari実機操作、DOMイベント、IndexedDB実保存/再起動後復元、NumbersでのCSV表示、実案件での比較品質。
- GitHub Actions、デプロイ、課金、外部API、自動投稿、マージは未実施。PR #1はDraftのまま。


## 顧客インサイト記録の追加（2026-12-08）

- Research Case単位で顧客セグメント、記録種別（観察事実/顧客の発言/分析仮説）、悩み・課題、発生状況、望む結果、不安/購入障壁、代替手段、短い発言抜粋、観測日、確度、限界/反対意見を記録できる。
- 根拠出典は既存Source Ledgerから複数選択し、保存時に存在と案件一致を検証。顧客インサイトから参照中の出典削除をブロックする。
- セグメント別集約は登録レコード数のみを表示する。市場全体の比率、母集団代表性、顧客の多数意見を示すものではない。
- 案件別Markdownレポートに顧客インサイトを含め、CSV出力に `customer-insights.csv` を追加。
- 旧JSONデータに `customer_insights` がない場合は空配列で初期化する。
- 個人情報や不要な長文引用を登録しない。観察事実・顧客発言・分析仮説を分離し、確度は入力者の評価として扱う。
- 検証：GitHubから再取得し、埋め込みJavaScriptのV8構文検査PASS。タブ/フォーム/保存処理/同一案件出典検証/出典削除保護/CSV/レポート/旧データ移行の主要実装を確認。
- 未検証：iPhone Safari実機操作、DOMイベント、IndexedDB実保存/再起動後復元、CSVのNumbers表示、実顧客データでの妥当性。


## 顧客課題パターン候補の集約（2026-12-08）

- Strategy & Experimentsタブに顧客課題パターン候補の一覧を追加。
- 同一Research Case・同一セグメント内で、課題文をUnicode NFKC正規化し、英字大小文字と空白/句読点等を除去した文字列の完全一致で集約する。意味的な同義語判定は行わず、元の課題文は各記録に保持。
- 2件以上は「反復パターン候補」と表示するが、記録の独立性・代表性・母集団割合を意味しない。1件は単独記録。
- 集約カードに記録種別、根拠出典ID、観測日、望む結果、障壁/反証、代替手段を表示し、元記録と限界メモを展開確認できる。
- 表示はStrategyタブの案件フィルターに連動。データを自動生成・変更せず、端末内の既存インサイトを読み取り表示する。
- 検証：埋め込みJavaScript V8構文PASS、HTML終端PASS。合成fixtureで同一案件・同一セグメント・正規化一致のみが2件グループとなり、別セグメント/別案件は分離されることを確認。
- 未検証：iPhone Safari実機表示、長文/大量レコード時の操作性、実顧客データでの分類妥当性。


## セグメント別ニーズ・差別化材料ビュー（2026-12-08）

- Strategy & Experimentsタブに、顧客インサイトと競合観測を同一Research Case・同一セグメントで照合する読み取り専用ビューを追加。
- セグメントごとに課題、発生状況、望む結果、障壁、代替手段、根拠種別（観察事実/顧客発言/分析仮説）の記録件数、出典ID、同一セグメントの競合観測を表示。
- 代替手段の記録に不満語が含まれる場合、競合提供範囲との照合を「差別化の調査候補」として示す。優位性や未充足市場を自動認定しない。該当しない場合は判定不能と明記。
- セグメント名の正規化一致のみで照合し、別名・同義語の推定結合は行わない。データの自動変更なし。
- 検証：埋め込みJavaScript V8構文PASS、同一案件/セグメント照合コード、出典ID表示、根拠種別内訳、差別化の留保表示を静的確認。
- 未検証：iPhone Safari実機表示、実データの妥当性、競合比較条件の実証確認。


## 施策の優先順位評価（2026-12-08）

- Strategy & Experimentsカードに顧客価値、根拠の強さ、実行可能性、戦略適合度、リスクの5段階評価を追加。
- スコアは顧客価値30%、根拠25%、実行可能性20%、戦略適合度15%、リスク減点10%で0〜100に換算。いずれか未評価ならスコアを表示しない。
- 必要工数/費用は別フィールドのまま保持し、スコアだけで優先実行を決定しない。前提・見積もり・人間判断が必要。
- 旧JSONに評価フィールドがなくても空欄として扱い、既存データを壊さない。
- 検証：GitHub最新ブランチから取得した埋め込みJavaScriptをV8コンパイルし構文PASS。UIフィールド、重み付け関数、未評価時の非表示、カード保存/編集への接続を確認。
- 未検証：iPhone Safari実機表示/操作、実データでの優先順位妥当性。


## KPI実測結果の履歴（2026-12-08）

- Strategy & Experimentsに施策/実験ごとのKPI実測履歴フォームと一覧を追加。
- 記録項目：対象施策ID・案件ID、実測値、単位/指標定義、測定開始/終了日、根拠出典ID、結果判断（未評価/成功条件達成/未達/一部達成/判定不能）、測定条件・補足・限界。
- 対象施策を選ぶと同一Research CaseのSource Ledgerだけを根拠候補に表示し、保存時にも案件一致を再検証。開始日より前の終了日は拒否。
- 実測値は文字列で保持し、単位/分母定義を記録する。異なる定義の値を自動集計・比較しない。成功/未達の判断は入力者が選択し、自動判定しない。
- KPI実測結果はカード一覧・案件別Markdownレポート・`kpi-actual-results.csv` に出力。JSONバックアップにも含む。
- 参照整合性：実測結果がある施策カードと案件の削除をブロック。実測結果から参照中の出典削除もブロック。実測結果の削除は明示確認を行う。
- 旧JSONに `kpi_results` がない場合は空配列へ移行。既存データを消さない。
- 検証：GitHubから再取得した埋め込みJavaScriptのV8構文PASS。フォーム、同一案件出典検証、期間検証、CSV/Markdown/JSON連携、削除保護のコード経路を静的確認。
- 未検証：iPhone Safari実機のDOM操作、IndexedDBの実保存/再起動後復元、NumbersでのCSV表示、実データの分析妥当性。


## Production Handoff & Performance Learning v0.7 — 2026-12-08

- 新しい「制作引き渡し・学習」タブを追加。動画編集/生成は行わず、外部制作担当向けのブリーフを案件に紐づくStrategyカードから作成・編集・削除できる。
- ブリーフ項目：タイトル、形式/尺/比率、冒頭フック、構成/台本要点、シーン/差し込み絵、素材/権利確認、ナレーション、字幕、CTA、タイトル/説明文/タグ、QA、引き渡し状態。
- 各ブリーフをMarkdownファイルとして個別出力。引き渡し済みは手動記録であり、外部送信や公開はしない。
- Performance & Learning：KPI実測結果に紐づけて観測事実、解釈/仮説、別の説明/反証、次の実験、判断、再評価日を保存・編集・削除。
- 学習記録は事実と解釈を別フィールドに保持し、自動で成功要因を断定しない。KPI実測結果を削除する前に参照中の学習記録を確認するよう保護。
- 案件/施策の削除保護を拡張。CSV一括出力に `production-handoffs.csv` と `learning-records.csv` を追加。案件別Markdownにも引き渡しと学習履歴を追加。JSONバックアップに両配列を含み、旧JSONでは空配列へ移行。
- 検証：埋め込みJavaScriptのV8構文PASS。フォーム/入力ID、イベントハンドラ、ローカル保存データ配列、Markdown/CSV出力、旧JSONフォールバック移行、参照保護を静的確認。
- 未検証：iPhone Safari実機の表示/操作、IndexedDBの実保存・再起動後復元、ファイルダウンロード挙動、実案件のKPI分析妥当性。


## 受け入れ前コード監査・修正（2026-12-08）

- 画面遷移を再点検し、「制作引き渡し・学習」タブのナビゲーション配列への登録漏れを発見。タブを選択しても画面が表示されない不具合を修正。
- IndexedDB保存処理でトランザクションがabortした場合のフォールバック処理を追加。localStorageへの退避とPromise完了を行う。
- 最新アプリコミット：`e4e1c2691b23b109259c24f49465f76f309fe871`。
- 再取得検証：V8構文PASS。HTML ID 179件に重複なし。JSから参照する静的DOM ID欠落なし。8個のナビゲーション値と8個のセクションが一致。Handoffタブ登録、IndexedDB abort fallback、Markdown/CSV/案件別レポート、旧JSON移行、KPI削除時の参照保護を静的確認。
- 優先度計算fixture：5項目すべて3で60、価値/根拠/実行可能性/適合度5・リスク1で100、未評価項目ありはnull。
- ネットワークAPI呼び出し（fetch/XMLHttpRequest/WebSocket）はアプリの埋め込みJSに存在しないことを静的確認。
- 未検証：iPhone Safariの実画面・タップ操作、IndexedDB実書込み/abort・再起動後復元、ファイル保存/共有UI、実データを用いた業務受け入れ。構文・静的検査を実機E2Eと同等とは扱わない。


## Experiment Design Fields v0.8 — 2026-12-09

- Strategy cards now include structured fields for experiment-specific planning: falsifiable question, changed element / independent variable, comparison or control condition, and target sample / period / exclusion rules.
- Fields are optional so incomplete ideas can remain drafts. The UI explicitly warns that the app does not infer causality or statistical significance.
- New fields persist on the existing `strategy_items` records, populate when editing an existing card, appear in the strategy-card list, and are included in `strategy-items.csv` and the existing JSON backup. No new schema version or migration is required; older records display these fields as unset.
- Implementation commits: `f820c235d58de21bf38475ce27deac14e154b023` (form, persistence, edit mapping, list display), `94390262f168cd1de0e3923c7dc0c9fbba82abca` (CSV export).
- Static read-back confirmed all four fields are present in the form, save mapping, edit mapping, card list, and CSV columns; HTML IDs remain unique. iPhone Safari runtime behavior and actual CSV opening remain unverified.


## Non-destructive Storage Diagnostics v0.9 — 2026-12-09

- Added a user-triggered 「保存機能セルフテスト」 panel to the Research Intelligence toolbar for iPhone Safari acceptance checks.
- Checks: legacy schema-v1 JSON compatibility using a synthetic fixture; current collection-array shape; temporary IndexedDB put/get/delete round-trip when the app's database is initialized; temporary localStorage set/get/remove round-trip.
- The IndexedDB probe uses a unique temporary key in the existing object store and deletes it in the same transaction. It does not read, overwrite, or delete the real `main` workspace record. The localStorage probe similarly uses and removes a unique temporary key.
- Added `normalizeCollections` so older schema-v1 backups missing later optional arrays are consistently normalized during IndexedDB load, localStorage load, and JSON import. Existing required arrays and schema version remain unchanged.
- The diagnostic panel reports PASS / FAIL / SKIP and explicitly states that it does not prove backup integrity, cross-device sync, or restore after a full browser restart. It is not a replacement for exporting a JSON backup.
- GitHub app commit: `409d91d5352e521ada32a1f0c3eba589d53ae1fd`. App blob SHA after read-back: `06439b5ccf06ef7586b922137f6279137ea2ccdb`.
- Static verification: embedded JavaScript V8 syntax PASS; 205 HTML IDs with no duplicates; no missing static DOM references; diagnostic test uses temporary storage keys and does not write to the `main` data key. These are code-level checks, not iPhone runtime test results.
- Not yet verified: run the diagnostic on an actual iPhone Safari session, observe real IndexedDB/localStorage outcomes, export/import an actual backup, and confirm restoration after closing/reopening Safari. No deploy, merge, GitHub Actions run, paid API, or external data transfer.
