import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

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
    draft: z.boolean().default(false),
  }),
});

export const collections = { processes };
