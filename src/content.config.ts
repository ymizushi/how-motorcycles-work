import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** 解説の深さ：1 = 見る、2 = 理解する、3 = 現場の目 */
const depthSchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);

/**
 * 工程ページ。1ファイル = 1工程。
 * テンプレートの必須項目をスキーマで縛り、ページごとの抜け漏れを防ぐ。
 */
const processes = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/processes' }),
  schema: z.object({
    title: z.string(),
    /** areas.ts のエリアID */
    area: z.string(),
    /** areas.ts の工程ID */
    process: z.string(),
    /** ひとことで言うと（30秒要約） */
    lead: z.string(),
    /** 高校の教科とのつながり */
    subjects: z.array(z.string()).min(1),
    /** これを学ぶなら（関連する学科） */
    departments: z.array(z.string()).min(1),
    /** 参考文献・出典 */
    references: z.array(z.string()).default([]),
    /** 読者がまだ深さを選んでいないときの初期の深さ */
    defaultDepth: depthSchema.default(1),
    draft: z.boolean().default(false),
  }),
});

/**
 * しくみラボ。製品の「なぜそう動くか」を、物理・数学で掘り下げるページ。
 * 工程ページと同じく 3 つの深さで書く。
 */
const mechanisms = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/mechanisms' }),
  schema: z.object({
    title: z.string(),
    /** 一覧カード用の短い問い（例：なぜ柔らかくなる？） */
    question: z.string(),
    lead: z.string(),
    /** 分類（足回り、エンジン、車体 など） */
    category: z.string(),
    /** 使う数学・物理のキーワード */
    keywords: z.array(z.string()).min(1),
    subjects: z.array(z.string()).min(1),
    departments: z.array(z.string()).min(1),
    /** 関連する工程ページの slug */
    relatedProcesses: z.array(z.string()).default([]),
    references: z.array(z.string()).default([]),
    /** 一覧での並び順（小さいほど先） */
    order: z.number().default(100),
    /** 読者がまだ深さを選んでいないときの初期の深さ（数式が主役なので既定は「理解する」） */
    defaultDepth: depthSchema.default(2),
    draft: z.boolean().default(false),
  }),
});

/**
 * リアル見学。実在の工場・博物館を訪ねた個人の見学レポート。
 * サイト本編（架空の工場）とは分けて、日付と書き手のある体験記として書く。
 */
const visits = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/visits' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      /** 施設名（正式名称） */
      place: z.string(),
      kind: z.enum(['factory', 'museum']),
      /** 都道府県 */
      prefecture: z.string(),
      /** 訪問時期（例：2025-10）。日付まで書かなくてよい */
      visited: z.string().regex(/^\d{4}(-\d{2})?(-\d{2})?$/),
      /** 記事の公開日 */
      published: z.coerce.date(),
      author: z.string(),
      lead: z.string(),
      /** 公式サイト（予約・最新情報の確認先） */
      officialUrl: z.url(),
      /** 一覧カードと記事冒頭に使う写真（書き手が撮影したもの） */
      cover: image().optional(),
      coverAlt: z.string().optional(),
      /** 関連する しくみラボ・工程ページ（例：mechanism/mother-machine, process/tank-press） */
      related: z.array(z.string()).default([]),
      tags: z.array(z.string()).default([]),
      draft: z.boolean().default(false),
    }),
});

export const collections = { processes, mechanisms, visits };
