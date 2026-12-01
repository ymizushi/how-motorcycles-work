/**
 * 一般の人が見学できる工場・企業ミュージアムの一覧（リアル見学の候補地）。
 *
 * - すべて各社の公式ページで確認した内容だけを書く。確認できなかった項目は書かない（undefined のまま）。
 * - 受付状況は CHECKED_AT 時点のもの。見学の受付は月ごと・年ごとに変わるので、行く前に必ず公式ページを見る。
 * - 住所が公式ページで確認できない施設は address を空にし、mapQuery（施設名）で地図を検索する。
 */

export const CHECKED_AT = '2026-11-29';

/**
 * Google マイマップの埋め込み URL（https://www.google.com/maps/d/embed?mid=...）。
 * /visits/places.csv をマイマップに読み込んで地図を作り、「埋め込み」の URL をここに入れると、一覧ページの上に地図が出る。
 */
export const MY_MAPS_EMBED: string | undefined = undefined;

export type TourCategory = 'motorcycle' | 'car' | 'machine';
export type TourKind = 'factory' | 'museum';
/** だれが申し込めるか */
export type TourAccess = 'individual' | 'group' | 'school' | 'paused';

export interface Tour {
  id: string;
  name: string;
  company: string;
  category: TourCategory;
  kind: TourKind;
  prefecture: string;
  /** 公式ページに書かれている住所 */
  address?: string;
  /** 地図の検索に使う語（住所が無いときは施設名） */
  mapQuery: string;
  access: TourAccess;
  /** 申し込みの条件（だれが・どうやって） */
  who: string;
  /** 予約・申し込みの方法と時期 */
  howTo: string;
  /** 見られるもの */
  see: string;
  /** 料金（公式に書かれているときだけ） */
  fee?: string;
  /** CHECKED_AT 時点の受付状況 */
  status: string;
  /** 関連するこのサイトのページ（例：process/assembly-line） */
  related?: string[];
  /** このサイトの見学レポートの slug（src/content/visits/<slug>.mdx） */
  report?: string;
  url: string;
}

export const CATEGORY_LABEL: Record<TourCategory, string> = {
  motorcycle: '二輪',
  car: '四輪（工程は共通）',
  machine: '工作機械',
};

export const ACCESS_LABEL: Record<TourAccess, string> = {
  individual: '個人で行ける',
  group: '団体のみ',
  school: '学校のみ',
  paused: '休止中',
};

export const tours: Tour[] = [
  // ── 二輪 ───────────────────────────────
  {
    id: 'honda-kumamoto',
    name: 'Honda 熊本製作所',
    company: '本田技研工業',
    category: 'motorcycle',
    kind: 'factory',
    prefecture: '熊本県',
    address: '熊本県菊池郡大津町平川1500',
    mapQuery: '本田技研工業 熊本製作所',
    access: 'group',
    who: '5 名以上の団体（代表者が申し込む）。未就学児・5 歳未満は不可',
    howTo: 'Web フォームで申し込み（先着ではなく抽選）。見学月の 2 か月前の 1 日 0 時〜10 日 24 時',
    see: '二輪の完成車組立など（工場概要の説明、ビデオ、質疑応答）。平日のみ',
    fee: '無料',
    status: '2027 年 1 月分まで受付終了。2027 年 2 月分は 2026 年 12 月 1 日〜10 日に受付',
    related: ['process/assembly-line', 'process/engine-assy'],
    url: 'https://global.honda/jp/kumamoto/',
  },
  {
    id: 'yamaha-cp',
    name: 'ヤマハ発動機 コミュニケーションプラザ',
    company: 'ヤマハ発動機',
    category: 'motorcycle',
    kind: 'museum',
    prefecture: '静岡県',
    address: '静岡県磐田市新貝2500',
    mapQuery: 'ヤマハ発動機 コミュニケーションプラザ',
    access: 'individual',
    who: '10 名以下は予約不要。11 名以上は 1 週間前までに予約。二輪の組立工場の見学は、いまは小・中学校のみ',
    howTo: '個人は予約なしで入館できる。開館日は公式のカレンダーで確認',
    see: '歴代の製品の展示。学校向けには二輪の組立工場の見学あり',
    fee: '入館無料',
    status: '2026 年 11 月 16 日〜12 月 4 日は休館（2 階の改修）。12 月 5 日・6 日にリニューアルのイベント',
    related: ['process/frame-cast', 'process/assembly-line'],
    report: 'yamaha-iwata',
    url: 'https://global.yamaha-motor.com/jp/showroom/cp/',
  },
  {
    id: 'suzuki-rekishikan',
    name: 'スズキ歴史館',
    company: 'スズキ',
    category: 'motorcycle',
    kind: 'museum',
    prefecture: '静岡県',
    address: '静岡県浜松市中央区増楽町1301',
    mapQuery: 'スズキ歴史館',
    access: 'individual',
    who: 'だれでも（完全予約制）。9〜1 月の平日は小学校の社会科見学が優先で、一般は 15 時以降',
    howTo: '公式サイトから予約',
    see: '実物大で再現した組立ラインの展示、3D シアター、歴代の製品（本物の工場ではない）',
    fee: '入館無料',
    status: '開館中（月曜休館）。12 月 28 日〜1 月 4 日は休館',
    url: 'https://www.suzuki-rekishikan.jp/',
  },
  {
    id: 'honda-collection-hall',
    name: 'Honda Collection Hall',
    company: '本田技研工業',
    category: 'motorcycle',
    kind: 'museum',
    prefecture: '栃木県',
    address: '栃木県芳賀郡茂木町桧山120-1（モビリティリゾートもてぎ内）',
    mapQuery: 'ホンダコレクションホール',
    access: 'individual',
    who: 'だれでも（モビリティリゾートもてぎに入場）',
    howTo: '予約不要。南ゲートが近い',
    see: 'Honda の歴代の二輪・四輪・レーサーの展示',
    fee: '追加料金なし（もてぎの入場料・駐車料が必要。日によって変わる）',
    status: '開館中（特別展・企画展を開催中）',
    url: 'https://www.mr-motegi.jp/collection-hall/',
  },
  {
    id: 'kawasaki-world',
    name: 'カワサキワールド',
    company: '川崎重工業',
    category: 'motorcycle',
    kind: 'museum',
    prefecture: '兵庫県',
    address: '兵庫県神戸市中央区波止場町2番2号（神戸海洋博物館内）',
    mapQuery: 'カワサキワールド 神戸海洋博物館',
    access: 'individual',
    who: 'だれでも',
    howTo: '10:00〜18:00（入館は 17:30 まで）。月曜休館（祝日なら翌日）',
    see: '年代ごとのモーターサイクル、0 系新幹線、ヘリコプターなど川崎重工グループの製品',
    status: '開館中（年末年始 12 月 29 日〜1 月 3 日は休館）',
    url: 'https://www.khi.co.jp/kawasakiworld/',
  },
  // ── 四輪（プレス・溶接・塗装・組立の工程は二輪と共通） ─────────
  {
    id: 'honda-yorii',
    name: 'Honda 埼玉製作所 完成車工場（寄居）',
    company: '本田技研工業',
    category: 'car',
    kind: 'factory',
    prefecture: '埼玉県',
    address: '埼玉県大里郡寄居町富田2354',
    mapQuery: '本田技研工業 埼玉製作所 完成車工場',
    access: 'individual',
    who: '個人（1〜9 名、電車で来る人に限る。駅から歩く）、または 10〜40 名の団体。5 歳未満は不可',
    howTo: 'Web フォームで申し込み（抽選）。見学月の 2 か月前の 1 日〜7 日',
    see: '溶接ラインと完成車の組立ライン',
    status: '2027 年 1 月分まで受付終了',
    related: ['process/frame-weld', 'process/assembly-line'],
    url: 'https://global.honda/jp/saitama/yorii/',
  },
  {
    id: 'honda-suzuka',
    name: 'Honda 鈴鹿製作所',
    company: '本田技研工業',
    category: 'car',
    kind: 'factory',
    prefecture: '三重県',
    address: '三重県鈴鹿市平田町1907',
    mapQuery: '本田技研工業 鈴鹿製作所',
    access: 'group',
    who: '10 名以上の団体・企業のみ（個人は不可）。小学 3 年生以上',
    howTo: 'Web フォームで申し込み（抽選）。見学月の 3 か月前の 1 日〜7 日。貸切バスで来場',
    see: '完成車の組立ライン',
    fee: '無料',
    status: '2027 年 2 月分まで受付終了。3 月分は 2026 年 12 月 1 日〜7 日に受付',
    related: ['process/assembly-line'],
    url: 'https://global.honda/jp/suzuka/',
  },
  {
    id: 'subaru-yajima',
    name: 'SUBARU 矢島工場（スバルビジターセンター）',
    company: 'SUBARU',
    category: 'car',
    kind: 'factory',
    prefecture: '群馬県',
    address: '群馬県太田市庄屋町1-1',
    mapQuery: 'スバルビジターセンター',
    access: 'individual',
    who: '個人は 1〜9 名（「SUBARU フレンドリー day」の日のみ、不定期）。旅行会社からは不可',
    howTo: '予約サイトで仮予約（見学日の 60 日前 10 時〜20 日前）→ センターから連絡',
    see: '最終組立工程の見学。プレス・溶接・塗装・完成検査は VR で見学',
    fee: '無料',
    status: '受付中（日程は予約サイトのカレンダーで確認。9〜12 月は小学校の予約が多い）',
    related: ['process/tank-press', 'process/frame-weld', 'process/assembly-line'],
    url: 'https://subaru-factory.resv.jp/',
  },
  {
    id: 'nissan-oppama',
    name: '日産 追浜工場',
    company: '日産自動車',
    category: 'car',
    kind: 'factory',
    prefecture: '神奈川県',
    address: '神奈川県横須賀市夏島町1',
    mapQuery: '日産自動車 追浜工場',
    access: 'individual',
    who: '一般の人が予約できる',
    howTo: '予約サイトで予約（公式ページのリンクから）',
    see: '組立ラインを近くから見学。ゲストホール',
    status: '一般の工場見学は 2026 年 4 月 17 日に再開',
    related: ['process/assembly-line'],
    url: 'https://www.nissan-global.com/JP/PLANT/TOUR/VISIT/OPPAMA/',
  },
  {
    id: 'nissan-yokohama',
    name: '日産 横浜工場（日産エンジンミュージアム）',
    company: '日産自動車',
    category: 'car',
    kind: 'factory',
    prefecture: '神奈川県',
    address: '神奈川県横浜市神奈川区宝町2',
    mapQuery: '日産自動車 横浜工場',
    access: 'individual',
    who: '一般の人が予約できる（原則 2 名以上。1 名のときは備考欄に書く）。同業他社に勤める人、旅行会社からの申し込みは不可',
    howTo:
      '予約サイトで予約（先着順）。受付期間は基本、毎月 1 日〜10 日。月・火・木・金の 10:00〜12:00 か 13:45〜15:45',
    see: 'エンジンの組立ライン（車体の生産はない）。ゲストホール内の日産エンジンミュージアム',
    status: '受付中（ゲストホールは 2027 年 1 月 21 日休館）',
    related: ['process/engine-assy'],
    url: 'https://www.nissan-global.com/JP/PLANT/TOUR/VISIT/YOKOHAMA/',
  },
  {
    id: 'nissan-kyushu',
    name: '日産自動車九州',
    company: '日産自動車九州',
    category: 'car',
    kind: 'factory',
    prefecture: '福岡県',
    mapQuery: '日産自動車九州 ゲストホール 苅田町',
    access: 'individual',
    who: '一般の人が予約できる（同業他社は不可）',
    howTo: '予約サイトで予約。見学月の 3 か月前の 1 日〜10 日',
    see: '車体・塗装・組立を、約 1.3 km の見学専用通路から',
    status: '一般の工場見学は 2026 年 9 月 1 日に再開',
    related: ['process/frame-weld', 'process/frame-coat', 'process/assembly-line'],
    url: 'https://www.nissankyushu.co.jp/FACTORY_TOUR/index.html',
  },
  {
    id: 'mazda-hofu',
    name: 'マツダ 防府工場',
    company: 'マツダ',
    category: 'car',
    kind: 'factory',
    prefecture: '山口県',
    address: '山口県防府市西浦888-1',
    mapQuery: 'マツダ 防府工場 西浦',
    access: 'individual',
    who: '旅行会社・有料ツアー・営利目的は不可',
    howTo: '電話で申し込み。見学日の 6 か月前の月初〜2 週間前',
    see: 'クルマができていく様子（所要 120 分）。平日のみ',
    status: '2025 年 4 月 1 日に再開',
    related: ['process/assembly-line'],
    url: 'https://www.mazda.com/ja/experience/hofu-factory/',
  },
  {
    id: 'mazda-museum',
    name: 'マツダミュージアム',
    company: 'マツダ',
    category: 'car',
    kind: 'museum',
    prefecture: '広島県',
    mapQuery: 'マツダミュージアム',
    access: 'individual',
    who: '見学する本人が予約（完全予約制）。小学生以下は保護者同伴',
    howTo: 'Web で予約（メール・電話では不可）。マツダ本社 1 階に集合して専用バスで移動',
    see: '歴代の車の展示など',
    fee: '無料',
    status: '開館中（平日。2026 年 12 月 26 日〜2027 年 1 月 5 日午前、2027 年 2 月 8 日〜26 日は休館）',
    url: 'https://www.mazda.com/ja/about/museum/',
  },
  {
    id: 'toyota-tahara',
    name: 'トヨタ 田原工場',
    company: 'トヨタ自動車',
    category: 'car',
    kind: 'factory',
    prefecture: '愛知県',
    address: '愛知県田原市緑が浜三号1番地',
    mapQuery: 'トヨタ自動車 田原工場',
    access: 'paused',
    who: '一般見学は小学 1 年生以上（18 歳未満は保護者同伴）、最大 15 名',
    howTo: '再開の可否は 2027 年 3 月に公式ページで案内',
    see: '組立工場（歩いて見学）',
    status: '一般見学は 2027 年 3 月末まで休止',
    url: 'https://global.toyota/jp/company/profile/museums/plant-tours/tahara/info.html',
  },
  // ── 工作機械 ───────────────────────────
  {
    id: 'mazak-museum',
    name: 'ヤマザキマザック工作機械博物館',
    company: 'ヤマザキマザック',
    category: 'machine',
    kind: 'museum',
    prefecture: '岐阜県',
    address: '岐阜県美濃加茂市前平町3-1-2',
    mapQuery: 'ヤマザキマザック工作機械博物館',
    access: 'individual',
    who: 'だれでも',
    howTo: '予約不要（ものづくり体験は予約制）。10:00〜16:30、月曜休館',
    see: '歴代の工作機械の展示',
    fee: '大人 500 円、高校・大学生 300 円、小・中学生 200 円',
    status: '開館中',
    related: ['mechanism/mother-machine', 'process/engine-machining'],
    report: 'mazak-museum',
    url: 'https://machine-tools-museum.mazak.com/',
  },
];

/** 株主向けの見学会（場所が毎回変わるので、地図には載せない） */
export const shareholderTours = [
  {
    name: 'Honda 株主優待「工場見学会」',
    detail:
      '100 株以上を 3 年以上保有する株主が対象。抽選 200 名で、鈴鹿製作所か埼玉製作所の見学に招待（2026 年は 9 月・10 月に実施ずみ）。',
    url: 'https://global.honda/jp/investors/stock_bond/compliment.html',
  },
  {
    name: 'ヤマハ発動機 ファン株主クラブ「工場ご視察会」',
    detail:
      '100 株以上の株主が入会できる（会費無料）。2025 年は二輪車組立工場の視察会を開催。2026 年の予定は公式ページに出ていない。',
    url: 'https://global.yamaha-motor.com/jp/ir/individual/club/',
    report: 'yamaha-iwata',
  },
];

/** 地図で場所を探すための語：住所があれば住所（かっこ書きは外す）、無ければ施設名 */
export const placeQuery = (t: Tour) => (t.address ? t.address.replace(/（.*?）/g, '') : t.mapQuery);

/** Google マップの検索 URL（API キー不要）。施設名で探すと、地図上の施設のページが開きやすい */
export const mapsUrl = (t: Tour) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t.mapQuery)}`;
