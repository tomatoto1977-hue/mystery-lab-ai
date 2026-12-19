# Creator Intelligence 実データ検証フィクスチャ

- 作成日：2026-12-16 JST
- 対象：`tests/fixtures/creator-real-data-sample-backup.json`
- 用途：Creator Intelligence の複合バックアップ（schema v2）を使ったインポート・保存・エクスポート往復検証。
- データ種別：公開YouTubeチャンネル/動画の実在情報を元にした検証用データ。ユーザー本人の実アカウントや非公開情報ではない。

## 収録データ

1. **ディスカバず　謎の未解決事件を追う**
   - 公開チャンネル： https://www.youtube.com/channel/UCaFFPyniI7yHrnVLiM1J_kA
   - 取得した検索表示：およそ67.8K followers、動画168本（検索結果のクロール表示。変動するスナップショット）。
   - ジャンル・説明はYouTube公開チャンネル情報を参照。
2. **未解決事件の推理室**
   - 公開チャンネル： https://www.youtube.com/channel/UCaO9-cz8py3JrIfgkyqOu4g
   - 取得した検索表示：104,110 followers（検索結果のクロール表示。変動するスナップショット）。
   - チャンネル説明にある「公表された証拠・資料、地図・年表による検証」という自己説明をメモに反映。
3. **動画編集レシピ（ディスカバずの公開動画）**
   - 動画： https://www.youtube.com/watch?v=-EUEnNHfD1g
   - タイトル： [Solved Cold Case] Why a Girl Who Should Have Died 45 Years Ago Started Tweeting
   - 公開日：2026-08-09（検索結果表示）。
   - 公開概要欄にある章タイトル/タイムコードの構成のみを記録。映像カット、字幕、音声、BGM、ズーム等は未観察として明示。

## 数値の取り扱い

Creator の現行スキーマでは `monthlyViews` が必須の整数です。今回の2チャンネルは月間再生数の根拠が見つからなかったため、`monthlyViews: 0` と `metricKind: "unknown"` を組み合わせています。**0は未取得を表すスキーマ上のセンチネルであり、実測0再生ではありません。** 月間再生数の推定値・実測値・3,000万再生到達として扱わないでください。

このため、Creator画面も `metricKind: "unknown"` の場合は数値の0を表示せず「月間再生数未取得」と表示するよう修正しました。

## 検証範囲

- 複合バックアップ schema v2 の形式
- チャンネル2件、レシピ1件、分析履歴0件のインポート
- レシピからチャンネルへのID参照保持
- JSON完全バックアップの再エクスポートと件数/参照の往復確認
- 月間再生数不明の表示が0回と誤認されないこと

## 未実施・制約

- この記録の作成時点で、Node標準テストランナーはまだ実行していません。
- iPhone Safariでの実際のダウンロード/インポート/再起動後保存は別途受入確認が必要です。
- 動画の実視聴による映像・音声・字幕編集分析は未実施です。公開概要欄からの章構成メモを実視聴観察と混同しないでください。
- YouTube検索スニペットの数値は取得時点の表示で、現在値を保証しません。

## iPhoneでの安全な検証方法

1. 通常のCreatorデータと分離するため、プレビューの `creator-intelligence.html?creator-sample=1` を開く。このモードは `mystery-lab-creator-intelligence-v1-sample` という別のlocalStorageキーを使用し、通常のCreator保存キーには書き込まない。
2. [検証用JSONをRaw表示](https://raw.githubusercontent.com/tomatoto1977-hue/mystery-lab-ai/integration/research-office-creator-20261216/tests/fixtures/creator-real-data-sample-backup.json) し、Safariの共有メニューから「ファイルに保存」する。
3. サンプルモードのCreatorで「JSON読込」を選び、Filesに保存したJSONを指定する。
4. チャンネル2件・レシピ1件が表示され、月間再生数は「未取得」と表示されることを確認する。
5. 「完全バックアップ(JSON)」で書き出し、再度JSONの件数とレシピのチャンネル紐付けを確認する。

このサンプルモードも同じブラウザオリジン内の別キーであり、別端末との同期や永続性を保証するものではない。検証終了後にサンプルキーを削除する必要はない。通常データとは別に残る。
