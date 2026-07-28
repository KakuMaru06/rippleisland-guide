import { getCollection, type CollectionEntry } from 'astro:content';
import { base } from './paths';

// 素材参照（slug 文字列）を「素材 / 加工食材 / 料理」のどれかに解決するためのヘルパー。
// frontmatter では reference() を使わず slug 文字列で持っているので、
// ここで一括して実体に変換し、存在しない slug はビルドを止めて知らせる。

export type MaterialKind = 'ingredient' | 'intermediate' | 'recipe';

export interface ResolvedMaterial {
  kind: MaterialKind;
  slug: string;
  name: string;
  icon: string;
  href: string;
  /** 素材のときだけ入る調達役割 */
  source?: 'farm' | 'treasure' | 'pantry';
}

let cache: Map<string, ResolvedMaterial> | null = null;

async function getIndex(): Promise<Map<string, ResolvedMaterial>> {
  if (cache) return cache;
  const [ingredients, intermediates, recipes] = await Promise.all([
    getCollection('ingredients'),
    getCollection('intermediates'),
    getCollection('recipes'),
  ]);
  const map = new Map<string, ResolvedMaterial>();
  // 同じ slug があった場合は 素材 > 加工食材 > 料理 の順で優先
  for (const r of recipes as CollectionEntry<'recipes'>[]) {
    map.set(r.slug, {
      kind: 'recipe',
      slug: r.slug,
      name: r.data.name,
      icon: r.data.icon,
      href: `${base}/recipes/${r.slug}/`,
    });
  }
  for (const m of intermediates as CollectionEntry<'intermediates'>[]) {
    map.set(m.slug, {
      kind: 'intermediate',
      slug: m.slug,
      name: m.data.name,
      icon: m.data.icon,
      href: `${base}/intermediates/${m.slug}/`,
    });
  }
  for (const i of ingredients as CollectionEntry<'ingredients'>[]) {
    map.set(i.slug, {
      kind: 'ingredient',
      slug: i.slug,
      name: i.data.name,
      icon: i.data.icon,
      href: `${base}/ingredients/${i.slug}/`,
      source: i.data.source,
    });
  }
  cache = map;
  return map;
}

/** slug ひとつを解決する。見つからなければビルドエラー */
export async function resolveMaterial(slug: string, context = ''): Promise<ResolvedMaterial> {
  const map = await getIndex();
  const found = map.get(slug);
  if (!found) {
    throw new Error(
      `素材参照「${slug}」が見つかりません${context ? `（${context}）` : ''}。` +
        ' src/content/ingredients・intermediates・recipes のいずれかに追加してください。'
    );
  }
  return found;
}

/** slug の配列をまとめて解決する */
export async function resolveMaterials(
  slugs: readonly string[] | undefined,
  context = ''
): Promise<ResolvedMaterial[]> {
  if (!slugs || slugs.length === 0) return [];
  return Promise.all(slugs.map((s) => resolveMaterial(s, context)));
}

/** 数量つきの材料リストを解決する */
export async function resolveMaterialList(
  items: readonly { item: string; amount?: string }[] | undefined,
  context = ''
): Promise<(ResolvedMaterial & { amount?: string })[]> {
  if (!items || items.length === 0) return [];
  return Promise.all(
    items.map(async (entry) => ({
      ...(await resolveMaterial(entry.item, context)),
      amount: entry.amount,
    }))
  );
}
