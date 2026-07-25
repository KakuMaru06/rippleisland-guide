# リップルアイランド攻略ノート

ゲーム「リップルアイランド」（カイルとキャルのレストラン）の攻略サイト。Astro + GitHub Pages（base: `/rippleisland-guide`）。

## 構成

- `src/content/` — コンテンツ本体（Markdown + frontmatter）。スキーマは `src/content/config.ts`
  - `ingredients/` 素材、`intermediates/` 加工素材（中間素材）、`equipment/` 置物（料理器具）、`recipes/` レシピ、`stages/` ステージ
- `src/pages/` — 一覧・詳細ページ（コレクションごとに index.astro と [slug].astro）
- 相互リンクは「参照を持つ側だけに書き、逆方向はビルド時に全件走査で逆引き」する方針
  - 器具→素材: `equipment.materials` / レシピ→器具: `recipes.equipment` / 加工素材→元素材・器具: `intermediates.sources` `intermediates.equipment`
  - 参照の比較は必ず `slug` で行う（`id` は存在しないので使わない）
- **素材参照（素材／加工素材／料理が混ざる欄）は `reference()` ではなく slug 文字列で持つ。** zod の union だと `reference()` が先勝ちして誤判定するため。表示側は必ず `src/lib/materials.ts` の `resolveMaterial(s)` / `resolveMaterialList` を通す（未定義 slug はビルドを止める）
  - 対象: `recipes.ingredients[].item` / `intermediates.sources[].item` / `stages.ingredients` / `stages.recipes` / `phases[].ingredients` `phases[].recipes`
- レシピは器具を使わず盛り付けだけで完成するものがある（`combineOnly: true`）
- 加工ルートの再帰展開は `src/lib/chain.ts` の `buildChain()`（依存の深い工程が先に並ぶ＝そのまま下ごしらえ手順）。表示は `src/components/ProcessingChain.astro`。レシピ詳細・加工素材詳細の両方で使用（循環参照は自動で無視）
- ステージの `episode` は 1〜6 のほか `"5-1"` のようなエリア分割・`sub`・`multi` を取る。`difficulty` は任意（未設定なら★を出さない）
- **連続ステージ = `phases` 配列を持つステージ**（1ページ内に全フェーズ縦積み、stickyジャンプナビ、フェーズ表）
  - マルチ専用（`episode: multi`）だけでなく、ストーリー側にも連続ステージがある（例: 登場ゲロゲール = ステージシートで同じ slug の行が3つ）
  - `isMultiStage`（URLの振り分け）と `isContinuousStage`（フェーズ表示するか）は別物。混同しないこと
  - URL も分離: ストーリー・サブは `/stages/<slug>/`、マルチは `/stages/multi/<slug>/`。判定とURL生成は `src/lib/stages.ts`（`isMultiStage` / `stageHref` / `stageIndexHref`）を必ず使う
  - 詳細ページの中身は `src/components/StageDetail.astro` を両ルートで共有（`BaseLayout` はこのコンポーネント内で描画）
  - ナビのアクティブ判定は前方一致の最長一致。URLから決められないページは `BaseLayout` の `navHref` で上書きする
- 動作確認は `npm run build`。dev サーバーはポート4321（ユーザーが起動していることが多い）

## データ更新ワークフロー（重要）

ユーザーは `data/リップルアイランド攻略データ.xlsx` に記入して「このExcelをサイトに反映して」と依頼する。読み取りルール:

- シート: 使い方 / 素材 / 加工素材 / 置物（器具） / レシピ / ステージ / マルチステージ
- **クリーム色の行** = サイト登録済みデータ。内容が変わっていたら該当 `.md` を更新
- **黄色の行** = 記入例。「（記入例）」と書かれたものは取り込まない。ユーザーが実データに書き換えている場合は取り込む
- 複数値はカンマ区切りの slug。レシピの材料は `slug:数量`（例: `tomato:2個`）
- **実際には slug 列が空欄で日本語名だけ書かれている行が多い。** 名前→slug の対応づけ（別名解決）が必要。器具名も「鍋 / フライパン / 熟成樽（＝発酵樽）」など日本語で書かれる
- 加工素材シートの「使う器具」に `振る` のように器具でない動作が入ることがある → `action` に入れる（`equipment` は空）
- レシピの「カテゴリ」列は一覧ページのグループ分けに使う。表示順は 主食・軽食 / スープ / おかず・メイン / サラダ / デザート・スイーツ / ドリンク の6種。未設定・未知の値は一覧末尾の「その他」に集約される（グループ内は難易度順ソート）
- 攻略のポイントはセル内改行で1行1ポイント → frontmatter の配列に変換
- マルチステージは1行＝1フェーズ。同じ slug の行が1ステージ。ステージ名・アイコン・難易度・説明は最初の行のみ記入されている
- **ステージシートも同じ slug の行が複数あれば1ステージ＝連続フェーズ**（難易度列はフェーズごとの難易度、ステージ全体の難易度は最大値）。説明の「その１」「※連続ステージ」はUI側でバッジ表示するので取り込み時に落とす
- Excel から消えた slug のステージファイルは削除する（slug のリネームがよくあるため）
- slug が空欄なら英小文字ケバブケースで命名する

### 反映時の注意（2026-07 の一括反映で判明）

- Excel に行が無いが他シートから参照される項目がある（例: カットチーズ・カットミート・カット食パン・ニンジンジュース・イチゴヨーグルト）。推定で補完した場合は `.md` 本文にその旨を残し、ユーザーに一覧で報告する
- Excel に行が無い既存レシピ（apple-pie / grilled-fish / tomato-soup）は消さずに残す方針

## 進め方の約束

- 指揮・レビューは上位モデル、実装作業はSonnet等の下位モデルのサブエージェントに委任する
- コミットはユーザー自身が行う（Claudeはコミットしない。依頼されたときのみ）
- コンテンツの文体・スタイルは既存ファイルに合わせる（日本語、CSS変数、ジャー型カード等）
