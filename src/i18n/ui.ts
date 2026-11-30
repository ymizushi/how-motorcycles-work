import { url } from '../lib/url';

/**
 * 多言語対応の土台。
 *
 * - いまは日本語（ja）だけを配信する。日本語のページは、これまでどおり接頭辞なしの URL（/map/ など）。
 * - 英語（en）を足すときは、/en/ 以下にページを置き（例：src/pages/en/index.astro）、下の `en` に訳語を入れる。
 *   訳語がまだないキーは、日本語にフォールバックする。
 * - 言語の一覧と既定の言語は astro.config.mjs の `i18n` と合わせる。
 */

export const LOCALES = ['ja', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'ja';

/** 日本語の UI 文字列（キーの一覧を兼ねる） */
const ja = {
  'site.name': 'バイクのしくみ',
  'site.description': '設計から出荷まで、バイクがつくられ、動くしくみを工学の目で見学するWebコンテンツ。',
  'nav.label': 'メイン',
  'nav.map': '工場マップ',
  'nav.parts': '分解ビュー',
  'nav.mechanism': 'しくみラボ',
  'nav.visits': 'リアル見学',
  'nav.glossary': '用語集',
  'nav.about': 'このサイトについて',
  'a11y.skip': '本文へスキップ',
  'footer.project': '© バイクのしくみ プロジェクト ── 架空の工場・架空の車種で、ものづくりの原理を紹介しています。',
  'footer.numbers': '出典のない数値は、想定・仮の値として明記しています。',
  'depth.aria': '解説の深さ',
  'depth.1': '見る',
  'depth.1.hint': '高校生向け',
  'depth.2': '理解する',
  'depth.2.hint': '工学部生向け',
  'depth.3': '現場の目',
  'depth.3.hint': '製造業の方向け',
} as const;

export type UIKey = keyof typeof ja;

/** 英語の UI 文字列。まだ英語版は配信しないので空（すべて日本語にフォールバック） */
const en: Partial<Record<UIKey, string>> = {};

const ui: Record<Locale, Partial<Record<UIKey, string>>> = { ja, en };

/** Astro.currentLocale（未設定なら既定の言語）を Locale にそろえる */
export function toLocale(value: string | undefined): Locale {
  return (LOCALES as readonly string[]).includes(value ?? '') ? (value as Locale) : DEFAULT_LOCALE;
}

/** その言語の UI 文字列を返す関数。訳がないキーは日本語を返す */
export function translator(locale: Locale) {
  return (key: UIKey): string => ui[locale][key] ?? ja[key];
}

/** 言語つきのサイト内 URL。既定の言語（日本語）は接頭辞なし、それ以外は /<言語>/ を付ける */
export function localizedUrl(path: string, locale: Locale): string {
  const clean = path.replace(/^\//, '');
  return locale === DEFAULT_LOCALE ? url(clean) : url(`${locale}/${clean}`);
}
