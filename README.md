# リップルアイランド カイルとキャルのレストラン 攻略ノート

『リップルアイランド カイルとキャルのレストラン』の非公式ファンサイトです。
Astro + GitHub Pages で構築した、食材・レシピ中心の軽量な攻略ノートです。

## できること

- `src/content/ingredients/` にMarkdownを1つ追加するだけで食材ページが増える
- `src/content/recipes/` にMarkdownを1つ追加するだけでレシピページが増える
- レシピは食材を「参照」する形なので、食材ページ側に「この食材を使うレシピ」が自動で一覧表示される
- Wikiエンジン不要。GitHub Actionsが自動でビルド・公開する

## ローカルで確認する

```bash
npm install
npm run dev
```

`http://localhost:4321/rippleisland-guide/` を開くと確認できます（ポート番号は環境により変わります）。

## 食材を追加する

`src/content/ingredients/新しいファイル名.md` を作成し、以下のように書きます。

```md
---
name: "きゅうり"
icon: "🥒"
source: "farm"        # "farm" か "treasure"
category: "野菜"
description: "説明文"
howToGet: "入手方法の補足（省略可）"
---

自由なメモ（Markdownで書けます）
```

## レシピを追加する

`src/content/recipes/新しいファイル名.md` を作成し、`ingredients` の `item` に食材ファイル名（拡張子なし）を指定します。

```md
---
name: "野菜サラダ"
icon: "🥗"
description: "説明文"
difficulty: 1          # 1〜3（★の数）
ingredients:
  - item: "tomato"      # src/content/ingredients/tomato.md を参照
    amount: "1個"
  - item: "carrot"
    amount: "1個"
tips: "攻略メモ（省略可）"
---

自由なメモ
```

## GitHub Pagesに公開する

1. GitHubに新しいリポジトリを作成する（例: `rippleisland-guide`）
2. `astro.config.mjs` を書き換える
   - `site`: `https://<あなたのユーザー名>.github.io`
   - `base`: リポジトリ名（例: `/rippleisland-guide`）。
     `<ユーザー名>.github.io` という名前のリポジトリを使う場合は `base: '/'` にする
3. このプロジェクトをリポジトリにpushする

   ```bash
   git init
   git add .
   git commit -m "first commit"
   git branch -M main
   git remote add origin https://github.com/<ユーザー名>/<リポジトリ名>.git
   git push -u origin main
   ```

4. GitHubのリポジトリ設定 → **Settings → Pages** で、Source を **GitHub Actions** に設定する
5. `main` にpushするたびに `.github/workflows/deploy.yml` が自動でビルド・公開する

## 現在サンプルとして入っているデータについて

`tomato`（トマト）や `apple`（りんご）などの食材・レシピは、サイトの見た目を確認するための**仮データ**です。
実際のゲーム内容に合わせて、名称・入手方法・レシピ内容を書き換えてください。

## 今後の拡張候補

- ステージ攻略ページ（`src/content/stages/` を追加する形で同じパターンが使えます）
- 役割別の立ち回りTipsページ
- 食材・レシピの画像対応（現在はアイコン絵文字のみ）
