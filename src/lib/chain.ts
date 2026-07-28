import { getCollection, type CollectionEntry } from 'astro:content';
import { base } from './paths';
import { resolveMaterial, type ResolvedMaterial } from './materials';

// レシピや加工食材の材料をたどって、必要な加工工程を一覧にする。
// 依存の深いもの（元になる加工食材）から先に並ぶので、そのまま下ごしらえの手順として読める。

export interface ChainStep {
  kind: 'intermediate' | 'recipe';
  slug: string;
  name: string;
  icon: string;
  href: string;
  /** この工程の材料 */
  sources: (ResolvedMaterial & { amount?: string })[];
  /** 使う器具（加工食材は最大1つ、レシピは複数のことがある） */
  equipment: { slug: string; name: string; icon: string; href: string }[];
  /** 器具を使わない動作（例: 振る） */
  action?: string;
  /** 動作回数（包丁2回でみじん切り、など） */
  steps: number;
  /** 器具を使わず盛り付けだけで完成するレシピ */
  combineOnly: boolean;
}

interface Collections {
  intermediates: Map<string, CollectionEntry<'intermediates'>>;
  recipes: Map<string, CollectionEntry<'recipes'>>;
  equipment: Map<string, CollectionEntry<'equipment'>>;
}

let collections: Collections | null = null;

async function getCollections(): Promise<Collections> {
  if (collections) return collections;
  const [intermediates, recipes, equipment] = await Promise.all([
    getCollection('intermediates'),
    getCollection('recipes'),
    getCollection('equipment'),
  ]);
  collections = {
    intermediates: new Map(intermediates.map((e) => [e.slug, e])),
    recipes: new Map(recipes.map((e) => [e.slug, e])),
    equipment: new Map(equipment.map((e) => [e.slug, e])),
  };
  return collections;
}

function equipmentInfo(entry: CollectionEntry<'equipment'>) {
  return {
    slug: entry.slug,
    name: entry.data.name,
    icon: entry.data.icon,
    href: `${base}/equipment/${entry.slug}/`,
  };
}

/**
 * 材料リストをたどって加工工程を集める。
 * @param items たどる材料（レシピの ingredients や加工食材の sources）
 * @param exclude 自分自身の slug（無限ループ防止）
 */
export async function buildChain(
  items: readonly { item: string; amount?: string }[] | undefined,
  exclude?: string
): Promise<ChainStep[]> {
  const { intermediates, recipes, equipment } = await getCollections();
  const steps: ChainStep[] = [];
  const done = new Set<string>(exclude ? [exclude] : []);
  const visiting = new Set<string>();

  async function walk(slug: string) {
    if (done.has(slug) || visiting.has(slug)) return; // 循環参照は無視する
    const inter = intermediates.get(slug);
    const recipe = inter ? undefined : recipes.get(slug);
    if (!inter && !recipe) return; // 素材（これ以上ばらせない）

    visiting.add(slug);
    const rawSources = inter ? inter.data.sources : recipe!.data.ingredients;
    for (const s of rawSources) {
      await walk(s.item);
    }
    visiting.delete(slug);
    if (done.has(slug)) return;
    done.add(slug);

    const sources = await Promise.all(
      rawSources.map(async (s) => ({
        ...(await resolveMaterial(s.item, `加工チェーン:${slug}`)),
        amount: s.amount,
      }))
    );

    if (inter) {
      const eq = inter.data.equipment ? equipment.get(inter.data.equipment.slug) : undefined;
      steps.push({
        kind: 'intermediate',
        slug,
        name: inter.data.name,
        icon: inter.data.icon,
        href: `${base}/intermediates/${slug}/`,
        sources,
        equipment: eq ? [equipmentInfo(eq)] : [],
        action: inter.data.action,
        steps: inter.data.steps,
        combineOnly: false,
      });
    } else {
      const eqs = (recipe!.data.equipment ?? [])
        .map((ref) => equipment.get(ref.slug))
        .filter((e): e is CollectionEntry<'equipment'> => Boolean(e));
      steps.push({
        kind: 'recipe',
        slug,
        name: recipe!.data.name,
        icon: recipe!.data.icon,
        href: `${base}/recipes/${slug}/`,
        sources,
        equipment: eqs.map(equipmentInfo),
        steps: 1,
        combineOnly: recipe!.data.combineOnly,
      });
    }
  }

  for (const item of items ?? []) {
    await walk(item.item);
  }
  return steps;
}
