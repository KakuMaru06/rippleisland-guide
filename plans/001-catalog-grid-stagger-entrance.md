# 001 — 図鑑ページのカードグリッドをスタガー表示で登場させる

- **Status**: DONE（実装済み。レビューで `animation-fill-mode: both` → `backwards` に修正 — forwards フィルの transform が `.jar:hover` / `.ticket:hover` のリフトを上書きしてしまうため）
- **Commit**: c292e61
- **Severity**: LOW
- **Category**: Cohesion & tokens / Missed opportunities（AUDIT.md #7, #8）
- **Estimated scope**: 10 files（`global.css` 1件 + カードコンポーネント4件 + 一覧ページ呼び出し箇所5件）

## Problem

図鑑系ページ（食材・レシピ・置物・ステージ）とトップページの役割カードは、ページ読み込み時にジャー型／チケット型カードが全件同時に描画され、動きが一切ない。同じ静的HTMLサイトの中でも、カード自体には `:hover` の遷移（`transform 0.15s ease`）が入っており、エントランス（表示）だけが唯一の未対応箇所になっている。

該当箇所（現状コード）：

```astro
<!-- src/pages/ingredients/index.astro:17-25 -->
<div class="grid">
  {farm.map((i) => (
    <IngredientCard
      slug={i.slug}
      name={i.data.name}
      icon={i.data.icon}
      source={i.data.source}
      category={i.data.category}
    />
  ))}
</div>
```

```astro
<!-- src/pages/index.astro:33-41 -->
<div class="role-grid">
  {roles.map((r) => (
    <div class={`role-card ${r.key}`}>
      <span class="role-icon">{r.icon}</span>
      <h3>{r.label}</h3>
      <p>{r.desc}</p>
    </div>
  ))}
</div>
```

同様のパターンが `recipes/index.astro`（`RecipeCard` の `.ticket`）、`equipment/index.astro`（`EquipmentCard` の `.jar`）、`stages/index.astro`（`StageCard` の `.jar`、3つの `.map()` ブロック）にもある。

## Target

読み込み時に各カードが `opacity: 0` → `1`、`translateY(8px) scale(0.97)` → 元の位置・スケールへ、300ms・`var(--ease-out)` でフェード＋わずかに上昇しながら登場する。グリッド内の並び順に応じて `40ms` ずつ遅延（最大12件目までキャップ、以降は遅延なしで即登場＝長いリストでも待たされない）。

```css
/* src/styles/global.css — 追加分 */
:root {
  /* 既存の変数群のあとに追加 */
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
}

@keyframes stagger-in {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.stagger-item {
  animation: stagger-in 300ms var(--ease-out) backwards;
  animation-delay: calc(var(--i, 0) * 40ms);
}
```

```astro
<!-- 各カードコンポーネントのルート要素 -->
<a class="jar stagger-item" style={`--i: ${Math.min(index, 12)}`} href={...}>
```

```astro
<!-- 呼び出し側：index引数を渡す -->
{farm.map((i, idx) => (
  <IngredientCard
    slug={i.slug}
    name={i.data.name}
    icon={i.data.icon}
    source={i.data.source}
    category={i.data.category}
    index={idx}
  />
))}
```

## Repo conventions to follow

- CSS変数は `src/styles/global.css:3-23` の `:root` ブロックにまとめて定義する。既存の命名（`--cream`, `--coral` など）と同じ場所・同じ書式に `--ease-out` を追加する。このリポジトリには現状 easing/duration のトークンが存在しないため、AUDIT.md の値をそのまま導入する（`--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`）。他の値を近似しないこと。
- `prefers-reduced-motion` の抑制は `src/styles/global.css:33-41` で既にグローバルに効いている（`animation-duration: 0.01ms !important`）。このルールは変更しない — 新しい `.stagger-item` アニメーションも自動的にこの対応を受け継ぐ。
- Astroのスコープ付きCSSは、親ページの `<style>` ブロックから子コンポーネント内部の要素（例: `IngredientCard.astro` が描画する `<a class="jar">`）を直接スタイリングできない。そのため今回は「子コンポーネント自身の `<style>` に `.stagger-item` を使う（グローバルCSSのクラスなのでスコープの壁を越えられる）」＋「親から `index` propを渡して `--i` を子要素のインラインstyleに設定する」という方式を取る。これは既存の `IngredientCard.astro` / `EquipmentCard.astro` / `StageCard.astro` / `RecipeCard.astro` が `slug`, `name`, `icon` などをpropsで受け取っている既存パターンと同じ形。
- ホームページの `.role-card`（`src/pages/index.astro`）は子コンポーネントではなく親ページ内で直接描画されているdiv要素なので、propsを増やす必要はなく、`.map((r, i) => ...)` のインデックスをそのまま `style` に埋め込めばよい。

## Steps

1. **`src/styles/global.css`** — `:root` ブロック（3-23行目）の末尾、`--font-data` 定義の直後に `--ease-out: cubic-bezier(0.23, 1, 0.32, 1);` を追加する。さらに `@media (prefers-reduced-motion: reduce)` ブロック（33-41行目）より前に、以下を新規追加する：
   ```css
   @keyframes stagger-in {
     from {
       opacity: 0;
       transform: translateY(8px) scale(0.97);
     }
     to {
       opacity: 1;
       transform: translateY(0) scale(1);
     }
   }

   .stagger-item {
     /* fill-mode は backwards のみ（遅延中の非表示に必要）。
        forwards を含めるとフィル中の transform がホバー時の
        transform を恒久的に上書きしてしまうため both は不可 */
     animation: stagger-in 300ms var(--ease-out) backwards;
     animation-delay: calc(var(--i, 0) * 40ms);
   }
   ```

2. **`src/components/IngredientCard.astro`**
   - `interface Props`（4-10行目）に `index?: number;` を追加。
   - 12行目付近、`const { slug, name, icon, source, category } = Astro.props;` を `const { slug, name, icon, source, category, index = 0 } = Astro.props;` に変更。
   - 14行目 `<a class="jar" href={...}>` を `<a class="jar stagger-item" style={`--i: ${Math.min(index, 12)}`} href={...}>` に変更。

3. **`src/components/EquipmentCard.astro`**
   - `interface Props`（4-10行目）に `index?: number;` を追加。
   - `const { slug, name, icon, action, actionEn } = Astro.props;`（11行目）を `const { slug, name, icon, action, actionEn, index = 0 } = Astro.props;` に変更。
   - 13行目 `<a class="jar" href={...}>` を `<a class="jar stagger-item" style={`--i: ${Math.min(index, 12)}`} href={...}>` に変更。

4. **`src/components/StageCard.astro`**
   - `interface Props`（4-11行目）に `index?: number;` を追加。
   - `const { slug, name, icon, episode, stage, difficulty } = Astro.props;`（12行目）を `const { slug, name, icon, episode, stage, difficulty, index = 0 } = Astro.props;` に変更。
   - 23行目 `<a class="jar" href={...}>` を `<a class="jar stagger-item" style={`--i: ${Math.min(index, 12)}`} href={...}>` に変更。

5. **`src/components/RecipeCard.astro`**
   - `interface Props`（4-11行目）に `index?: number;` を追加。
   - `const { slug, name, icon, description, difficulty, ingredientCount } = Astro.props;`（12行目）を `const { slug, name, icon, description, difficulty, ingredientCount, index = 0 } = Astro.props;` に変更。
   - 15行目 `<a class="ticket" href={...}>` を `<a class="ticket stagger-item" style={`--i: ${Math.min(index, 12)}`} href={...}>` に変更。

6. **`src/pages/ingredients/index.astro`** — 2箇所の `.map()`（17-25行目のfarm、30-38行目のtreasure）をそれぞれ `.map((i, idx) => (` に変更し、`<IngredientCard ... />` に `index={idx}` を追加する。farm・treasureはそれぞれ独立したグリッドなので、どちらも `idx` は0から数え直してよい（同じセクション内の並び順だけが分かればよいため）。

7. **`src/pages/recipes/index.astro`** — 14-23行目の `.map()` を `.map((r, idx) => (` に変更し、`<RecipeCard ... />` に `index={idx}` を追加する。

8. **`src/pages/equipment/index.astro`** — 25-33行目の `.map()` を `.map((e, idx) => (` に変更し、`<EquipmentCard ... />` に `index={idx}` を追加する。

9. **`src/pages/stages/index.astro`** — 3箇所すべての `.map()`（31-47行目のエピソード内ネストした `stages.map`、49-65行目の `subStories.map`、67-83行目の `multiStages.map`）を、それぞれ `.map((s, idx) => (` に変更し、`<StageCard ... />` に `index={idx}` を追加する。エピソードごとのネストしたグリッドも含め、各 `.map()` は独立してよい（グリッドごとに0から数え直す）。

10. **`src/pages/index.astro`** — 33-41行目の `.role-grid` 内の `.map()` を `{roles.map((r, idx) => (` に変更し、`<div class={`role-card ${r.key}`}>` を `<div class={`role-card ${r.key} stagger-item`} style={`--i: ${idx}`}>` に変更する（`roles` 配列は4件のみなので `Math.min` によるキャップは不要）。

## Boundaries

- `.jar:hover` / `.ticket:hover` / `:active` など、既存のホバー・トランジションのスタイルは一切変更しない（このプランはエントランスのみを扱う）。
- スクロールで要素がビューポートに入った時に発火する「スクロール連動」アニメーションではない。`IntersectionObserver` などのクライアントJSを新規に追加しないこと — このサイトは現状クライアントJSゼロであり、それを維持するのがこのプランのスコープ。ページ読み込み時（初期ペイント時）に一度だけ再生されるアニメーションで良い。
- マークアップ構造（要素の入れ子、既存のクラス名）は変更しない。`stagger-item` クラスの追加、`index` propの追加、インラインの `style="--i: N"` の追加のみを行う。
- 新しい依存関係（npmパッケージ）を追加しない。CSSのみで完結させる。
- コードが本プランの記述と食い違っていた場合（コミット `c292e61` からの差分がある場合）は、推測で進めずに報告して停止すること。

## Verification

- **Mechanical**: `npm run build` を実行し、エラーなくビルドが完了することを確認する。
- **Feel check**: `npm run dev` でローカルサーバーを起動し、以下を確認する：
  - `/ingredients/`, `/recipes/`, `/equipment/`, `/stages/`, トップページ（`/`）の5ページそれぞれで、カードが一瞬で全部出るのではなく、左上（もしくはDOM順）から順にふわっと・ずれながら現れること。
  - どのカードも `scale(0)` から始まっていない（消えた状態から縮小して現れるのではなく、わずかに小さく・少し下にずれた状態からフェードインしていること）。
  - Chrome DevToolsの「Rendering」パネルで `prefers-reduced-motion: reduce` を有効にし、リロード — カードの動き（translateY・scale）が発生せず、瞬時に最終状態で表示されること（`animation-duration: 0.01ms` により実質即時表示になる、これは既存の全体挙動なので正しい）。
  - DevToolsの「Animations」パネルで再生速度を10%にし、`stagger-in` アニメーションが1件ずつ `40ms` 間隔でずれて開始されていること、13件目以降のカードは遅延なしで（1件目〜12件目の遅延キャップの範囲内で）表示されること（食材図鑑・置物図鑑など13件を超えるグリッドで確認）。
  - カードをクリック（タップ）した際、アニメーション再生中でもリンクとして機能すること（`pointer-events` を妨げていないこと）。
- **Done when**: 上記5ページすべてでスタガー表示が確認でき、`npm run build` がエラーなく通り、`prefers-reduced-motion` 有効時にアニメーションが実質即時表示になること。
