export const KIND_LABEL = { factory: '工場見学', museum: '博物館', building: '建物見学' } as const;

/** "2025-10" → "2025年10月"、"2025" → "2025年" */
export function visitedLabel(v: string): string {
  const [y, m, d] = v.split('-');
  return `${y}年${m ? `${Number(m)}月` : ''}${d ? `${Number(d)}日` : ''}`;
}

/** related の "mechanism/xxx" や "process/xxx" を、表示名つきリンクの種類に分ける */
export function relatedKind(path: string): { collection: 'mechanisms' | 'processes'; slug: string } | null {
  const [head, slug] = path.split('/');
  if (!slug) return null;
  if (head === 'mechanism') return { collection: 'mechanisms', slug };
  if (head === 'process') return { collection: 'processes', slug };
  return null;
}
