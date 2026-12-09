# Research Operations v1 — Evidence Ledger & Research Case

更新日：2026-12-08 JST
対象：Mystery Lab AI（Research / Marketing / Strategy）

## 目的

調査結果を単なるリンク集やAI要約で終わらせず、第三者が「どの主張を、どの資料の、どの箇所で、どこまで確認できるか」を追跡できる状態にする。市場・顧客・競合・マーケティングの意思決定に使う調査の共通基盤とする。

## 1. 調査案件（Research Case）

案件ごとに次を記録する。

- case_id：変更しない一意ID
- title：調査タイトル
- decision_to_support：この調査で支援する意思決定
- research_questions：検証可能な問い
- target_market / geography / audience：対象市場・地域・顧客
- scope_in：含める範囲
- scope_out：含めない範囲
- period：調査対象期間
- as_of：情報の基準日
- method：検索語、対象データベース、調査方法、選定条件
- owner / created_at / updated_at
- status：draft / researching / evidence_review / synthesis / approved / archived
- limitations：データ欠損、バイアス、推定の制約

## 2. Source Ledger（資料台帳）

資料単位で記録する。1資料が複数の主張を支える場合は、claim_idで紐づける。

| Field | 説明 |
|---|---|
| source_id | 安定ID（SRC-YYYYMMDD-連番） |
| case_id | 調査案件ID |
| publisher / author | 発行主体・著者 |
| title | 資料タイトル |
| source_type | official / primary_research / dataset / filing / academic / news / industry / company / interview / other |
| source_tier | primary / secondary / discovery / unknown |
| published_at | 公開日。確認できなければunknown |
| updated_at | 更新日 |
| accessed_at | 取得日時（JST） |
| url | 原資料URL |
| locator | ページ、表、節、段落、タイムスタンプ等 |
| excerpt_or_data | 該当箇所の短い引用または取得値 |
| methodology | サンプル、母集団、定義、収集方法、条件 |
| supports_scope | 何を確認できる資料か |
| limitations | 何を確認できないか、偏り、制約 |
| independence_group | 同一原資料・転載・共同調査を識別するグループ |
| verification_status | unreviewed / metadata_checked / content_checked / corroborated / challenged / inaccessible |
| rights_notes | 利用条件・引用上の注意 |
| captured_by | 記録者 |
| supersedes_source_id | 置き換え元。該当なしは空欄 |

## 3. Claim Ledger（主張台帳）

結論を最小単位の検証可能な主張に分割する。1文に複数の事実が含まれる場合は複数Claimに分ける。

| Field | 説明 |
|---|---|
| claim_id | 安定ID（CLM-連番） |
| case_id | 調査案件ID |
| claim_text | 検証する主張 |
| claim_type | fact / estimate / hypothesis / interpretation / recommendation |
| metric_definition | 指標名、単位、分母、対象期間、集計定義 |
| evidence_for | 支持するsource_id |
| evidence_against | 反証するsource_id |
| evidence_qualifying | 範囲・条件を限定するsource_id |
| evidence_context | 背景情報のみのsource_id |
| missing_evidence | 不足している証拠 |
| confidence | high / medium / low / unassessed（数値の見せかけ精度を避ける） |
| conclusion | supported / partially_supported / contradicted / unresolved |
| reviewer / reviewed_at | 確認者・確認日時 |
| review_trigger | 再確認する条件 |

## 4. 証拠の扱い

- Primary：主張の対象に直接関係する原資料。例：公的統計、法令原文、企業の公式発表、原著調査、一次データ。
- Secondary：原資料を分析・比較・要約した資料。独立した文脈や批判的視点を得るために使う。
- Discovery：検索結果、SNS投稿、集約サイト、AI回答など。手掛かりとして扱い、原資料を確認するまで結論の根拠にしない。
- Unknown：出所や方法を確認できない資料。

Primaryであることは正しさの保証ではない。発行主体の利害、方法、対象範囲、定義、公開日、更新日、反対証拠を確認する。複数サイトに同じ発表が転載されている場合、独立した複数根拠として数えない。

## 5. 調査ワークフロー

1. Decision framing：支援する意思決定と問いを明確化。
2. Search plan：検索語、資料群、対象期間、除外条件を記録。
3. Source capture：原資料URL、日付、取得日、該当箇所を資料台帳へ登録。
4. Claim decomposition：重要な結論を小さな主張に分割。
5. Evidence mapping：支持・反証・限定・背景・不足を区別して紐づけ。
6. Verification：重要な主張は原資料へ戻り、数値・定義・対象期間を確認。
7. Counter-search：結論に反する資料や別の説明を意図的に探す。
8. Synthesis：確認事実、推定、仮説、解釈、提案を分離して報告。
9. Review & update：レビュー日、未解決点、更新トリガーを残す。

## 6. 市場・競合調査の追加項目

- market_definition：市場の定義と含む/除く範囲
- segment：顧客・用途・価格帯などの区分
- geography / period：地域・対象期間
- market_size_value / currency / unit：市場規模値と単位
- market_size_method：トップダウン/ボトムアップ/代理指標
- competitor_entity：競合名と比較対象の製品/サービス
- offer / price / channel / target_segment：比較項目
- observed_at：観測日
- source_ids：各項目の根拠
- unknowns：公開情報で確認できない項目

市場規模、成長率、シェア、価格は定義・期間・通貨・単位を揃えずに単純比較しない。企業の自己申告と第三者推計を区別する。

## 7. 出力レポート標準

1. Executive Summary（意思決定への答え）
2. Research Question & Scope
3. Method & Search Log
4. Verified Findings（claim_id・source_id付き）
5. Market / Audience / Competitor Analysis
6. Contradictions & Alternative Explanations
7. Implications（事実から導く解釈）
8. Recommendations（仮説・前提・KPI・期限・必要資源・リスク）
9. Unknowns & Limitations
10. Source Ledger / Claim Ledger

## 8. 完了ゲート

- 重要な主張にsource_idとlocatorがある。
- 資料の公開日と取得日が区別されている。
- AI要約や検索スニペットだけを根拠にしていない。
- 指標の定義・単位・対象期間が明確。
- 同一原資料の転載を独立根拠として数えていない。
- 反証・矛盾・不足情報を隠していない。
- 事実と推定/仮説/提案が明確に分かれている。
- レポートを読んだ別の人が主要な根拠を再確認できる。

## 9. 最小CSVヘッダー

Source Ledger：
`source_id,case_id,publisher,author,title,source_type,source_tier,published_at,updated_at,accessed_at,url,locator,excerpt_or_data,methodology,supports_scope,limitations,independence_group,verification_status,rights_notes,captured_by,supersedes_source_id`

Claim Ledger：
`claim_id,case_id,claim_text,claim_type,metric_definition,evidence_for,evidence_against,evidence_qualifying,evidence_context,missing_evidence,confidence,conclusion,reviewer,reviewed_at,review_trigger`

## 10. 根拠となる参考資料

- NCSC, Public content provenance for organisations：出所の追跡可能性、検証容易性、持続可能性を考慮する考え方。
- University of Siegen, Guidelines for Writing Academic Papers：一次資料と二次資料の区別、可能な限り原資料を確認する考え方。
- Evidence-ledger型のclaim/source設計：主張と資料の関係を個別に記録し、支持・反証・限定を分ける。
- 本書はMystery Lab AIの運用設計であり、上記資料の逐語的な規格転記ではない。
