import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { base } from './paths';

/**
 * 一覧の並び順・グループ分けの唯一の定義。
 *
 * 一覧ページと詳細ページの「前へ／次へ」は同じ並びでないと迷子になるので、
 * 両方が必ずここを通す。**各ページで sort や filter を書き直さないこと。**
 */

export type Group<T> = {
  key: string;
  /** 見出しに出す名前 */
  label: string;
  /** 並べ替えに使う名前。label に「〜で作れる加工食材」のような接尾辞が付く場合に、
      素の器具名で五十音順に並べるため（未指定なら label で並べる） */
  sortName?: string;
  icon: string;
  /** 見出しをリンクにするとき（加工食材＝器具ページへ） */
  href?: string;
  items: T[];
};

/** グループを平らにして、一覧に並んでいる順のフラットな配列にする */
export function flatten<T>(groups: Group<T>[]): T[] {
  return groups.flatMap((g) => g.items);
}

/** 一覧の並びでの前後。端は undefined（先頭の「前へ」・末尾の「次へ」は出さない） */
export function siblings<T extends { slug: string }>(list: T[], slug: string) {
  const i = list.findIndex((e) => e.slug === slug);
  return {
    prev: i > 0 ? list[i - 1] : undefined,
    next: i >= 0 && i < list.length - 1 ? list[i + 1] : undefined,
  };
}

// ---- 食材: 入手区分ごと。グループ内はコレクションの順（slug の昇順） ----
const INGREDIENT_GROUPS = [
  { key: 'farm', icon: '🌱', label: 'ファームで集める食材' },
  { key: 'treasure', icon: '🗺️', label: 'トレジャーで集める食材' },
  { key: 'pantry', icon: '🧺', label: '常備食材（はじめからある食材）' },
];

export async function ingredientGroups(): Promise<Group<CollectionEntry<'ingredients'>>[]> {
  const all = await getCollection('ingredients');
  return INGREDIENT_GROUPS.map((g) => ({
    ...g,
    items: all.filter((i) => i.data.source === g.key),
  })).filter((g) => g.items.length > 0);
}

// ---- 加工食材: 使う器具ごと。器具名の五十音順、器具の無いものは「その他」で末尾 ----
export async function intermediateGroups(): Promise<Group<CollectionEntry<'intermediates'>>[]> {
  const all = await getCollection('intermediates');
  const groups = new Map<string, Group<CollectionEntry<'intermediates'>>>();

  for (const entry of all) {
    let key = 'other';
    // 器具の無いものは「その他で作れる」と繋がらないので、この行だけ別の文言にする
    let label = 'その他の加工食材';
    let sortName: string | undefined;
    let icon = '🧺';
    let href: string | undefined;

    if (entry.data.equipment) {
      const eq = await getEntry(entry.data.equipment);
      if (eq) {
        key = eq.slug;
        // 食材図鑑の「ファームで集める食材」と同じ形にそろえる
        label = `${eq.data.name}で作れる加工食材`;
        sortName = eq.data.name;
        icon = eq.data.icon;
        href = `${base}/equipment/${eq.slug}/`;
      }
    }

    if (!groups.has(key)) groups.set(key, { key, label, sortName, icon, href, items: [] });
    groups.get(key)!.items.push(entry);
  }

  for (const g of groups.values()) {
    g.items.sort((a, b) => a.data.name.localeCompare(b.data.name, 'ja'));
  }

  return [...groups.values()].sort((a, b) => {
    if (a.key === 'other') return 1;
    if (b.key === 'other') return -1;
    // 接尾辞を含む label ではなく素の器具名で比較する（「鍋」と「鍋つかみ」のような
    // 前方一致の組み合わせで、接尾辞の1文字目が順序を決めてしまうのを避ける）
    return (a.sortName ?? a.label).localeCompare(b.sortName ?? b.label, 'ja');
  });
}

// ---- 置物: 名前の五十音順（グループ分けなし） ----
export async function orderedEquipment() {
  return (await getCollection('equipment')).sort((a, b) =>
    a.data.name.localeCompare(b.data.name, 'ja')
  );
}

// ---- レシピ: カテゴリの決まった順。グループ内は難易度順 ----
const RECIPE_CATEGORIES = [
  { key: '主食・軽食', icon: '🍔' },
  { key: 'スープ', icon: '🍲' },
  { key: 'おかず・メイン', icon: '🍳' },
  { key: 'サラダ', icon: '🥗' },
  { key: 'デザート・スイーツ', icon: '🍰' },
  { key: 'ドリンク', icon: '🥤' },
];

export async function recipeGroups(): Promise<Group<CollectionEntry<'recipes'>>[]> {
  const recipes = (await getCollection('recipes')).sort(
    (a, b) => a.data.difficulty - b.data.difficulty
  );
  const known = RECIPE_CATEGORIES.map((c) => c.key);

  return [...RECIPE_CATEGORIES, { key: 'その他', icon: '🍽️' }]
    .map((c) => ({
      key: c.key,
      label: c.key,
      icon: c.icon,
      items:
        c.key === 'その他'
          ? recipes.filter((r) => !r.data.category || !known.includes(r.data.category))
          : recipes.filter((r) => r.data.category === c.key),
    }))
    .filter((g) => g.items.length > 0);
}

// ---- ステージ: エピソード順 → サブストーリー。マルチ専用は別の一覧なので分ける ----

/** "5-1" のように区切られた番号も並べられるよう、数字ごとに比較する */
function compareNo(a: number | string | undefined, b: number | string | undefined) {
  const pa = String(a ?? '').split('-').map(Number);
  const pb = String(b ?? '').split('-').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] ?? 0;
    const y = pb[i] ?? 0;
    if (x !== y) return x - y;
  }
  return 0;
}

export async function stageGroups(): Promise<Group<CollectionEntry<'stages'>>[]> {
  const all = await getCollection('stages');
  const episodeKeys = [...new Set(all.map((s) => s.data.episode))]
    .filter((ep) => ep !== 'sub' && ep !== 'multi')
    .sort(compareNo);

  const episodes: Group<CollectionEntry<'stages'>>[] = episodeKeys.map((ep) => ({
    key: String(ep),
    label: `エピソード${ep}`,
    icon: '📖',
    items: all
      .filter((s) => s.data.episode === ep)
      .sort((a, b) => compareNo(a.data.stage, b.data.stage)),
  }));

  const sub = all
    .filter((s) => s.data.episode === 'sub')
    .sort((a, b) => compareNo(a.data.stage, b.data.stage));

  return sub.length > 0
    ? [...episodes, { key: 'sub', label: 'サブストーリー', icon: '📎', items: sub }]
    : episodes;
}

/** マルチ専用ステージ（/stages/multi/）。名前の五十音順 */
export async function orderedMultiStages() {
  return (await getCollection('stages'))
    .filter((s) => s.data.episode === 'multi')
    .sort((a, b) => a.data.name.localeCompare(b.data.name, 'ja'));
}
