# Mystery Lab AI

iPhone優先・無料運用を基本方針とする、調査から動画制作・品質確認までを支援するAI動画工場プロジェクトです。

## 登録済みファイル

- `app/Mystery_Lab_AI_safe-demo_v1.1.html` — 安全デモ版。制作データの端末内チェックポイント保存・復元・JSONバックアップを含む開発版はDraft PR #1を参照
- `app/video-studio.html` — ブラウザ内で縦型動画を組み立てるVideo Studio v1
- `docs/audit-and-implementation-plan.md` — 初回監査と実装計画
- `docs/checkpoint-resume-v1.md` — 保存・復元機能の仕様
- `docs/video-studio-v1.md` — Video Studio v1の仕様・制限・検証

## Video Studio v1

画像・字幕・背景色・シーン秒数を指定し、Canvas + MediaRecorderでMP4（対応時）またはWebMを書き出します。プロジェクトJSONの保存/読込も可能です。外部APIへの送信はありません。

**現時点の制限：** 無音動画のみ。ナレーション、BGM、効果音、トランジション、クラウド保存、実機テストは未完了です。MediaRecorderの対応形式はブラウザに依存し、iPhone Safariの実際のエンコード/保存動作は未確認です。

## 安全・運用方針

- APIキー、トークン、パスワード、個人情報をPublicリポジトリに登録しない
- ブラウザのlocalStorageへAPIキーを保存しない
- 課金、有料プラン、認証情報利用、自動投稿、デプロイ、GitHub Actions、マージは明示承認なしに実行しない
- 公開前の最終確認は人間が行う
- 無料枠で24時間365日の無停止稼働を保証しない。停止後の再開可能性を優先する
