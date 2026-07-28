# リップルアイランド カイルとキャルのレストラン 攻略ノート

『リップルアイランド カイルとキャルのレストラン』の非公式ファンサイトです。
Astro で作った静的サイトを GitHub Pages で公開しています。

**公開先**: https://kakumaru06.github.io/rippleisland-guide/

## 収録しているもの

| コレクション | 件数 | 内容 |
| --- | --- | --- |
| 素材 `ingredients/` | 24 | 畑・宝箱・常備品の生の素材 |
| 加工食材 `intermediates/` | 58 | 器具で加工した、料理の一歩手前のもの |
| 置物 `equipment/` | 22 | 鍋・フライパンなどの料理器具 |
| レシピ `recipes/` | 60 | 材料・器具・難易度つき |
| ステージ `stages/` | 34 | ストーリー27・サブ6・マルチ1 |

主な仕掛け:

- **相互リンクは自動**。参照を持つ側（レシピ→素材、器具→素材）だけ書けば、逆方向の「この素材を使うレシピ」はビルド時に逆引きされる
- **加工ルートの自動展開**。レシピの材料に加工食材が含まれていれば、元の素材まで再帰的にたどって下ごしらえ手順として並べる
- **一覧の絞り込み**はクライアントサイド。検索は「トマト／とまと／tomato」のどれでも当たり、絞り込み状態は URL に同期される
- **ダークモード**（OS追従／ライト／ダークの3状態）
- 存在しない slug を参照するとビルドが落ちるので、リンク切れが公開前に分かる

## ローカルで確認する

```bash
npm install
npm run dev
```

`http://localhost:4321/rippleisland-guide/` で開きます。公開前の確認は `npm run build` を通してください。

## コンテンツを追加・更新する

`src/content/<コレクション>/<slug>.md` を1つ足すとページが1つ増えます。frontmatter のスキーマは [`src/content/config.ts`](src/content/config.ts) にすべて定義してあるので、そちらと既存ファイルを見るのが早いです。

素材の例:

```md
---
name: "きゅうり"
icon: "🥒"
source: "farm"        # farm（畑） / treasure（宝箱） / pantry（常備品）
category: "野菜"
description: "説明文"
howToGet: "入手方法の補足（省略可）"
---

自由なメモ
```

レシピの例（`item` は素材・加工食材・料理いずれの slug でも可）:

```md
---
name: "野菜サラダ"
icon: "🥗"
category: "サラダ"
difficulty: 1          # 1〜3
combineOnly: true      # 器具を使わず盛り付けだけで完成する場合
ingredients:
  - item: "tomato"
    amount: "1個"
tips:
  - "攻略メモ"
---
```

実際の更新は `data/リップルアイランド攻略データ.xlsx`（リポジトリには含めていません）に記入したものを Markdown に反映する運用です。手順は [`CLAUDE.md`](CLAUDE.md) にまとめてあります。

## 公開の仕組み

`main` に push すると [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) が GitHub Actions 上でビルドし、GitHub Pages に配信します。**ビルド結果（`dist/`）はリポジトリに含めません。**

リポジトリ設定は Settings → Pages の Source を **GitHub Actions** にするだけです。公開先 URL を変える場合は [`astro.config.mjs`](astro.config.mjs) の `site` と `base` を書き換えてください。

## リポジトリの中身

- `src/` — ページ・コンポーネント・スタイル・コンテンツ本体
- `src/lib/` — 並び順（`order.ts`）、加工ルート展開（`chain.ts`）、素材解決（`materials.ts`）など、複数ページで共有するロジック
- `src/styles/global.css` — 色・余白・タイポのトークン。見た目の値はここに集約してある
- `plans/` — 設計・改修の記録（アクセシビリティ監査の実測値など）
- `CLAUDE.md` / `AGENTS.md` — AI エージェント向けの作業規約

## 注意

ファンによる非公式サイトです。ゲームの権利は権利者に帰属します。内容は手作業でまとめたもので、誤りが含まれる可能性があります。
