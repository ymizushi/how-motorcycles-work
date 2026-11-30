/**
 * 工場のエリア（大工程）と、その中の工程の一覧。
 * マップ・ナビゲーション・分解ビューはすべてここを参照する。
 * 工程ページ（MDX）があるものは `slug` を持ち、`src/content/processes/<slug>.mdx` と対応する。
 */

export type Process = {
  id: string;
  name: string;
  /** 対応する MDX の slug。まだページが無ければ undefined。 */
  slug?: string;
};

export type Area = {
  id: string;
  no: number;
  name: string;
  en: string;
  summary: string;
  /** マップ上の配置（グリッド座標, 列×行） */
  pos: { col: number; row: number };
  /** エリアの中でくり返す流れがあるときの説明（例：試作・評価から設計へ戻る） */
  loop?: { text: string; href: string };
  processes: Process[];
};

export const areas: Area[] = [
  {
    id: 'design',
    no: 0,
    name: '企画・設計',
    en: 'DESIGN',
    summary: '要求仕様をまとめ、CAD/CAEで形と強さを決める。',
    pos: { col: 0, row: 0 },
    loop: { text: '試作・評価の結果で設計を見直し、くり返す', href: 'process/design-proto/#design-loop' },
    processes: [
      { id: 'spec', name: '要求仕様', slug: 'design-spec' },
      { id: 'cad', name: 'CAD・CAE解析', slug: 'design-cad' },
      { id: 'proto', name: '試作・評価', slug: 'design-proto' },
    ],
  },
  {
    id: 'material',
    no: 1,
    name: '素材',
    en: 'MATERIAL',
    summary: '鋼・アルミ・樹脂…部品ごとに最適な材料を選ぶ。',
    pos: { col: 1, row: 0 },
    processes: [
      { id: 'steel', name: '鋼板・鋼管', slug: 'material-steel' },
      { id: 'alloy', name: 'アルミ合金', slug: 'material-alloy' },
      { id: 'resin', name: '樹脂・複合材', slug: 'material-resin' },
    ],
  },
  {
    id: 'frame',
    no: 2,
    name: 'フレーム',
    en: 'FRAME',
    summary: '車体の骨格。曲げ・鋳造・溶接でつくる。',
    pos: { col: 2, row: 0 },
    processes: [
      { id: 'bend', name: 'パイプ曲げ', slug: 'frame-bend' },
      { id: 'cast', name: '鋳造', slug: 'frame-cast' },
      { id: 'weld', name: '溶接', slug: 'frame-weld' },
      { id: 'coat', name: '塗装', slug: 'frame-coat' },
    ],
  },
  {
    id: 'engine',
    no: 3,
    name: 'エンジン',
    en: 'ENGINE',
    summary: '心臓部。ダイカスト・鍛造・精密加工・組立。',
    pos: { col: 3, row: 0 },
    processes: [
      { id: 'diecast', name: 'ダイカスト', slug: 'engine-diecast' },
      { id: 'forge', name: '鍛造', slug: 'engine-forge' },
      { id: 'machining', name: '機械加工', slug: 'engine-machining' },
      { id: 'assy', name: 'エンジン組立', slug: 'engine-assy' },
    ],
  },
  {
    id: 'tank',
    no: 4,
    name: '燃料タンク',
    en: 'FUEL TANK',
    summary: '一枚の鋼板を、継ぎ目の少ない立体へ。',
    pos: { col: 3, row: 1 },
    processes: [
      { id: 'press', name: 'プレス（深絞り）', slug: 'tank-press' },
      { id: 'seam', name: 'シーム溶接', slug: 'tank-seam' },
      { id: 'polish', name: '研磨', slug: 'tank-polish' },
    ],
  },
  {
    id: 'exterior',
    no: 5,
    name: '外装',
    en: 'EXTERIOR',
    summary: 'カウルやカバーを樹脂で成形し、塗装する。',
    pos: { col: 2, row: 1 },
    processes: [
      { id: 'mold', name: '射出成形', slug: 'exterior-mold' },
      { id: 'paint', name: '塗装', slug: 'exterior-paint' },
    ],
  },
  {
    id: 'electric',
    no: 6,
    name: '電装',
    en: 'ELECTRICAL',
    summary: 'ハーネス・ECU・センサで車体に神経を通す。',
    pos: { col: 1, row: 1 },
    processes: [
      { id: 'harness', name: 'ワイヤーハーネス', slug: 'electric-harness' },
      { id: 'ecu', name: 'ECU・センサ', slug: 'electric-ecu' },
    ],
  },
  {
    id: 'assembly',
    no: 7,
    name: '組み立て',
    en: 'ASSEMBLY',
    summary: 'たくさんの部品を、決められた時間内に一台へ。',
    pos: { col: 0, row: 1 },
    processes: [
      { id: 'line', name: 'ライン方式', slug: 'assembly-line' },
      { id: 'cell', name: 'セル方式', slug: 'assembly-cell' },
    ],
  },
  {
    id: 'inspection',
    no: 8,
    name: '検査',
    en: 'INSPECTION',
    summary: '走る・止まる・曲がるを、全数で確かめる。',
    pos: { col: 0, row: 2 },
    processes: [
      { id: 'final', name: '完成車検査', slug: 'inspection-final' },
      { id: 'qa', name: '品質保証・SPC', slug: 'inspection-qa' },
    ],
  },
  {
    id: 'beyond',
    no: 9,
    name: '出荷とその先',
    en: 'BEYOND',
    summary: '届けて、使われて、また素材へ還る。',
    pos: { col: 1, row: 2 },
    processes: [
      { id: 'logistics', name: '物流', slug: 'beyond-logistics' },
      { id: 'recycle', name: 'リサイクル', slug: 'beyond-recycle' },
    ],
  },
];

export const areaById = (id: string) => areas.find((a) => a.id === id);
