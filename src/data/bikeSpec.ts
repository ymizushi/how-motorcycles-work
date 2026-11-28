/**
 * 架空の車両「PLANT No.07 Model A7」の諸元。
 * ミドルクラス・アドベンチャー（水冷並列2気筒）というジャンルの典型的な範囲から決めた、オリジナルの値。
 * 3D モデルの主要寸法はここから計算する（数字と形を一致させるため）。
 */

export const SPEC = {
  name: 'Model A7',
  category: 'ミドルクラス・アドベンチャー',
  // ---- 車体 ----
  wheelbase: 1.56, // m
  caster: 27, // deg
  trail: 0.11, // m
  seatHeight: 0.85, // m
  length: 2.32, // m
  width: 0.88, // m（ハンドガード含む）
  height: 1.46, // m（スクリーン含む）
  weight: 212, // kg（装備重量）
  fuel: 17, // L
  frame: '鋼管ダイヤモンド（エンジンを強度部材として使う）',
  // ---- エンジン ----
  engine: '水冷4ストローク DOHC 4バルブ 並列2気筒',
  bore: 87.0, // mm
  stroke: 62.7, // mm
  cylinders: 2,
  compression: 11.5,
  crankPhase: 270, // deg
  power: '62 kW / 9,000 rpm',
  torque: '74 N·m / 7,000 rpm',
  transmission: '6速リターン、アシスト＆スリッパークラッチ',
  drive: 'チェーン',
  // ---- 足回り ----
  frontSuspension: '倒立テレスコピック（ストローク 200 mm）',
  rearSuspension: 'リンク式モノショック（ホイールトラベル 190 mm）',
  frontTire: { width: 90, aspect: 90, rim: 21 },
  rearTire: { width: 150, aspect: 70, rim: 18 },
  wheels: 'ワイヤースポーク（チューブレス）',
  frontBrake: 'ダブルディスク φ310 mm、ラジアルマウント4ピストン',
  rearBrake: 'シングルディスク φ256 mm',
  electronics: 'ライドバイワイヤ、トラクションコントロール、2チャンネルABS',
} as const;

/** 排気量 [cc] = π/4 × ボア² × ストローク × 気筒数 */
export const displacementCC = () => (Math.PI / 4) * (SPEC.bore / 10) ** 2 * (SPEC.stroke / 10) * SPEC.cylinders;

/** タイヤ外径の半径 [m]：リム径 + 2 × 偏平率 × 幅 */
export function tireRadius(t: { width: number; aspect: number; rim: number }) {
  return (t.rim * 25.4 + (2 * (t.width * t.aspect)) / 100) / 2000;
}
export const rimRadius = (t: { rim: number }) => (t.rim * 25.4) / 2000;

/** 諸元表（表示用） */
export function specRows(): { group: string; rows: [string, string][] }[] {
  const tire = (t: { width: number; aspect: number; rim: number }) => `${t.width}/${t.aspect}-${t.rim}`;
  return [
    {
      group: '車体',
      rows: [
        ['全長 × 全幅 × 全高', `${SPEC.length * 1000} × ${SPEC.width * 1000} × ${SPEC.height * 1000} mm`],
        ['ホイールベース', `${SPEC.wheelbase * 1000} mm`],
        ['キャスター角 / トレール', `${SPEC.caster}° / ${SPEC.trail * 1000} mm`],
        ['シート高', `${SPEC.seatHeight * 1000} mm`],
        ['装備重量', `${SPEC.weight} kg`],
        ['燃料タンク容量', `${SPEC.fuel} L`],
        ['フレーム', SPEC.frame],
      ],
    },
    {
      group: 'エンジン',
      rows: [
        ['形式', SPEC.engine],
        ['総排気量', `${Math.round(displacementCC())} cm³`],
        ['ボア × ストローク', `${SPEC.bore.toFixed(1)} × ${SPEC.stroke.toFixed(1)} mm`],
        ['圧縮比', `${SPEC.compression}`],
        ['クランク位相', `${SPEC.crankPhase}°`],
        ['最高出力 / 最大トルク', `${SPEC.power} / ${SPEC.torque}`],
        ['変速機 / 駆動', `${SPEC.transmission} / ${SPEC.drive}`],
      ],
    },
    {
      group: '足回り・電子制御',
      rows: [
        ['フロントサスペンション', SPEC.frontSuspension],
        ['リアサスペンション', SPEC.rearSuspension],
        ['タイヤ（前 / 後）', `${tire(SPEC.frontTire)} / ${tire(SPEC.rearTire)}`],
        ['ホイール', SPEC.wheels],
        ['ブレーキ（前）', SPEC.frontBrake],
        ['ブレーキ（後）', SPEC.rearBrake],
        ['電子制御', SPEC.electronics],
      ],
    },
  ];
}
