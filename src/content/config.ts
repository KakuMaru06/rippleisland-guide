import { defineCollection, z, reference } from 'astro:content';

// 食材の入手区分。farm/treasure は役割が調達する食材、pantry ははじめからキッチンにある常備素材
const gatherRole = z.enum(['farm', 'treasure', 'pantry']);

// 素材参照。素材（ingredients）と加工食材（intermediates）、
// 料理をそのまま材料に使うケース（recipes）が混ざるため、
// zod の union だと reference() が先勝ちで誤判定するので slug 文字列で持ち、
// 表示時に src/lib/materials.ts で解決する（存在しない slug はビルド時にエラー）。
const materialSlug = z.string();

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

// 加工食材（中間素材）。素材を器具で加工してできる、料理の一歩手前のもの
const intermediates = defineCollection({
  type: 'content',
  schema: z.object({
    name: z.string(),
    icon: z.string().default('🥣'),
    // 元素材。素材・別の加工食材どちらも指定できる
    sources: z.array(
      z.object({
        item: materialSlug,
        amount: z.string().optional(), // 例: "2"（ミルク2杯分など）
      })
    ),
    equipment: reference('equipment').optional(), // 加工に使う器具
    action: z.string().optional(), // 器具を使わない動作（例: "振る"）
    steps: z.number().int().min(1).default(1), // 動作回数（包丁2回でみじん切り、など）
    description: z.string().optional(),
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
        item: materialSlug, // 素材・加工食材・料理のいずれかの slug
        amount: z.string().optional(), // 例: "2個"
      })
    ),
    equipment: z.array(reference('equipment')).optional(), // このレシピで使う器具
    combineOnly: z.boolean().default(false), // 器具を使わず盛り付け（組み合わせ）だけで完成する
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
    // エピソード。1〜6 のほか、5-1 / 5-2 のようなエリア分割、sub（サブストーリー）、multi（マルチ専用）
    episode: z.union([z.number().int().min(1).max(6), z.string()]),
    stage: z.union([z.number(), z.string()]).optional(), // エピソード内のステージ番号
    icon: z.string().default('🏝️'),
    difficulty: z.number().min(1).max(5).optional(), // ★1〜5（未設定なら表示しない）
    ingredients: z.array(materialSlug).optional(), // 出てくる素材・加工食材
    recipes: z.array(materialSlug).optional(), // 出てくるレシピ
    points: z.array(z.string()).optional(), // 攻略のポイント（箇条書き）
    description: z.string().optional(),
    // 連続ステージのフェーズ。マルチ専用（例: 1日目 朝〜2日目 晩）のほか、
    // ストーリー側でも同じ slug の行が複数ある連続ステージ（例: 登場ゲロゲール）で使う
    phases: z
      .array(
        z.object({
          label: z.string(), // 例: "1日目 朝" / "フェーズ1"
          icon: z.string().optional(), // 例: "🌅"
          difficulty: z.number().min(1).max(5).optional(),
          description: z.string().optional(),
          ingredients: z.array(materialSlug).optional(),
          recipes: z.array(materialSlug).optional(),
          points: z.array(z.string()).optional(),
        })
      )
      .optional(),
  }),
});

export const collections = { ingredients, intermediates, recipes, equipment, stages };
