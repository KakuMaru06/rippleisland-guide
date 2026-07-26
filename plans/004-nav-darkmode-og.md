# 004 — 積み残し3件（前後ナビ＋パンくず／ダークモード／OGメタ）

- **Status**: 3件とも DONE。OG画像も仮版の `public/og.png` を作成済み（デザインを詰めたければ差し替えるだけ）
- **経緯**: 2026-07-26、002・003 で先送りしていた「フェーズ外・積み残し」をまとめて実施

---

## 1. 詳細ページの回遊（パンくず＋前後ナビ）

**`src/lib/order.ts` を新設し、一覧の並び順・グループ分けの定義を1箇所に集約した。**
これが今回いちばん大事な変更で、各一覧ページに散っていた sort / filter を全部ここへ移した。
一覧と詳細の「前へ／次へ」が同じ順でないと迷子になるため、**両方が必ずこれを通す**。

| 関数 | 並び |
| --- | --- |
| `ingredientGroups()` | 入手区分（ファーム→トレジャー→常備）、グループ内は slug 順 |
| `intermediateGroups()` | 使う器具ごと（器具名の五十音順・その他は末尾）、グループ内は名前順 |
| `orderedEquipment()` | 名前の五十音順（グループ分けなし） |
| `recipeGroups()` | カテゴリ6種の決まった順＋その他、グループ内は難易度順 |
| `stageGroups()` | エピソード順（`5-1` のような分割番号も数値比較）＋サブストーリー |
| `orderedMultiStages()` | 名前の五十音順 |

`flatten()` でグループを平らにし、`siblings(list, slug)` で前後を取る。端は `undefined`（先頭に「前へ」、末尾に「次へ」は出さない＝一覧の端が分かる）。

新規コンポーネント:
- `src/components/Breadcrumb.astro` … `トップ › 一覧 › 現在地`。**各詳細ページの `<a class="back">← ○○に戻る</a>` を置き換えた**（重複するため）。最後の要素はリンクにせず `aria-current="page"`
- `src/components/PrevNext.astro` … ページ末尾。前・一覧・次の3枠グリッド。700px 以下は一覧リンクを2行目に落とす。矢印は `aria-hidden`、名前は `<Icon>` 経由なので読み上げは「前へ ハンバーガー」

**マルチとストーリーのステージは別の一覧なので前後を混ぜない**（`StageDetail` 内で `isMultiStage` で切り替え）。

### 検証

6コレクションそれぞれで「一覧のカードの並び」と「詳細ページの前後リンク」を突き合わせ、
先頭・中間・末尾の3点で**全一致**を確認。グループ件数バッジの合計＝カード数＝絞り込みバーの総数も一致
（食材24／加工素材58／置物22／レシピ60／ステージ33／マルチ1）。並びとグループ見出しは移設前と同じ。

## 2. ダークモード（夜のキッチン）＋切り替えボタン

`global.css` の `:root` で **`light-dark(昼, 夜)`** を使い、1トークン＝2行1組で持つ
（1行目は `light-dark()` 非対応ブラウザ用の保険＝昼の値）。コンポーネント側には一切色を書いていない。

切り替えの本体は `color-scheme`:

| 状態 | `<html>` | `color-scheme` |
| --- | --- | --- |
| OS追従（既定） | 属性なし | `light dark` |
| ライト | `data-theme="light"` | `light` |
| ダーク | `data-theme="dark"` | `dark` |

`light-dark()` は使用中の `color-scheme` で解決されるので、**ダークの値を
「OS追従用」と「手動用」に二重に持たなくてよい**（当初は `@media (prefers-color-scheme: dark)` で
書いていたが、手動切り替えを足すと同じ30行の複製が必要になるため作り替えた）。

`src/components/ThemeToggle.astro`（看板の右端・36px の丸ボタン）:

- 3状態の巡回（OS追従 → ライト → ダーク）。2状態だと一度触ると「OSに合わせる」に戻せない
- 設定は localStorage。**`BaseLayout` の head 内 `is:inline` スクリプトが描画前に属性を立てる**
  （body 側でやると保存した設定で開いたとき一瞬ライトが見える＝FOUC）
- **ボタンのアイコンと読み上げ文も JS ではなく CSS で切り替える**（3つ入れておき `display:none` で1つだけ出す）。
  JS で書き換えると、同じ理由で一瞬ちがうアイコンが見える。`display:none` なので読み上げも1つだけ

### レイアウトへの影響（実測）

- デスクトップ: サイト名280＋リンク648＋ボタン36＋gap = **980px**（container の内寸1000px）。
  収めるために `.signboard-inner` の gap を 12→8px、`.links` の gap を 8→4px に詰めた。
  リンクの padding（＝タップ領域の高さ50px）は削っていない
- 1039px 以下: `.signboard-inner` を flex から **grid** に変更。
  1段目＝サイト名＋ボタン／2段目＝リンク列、たたむと `サイト名 リンク ボタン` の1行。
  **1列目の `minmax(0, 1fr)` は必須**（grid アイテムの自動最小サイズは min-content なので、
  0 を明示しないと flex のときと同じ「子が画面幅を超える」罠を踏む）
- たたんだ状態では `.links` の右の負マージン（画面端まで流す指定）を打ち消す。
  残すとスクロールするリンクがボタンの下に潜り込む
- 看板の高さは 1280px=100px / 1039px以下=125px（たたむと75px）で**ボタン追加前と同じ**

### 直した不具合

**夜にサイト名が黒くて読めなかった。** `.brand` の文字色が `var(--cream)` で、
夜は `--cream` がページの地（焦げ茶）に変わるため、板と同化していた。
板の上の文字は `--wood-text` を使う（夜 10.97:1）。同種の指定が他に無いことも確認済み。

### 夜の配色

- 面: `--cream: #241c17`（地）/ `--white: #2f2620`（カード面）/ `--paper-line: #4b3b30`
- 文字: `--ink: #f3e8d9` / `--ink-soft: #c0aa91`
- 役割色は色相を保って明暗を反転。淡色 `*-soft` を暗い面に、文字用 `*-ink` を明るいシェードに入れ替える
- `--butter` の塗りの上に乗る文字（`--butter-darkest`）は**暗いまま**。ここを反転すると読めなくなる

実測（夜）: 本文 12.2:1 / サブ文字 6.6:1 / 役割タグ 6.8〜8.1:1 / ★ 9.7:1 / 件数バッジ 8.8:1 /
入力欄の枠 5.0:1 / フォーカスリング 7.2:1 / サイト名 10.9:1 — **すべて AA 以上**。
`light-dark()` は計算値でしか解決されないので、測るときはプローブ要素の `color` に
`var(--x)` を入れて `getComputedStyle` で取ること（変数の文字列を直接読むと `light-dark(...)` のまま）。

## 3. OG メタ

`BaseLayout` に `canonical` と OGP／Twitter Card 一式を追加（`og:type/site_name/locale/title/description/url/image/image:width/height/alt`、`twitter:card=summary_large_image`）。
URL は `astro.config.mjs` の `site` を基準にした絶対URL。

画像は共通1枚の `public/og.svg`（1200×630、看板と同じ配色＋5コレクションのタグ）。
**X・Discord は SVG の og:image を扱わない**ので、`BaseLayout` は
`public/og.png` があればそちらを、無ければ `og.svg` を指す（`existsSync` でビルド時に判定）。

### PNG の作り方（`public/og.png`・仮版を作成済み）

依存を増やさずに作る方法として、**ブラウザの canvas で描いて PNG を書き出した**。
`.NET`(System.Drawing) や自前の PNG エンコーダだと絵文字がカラーで出ない／描けないため。

1. 一時的な保存用サーバを立てる（`127.0.0.1:4399` で POST を受けて `public/og.png` に書くだけ、
   保存したら自分で終了する使い捨てスクリプト）
2. dev サーバのページを開き、`javascript_tool` で `<canvas>` に描画。
   ページが読み込んでいる Web フォント（M PLUS Rounded 1c / Zen Kaku Gothic New）は
   `document.fonts.load()` してから使えば canvas でもそのまま使える
3. `canvas.toBlob()` → `fetch(POST)` で保存。**画像データをエージェントの文脈に通さずに済む**

作り直すときの注意:
- **リード文は右のアイコンに掛かる。** `measureText` で幅を測り、900px に収まるまで縮める処理を入れてある
- 絵文字の字形は OS 依存（この仮版は Windows の Segoe UI Emoji）

デザインを詰めた本番版に差し替えるなら、`public/og.svg` を Figma 等で開いて
1200×630 の PNG に書き出し、`public/og.png` を置き換えるだけでよい（コード変更は不要）。

## 積み残し

なし（002・003 の分も含めて解消）。
