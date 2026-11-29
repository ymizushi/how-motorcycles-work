import type { APIRoute } from 'astro';
import { ACCESS_LABEL, CATEGORY_LABEL, CHECKED_AT, placeQuery, tours } from '../../data/tours';

/**
 * Google マイマップに読み込める CSV。
 * マイマップで「インポート」→ このファイルを選ぶ →「場所」の列を目印の位置に、「名前」の列をタイトルに選ぶ。
 */
const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;

export const GET: APIRoute = () => {
  const head = ['名前', '場所', '分類', '種類', '申し込み', '見られるもの', '受付状況', '公式ページ', '確認日'];
  const rows = tours.map((t) => [
    t.name,
    placeQuery(t),
    CATEGORY_LABEL[t.category],
    t.kind === 'factory' ? '工場見学' : '企業ミュージアム',
    `${ACCESS_LABEL[t.access]}：${t.who}`,
    t.see,
    t.status,
    t.url,
    CHECKED_AT,
  ]);
  // Excel でも文字化けしないように BOM を付ける
  const body = `﻿${[head, ...rows].map((r) => r.map(esc).join(',')).join('\r\n')}\r\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/csv; charset=utf-8' } });
};
