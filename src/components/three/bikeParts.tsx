import { RoundedBox } from '@react-three/drei';
import { type ReactNode, useMemo } from 'react';
import * as THREE from 'three';
import {
  castWheelShape,
  discShape,
  Extruded,
  gearShape,
  Helix,
  Lathe,
  orient,
  Pipe,
  Rod,
  smoothShape,
  type V2,
  type V3,
} from './geo';
import { useMats } from './materials';

/**
 * 架空のネイキッドバイク「PLANT No.07 / Model 07」の手続き的モデル。
 * 単位は m、x = 前方、y = 上、z = 左右（+z が右側）。地面は y = 0。
 *
 * 主要寸法（目安）：ホイールベース 1.42 m、キャスター角 26°、タイヤ外径 0.62 m。
 */

// ---- 基準点 -------------------------------------------------------------
const FRONT_AXLE: V3 = [0.72, 0.31, 0];
const REAR_AXLE: V3 = [-0.7, 0.31, 0];
const PIVOT: V3 = [-0.2, 0.42, 0];
const RAKE = 0.4538; // 26°
const HEAD_BOT: V3 = [0.408, 0.848, 0];
const HEAD_TOP: V3 = [0.329, 1.01, 0];
const ENGINE_SPROCKET: V3 = [-0.06, 0.36, -0.118];

// =========================================================================
// ホイール
// =========================================================================
const TIRE_PROFILE: V2[] = (() => {
  // タイヤ断面（半径方向 r、幅方向 h）を一周
  const pts: V2[] = [];
  const cR = 0.255;
  const w = 0.058;
  const hgt = 0.058;
  for (let i = 0; i <= 24; i++) {
    const t = (i / 24) * Math.PI * 2;
    pts.push([cR + Math.cos(t) * hgt * (Math.cos(t) > 0 ? 1 : 0.55), Math.sin(t) * w]);
  }
  return pts;
})();
const WHEEL_SHAPE = castWheelShape(0.205, 0.178, 0.05, 5);
const DISC_FRONT = discShape(0.15, 0.1, 36);
const DISC_REAR = discShape(0.11, 0.07, 24);

function Wheel({ at, rear = false }: { at: V3; rear?: boolean }) {
  const m = useMats();
  const tireGeo = useMemo(() => {
    const g = new THREE.LatheGeometry(
      TIRE_PROFILE.map(([r, h]) => new THREE.Vector2(r, h)),
      64,
    );
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const discZ = 0.055;
  return (
    <group position={at}>
      <mesh geometry={tireGeo} material={m.rubber} />
      {/* リム（ダイカストのキャストホイール） */}
      <Extruded shape={WHEEL_SHAPE} width={0.04} bevel={0.006} bevelSeg={2} mat={m.paint} />
      {[-0.034, 0.034].map((z) => (
        <mesh key={z} position={[0, 0, z]} material={m.alu}>
          <torusGeometry args={[0.205, 0.009, 10, 64]} />
        </mesh>
      ))}
      {/* ハブ */}
      <mesh rotation={[Math.PI / 2, 0, 0]} material={m.alu}>
        <cylinderGeometry args={[0.042, 0.042, 0.13, 32]} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={m.chrome}>
        <cylinderGeometry args={[0.012, 0.012, 0.24, 16]} />
      </mesh>
      {/* ブレーキディスク */}
      <Extruded shape={rear ? DISC_REAR : DISC_FRONT} width={0.005} z={discZ} mat={m.chrome} curveSeg={48} />
      <group position={[0, 0, discZ]}>
        {Array.from({ length: 5 }, (_, i) => {
          const a = (i / 5) * Math.PI * 2;
          const r = rear ? 0.058 : 0.075;
          return (
            <mesh
              key={a}
              position={[Math.cos(a) * r, Math.sin(a) * r, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              material={m.darkMetal}
            >
              <cylinderGeometry args={[0.007, 0.007, 0.012, 10]} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

// =========================================================================
// フロントまわり（フォーク・ハンドル・前輪）
// =========================================================================
const BRACKET_SHAPE = smoothShape([
  [-0.06, -0.012],
  [0.02, -0.03],
  [0.05, 0],
  [0.02, 0.03],
  [-0.06, 0.012],
]);

function FrontEnd() {
  const m = useMats();
  const fork = [-0.1, 0.1];
  return (
    <group>
      {/* フォーク（キャスター角だけ傾けたローカル座標で組む） */}
      <group position={FRONT_AXLE} rotation={[0, 0, RAKE]}>
        {fork.map((z) => (
          <group key={z} position={[0, 0, z]}>
            {/* アウターチューブ（アルミ鋳造） */}
            <mesh position={[0, 0.2, 0]} material={m.alu}>
              <cylinderGeometry args={[0.03, 0.028, 0.36, 24]} />
            </mesh>
            <mesh position={[0, 0.02, 0]} material={m.alu}>
              <sphereGeometry args={[0.031, 20, 12]} />
            </mesh>
            {/* インナーチューブ（硬質クロムめっき） */}
            <mesh position={[0, 0.58, 0]} material={m.chrome}>
              <cylinderGeometry args={[0.021, 0.021, 0.44, 24]} />
            </mesh>
            <mesh position={[0, 0.385, 0]} material={m.rubber}>
              <cylinderGeometry args={[0.031, 0.031, 0.012, 24]} />
            </mesh>
            <mesh position={[0, 0.81, 0]} material={m.darkMetal}>
              <cylinderGeometry args={[0.022, 0.022, 0.02, 16]} />
            </mesh>
          </group>
        ))}
        {/* トップ／ボトムブリッジ（鍛造アルミ） */}
        {[0.62, 0.785].map((y) => (
          <group key={y} position={[-0.02, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <Extruded
              shape={smoothShape([
                [-0.06, -0.03],
                [0.035, -0.12],
                [0.05, -0.09],
                [0.05, 0.09],
                [0.035, 0.12],
                [-0.06, 0.03],
              ])}
              width={0.018}
              bevel={0.004}
              bevelSeg={2}
              mat={m.alu}
            />
          </group>
        ))}
        {/* ブレーキキャリパー（右側） */}
        <group position={[-0.085, 0.1, 0.055]} rotation={[0, 0, -0.3]}>
          <RoundedBox args={[0.045, 0.11, 0.045]} radius={0.01} material={m.darkMetal} />
        </group>
        {/* アクスルホルダー */}
        <group position={[0, 0.0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <Extruded shape={BRACKET_SHAPE} width={0.2} mat={m.alu} />
        </group>
      </group>

      {/* ハンドルバー（パイプ曲げ） */}
      <Pipe
        points={[
          [0.27, 1.12, -0.37],
          [0.31, 1.1, -0.26],
          [0.34, 1.07, -0.12],
          [0.345, 1.065, 0],
          [0.34, 1.07, 0.12],
          [0.31, 1.1, 0.26],
          [0.27, 1.12, 0.37],
        ]}
        r={0.011}
        mat={m.chrome}
      />
      {/* ハンドルクランプ（ライザー） */}
      {[-0.04, 0.04].map((z) => (
        <Rod key={z} a={[0.356, 1.012, z]} b={[0.345, 1.068, z]} r={0.013} mat={m.alu} />
      ))}
      {[-1, 1].map((s) => (
        <group key={s}>
          {/* グリップ */}
          <Rod a={[0.285, 1.115, 0.31 * s]} b={[0.262, 1.125, 0.41 * s]} r={0.017} mat={m.rubber} />
          {/* レバー */}
          <Pipe
            points={[
              [0.31, 1.11, 0.25 * s],
              [0.36, 1.11, 0.3 * s],
              [0.34, 1.11, 0.39 * s],
            ]}
            r={0.005}
            mat={m.alu}
          />
          <group position={[0.31, 1.11, 0.24 * s]}>
            <RoundedBox args={[0.04, 0.035, 0.04]} radius={0.008} material={m.black} />
          </group>
          {/* ミラー */}
          <Pipe
            points={[
              [0.31, 1.12, 0.23 * s],
              [0.3, 1.22, 0.27 * s],
              [0.28, 1.31, 0.29 * s],
            ]}
            r={0.005}
            mat={m.chrome}
          />
          <mesh position={[0.28, 1.34, 0.3 * s]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 1.5]} material={m.black}>
            <cylinderGeometry args={[0.04, 0.04, 0.012, 32]} />
          </mesh>
        </group>
      ))}

      <Wheel at={FRONT_AXLE} />
    </group>
  );
}

// =========================================================================
// フレーム（鋼管ダブルクレードル）
// =========================================================================
function railPoints(side: 1 | -1, pts: [number, number, number][]): V3[] {
  return pts.map(([x, y, z]) => [x, y, z * side]);
}

function Frame() {
  const m = useMats();
  const R = 0.017;
  return (
    <group>
      {/* ステアリングヘッドパイプ */}
      <Lathe
        profile={[
          [0, 0],
          [0.034, 0],
          [0.034, 0.18],
          [0, 0.18],
        ]}
        a={[HEAD_BOT[0] + 0.007, HEAD_BOT[1] - 0.012, 0]}
        b={[HEAD_TOP[0] - 0.007, HEAD_TOP[1] + 0.012, 0]}
        mat={m.paint}
        seg={28}
      />
      {([1, -1] as const).map((s) => (
        <group key={s}>
          {/* メインパイプ（バックボーン） */}
          <Pipe
            points={railPoints(s, [
              [0.335, 0.985, 0.02],
              [0.2, 0.915, 0.06],
              [0.0, 0.88, 0.075],
              [-0.14, 0.855, 0.08],
              [-0.21, 0.78, 0.085],
              [-0.215, 0.6, 0.085],
              [-0.205, 0.46, 0.085],
            ])}
            r={R}
            mat={m.paint}
          />
          {/* ダウンチューブ → クレードル */}
          <Pipe
            points={railPoints(s, [
              [0.395, 0.87, 0.02],
              [0.42, 0.7, 0.055],
              [0.4, 0.42, 0.075],
              [0.33, 0.25, 0.08],
              [0.18, 0.205, 0.08],
              [-0.08, 0.21, 0.08],
              [-0.19, 0.29, 0.085],
              [-0.205, 0.4, 0.085],
            ])}
            r={R}
            mat={m.paint}
          />
          {/* シートレール */}
          <Pipe
            points={railPoints(s, [
              [-0.14, 0.855, 0.08],
              [-0.4, 0.875, 0.08],
              [-0.66, 0.885, 0.075],
              [-0.76, 0.875, 0.055],
            ])}
            r={0.013}
            mat={m.paint}
          />
          {/* リアステー */}
          <Pipe
            points={railPoints(s, [
              [-0.215, 0.62, 0.085],
              [-0.36, 0.73, 0.083],
              [-0.52, 0.86, 0.078],
            ])}
            r={0.012}
            mat={m.paint}
          />
          {/* ステップ */}
          <Rod a={[-0.1, 0.29, 0.09 * s]} b={[-0.1, 0.29, 0.2 * s]} r={0.009} mat={m.alu} />
          <Rod a={[-0.1, 0.29, 0.15 * s]} b={[-0.1, 0.29, 0.21 * s]} r={0.014} mat={m.rubber} />
          {/* ピボットプレート */}
          <group position={[-0.2, 0.43, 0.095 * s]}>
            <Extruded
              shape={smoothShape([
                [-0.05, -0.08],
                [0.04, -0.12],
                [0.07, 0.0],
                [0.03, 0.14],
                [-0.04, 0.12],
              ])}
              width={0.008}
              bevel={0.002}
              bevelSeg={1}
              mat={m.paint}
            />
          </group>
        </group>
      ))}
      {/* クロスメンバー */}
      {(
        [
          [-0.205, 0.46, 0.085],
          [-0.21, 0.78, 0.085],
          [-0.76, 0.875, 0.055],
          [0.18, 0.205, 0.08],
        ] as V3[]
      ).map(([x, y, z]) => (
        <Rod key={`${x}-${y}`} a={[x, y, -z]} b={[x, y, z]} r={0.012} mat={m.paint} />
      ))}
      {/* ガセット（ヘッド周りの補強板） */}
      {[-0.022, 0.022].map((z) => (
        <group key={z} position={[0, 0, z]}>
          <Extruded
            shape={smoothShape([
              [0.39, 0.86],
              [0.335, 0.99],
              [0.25, 0.94],
              [0.37, 0.78],
            ])}
            width={0.004}
            mat={m.paint}
          />
        </group>
      ))}
    </group>
  );
}

// =========================================================================
// エンジン（空冷単気筒）
// =========================================================================
const CRANKCASE = smoothShape([
  [-0.13, 0.35],
  [-0.1, 0.275],
  [0.04, 0.25],
  [0.2, 0.265],
  [0.285, 0.33],
  [0.275, 0.43],
  [0.2, 0.51],
  [0.06, 0.53],
  [-0.08, 0.515],
  [-0.135, 0.44],
]);

/** シリンダーの冷却フィンの高さ位置 */
const CYLINDER_FINS = [0.02, 0.04, 0.06, 0.08, 0.1, 0.12, 0.14, 0.16, 0.18];

function Engine() {
  const m = useMats();
  return (
    <group>
      {/* クランクケース（アルミダイカスト） */}
      <Extruded shape={CRANKCASE} width={0.15} bevel={0.018} bevelSeg={4} mat={m.alu} />
      {/* 左：ジェネレーターカバー、右：クラッチカバー */}
      <Lathe
        profile={[
          [0, 0],
          [0.078, 0],
          [0.08, 0.012],
          [0.07, 0.03],
          [0.0, 0.034],
        ]}
        a={[-0.03, 0.38, -0.093]}
        b={[-0.03, 0.38, -0.2]}
        mat={m.alu}
      />
      <Lathe
        profile={[
          [0, 0],
          [0.088, 0],
          [0.09, 0.014],
          [0.078, 0.032],
          [0.0, 0.036],
        ]}
        a={[0.13, 0.385, 0.093]}
        b={[0.13, 0.385, 0.2]}
        mat={m.alu}
      />
      {/* オイルフィルターカバー */}
      <Lathe
        profile={[
          [0, 0],
          [0.032, 0],
          [0.03, 0.02],
          [0, 0.022],
        ]}
        a={[0.225, 0.33, 0.093]}
        b={[0.225, 0.33, 0.2]}
        mat={m.darkMetal}
      />

      {/* シリンダー（前傾 12°）とフィン */}
      <group position={[0.12, 0.5, 0]} rotation={[0, 0, -0.21]}>
        <mesh position={[0, 0.1, 0]} material={m.darkMetal}>
          <cylinderGeometry args={[0.058, 0.058, 0.2, 32]} />
        </mesh>
        {CYLINDER_FINS.map((y) => (
          <group key={y} position={[0, y, 0]}>
            <RoundedBox args={[0.17 - y * 0.1, 0.006, 0.165]} radius={0.003} smoothness={2} material={m.darkMetal} />
          </group>
        ))}
        {/* シリンダーヘッド */}
        <group position={[0, 0.235, 0]}>
          <RoundedBox args={[0.16, 0.07, 0.16]} radius={0.012} material={m.alu} />
        </group>
        {[0.212, 0.232, 0.252].map((y) => (
          <group key={y} position={[0, y, 0]}>
            <RoundedBox args={[0.2, 0.006, 0.19]} radius={0.003} smoothness={2} material={m.alu} />
          </group>
        ))}
        {/* ヘッドカバー */}
        <group position={[0, 0.29, 0]}>
          <RoundedBox args={[0.13, 0.045, 0.13]} radius={0.018} material={m.black} />
        </group>
        {/* 点火プラグ */}
        <mesh position={[0, 0.27, 0.085]} rotation={[Math.PI / 2, 0, 0]} material={m.chrome}>
          <cylinderGeometry args={[0.008, 0.008, 0.03, 12]} />
        </mesh>
      </group>

      {/* 吸気：インシュレーター → スロットルボディ → エアクリーナー */}
      <Rod a={[0.1, 0.755, 0]} b={[0.055, 0.75, 0]} r={0.022} mat={m.rubber} />
      <Lathe
        profile={[
          [0, 0],
          [0.028, 0],
          [0.028, 0.07],
          [0.032, 0.075],
          [0, 0.08],
        ]}
        a={[0.055, 0.75, 0]}
        b={[-0.03, 0.745, 0]}
        mat={m.alu}
      />
      <group position={[-0.1, 0.72, 0]}>
        <RoundedBox args={[0.1, 0.12, 0.15]} radius={0.02} material={m.black} />
      </group>

      {/* ドライブスプロケットカバー */}
      <group position={[-0.06, 0.37, -0.135]}>
        <Extruded
          shape={smoothShape([
            [-0.06, -0.04],
            [0.05, -0.05],
            [0.08, 0.02],
            [0.02, 0.07],
            [-0.06, 0.05],
          ])}
          width={0.012}
          bevel={0.004}
          bevelSeg={2}
          mat={m.black}
        />
      </group>
    </group>
  );
}

// =========================================================================
// 排気系
// =========================================================================
const MUFFLER_PROFILE: V2[] = [
  [0, 0],
  [0.03, 0],
  [0.036, 0.02],
  [0.052, 0.1],
  [0.06, 0.3],
  [0.062, 0.36],
  [0.058, 0.4],
  [0.02, 0.41],
  [0.02, 0.43],
  [0, 0.43],
];

function Exhaust() {
  const m = useMats();
  const mufA: V3 = [-0.36, 0.31, 0.245];
  const mufB: V3 = [-0.8, 0.49, 0.245];
  const o = orient(mufA, mufB);
  return (
    <group>
      <Pipe
        points={[
          [0.244, 0.724, 0.0],
          [0.3, 0.68, 0.04],
          [0.345, 0.55, 0.1],
          [0.33, 0.33, 0.13],
          [0.24, 0.22, 0.15],
          [0.05, 0.19, 0.17],
          [-0.2, 0.225, 0.235],
          [-0.37, 0.305, 0.245],
        ]}
        r={0.019}
        mat={m.chrome}
      />
      {/* エキパイフランジ */}
      <mesh position={[0.25, 0.72, 0.01]} rotation={[0, 0, -0.9]} material={m.chrome}>
        <cylinderGeometry args={[0.03, 0.03, 0.01, 20]} />
      </mesh>
      <Lathe
        profile={MUFFLER_PROFILE}
        a={mufA}
        b={[mufA[0] + (mufB[0] - mufA[0]) * (0.43 / o.len), mufA[1] + (mufB[1] - mufA[1]) * (0.43 / o.len), 0.245]}
        mat={m.chrome}
        seg={48}
      />
      {/* ヒートガード */}
      <Pipe
        points={[
          [-0.42, 0.37, 0.303],
          [-0.55, 0.42, 0.307],
          [-0.66, 0.465, 0.303],
        ]}
        r={0.006}
        mat={m.black}
      />
      {/* マフラーステー */}
      <Rod a={[-0.62, 0.47, 0.2]} b={[-0.56, 0.66, 0.09]} r={0.008} mat={m.black} />
    </group>
  );
}

// =========================================================================
// 燃料タンク
// =========================================================================
const TANK_SHAPE = smoothShape([
  [0.3, 0.91],
  [0.26, 1.0],
  [0.2, 1.05],
  [0.08, 1.07],
  [-0.03, 1.045],
  [-0.09, 0.985],
  [-0.08, 0.91],
  [0.1, 0.895],
]);

function Tank() {
  const m = useMats();
  return (
    <group>
      {/* 上下2枚のプレス品をシーム溶接した想定。ここでは一体で表現 */}
      <Extruded shape={TANK_SHAPE} width={0.15} bevel={0.045} bevelSeg={10} mat={m.paint} curveSeg={48} />
      {/* シーム（溶接の継ぎ目）を示すライン */}
      {[-1, 1].map((s) => (
        <Pipe
          key={s}
          points={[
            [0.3, 0.935, 0.121 * s],
            [0.15, 0.93, 0.121 * s],
            [0.0, 0.935, 0.121 * s],
            [-0.08, 0.945, 0.121 * s],
          ]}
          r={0.003}
          mat={m.black}
        />
      ))}
      {/* 給油口キャップ */}
      <Lathe
        profile={[
          [0, 0],
          [0.04, 0],
          [0.042, 0.008],
          [0.036, 0.016],
          [0, 0.018],
        ]}
        a={[0.08, 1.112, 0]}
        b={[0.075, 1.2, 0]}
        mat={m.chrome}
      />
      {/* ニーグリップラバー */}
      {[-1, 1].map((s) => (
        <group key={s} position={[0, 0, 0.123 * s]}>
          <Extruded
            shape={smoothShape([
              [0.02, 0.93],
              [0.1, 0.94],
              [0.08, 1.0],
              [0.0, 0.99],
            ])}
            width={0.006}
            bevel={0.003}
            bevelSeg={2}
            mat={m.rubber}
          />
        </group>
      ))}
    </group>
  );
}

// =========================================================================
// シート
// =========================================================================
const SEAT_SHAPE = smoothShape([
  [-0.07, 0.915],
  [-0.12, 0.965],
  [-0.3, 0.97],
  [-0.5, 0.985],
  [-0.68, 0.99],
  [-0.73, 0.955],
  [-0.68, 0.915],
  [-0.3, 0.905],
]);

function Seat() {
  const m = useMats();
  return (
    <group>
      <Extruded shape={SEAT_SHAPE} width={0.13} bevel={0.035} bevelSeg={6} mat={m.black} curveSeg={40} />
      {/* ステッチ */}
      {[-1, 1].map((s) => (
        <Pipe
          key={s}
          points={[
            [-0.13, 0.975, 0.1 * s],
            [-0.4, 0.99, 0.1 * s],
            [-0.66, 1.0, 0.1 * s],
          ]}
          r={0.0025}
          mat={m.darkMetal}
        />
      ))}
      {/* タンデムグリップ */}
      <Pipe
        points={[
          [-0.55, 0.93, -0.11],
          [-0.75, 0.94, -0.1],
          [-0.8, 0.94, 0],
          [-0.75, 0.94, 0.1],
          [-0.55, 0.93, 0.11],
        ]}
        r={0.011}
        mat={m.alu}
      />
    </group>
  );
}

// =========================================================================
// 外装（フェンダー・サイドカバー）
// =========================================================================
/**
 * フェンダー：側面（x-y 平面）で円弧の帯を描き、車幅方向に押し出す。
 * 角度は x 軸（前方）から反時計回り。π/2 = 真上、π = 後方。
 */
function Fender({ at, r, from, to, width }: { at: V3; r: number; from: number; to: number; width: number }) {
  const m = useMats();
  const shape = useMemo(() => {
    const t = 0.005;
    const s = new THREE.Shape();
    s.moveTo(Math.cos(from) * r, Math.sin(from) * r);
    s.absarc(0, 0, r, from, to, false);
    s.lineTo(Math.cos(to) * (r + t), Math.sin(to) * (r + t));
    s.absarc(0, 0, r + t, to, from, true);
    s.closePath();
    return s;
  }, [r, from, to]);
  return (
    <group position={at}>
      <Extruded shape={shape} width={width} bevel={0.006} bevelSeg={3} mat={m.paint} curveSeg={64} />
    </group>
  );
}

function Exterior() {
  const m = useMats();
  return (
    <group>
      <Fender at={FRONT_AXLE} r={0.335} from={Math.PI * 0.08} to={Math.PI * 0.68} width={0.11} />
      <Fender at={REAR_AXLE} r={0.345} from={Math.PI * 0.42} to={Math.PI * 1.05} width={0.12} />
      {/* ナンバーブラケット */}
      <group position={[-0.86, 0.72, 0]} rotation={[0, 0, -0.25]}>
        <RoundedBox args={[0.012, 0.13, 0.19]} radius={0.004} material={m.black} />
      </group>
      {/* サイドカバー（樹脂射出成形） */}
      {[-1, 1].map((s) => (
        <group key={s} position={[0, 0, 0.105 * s]}>
          <Extruded
            shape={smoothShape([
              [-0.2, 0.67],
              [-0.13, 0.84],
              [-0.33, 0.87],
              [-0.45, 0.83],
              [-0.36, 0.68],
            ])}
            width={0.01}
            bevel={0.008}
            bevelSeg={3}
            mat={m.paint}
          />
        </group>
      ))}
      {/* チェーンガード */}
      <group position={[-0.42, 0.45, -0.125]} rotation={[0, 0, 0.02]}>
        <RoundedBox args={[0.4, 0.035, 0.012]} radius={0.005} material={m.black} />
      </group>
    </group>
  );
}

// =========================================================================
// 電装（灯火・メーター・バッテリー・ハーネス）
// =========================================================================
function Electrical() {
  const m = useMats();
  return (
    <group>
      {/* ヘッドライト */}
      <Lathe
        profile={[
          [0, 0],
          [0.04, 0.005],
          [0.07, 0.03],
          [0.085, 0.07],
          [0.088, 0.085],
          [0, 0.085],
        ]}
        a={[0.44, 0.925, 0]}
        b={[0.6, 0.93, 0]}
        mat={m.chrome}
      />
      <mesh position={[0.527, 0.926, 0]} rotation={[0, 0, Math.PI / 2]} material={m.lens}>
        <cylinderGeometry args={[0.08, 0.08, 0.006, 40]} />
      </mesh>
      <Rod a={[0.43, 0.93, -0.1]} b={[0.43, 0.93, 0.1]} r={0.006} mat={m.black} />
      {/* メーター */}
      <Lathe
        profile={[
          [0, 0],
          [0.045, 0],
          [0.048, 0.035],
          [0, 0.035],
        ]}
        a={[0.33, 1.095, 0]}
        b={[0.31, 1.15, 0]}
        mat={m.black}
      />
      <mesh position={[0.312, 1.131, 0]} rotation={[0, 0, 0.36]} material={m.lens}>
        <cylinderGeometry args={[0.04, 0.04, 0.003, 32]} />
      </mesh>
      {/* ウインカー（前後） */}
      {(
        [
          [0.44, 0.97, 1, 1],
          [0.44, 0.97, -1, 1],
          [-0.8, 0.86, 1, -1],
          [-0.8, 0.86, -1, -1],
        ] as const
      ).map(([x, y, s, dir]) => (
        <group key={`${x}-${s}`}>
          <Rod a={[x, y, 0.06 * s]} b={[x, y, 0.13 * s]} r={0.005} mat={m.black} />
          <Lathe
            profile={[
              [0, 0],
              [0.016, 0],
              [0.02, 0.025],
              [0, 0.035],
            ]}
            a={[x, y, 0.135 * s]}
            b={[x + 0.1 * dir, y, 0.135 * s]}
            mat={m.amberLens}
          />
        </group>
      ))}
      {/* テールランプ */}
      <group position={[-0.82, 0.9, 0]}>
        <RoundedBox args={[0.04, 0.05, 0.12]} radius={0.012} material={m.redLens} />
      </group>
      {/* バッテリー・ECU */}
      <group position={[-0.32, 0.72, 0]}>
        <RoundedBox args={[0.12, 0.11, 0.13]} radius={0.008} material={m.black} />
      </group>
      <mesh position={[-0.29, 0.785, 0.035]} material={m.redLens}>
        <cylinderGeometry args={[0.008, 0.008, 0.015, 10]} />
      </mesh>
      <group position={[-0.47, 0.8, 0]}>
        <RoundedBox args={[0.09, 0.025, 0.1]} radius={0.006} material={m.darkMetal} />
      </group>
      {/* ワイヤーハーネス */}
      <Pipe
        points={[
          [-0.32, 0.78, 0.045],
          [-0.16, 0.85, 0.05],
          [0.05, 0.875, 0.055],
          [0.3, 0.92, 0.045],
          [0.45, 0.925, 0.03],
        ]}
        r={0.0055}
        mat={m.wire}
      />
      <Pipe
        points={[
          [-0.47, 0.81, -0.03],
          [-0.65, 0.88, -0.04],
          [-0.8, 0.89, -0.02],
        ]}
        r={0.004}
        mat={m.wire}
      />
    </group>
  );
}

// =========================================================================
// リアまわり（スイングアーム・ショック・後輪・チェーン）
// =========================================================================
const SPROCKET_REAR = gearShape(0.105, 40, 0.008, 0.045);
const SPROCKET_FRONT = gearShape(0.042, 15, 0.007, 0.012);
const SPRING = new Helix(0.027, 0.2, 8);

function Shock({ a, b }: { a: V3; b: V3 }) {
  const m = useMats();
  const o = useMemo(() => orient(a, b), [a, b]);
  const springGeo = useMemo(() => new THREE.TubeGeometry(SPRING, 200, 0.005, 8, false), []);
  return (
    <group position={o.start} quaternion={o.quat}>
      <mesh position={[0, 0.15, 0]} material={m.darkMetal}>
        <cylinderGeometry args={[0.017, 0.017, 0.3, 20]} />
      </mesh>
      <mesh position={[0, o.len - 0.11, 0]} material={m.chrome}>
        <cylinderGeometry args={[0.009, 0.009, 0.22, 12]} />
      </mesh>
      <mesh geometry={springGeo} position={[0, o.len - 0.27, 0]} material={m.wire} />
      {[0.0, o.len].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.alu}>
          <torusGeometry args={[0.014, 0.006, 8, 20]} />
        </mesh>
      ))}
      <mesh position={[0, o.len - 0.06, 0]} material={m.alu}>
        <cylinderGeometry args={[0.032, 0.032, 0.012, 24]} />
      </mesh>
    </group>
  );
}

function RearEnd() {
  const m = useMats();
  const dx = REAR_AXLE[0] - PIVOT[0];
  const dy = REAR_AXLE[1] - PIVOT[1];
  const len = Math.hypot(dx, dy);
  const ang = Math.atan2(dy, dx);
  // チェーン経路（前後スプロケットの外周を結ぶ）
  const chain = useMemo<V3[]>(() => {
    const z = ENGINE_SPROCKET[2];
    const [fx, fy] = ENGINE_SPROCKET;
    const [rx, ry] = REAR_AXLE;
    const fr = 0.047;
    const rr = 0.11;
    const pts: V3[] = [];
    for (let i = 0; i <= 6; i++) {
      const a = Math.PI / 2 - (i / 6) * Math.PI; // 前：上→前→下
      pts.push([fx + Math.cos(a) * fr, fy + Math.sin(a) * fr, z]);
    }
    for (let i = 0; i <= 10; i++) {
      const a = -Math.PI / 2 - (i / 10) * Math.PI; // 後：下→後→上
      pts.push([rx + Math.cos(a) * rr, ry + Math.sin(a) * rr, z]);
    }
    return pts;
  }, []);
  return (
    <group>
      {/* スイングアーム（角パイプ） */}
      {[-0.095, 0.095].map((z) => (
        <group
          key={z}
          position={[(PIVOT[0] + REAR_AXLE[0]) / 2, (PIVOT[1] + REAR_AXLE[1]) / 2, z]}
          rotation={[0, 0, ang]}
        >
          <RoundedBox args={[len, 0.05, 0.03]} radius={0.008} material={m.black} />
        </group>
      ))}
      <Rod a={[-0.32, 0.395, -0.095]} b={[-0.32, 0.395, 0.095]} r={0.014} mat={m.black} />
      <Rod a={[PIVOT[0], PIVOT[1], -0.12]} b={[PIVOT[0], PIVOT[1], 0.12]} r={0.012} mat={m.chrome} />
      {/* チェーン引き */}
      {[-0.095, 0.095].map((z) => (
        <group key={z} position={[REAR_AXLE[0] - 0.01, REAR_AXLE[1], z]}>
          <RoundedBox args={[0.06, 0.03, 0.034]} radius={0.006} material={m.alu} />
        </group>
      ))}
      {/* リアショック（左右） */}
      <Shock a={[-0.585, 0.355, 0.15]} b={[-0.52, 0.84, 0.15]} />
      <Shock a={[-0.585, 0.355, -0.15]} b={[-0.52, 0.84, -0.15]} />
      {/* 後輪・スプロケット・チェーン */}
      <Wheel at={REAR_AXLE} rear />
      <group position={[REAR_AXLE[0], REAR_AXLE[1], ENGINE_SPROCKET[2]]}>
        <Extruded shape={SPROCKET_REAR} width={0.005} mat={m.alu} curveSeg={12} />
      </group>
      <group position={ENGINE_SPROCKET}>
        <Extruded shape={SPROCKET_FRONT} width={0.008} mat={m.darkMetal} curveSeg={8} />
      </group>
      <Pipe points={chain} r={0.0065} closed tension={0.3} seg={220} mat={m.darkMetal} />
      {/* リアキャリパー */}
      <group position={[REAR_AXLE[0] + 0.02, REAR_AXLE[1] + 0.1, 0.055]} rotation={[0, 0, 0.4]}>
        <RoundedBox args={[0.035, 0.07, 0.035]} radius={0.008} material={m.darkMetal} />
      </group>
    </group>
  );
}

// =========================================================================
// 部品定義（分解ビューの単位）
// =========================================================================
export type PartDef = {
  id: string;
  name: string;
  area: string;
  note: string;
  /** 分解時に動く方向（分解 100% での移動量 m） */
  dir: V3;
  /** 塗装色 */
  color: string;
  /** しくみラボの関連ページ（slug） */
  mechanism?: string;
  Model: () => ReactNode;
};

export const PARTS: PartDef[] = [
  {
    id: 'tank',
    name: '燃料タンク',
    area: 'tank',
    note: '鋼板を深絞りでプレスし、上下のパネルをシーム溶接で合わせる。外観部品なので面ひずみの検査も厳しい。',
    dir: [0.05, 0.42, 0],
    color: '#c8461a',
    Model: Tank,
  },
  {
    id: 'frame',
    name: 'フレーム',
    area: 'frame',
    note: '鋼管を曲げて溶接したダブルクレードル。ヘッドパイプとピボットの位置精度が、走りの素直さを左右する。',
    dir: [0, 0, 0],
    color: '#22272e',
    Model: Frame,
  },
  {
    id: 'engine',
    name: 'エンジン',
    area: 'engine',
    note: '空冷単気筒。クランクケースはアルミダイカスト、シリンダーは放熱フィン付きの鋳物を精密に機械加工する。',
    dir: [0, -0.16, 0.55],
    color: '#c0c6cc',
    Model: Engine,
  },
  {
    id: 'exhaust',
    name: '排気系',
    area: 'engine',
    note: 'ステンレス管を曲げてエキゾーストパイプに。マフラーは筒をスピニング加工・溶接してつくる。',
    dir: [-0.05, -0.12, 0.85],
    color: '#c0c6cc',
    Model: Exhaust,
  },
  {
    id: 'seat',
    name: 'シート',
    area: 'exterior',
    note: '樹脂のベースにウレタンを発泡成形し、表皮を張る。タンデムグリップはアルミの曲げ加工品。',
    dir: [-0.1, 0.36, 0],
    color: '#1d2026',
    Model: Seat,
  },
  {
    id: 'exterior',
    name: '外装（フェンダー・カバー）',
    area: 'exterior',
    note: '樹脂の射出成形でつくり、塗装する。フェンダーは泥はねを防ぐ機能部品でもある。',
    dir: [0, 0.05, -0.75],
    color: '#c8461a',
    Model: Exterior,
  },
  {
    id: 'electric',
    name: '電装（灯火・メーター・ハーネス）',
    area: 'electric',
    note: 'バッテリーとECUをシート下に集め、ワイヤーハーネスで灯火・メーター・センサーとつなぐ。',
    dir: [0.08, 0.3, -0.5],
    color: '#2c7a4b',
    Model: Electrical,
  },
  {
    id: 'front',
    name: 'フロント（フォーク・ハンドル・前輪）',
    area: 'assembly',
    note: 'サプライヤーから届く足回り部品を、組立ラインで車体に取り付ける。締結トルクの管理が重要。',
    dir: [0.45, 0.04, 0],
    color: '#1d2026',
    Model: FrontEnd,
  },
  {
    id: 'rear',
    name: 'リア（スイングアーム・ショック・後輪）',
    area: 'assembly',
    note: '後輪を支えて上下に動くスイングアームと、ばね・ダンパーで衝撃を吸収するリアショック。',
    dir: [-0.45, 0, 0],
    color: '#1d2026',
    mechanism: 'suspension-link',
    Model: RearEnd,
  },
];
