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
