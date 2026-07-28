# リップルアイランド攻略ノート

ゲーム「リップルアイランド」（カイルとキャルのレストラン）の攻略サイト。Astro + GitHub Pages（base: `/rippleisland-guide`）。

## 構成

- `src/content/` — コンテンツ本体（Markdown + frontmatter）。スキーマは `src/content/config.ts`
  - `ingredients/` 素材、`intermediates/` 加工食材（中間素材）、`equipment/` 置物（料理器具）、`recipes/` レシピ、`stages/` ステージ
- `src/pages/` — 一覧・詳細ページ（コレクションごとに index.astro と [slug].astro）
- 相互リンクは「参照を持つ側だけに書き、逆方向はビルド時に全件走査で逆引き」する方針
  - 器具→素材: `equipment.materials` / レシピ→器具: `recipes.equipment` / 加工食材→元素材・器具: `intermediates.sources` `intermediates.equipment`
  - 参照の比較は必ず `slug` で行う（`id` は存在しないので使わない）
- **素材参照（素材／加工食材／料理が混ざる欄）は `reference()` ではなく slug 文字列で持つ。** zod の union だと `reference()` が先勝ちして誤判定するため。表示側は必ず `src/lib/materials.ts` の `resolveMaterial(s)` / `resolveMaterialList` を通す（未定義 slug はビルドを止める）
  - 対象: `recipes.ingredients[].item` / `intermediates.sources[].item` / `stages.ingredients` / `stages.recipes` / `phases[].ingredients` `phases[].recipes`
- レシピは器具を使わず盛り付けだけで完成するものがある（`combineOnly: true`）
- 加工ルートの再帰展開は `src/lib/chain.ts` の `buildChain()`（依存の深い工程が先に並ぶ＝そのまま下ごしらえ手順）。表示は `src/components/ProcessingChain.astro`。レシピ詳細・加工食材詳細の両方で使用（循環参照は自動で無視）
- ステージの `episode` は 1〜6 のほか `"5-1"` のようなエリア分割・`sub`・`multi` を取る。`difficulty` は任意（未設定なら★を出さない）
- **連続ステージ = `phases` 配列を持つステージ**（1ページ内に全フェーズ縦積み、stickyジャンプナビ、フェーズ表）
  - マルチ専用（`episode: multi`）だけでなく、ストーリー側にも連続ステージがある（例: 登場ゲロゲール = ステージシートで同じ slug の行が3つ）
  - `isMultiStage`（URLの振り分け）と `isContinuousStage`（フェーズ表示するか）は別物。混同しないこと
  - URL も分離: ストーリー・サブは `/stages/<slug>/`、マルチは `/stages/multi/<slug>/`。判定とURL生成は `src/lib/stages.ts`（`isMultiStage` / `stageHref` / `stageIndexHref`）を必ず使う
  - 詳細ページの中身は `src/components/StageDetail.astro` を両ルートで共有（`BaseLayout` はこのコンポーネント内で描画）
  - ナビのアクティブ判定は前方一致の最長一致。URLから決められないページは `BaseLayout` の `navHref` で上書きする
- **一覧の並び順・グループ分けは `src/lib/order.ts` が唯一の定義。各ページに sort / filter を書かない**（詳細ページの「前へ／次へ」が一覧と食い違うため）。一覧は `xxxGroups()` を、詳細は `siblings(flatten(await xxxGroups()), slug)` を使う
  - 詳細ページの上は `src/components/Breadcrumb.astro`（`← 一覧に戻る` の置き換え）、下は `src/components/PrevNext.astro`
  - ステージはマルチとストーリーで一覧が別なので前後を混ぜない（`StageDetail` が `isMultiStage` で切り替える）
- 一覧ページの絞り込みは `src/components/FilterBar.astro`（クライアントサイド／ビルド不要）
  - カード側が `data-filter-item` `data-filter-text`（名前・カテゴリ・slug を連結）を出力する。ページ側は何も渡さなくてよい
  - グループ分けした一覧は 見出し＋grid を `<section data-filter-group>` で包む → 中身が全部消えたら見出しごと隠れる。件数バッジは `<span class="group-count" data-filter-count>`
  - 検索は NFKC 正規化＋カタカナ→ひらがな変換で比較するので「トマト／とまと／tomato(slug)」のどれでも当たる
  - ファセットは単一選択。1件しかない区分はチップにしない（検索と変わらないため）
  - 絞り込み状態は `?q=` `?f=` に `replaceState` で同期していて、そのURLで開くと復元される
- **アクセシビリティの規約**（詳細と実測は `plans/003-accessibility-audit-fixes.md`）
  - `BaseLayout` の `.skip-link` → `<main id="main" tabindex="-1">` は対で必要。`main` を触るときに id / tabindex を落とさない
  - アンカーとフォーカス移動が sticky 看板の下に隠れないよう `html` に `scroll-padding-top: calc(var(--header-h) + var(--space-2))`。要素ごとの `scroll-margin-top` は原則不要
  - **★ や ● のような記号は `role="img"` + `aria-label` で。** role の無い `<span>` への `aria-label` は仕様上は無効（Chrome は拾うがATによる）。文字で難易度を併記している場所（レシピ詳細）は逆に粒を `aria-hidden` にする
  - 入力欄・ボタンの**枠は `--paper-line` を使わない**（白の上で 1.4:1、1.4.11 の 3:1 未達）。操作できる部品の境界は `--pantry`(4.5:1)。カードの枠は装飾なので `--paper-line` のままでよい
  - 単一文字のキーショートカットは付けない（WCAG 2.1.4）。検索欄へのジャンプは `Ctrl/⌘ + /`
  - **絵文字は読み上げから外す。** 名前と並べるインラインの絵文字は `src/components/Icon.astro`（`<Icon icon={x.icon} /> {x.name}`）、専用クラスを持つ大きいアイコン（`jar-icon` `tool-icon` `scrap-icon` `detail-icon` など）は既存 span に `aria-hidden="true"` を足す。**クラス付き span を `<Icon>` に置き換えないこと**（親の scoped style は子コンポーネントに効かずサイズ指定が飛ぶ）
    - `.chip` `.role-tag` `.group-title` は `flex` + `gap` なので、アイコンを別要素にするとすきまが空白グリフ(3.6px)から gap の値に変わる。`.group-title`(gap 12px) では `<span>` でアイコンと文字を1つにまとめて詰まりを保つ
    - 記号だけのラベル（`●○○` など）は `FilterBar` の `srLabel` で読み上げ名を別に渡す
- **sticky なヘッダーの高さは CSS 変数 `--header-h`**（`Nav.astro` が ResizeObserver で実測値を入れる）。sticky な絞り込みバー・フェーズナビの `top` と、アンカーの `scroll-margin-top` は必ずこれを基準に計算する
  - スクロール時は `<header>` に `is-condensed`、`<html>` に `is-scrolled` が付く（看板をたたむ／狭い画面でチップ行を隠す）
  - 1039px 以下ではリンク列が横スクロール（内容669px / 画面375px）。**スクロールできる向きだけ端をマスクでぼかし**、開いた時点で現在地のリンクを中央に寄せ、セッション初回だけ軽く振って動くことを見せる。スナップは付けない（先頭のスナップ位置が padding 分ずれて左端のフェードが消えなくなる）
  - **たたむ／開くのしきい値は往復で別（80px / 12px のヒステリシス）。1本にすると境界で止まったとき伸び縮みが止まらなくなる。** 差は看板が縮む量（狭い画面で約50px）より大きく保つこと。`overflow-anchor: none` と、アニメーション中に `--header-h` を書かない仕組みもこの発振対策なので外さない
- 700px 以下は一等地を詰める設定が入っている（`.page-main` の padding / eyebrow 非表示 / 絞り込みバーと グループ見出しの余白）。**`.group-title` の上書きは `global.css` の定義より後に書くこと**（詳細度が同じなので前に置くと base が勝つ）
- 一覧ページの見出しは `src/components/PageHeader.astro`（eyebrow＋h1＋リード文の帯）。新しい一覧を足すときもこれを使う。`accent` はコレクションごとの色（食材=leaf / 加工食材=herb / 置物=pantry / レシピ=coral / ステージ=sea / マルチ=butter）
  - `h1` のパターンは3つだけ: 一覧＝この帯、詳細＝`.detail-head h1`、それ以外＝`global.css` の既定値。ページ個別に `h1` のサイズを書かない
  - トップページは6コレクションのタイル（件数つき）＝サイトマップ兼用。コレクションを増やしたらここにも足す
- **昼夜（ダークモード）は `global.css` の `:root` で `light-dark(昼, 夜)` を使う。1トークン＝2行1組**（1行目は古いブラウザ用の保険で昼の値、2行目が `light-dark()`）。コンポーネント側には色を書かない
  - 切り替えは `color-scheme` が本体。既定は `light dark`（OS追従）で、`ThemeToggle.astro` のボタンが `<html data-theme="light|dark">` を立てると `:root[data-theme=…]` が `color-scheme` を固定し、`light-dark()` が全部それに従う＝**トークンの定義を二重に持たない**
  - 3状態（OS追従 → ライト → ダーク）。設定は localStorage。**`BaseLayout` の head 内 `is:inline` スクリプトが描画前に属性を立てる**（外すと保存した設定で開いたとき一瞬ライトが見える）。ボタンのアイコンと読み上げ文も JS ではなく CSS（`display:none` で1つだけ出す）で切り替えているのは同じ理由
  - **板（看板）の上の文字に `--cream` を使わない。** 夜は `--cream` が地の焦げ茶になりサイト名が消える。板の上は必ず `--wood-text` / `--wood-text-soft`
  - `--butter` の塗りの上に乗る `--butter-darkest` は夜でも暗いままにする
- OG メタは `BaseLayout` にまとめてある。画像は共通1枚で、**`public/og.png` があればそれ、無ければ `og.svg`**（ビルド時に `existsSync` で判定）。URL は `astro.config.mjs` の `site` 基準の絶対URL
- **見た目の値は `src/styles/global.css` の `:root` のトークンを使う。`.astro` に直値を書かない**
  - タイポ `--text-2xs/xs/sm/md/base/lg/xl` ＋ `--display-sm/md/lg`、余白 `--space-1..12`（4の倍数）、角丸 `--radius-xs/sm/md/lg/xl/pill`
  - 例外は絵文字アイコンの `font-size`（文字組みでなく図版サイズなので直値のまま）
  - `.lead` `.back` `.detail-head` `.box` `.chip` `.group-title` `.role-tag` `.stars` `.level` `.jar` `.tape` は `global.css` の共通実装。
    各ページで再定義せず、違う値が要るときだけ scoped style で差分を上書きする（Astro の scoped は属性セレクタ分だけ強いので必ず勝つ）
  - **カードのメタファーはコレクションごとに違う**（素材・加工食材＝瓶 `.jar` / 置物＝作業台 `.worktop` / レシピ＝伝票 `.ticket` / ステージ＝地図の切れ端 `.map-scrap`）。色分けより強い識別なので新しい一覧を足すときも踏襲する
    - 複数箇所で使うのは `.jar` と `.tape` の2つだけで、**差分はローカル変数で使う側が渡す**（`--header-h` と同じ方式）。`.jar` は蓋の色 `--lid-color`（既定 `--lid`＝素材の茶。加工食材は `--lid-herb` を1行）、`.tape` はサイズと角度 `--tape-w` / `--tape-h` / `--tape-rot`
    - `.worktop` `.ticket` `.map-scrap` は1コレクション専用なのでコンポーネントの scoped style に置いたままでよい。2つ目の使い手が出たら `global.css` に上げる
  - **淡色の上に小さい文字を置くときは役割色ではなく ink シェード**（`--coral-ink` `--leaf-ink` `--sea-ink` `--pantry-ink` `--butter-ink`）を使う。役割色そのままだと WCAG AA に届かない。色のアイデンティティは背景とドットが担う
  - 難易度はレシピ3段階＝`.level` の ●○（コーラル）、ステージ5段階＝`.stars` の ★☆（バター）。尺度が違うので粒を混ぜない
  - ナビは サイト名＋リンク7つ＋テーマボタン で container の内寸 1000px に対し実測 980px。**リンク・padding・gap のどれを増やしても看板が2段になって高さが倍になる**
  - 1039px 以下の `.signboard-inner` は flex ではなく **grid**（1段目＝サイト名＋テーマボタン／2段目＝リンク列、たたむと1行）。1列目の `minmax(0, 1fr)` は必須で、これが無いと子が画面幅を超えて 320px で横スクロールが出る
- 動作確認は `npm run build`。dev サーバーはポート4321（ユーザーが起動していることが多い）
  - ブラウザペインは環境によって描画されずスクリーンショットが撮れないが、`javascript_tool` の `getComputedStyle` / `getBoundingClientRect` は使える。`is-condensed` / `is-scrolled` を手で付ければスクロール後の状態も測れる

## データ更新ワークフロー（重要）

ユーザーは `data/リップルアイランド攻略データ.xlsx` に記入して「このExcelをサイトに反映して」と依頼する。読み取りルール:

- シート: 使い方 / 素材 / 加工食材 / 置物（器具） / レシピ / ステージ / マルチステージ
- **クリーム色の行** = サイト登録済みデータ。内容が変わっていたら該当 `.md` を更新
- **黄色の行** = 記入例。「（記入例）」と書かれたものは取り込まない。ユーザーが実データに書き換えている場合は取り込む
- 複数値はカンマ区切りの slug。レシピの材料は `slug:数量`（例: `tomato:2個`）
- **実際には slug 列が空欄で日本語名だけ書かれている行が多い。** 名前→slug の対応づけ（別名解決）が必要。器具名も「鍋 / フライパン / 熟成樽（＝発酵樽）」など日本語で書かれる
- 加工食材シートの「使う器具」に `振る` のように器具でない動作が入ることがある → `action` に入れる（`equipment` は空）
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
