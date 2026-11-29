/**
 * サイト内検索で使う文字の正規化。ビルド時（索引づくり）とブラウザ（入力）の両方で同じものを使う。
 *  - NFKC：全角英数を半角に、半角カナを全角に
 *  - 小文字化
 *  - カタカナをひらがなに（「チュウゾウ」でも「ちゅうぞう」でも当たるように）
 *  - 長音・中黒・空白のゆれを取りのぞく
 */
export function normalize(s: string): string {
  return s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[ー－‐・\s]/g, '');
}

export type SearchKind = 'term' | 'process' | 'mechanism';

export interface SearchItem {
  kind: SearchKind;
  /** 表示する見出し */
  title: string;
  /** 見出しの下の短い説明 */
  sub: string;
  href: string;
  /** 見出し・読み・別名（それぞれ正規化して | でつないだもの）。ここに当たると上位に出す */
  key: string;
  /** 説明・小見出しなど（正規化ずみ） */
  body: string;
}

/** 見出し・読み・別名から key をつくる */
export function makeKey(parts: (string | undefined)[]): string {
  return parts
    .filter((p): p is string => Boolean(p))
    .map(normalize)
    .join('|');
}

/** 入力に当たるものを、よく合う順に返す */
export function search(items: SearchItem[], query: string, limit = 8): SearchItem[] {
  const words = query.split(/\s+/).map(normalize).filter(Boolean);
  if (words.length === 0) return [];
  const scored: { it: SearchItem; score: number }[] = [];
  for (const it of items) {
    let score = 0;
    let all = true;
    for (const w of words) {
      if (`|${it.key}`.includes(`|${w}`)) score += 100;
      else if (it.key.includes(w)) score += 60;
      else if (it.body.includes(w)) score += 10;
      else {
        all = false;
        break;
      }
    }
    if (!all) continue;
    if (it.kind === 'term') score += 5;
    scored.push({ it, score });
  }
  scored.sort((a, b) => b.score - a.score || a.it.title.localeCompare(b.it.title, 'ja'));
  return scored.slice(0, limit).map((s) => s.it);
}
