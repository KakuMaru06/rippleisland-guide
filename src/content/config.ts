import { defineCollection, z, reference } from 'astro:content';

// 食材を集める役割（このゲームの4役割のうち、食材調達に関わるもの）
const gatherRole = z.enum(['farm', 'treasure']);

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
    action: z.string(), // 動作名（例: "切る"）
    actionEn: z.string().optional(), // 英語表記（例: "cut"）
    description: z.string().optional(),
    examples: z.array(z.string()).optional(), // 加工例
    materials: z.array(reference('ingredients')).optional(), // この器具で加工できる素材
  }),
});

export const collections = { ingredients, recipes, equipment };
