import { defineCollection, z, reference } from 'astro:content';

// 食材の入手区分。farm/treasure は役割が調達する食材、pantry ははじめからキッチンにある常備素材
const gatherRole = z.enum(['farm', 'treasure', 'pantry']);

const ingredients = defineCollection({
  type: 'content',
  schema: z.object({
    name: z.string(),
    icon: z.string().default('🍽️'), // 画像の代わりに絵文字アイコン
    source: gatherRole, // どの役割が調達するか
    category: z.string(), // 例: 野菜, 果物, 魚, 卵, 乳製品
    description: z.string().optional(),
    howToGet: z.string().optional(), // 入手方法の補足（釣り方・栽培のコツなど）
  }),
});

const recipes = defineCollection({
  type: 'content',
  schema: z.object({
    name: z.string(),
    icon: z.string().default('🍳'),
    category: z.string().optional(), // 例: スープ, デザート・スイーツ（一覧のグループ分けに使用）
    description: z.string().optional(),
    difficulty: z.number().min(1).max(3).default(1), // 1〜3（★の数）
    ingredients: z.array(
      z.object({
        item: reference('ingredients'),
        amount: z.string().optional(), // 例: "2個"
      })
    ),
    equipment: z.array(reference('equipment')).optional(), // このレシピで使う器具
    tips: z.string().optional(),
  }),
});

const equipment = defineCollection({
  type: 'content',
  schema: z.object({
    name: z.string(),
    icon: z.string().default('🍳'),
    action: z.string().optional(), // 動作名（例: "切る"）。Excel器具シートには列が無いので任意
    actionEn: z.string().optional(), // 英語表記（例: "cut"）
    description: z.string().optional(),
    examples: z.array(z.string()).optional(), // 加工例
    materials: z.array(reference('ingredients')).optional(), // この器具で加工できる素材
  }),
});

const stages = defineCollection({
  type: 'content',
  schema: z.object({
    name: z.string(), // ステージ名
    episode: z.union([z.number().int().min(1).max(6), z.literal('sub'), z.literal('multi')]), // 1〜6 or サブストーリー or マルチプレイ専用
    stage: z.number().optional(), // エピソード内のステージ番号（サブストーリーは省略可）
    icon: z.string().default('🏝️'),
    difficulty: z.number().min(1).max(5).default(1), // ★1〜5
    ingredients: z.array(reference('ingredients')).optional(), // 出てくる素材
    recipes: z.array(reference('recipes')).optional(), // 出てくるレシピ
    points: z.array(z.string()).optional(), // 攻略のポイント（箇条書き）
    description: z.string().optional(),
    // マルチプレイ専用ステージの連続フェーズ（例: 1日目 朝〜2日目 晩）
    phases: z
      .array(
        z.object({
          label: z.string(), // 例: "1日目 朝"
          icon: z.string().optional(), // 例: "🌅"
          ingredients: z.array(reference('ingredients')).optional(),
          recipes: z.array(reference('recipes')).optional(),
          points: z.array(z.string()).optional(),
        })
      )
      .optional(),
  }),
});

export const collections = { ingredients, recipes, equipment, stages };
