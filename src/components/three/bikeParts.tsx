import { RoundedBox } from '@react-three/drei';
import { type ReactNode, useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rimRadius, SPEC, tireRadius } from '../../data/bikeSpec';
import { GEOM, poseAtAlpha, type Vec } from '../../lib/linkage';
import { discShape, Extruded, gearShape, Helix, Lathe, orient, Pipe, Rod, smoothShape, type V2, type V3 } from './geo';
import { useMats } from './materials';

/**
 * 架空のミドルクラス・アドベンチャー「PLANT No.07 Model A7」の手続き的モデル（オリジナルデザイン）。
 * 単位は m、x = 前方、y = 上、z = 左右（+z が右側）。地面は y = 0。
 * 主要寸法は src/data/bikeSpec.ts の諸元から計算する。
 */

// ---- 諸元から決まる基準点 ---------------------------------------------
const RF = tireRadius(SPEC.frontTire);
const RR = tireRadius(SPEC.rearTire);
const FRONT_AXLE: V3 = [SPEC.wheelbase / 2, RF, 0];
const REAR_AXLE: V3 = [-SPEC.wheelbase / 2, RR, 0];
const RAKE = (SPEC.caster * Math.PI) / 180;
/** トレールから逆算したフォークオフセット */
const FORK_OFFSET = RF * Math.sin(RAKE) - SPEC.trail * Math.cos(RAKE);
const COS = Math.cos(RAKE);
const SIN = Math.sin(RAKE);
/** フォークのローカル座標（アクスル原点、フォーク軸が +y）→ ワールド */
const fork = (lx: number, ly: number, z = 0): V3 => [
  FRONT_AXLE[0] + lx * COS - ly * SIN,
  FRONT_AXLE[1] + lx * SIN + ly * COS,
  z,
];
const BOTTOM_CLAMP = 0.7;
const TOP_CLAMP = 0.96;
const HEAD_BOT = fork(-FORK_OFFSET, BOTTOM_CLAMP - 0.02);
const HEAD_TOP = fork(-FORK_OFFSET, TOP_CLAMP + 0.02);

// リアサスペンション：しくみラボのリンク機構（src/lib/linkage.ts）と同じ形状を、スイングアーム長に合わせて拡大して使う
const SWING_LEN = 0.625;
const LINK_SCALE = SWING_LEN / GEOM.Ls;
/** 1G（サグ）でのスイングアーム角 */
const ALPHA_SAG = 0.132;
const PIVOT: V3 = [REAR_AXLE[0] + SWING_LEN * Math.cos(ALPHA_SAG), REAR_AXLE[1] + SWING_LEN * Math.sin(ALPHA_SAG), 0];
const LINK = poseAtAlpha(ALPHA_SAG);
const link = (p: Vec, z = 0): V3 => [PIVOT[0] + p[0] * LINK_SCALE, PIVOT[1] + p[1] * LINK_SCALE, z];

const CHAIN_Z = -0.145;
const ENGINE_SPROCKET: V3 = [-0.07, 0.38, CHAIN_Z];

// =========================================================================
// ホイール（ワイヤースポーク＋ブロックタイヤ）
// =========================================================================
function tireProfile(inner: number, outer: number, halfW: number): V2[] {
  const c = (inner + outer) / 2;
  const a = (outer - inner) / 2 - 0.006;
  const pts: V2[] = [];
  for (let i = 0; i <= 28; i++) {
    const t = (i / 28) * Math.PI * 2;
    const ct = Math.cos(t);
    pts.push([c + ct * a * (ct > 0 ? 1 : 0.7), Math.sin(t) * halfW]);
  }
  return pts;
}

function rimProfile(r: number, halfW: number): V2[] {
  return [
    [r - 0.014, -halfW],
    [r + 0.009, -halfW],
    [r + 0.009, -halfW + 0.006],
    [r - 0.004, -halfW + 0.01],
    [r - 0.006, 0],
    [r - 0.004, halfW - 0.01],
    [r + 0.009, halfW - 0.006],
    [r + 0.009, halfW],
    [r - 0.014, halfW],
    [r - 0.02, 0],
    [r - 0.014, -halfW],
  ];
}

/** 36本のスポークを1つの形状にまとめる（タンジェント組み） */
function spokesGeometry(rimR: number, hubR: number, flangeZ: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const n = 36;
  for (let i = 0; i < n; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const th = (i / n) * Math.PI * 2;
    const tr = th + side * 0.34 * (i % 4 < 2 ? 1 : -1);
    const a: V3 = [Math.cos(th) * hubR, Math.sin(th) * hubR, side * flangeZ];
    const b: V3 = [Math.cos(tr) * (rimR - 0.018), Math.sin(tr) * (rimR - 0.018), side * 0.008];
    const o = orient(a, b);
    const g = new THREE.CylinderGeometry(0.0022, 0.0022, o.len, 5);
    g.applyQuaternion(o.quat);
    g.translate(o.mid.x, o.mid.y, o.mid.z);
    parts.push(g);
  }
  return mergeGeometries(parts) as THREE.BufferGeometry;
}

/** ブロックパターンのトレッド */
function treadGeometry(outer: number, halfW: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const n = 44;
  for (let i = 0; i < n; i++) {
    for (const [row, z] of [
      [0, -halfW * 0.5],
      [1, halfW * 0.5],
      [2, 0],
    ] as const) {
      if (row === 2 && i % 2 === 1) continue;
      const a = ((i + (row === 1 ? 0.5 : 0)) / n) * Math.PI * 2;
      const g = new THREE.BoxGeometry(0.011, 0.034, row === 2 ? halfW * 0.5 : halfW * 0.6);
      g.translate(outer - 0.007, 0, 0);
      g.rotateZ(a);
      g.translate(0, 0, z);
      parts.push(g);
    }
  }
  return mergeGeometries(parts) as THREE.BufferGeometry;
}

function SpokeWheel({
  at,
  tire,
  discs,
  discR,
}: {
  at: V3;
  tire: { width: number; aspect: number; rim: number };
  /** ディスクを付ける z 位置 */
  discs: number[];
  discR: number;
}) {
  const m = useMats();
  const rimR = rimRadius(tire);
  const outer = tireRadius(tire);
  const halfW = (tire.width / 1000) * 0.5;
  const geo = useMemo(() => {
    const tireG = new THREE.LatheGeometry(
      tireProfile(rimR - 0.004, outer - 0.01, halfW).map(([r, h]) => new THREE.Vector2(r, h)),
      72,
    );
    tireG.rotateX(Math.PI / 2);
    const rimG = new THREE.LatheGeometry(
      rimProfile(rimR, halfW * 0.72).map(([r, h]) => new THREE.Vector2(r, h)),
      72,
    );
    rimG.rotateX(Math.PI / 2);
    return {
      tire: tireG,
      rim: rimG,
      tread: treadGeometry(outer - 0.004, halfW),
      spokes: spokesGeometry(rimR, 0.05, 0.045),
    };
  }, [rimR, outer, halfW]);
  const disc = useMemo(() => discShape(discR, discR - 0.04, 40), [discR]);
  return (
    <group position={at}>
      <mesh geometry={geo.tire} material={m.rubber} />
      <mesh geometry={geo.tread} material={m.rubber} />
      <mesh geometry={geo.rim} material={m.alu} />
      <mesh geometry={geo.spokes} material={m.chrome} />
      {/* ハブ */}
      <Lathe
        profile={[
          [0, -0.07],
          [0.035, -0.07],
          [0.058, -0.05],
          [0.058, -0.04],
          [0.04, -0.035],
          [0.032, 0],
          [0.04, 0.035],
          [0.058, 0.04],
          [0.058, 0.05],
          [0.035, 0.07],
          [0, 0.07],
        ]}
        a={[0, 0, -0.0001]}
        b={[0, 0, 1]}
        mat={m.alu}
      />
      <Rod a={[0, 0, -0.12]} b={[0, 0, 0.12]} r={0.011} mat={m.chrome} />
      {/* ブレーキディスク（φ310／φ256 のドリルドディスク） */}
      {discs.map((z) => (
        <group key={z}>
          <Extruded shape={disc} width={0.005} z={z} mat={m.chrome} curveSeg={48} />
          {[0, 1, 2, 3, 4, 5].map((k) => {
            const a = (k / 6) * Math.PI * 2;
            return (
              <mesh
                key={k}
                position={[Math.cos(a) * (discR - 0.055), Math.sin(a) * (discR - 0.055), z]}
                rotation={[Math.PI / 2, 0, 0]}
                material={m.darkMetal}
              >
                <cylinderGeometry args={[0.007, 0.007, 0.012, 10]} />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
}

// =========================================================================
// フロント（倒立フォーク・ハンドル・前輪）
// =========================================================================
const CLAMP_SHAPE = smoothShape([
  [-0.085, -0.035],
  [0.025, -0.145],
  [0.045, -0.115],
  [0.045, 0.115],
  [0.025, 0.145],
  [-0.085, 0.035],
]);

function FrontEnd() {
  const m = useMats();
  const legs = [-0.105, 0.105];
  return (
    <group>
      <group position={FRONT_AXLE} rotation={[0, 0, RAKE]}>
        {legs.map((z) => (
          <group key={z} position={[0, 0, z]}>
            {/* 倒立フォーク：上がアウターチューブ（ブロンズのアルマイト）、下がインナーチューブ */}
            <mesh position={[0, 0.69, 0]} material={m.anodized}>
              <cylinderGeometry args={[0.031, 0.029, 0.6, 28]} />
            </mesh>
            <mesh position={[0, 0.38, 0]} material={m.black}>
              <cylinderGeometry args={[0.032, 0.032, 0.03, 28]} />
            </mesh>
            <mesh position={[0, 0.2, 0]} material={m.chrome}>
              <cylinderGeometry args={[0.024, 0.024, 0.36, 28]} />
            </mesh>
            {/* アクスルブラケット */}
            <group position={[-0.01, 0.03, 0]}>
              <RoundedBox args={[0.07, 0.1, 0.05]} radius={0.012} material={m.darkMetal} />
            </group>
            {/* ラジアルマウントキャリパー */}
            <group position={[-0.11, 0.12, z > 0 ? -0.035 : 0.035]} rotation={[0, 0, -0.35]}>
              <RoundedBox args={[0.05, 0.13, 0.05]} radius={0.012} material={m.anodized} />
            </group>
            <mesh position={[0, 0.995, 0]} material={m.anodized}>
              <cylinderGeometry args={[0.022, 0.022, 0.03, 16]} />
            </mesh>
          </group>
        ))}
        {/* ブリッジ（上下） */}
        {[BOTTOM_CLAMP, TOP_CLAMP].map((y) => (
          <group key={y} position={[-0.03, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <Extruded shape={CLAMP_SHAPE} width={0.024} bevel={0.005} bevelSeg={2} mat={m.alu} />
          </group>
        ))}
      </group>

      {/* ハンドル：ライザー・テーパーバー・グリップ・ハンドガード・ミラー */}
      {[-0.04, 0.04].map((z) => (
        <Rod key={z} a={[0.33, 1.205, z]} b={[0.32, 1.272, z]} r={0.014} mat={m.alu} />
      ))}
      <Pipe
        points={[
          [0.235, 1.3, -0.43],
          [0.28, 1.29, -0.3],
          [0.315, 1.272, -0.13],
          [0.32, 1.27, 0],
          [0.315, 1.272, 0.13],
          [0.28, 1.29, 0.3],
          [0.235, 1.3, 0.43],
        ]}
        r={0.0125}
        mat={m.black}
      />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Rod a={[0.252, 1.297, 0.35 * s]} b={[0.228, 1.302, 0.45 * s]} r={0.018} mat={m.rubber} />
          {/* ハンドガード（パイプ＋樹脂シールド） */}
          <Pipe
            points={[
              [0.3, 1.275, 0.27 * s],
              [0.36, 1.28, 0.36 * s],
              [0.31, 1.3, 0.46 * s],
              [0.235, 1.3, 0.465 * s],
            ]}
            r={0.006}
            mat={m.alu}
          />
          <group position={[0.33, 1.29, 0.4 * s]} rotation={[0, 0.5 * s, 0]}>
            <RoundedBox args={[0.012, 0.075, 0.13]} radius={0.005} material={m.plastic} />
          </group>
          {/* スイッチボックス・レバー */}
          <group position={[0.29, 1.282, 0.29 * s]}>
            <RoundedBox args={[0.045, 0.04, 0.045]} radius={0.01} material={m.black} />
          </group>
          <Pipe
            points={[
              [0.3, 1.29, 0.28 * s],
              [0.34, 1.29, 0.33 * s],
              [0.325, 1.29, 0.42 * s],
            ]}
            r={0.005}
            mat={m.alu}
          />
          {/* ミラー */}
          <Pipe
            points={[
              [0.3, 1.29, 0.26 * s],
              [0.29, 1.39, 0.3 * s],
              [0.28, 1.47, 0.31 * s],
            ]}
            r={0.005}
            mat={m.black}
          />
          <group position={[0.28, 1.5, 0.32 * s]} rotation={[0, 0, 0.1]}>
            <RoundedBox args={[0.02, 0.065, 0.11]} radius={0.01} material={m.black} />
          </group>
        </group>
      ))}

      <SpokeWheel at={FRONT_AXLE} tire={SPEC.frontTire} discs={[-0.072, 0.072]} discR={0.155} />
    </group>
  );
}

// =========================================================================
// フレーム（鋼管ダイヤモンド）
// =========================================================================
function Frame() {
  const m = useMats();
  const R = 0.019;
  const F = link(GEOM.F);
  const S = link(GEOM.S);
  return (
    <group>
      {/* ステアリングヘッドパイプ */}
      <Lathe
        profile={[
          [0, 0],
          [0.036, 0],
          [0.036, 0.25],
          [0, 0.25],
        ]}
        a={HEAD_BOT}
        b={HEAD_TOP}
        mat={m.paint}
        seg={28}
      />
      {([1, -1] as const).map((s) => (
        <group key={s}>
          {/* メインパイプ（ヘッドからピボットへ） */}
          <Pipe
            points={[
              [0.35, 1.07, 0.03 * s],
              [0.22, 1.0, 0.11 * s],
              [0.02, 0.93, 0.13 * s],
              [-0.13, 0.82, 0.135 * s],
              [-0.172, 0.64, 0.13 * s],
              [-0.165, 0.45, 0.13 * s],
              [-0.155, 0.3, 0.12 * s],
            ]}
            r={R}
            mat={m.paint}
          />
          {/* フロントのダウンチューブ（エンジンハンガーへ） */}
          <Pipe
            points={[
              [0.39, 0.96, 0.025 * s],
              [0.34, 0.8, 0.07 * s],
              [0.3, 0.62, 0.1 * s],
              [0.27, 0.52, 0.11 * s],
            ]}
            r={0.016}
            mat={m.paint}
          />
          <Rod a={[0.15, 0.97, 0.125 * s]} b={[0.17, 0.79, 0.13 * s]} r={0.012} mat={m.paint} />
          {/* シートレールとステー（サブフレーム） */}
          <Pipe
            points={[
              [-0.13, 0.82, 0.12 * s],
              [-0.45, 0.835, 0.105 * s],
              [-0.8, 0.875, 0.085 * s],
              [-0.88, 0.875, 0.06 * s],
            ]}
            r={0.014}
            mat={m.paint}
          />
          <Pipe
            points={[
              [-0.17, 0.6, 0.125 * s],
              [-0.34, 0.71, 0.115 * s],
              [-0.52, 0.83, 0.1 * s],
            ]}
            r={0.013}
            mat={m.paint}
          />
          {/* ピボットプレート */}
          <group position={[-0.16, 0.41, 0.135 * s]}>
            <Extruded
              shape={smoothShape([
                [-0.05, -0.12],
                [0.04, -0.13],
                [0.07, 0.0],
                [0.04, 0.18],
                [-0.05, 0.16],
              ])}
              width={0.01}
              bevel={0.003}
              bevelSeg={1}
              mat={m.paint}
            />
          </group>
          {/* ステップ（ギザ付きのオフロードタイプ） */}
          <Rod a={[-0.13, 0.33, 0.14 * s]} b={[-0.13, 0.33, 0.25 * s]} r={0.013} mat={m.darkMetal} />
          {/* ショック上側マウントのブラケット */}
          <Rod a={[S[0], S[1], 0.05 * s]} b={[-0.3, 0.68, 0.115 * s]} r={0.011} mat={m.paint} />
        </group>
      ))}
      {/* クロスメンバー */}
      <Rod a={[F[0], F[1], -0.13]} b={[F[0], F[1], 0.13]} r={0.015} mat={m.paint} />
      <Rod a={[S[0], S[1], -0.05]} b={[S[0], S[1], 0.05]} r={0.013} mat={m.paint} />
      <Rod a={[-0.88, 0.875, -0.06]} b={[-0.88, 0.875, 0.06]} r={0.012} mat={m.paint} />
      <Rod a={[-0.17, 0.62, -0.125]} b={[-0.17, 0.62, 0.125]} r={0.014} mat={m.paint} />
    </group>
  );
}

// =========================================================================
// エンジン（水冷並列2気筒、270°クランク）
// =========================================================================
const CRANKCASE = smoothShape([
  [-0.13, 0.37],
  [-0.1, 0.3],
  [0.05, 0.28],
  [0.2, 0.3],
  [0.27, 0.37],
  [0.26, 0.5],
  [0.17, 0.575],
  [0.0, 0.585],
  [-0.12, 0.545],
]);
const CYL_TILT = -0.17; // 前傾約10°

function Engine() {
  const m = useMats();
  return (
    <group>
      <Extruded shape={CRANKCASE} width={0.26} bevel={0.02} bevelSeg={4} mat={m.paint} />
      {/* 右：クラッチカバー（アシスト＆スリッパー）、左：ジェネレーターカバー */}
      <Lathe
        profile={[
          [0, 0],
          [0.095, 0],
          [0.098, 0.014],
          [0.085, 0.036],
          [0, 0.04],
        ]}
        a={[0.1, 0.41, 0.15]}
        b={[0.1, 0.41, 0.3]}
        mat={m.alu}
      />
      <Lathe
        profile={[
          [0, 0],
          [0.086, 0],
          [0.088, 0.012],
          [0.076, 0.03],
          [0, 0.034],
        ]}
        a={[-0.03, 0.41, -0.15]}
        b={[-0.03, 0.41, -0.3]}
        mat={m.alu}
      />
      {/* オイルフィルター */}
      <Lathe
        profile={[
          [0, 0],
          [0.036, 0],
          [0.038, 0.06],
          [0.03, 0.07],
          [0, 0.07],
        ]}
        a={[0.25, 0.35, 0.06]}
        b={[0.33, 0.31, 0.06]}
        mat={m.black}
      />
      {/* シリンダー・ヘッド・ヘッドカバー（水冷なのでフィンはない） */}
      <group position={[0.1, 0.565, 0]} rotation={[0, 0, CYL_TILT]}>
        <group position={[0, 0.085, 0]}>
          <RoundedBox args={[0.17, 0.17, 0.3]} radius={0.02} material={m.paint} />
        </group>
        <group position={[0, 0.2, 0]}>
          <RoundedBox args={[0.2, 0.07, 0.32]} radius={0.015} material={m.alu} />
        </group>
        <group position={[0, 0.262, 0]}>
          <RoundedBox args={[0.18, 0.055, 0.3]} radius={0.022} material={m.black} />
        </group>
        {/* ヘッドカバーの意匠（オリジナル）：オレンジのライン */}
        <group position={[0.0, 0.292, 0]}>
          <RoundedBox args={[0.12, 0.008, 0.26]} radius={0.003} material={m.wire} />
        </group>
        {/* イグニッションコイル（2気筒ぶん） */}
        {[-0.075, 0.075].map((z) => (
          <mesh key={z} position={[0.02, 0.3, z]} material={m.darkMetal}>
            <cylinderGeometry args={[0.018, 0.018, 0.03, 16]} />
          </mesh>
        ))}
      </group>
      {/* 吸気：スロットルボディ（ライドバイワイヤ）→ エアボックス */}
      {[-0.075, 0.075].map((z) => (
        <Rod key={z} a={[0.04, 0.775, z]} b={[-0.04, 0.8, z]} r={0.024} mat={m.alu} />
      ))}
      <group position={[-0.06, 0.835, 0]}>
        <RoundedBox args={[0.18, 0.08, 0.26]} radius={0.02} material={m.plastic} />
      </group>
      {/* ドライブスプロケットカバー */}
      <group position={[-0.07, 0.39, -0.165]}>
        <Extruded
          shape={smoothShape([
            [-0.07, -0.05],
            [0.06, -0.06],
            [0.09, 0.02],
            [0.02, 0.08],
            [-0.07, 0.06],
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
// 冷却系（ラジエーター・ファン・ホース・ウォーターポンプ）
// =========================================================================
function radiatorFins(w: number, h: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 34; i++) {
    const g = new THREE.BoxGeometry(0.004, 0.0025, w);
    g.translate(0.022, -h / 2 + (i + 0.5) * (h / 34), 0);
    parts.push(g);
  }
  return mergeGeometries(parts) as THREE.BufferGeometry;
}

function Cooling() {
  const m = useMats();
  const fins = useMemo(() => radiatorFins(0.38, 0.29), []);
  return (
    <group>
      <group position={[0.37, 0.71, 0]} rotation={[0, 0, 0.17]}>
        {/* コア */}
        <group>
          <RoundedBox args={[0.04, 0.3, 0.4]} radius={0.006} material={m.darkMetal} />
        </group>
        <mesh geometry={fins} material={m.alu} />
        {/* 左右のサイドタンク */}
        {[-0.215, 0.215].map((z) => (
          <group key={z} position={[0, 0, z]}>
            <RoundedBox args={[0.05, 0.32, 0.035]} radius={0.01} material={m.alu} />
          </group>
        ))}
        {/* ファン（背面） */}
        <mesh position={[-0.04, 0, 0.07]} rotation={[0, 0, Math.PI / 2]} material={m.black}>
          <cylinderGeometry args={[0.1, 0.1, 0.03, 32]} />
        </mesh>
        <mesh position={[-0.06, 0, 0.07]} rotation={[0, 0, Math.PI / 2]} material={m.darkMetal}>
          <cylinderGeometry args={[0.03, 0.03, 0.03, 20]} />
        </mesh>
        {/* ラジエーターキャップ */}
        <mesh position={[0, 0.17, 0.15]} material={m.chrome}>
          <cylinderGeometry args={[0.02, 0.02, 0.02, 20]} />
        </mesh>
      </group>
      {/* ウォーターポンプ（左側下部） */}
      <Lathe
        profile={[
          [0, 0],
          [0.045, 0],
          [0.046, 0.02],
          [0.03, 0.04],
          [0, 0.042],
        ]}
        a={[0.16, 0.37, -0.15]}
        b={[0.16, 0.37, -0.3]}
        mat={m.alu}
      />
      {/* ホース：ヘッド → ラジエーター上部、ラジエーター下部 → ポンプ */}
      <Pipe
        points={[
          [0.22, 0.8, 0.0],
          [0.29, 0.86, -0.06],
          [0.35, 0.86, -0.15],
          [0.37, 0.84, -0.2],
        ]}
        r={0.016}
        mat={m.black}
      />
      <Pipe
        points={[
          [0.39, 0.575, -0.2],
          [0.34, 0.5, -0.2],
          [0.24, 0.4, -0.2],
          [0.17, 0.37, -0.19],
        ]}
        r={0.016}
        mat={m.black}
      />
      {/* リザーバータンク */}
      <group position={[0.26, 0.48, 0.19]}>
        <RoundedBox args={[0.07, 0.09, 0.04]} radius={0.01} material={m.glass} />
      </group>
      <group position={[0.26, 0.46, 0.19]}>
        <RoundedBox args={[0.06, 0.05, 0.03]} radius={0.008} material={m.wire} />
      </group>
    </group>
  );
}

// =========================================================================
// 排気系（2-1 集合、六角断面のオリジナルマフラー）
// =========================================================================
function Exhaust() {
  const m = useMats();
  const mufA: V3 = [-0.36, 0.38, 0.22];
  const mufDir: V3 = [-0.38, 0.19, 0];
  const len = Math.hypot(mufDir[0], mufDir[1]);
  const mufB: V3 = [mufA[0] + mufDir[0], mufA[1] + mufDir[1], mufA[2]];
  return (
    <group>
      {[-1, 1].map((s) => (
        <Pipe
          key={s}
          points={[
            [0.235, 0.735, 0.075 * s],
            [0.31, 0.64, 0.09 * s],
            [0.33, 0.44, 0.085 * s],
            [0.26, 0.27, 0.05 * s],
            [0.12, 0.235, 0.012 * s],
          ]}
          r={0.019}
          mat={m.chrome}
        />
      ))}
      <Pipe
        points={[
          [0.12, 0.235, 0],
          [-0.08, 0.235, 0.04],
          [-0.24, 0.29, 0.16],
          [-0.37, 0.375, 0.22],
        ]}
        r={0.026}
        mat={m.chrome}
      />
      {/* キャタライザーの膨らみ */}
      <Lathe
        profile={[
          [0, 0],
          [0.028, 0],
          [0.045, 0.03],
          [0.045, 0.13],
          [0.028, 0.16],
          [0, 0.16],
        ]}
        a={[0.06, 0.235, 0.008]}
        b={[-0.2, 0.24, 0.03]}
        mat={m.darkMetal}
      />
      {/* マフラー（六角断面＝ seg 6 の回転体） */}
      <Lathe
        profile={[
          [0, 0],
          [0.03, 0],
          [0.07, 0.05],
          [0.075, 0.3],
          [0.06, 0.36],
          [0.025, 0.37],
          [0.025, 0.4],
          [0, 0.4],
        ]}
        a={mufA}
        b={mufB}
        mat={m.darkMetal}
        seg={6}
      />
      {/* ヒートガード */}
      <group
        position={[mufA[0] + mufDir[0] * 0.45, mufA[1] + mufDir[1] * 0.45, 0.296]}
        rotation={[0, 0, Math.atan2(mufDir[1], mufDir[0]) + Math.PI]}
      >
        <RoundedBox args={[len * 0.55, 0.06, 0.008]} radius={0.003} material={m.alu} />
      </group>
    </group>
  );
}

// =========================================================================
// 燃料タンク（17 L）
// =========================================================================
const TANK_SHAPE = smoothShape([
  [0.3, 0.93],
  [0.27, 1.035],
  [0.17, 1.09],
  [0.02, 1.085],
  [-0.1, 1.03],
  [-0.13, 0.955],
  [-0.1, 0.905],
  [0.15, 0.9],
]);

function Tank() {
  const m = useMats();
  return (
    <group>
      <Extruded shape={TANK_SHAPE} width={0.24} bevel={0.05} bevelSeg={10} mat={m.paint} curveSeg={48} />
      {/* タンクのシーム（上下パネルの溶接線） */}
      {[-1, 1].map((s) => (
        <Pipe
          key={s}
          points={[
            [0.3, 0.965, 0.171 * s],
            [0.12, 0.96, 0.171 * s],
            [-0.05, 0.965, 0.171 * s],
          ]}
          r={0.0028}
          mat={m.black}
        />
      ))}
      {/* 給油口 */}
      <Lathe
        profile={[
          [0, 0],
          [0.048, 0],
          [0.05, 0.008],
          [0.042, 0.016],
          [0, 0.018],
        ]}
        a={[0.08, 1.133, 0]}
        b={[0.075, 1.25, 0]}
        mat={m.alu}
      />
      {/* ニーグリップラバー（オリジナルの斜めカット） */}
      {[-1, 1].map((s) => (
        <group key={s} position={[0, 0, 0.172 * s]}>
          <Extruded
            shape={smoothShape([
              [-0.08, 0.92],
              [0.05, 0.93],
              [0.0, 1.02],
              [-0.1, 1.0],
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
// カウル・スクリーン（オリジナルデザイン：鋭角なハーフカウル）
// =========================================================================
const SIDE_PANEL = smoothShape([
  [0.5, 1.17],
  [0.53, 1.03],
  [0.46, 0.87],
  [0.4, 0.66],
  [0.27, 0.6],
  [0.22, 0.78],
  [0.27, 0.96],
  [0.33, 1.14],
]);
const NOSE = smoothShape([
  [0.45, 1.22],
  [0.53, 1.17],
  [0.575, 1.08],
  [0.56, 1.0],
  [0.5, 1.0],
  [0.44, 1.08],
  [0.41, 1.2],
]);
const SCREEN: V2[] = [
  [0.455, 1.215],
  [0.462, 1.218],
  [0.37, 1.475],
  [0.362, 1.472],
];

function Fairing() {
  const m = useMats();
  const screen = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(...SCREEN[0]);
    for (const p of SCREEN.slice(1)) s.lineTo(...p);
    s.closePath();
    return s;
  }, []);
  return (
    <group>
      {/* サイドパネル（ラジエーターシュラウド一体） */}
      {[-1, 1].map((s) => (
        <group key={s} position={[0.36, 0, 0.215 * s]} rotation={[0, -0.12 * s, 0]}>
          <group position={[-0.36, 0, 0]}>
            <Extruded shape={SIDE_PANEL} width={0.012} bevel={0.006} bevelSeg={3} mat={m.paint} curveSeg={40} />
          </group>
        </group>
      ))}
      {/* サイドパネルの差し色（ダクト） */}
      {[-1, 1].map((s) => (
        <group key={s} position={[0.34, 0.78, 0.232 * s]} rotation={[0, -0.12 * s, -0.95]}>
          <RoundedBox args={[0.2, 0.025, 0.006]} radius={0.003} material={m.plastic} />
        </group>
      ))}
      {/* アッパーカウル（ノーズ） */}
      <Extruded shape={NOSE} width={0.26} bevel={0.02} bevelSeg={4} mat={m.paint} curveSeg={40} />
      {/* スクリーン（ポリカーボネート） */}
      <Extruded shape={screen} width={0.3} bevel={0.006} bevelSeg={2} mat={m.glass} />
      {/* スクリーンステー */}
      {[-0.09, 0.09].map((z) => (
        <Rod key={z} a={[0.4, 1.2, z]} b={[0.43, 1.3, z]} r={0.006} mat={m.black} />
      ))}
    </group>
  );
}

// =========================================================================
// シート・リアキャリア
// =========================================================================
const SEAT_SHAPE = smoothShape([
  [-0.08, 0.935],
  [-0.17, 0.87],
  [-0.38, 0.862],
  [-0.53, 0.905],
  [-0.8, 0.935],
  [-0.84, 0.9],
  [-0.78, 0.865],
  [-0.14, 0.845],
]);

function Seat() {
  const m = useMats();
  return (
    <group>
      <Extruded shape={SEAT_SHAPE} width={0.17} bevel={0.035} bevelSeg={6} mat={m.black} curveSeg={40} />
      {/* ステッチ（オレンジ） */}
      {[-1, 1].map((s) => (
        <Pipe
          key={s}
          points={[
            [-0.17, 0.9, 0.12 * s],
            [-0.38, 0.895, 0.12 * s],
            [-0.53, 0.935, 0.12 * s],
            [-0.78, 0.965, 0.115 * s],
          ]}
          r={0.0025}
          mat={m.wire}
        />
      ))}
      {/* リアキャリア（アルミ） */}
      <Pipe
        points={[
          [-0.62, 0.955, -0.12],
          [-0.98, 0.965, -0.1],
          [-1.0, 0.965, 0],
          [-0.98, 0.965, 0.1],
          [-0.62, 0.955, 0.12],
        ]}
        r={0.011}
        mat={m.alu}
      />
      <group position={[-0.86, 0.97, 0]}>
        <RoundedBox args={[0.24, 0.01, 0.18]} radius={0.004} material={m.black} />
      </group>
    </group>
  );
}

// =========================================================================
// 外装（フェンダー・サイドカバー・アンダーガード）
// =========================================================================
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
      {/* フロントフェンダー（タイヤに沿う低いタイプ） */}
      <Fender at={FRONT_AXLE} r={RF + 0.03} from={Math.PI * 0.12} to={Math.PI * 0.72} width={0.12} />
      {/* リアのインナーフェンダー */}
      <Fender at={REAR_AXLE} r={RR + 0.03} from={Math.PI * 0.42} to={Math.PI * 0.82} width={0.15} />
      {/* テールカウル・サイドカバー */}
      {[-1, 1].map((s) => (
        <group key={s} position={[0, 0, 0.115 * s]}>
          <Extruded
            shape={smoothShape([
              [-0.2, 0.68],
              [-0.13, 0.83],
              [-0.5, 0.86],
              [-0.92, 0.92],
              [-0.95, 0.87],
              [-0.55, 0.77],
              [-0.33, 0.68],
            ])}
            width={0.012}
            bevel={0.008}
            bevelSeg={3}
            mat={m.paint}
            curveSeg={40}
          />
        </group>
      ))}
      {/* ナンバープレートホルダー */}
      <group position={[-0.93, 0.74, 0]} rotation={[0, 0, -0.35]}>
        <RoundedBox args={[0.012, 0.15, 0.2]} radius={0.004} material={m.plastic} />
      </group>
      {/* アンダーガード（アルミ） */}
      <Extruded
        shape={smoothShape([
          [0.34, 0.31],
          [0.31, 0.215],
          [0.15, 0.185],
          [-0.12, 0.195],
          [-0.15, 0.26],
          [0.1, 0.235],
        ])}
        width={0.25}
        bevel={0.01}
        bevelSeg={2}
        mat={m.alu}
      />
    </group>
  );
}

// =========================================================================
// 電装（灯火・TFT メーター・バッテリー・ハーネス）
// =========================================================================
function Electrical() {
  const m = useMats();
  const tft = useMemo(
    () =>
      new THREE.MeshStandardMaterial({ color: '#0b1a2a', emissive: '#1e5f8a', emissiveIntensity: 0.6, roughness: 0.2 }),
    [],
  );
  return (
    <group>
      {/* ヘッドライト（オリジナル：上下2段のスリット形 LED） */}
      <group position={[0.548, 1.05, 0]}>
        <RoundedBox args={[0.05, 0.08, 0.2]} radius={0.015} material={m.black} />
      </group>
      {[1.075, 1.03].map((y, i) => (
        <group key={y} position={[0.574, y, 0]}>
          <RoundedBox args={[0.006, i === 0 ? 0.016 : 0.024, i === 0 ? 0.16 : 0.12]} radius={0.003} material={m.lens} />
        </group>
      ))}
      {/* TFT メーター */}
      <group position={[0.39, 1.3, 0]} rotation={[0, 0, -0.75]}>
        <RoundedBox args={[0.02, 0.1, 0.16]} radius={0.008} material={m.black} />
        <mesh position={[-0.011, 0, 0]} rotation={[0, -Math.PI / 2, 0]} material={tft}>
          <planeGeometry args={[0.14, 0.08]} />
        </mesh>
      </group>
      {/* ウインカー（前：カウル側面、後：テール） */}
      {(
        [
          [0.47, 1.06, 1, 1],
          [0.47, 1.06, -1, 1],
          [-0.92, 0.86, 1, -1],
          [-0.92, 0.86, -1, -1],
        ] as const
      ).map(([x, y, s, dir]) => (
        <group key={`${x}-${s}`} position={[x, y, (dir > 0 ? 0.235 : 0.12) * s]}>
          <RoundedBox args={[0.06, 0.018, 0.022]} radius={0.007} material={m.amberLens} />
        </group>
      ))}
      {/* テールランプ */}
      <group position={[-0.95, 0.92, 0]}>
        <RoundedBox args={[0.025, 0.035, 0.14]} radius={0.01} material={m.redLens} />
      </group>
      {/* バッテリー・ECU・ABS モジュレーター */}
      <group position={[-0.36, 0.73, 0]}>
        <RoundedBox args={[0.12, 0.1, 0.14]} radius={0.008} material={m.black} />
      </group>
      <group position={[-0.52, 0.8, 0]}>
        <RoundedBox args={[0.1, 0.025, 0.11]} radius={0.006} material={m.darkMetal} />
      </group>
      <group position={[-0.22, 0.56, 0.05]}>
        <RoundedBox args={[0.07, 0.06, 0.06]} radius={0.008} material={m.alu} />
      </group>
      {/* ワイヤーハーネス */}
      <Pipe
        points={[
          [-0.36, 0.79, 0.05],
          [-0.15, 0.86, 0.06],
          [0.1, 0.9, 0.07],
          [0.33, 1.02, 0.06],
          [0.5, 1.05, 0.04],
        ]}
        r={0.0055}
        mat={m.wire}
      />
      <Pipe
        points={[
          [-0.52, 0.82, -0.03],
          [-0.75, 0.88, -0.04],
          [-0.93, 0.9, -0.02],
        ]}
        r={0.004}
        mat={m.wire}
      />
    </group>
  );
}

// =========================================================================
// リア（スイングアーム・リンク式モノショック・後輪・チェーン）
// =========================================================================
const SPROCKET_REAR = gearShape(0.11, 42, 0.008, 0.05);
const SPROCKET_FRONT = gearShape(0.042, 16, 0.007, 0.012);
const SPRING = new Helix(0.033, 0.13, 7);

function MonoShock({ a, b }: { a: V3; b: V3 }) {
  const m = useMats();
  const o = useMemo(() => orient(a, b), [a, b]);
  const springGeo = useMemo(() => new THREE.TubeGeometry(SPRING, 200, 0.0055, 8, false), []);
  return (
    <group position={o.start} quaternion={o.quat}>
      <mesh position={[0, o.len * 0.35, 0]} material={m.chrome}>
        <cylinderGeometry args={[0.009, 0.009, o.len * 0.7, 12]} />
      </mesh>
      <mesh position={[0, o.len * 0.68, 0]} material={m.anodized}>
        <cylinderGeometry args={[0.024, 0.024, o.len * 0.55, 24]} />
      </mesh>
      <mesh geometry={springGeo} position={[0, o.len * 0.2, 0]} material={m.wire} />
      {/* リモートリザーバー */}
      <mesh position={[0.035, o.len * 0.82, 0]} material={m.anodized}>
        <cylinderGeometry args={[0.016, 0.016, 0.08, 16]} />
      </mesh>
      {[0, o.len].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.alu}>
          <torusGeometry args={[0.014, 0.006, 8, 20]} />
        </mesh>
      ))}
    </group>
  );
}

function RearEnd() {
  const m = useMats();
  const chain = useMemo<V3[]>(() => {
    const [fx, fy] = ENGINE_SPROCKET;
    const [rx, ry] = REAR_AXLE;
    const fr = 0.046;
    const rr = 0.113;
    const pts: V3[] = [];
    for (let i = 0; i <= 6; i++) {
      const a = Math.PI / 2 - (i / 6) * Math.PI;
      pts.push([fx + Math.cos(a) * fr, fy + Math.sin(a) * fr, CHAIN_Z]);
    }
    for (let i = 0; i <= 10; i++) {
      const a = -Math.PI / 2 - (i / 10) * Math.PI;
      pts.push([rx + Math.cos(a) * rr, ry + Math.sin(a) * rr, CHAIN_Z]);
    }
    return pts;
  }, []);
  const swingarm = useMemo(
    () =>
      smoothShape([
        [PIVOT[0] + 0.03, PIVOT[1] + 0.04],
        [PIVOT[0] + 0.03, PIVOT[1] - 0.045],
        [-0.45, 0.335],
        [REAR_AXLE[0] - 0.02, REAR_AXLE[1] - 0.02],
        [REAR_AXLE[0] - 0.02, REAR_AXLE[1] + 0.022],
        [-0.45, 0.415],
      ]),
    [],
  );
  const rocker = useMemo(() => {
    if (!LINK) return null;
    const s = new THREE.Shape();
    const [A, B, C] = [link(LINK.A), link(LINK.B), link(LINK.C)];
    s.moveTo(A[0], A[1]);
    s.lineTo(B[0], B[1]);
    s.lineTo(C[0], C[1]);
    s.closePath();
    return s;
  }, []);
  const F = link(GEOM.F);
  const S = link(GEOM.S);
  return (
    <group>
      {/* スイングアーム（アルミの異形断面） */}
      {[-0.115, 0.115].map((z) => (
        <group key={z} position={[0, 0, z]}>
          <Extruded shape={swingarm} width={0.03} bevel={0.006} bevelSeg={2} mat={m.alu} curveSeg={32} />
        </group>
      ))}
      <Rod a={[-0.3, 0.4, -0.115]} b={[-0.3, 0.4, 0.115]} r={0.02} mat={m.alu} />
      <Rod a={[PIVOT[0], PIVOT[1], -0.15]} b={[PIVOT[0], PIVOT[1], 0.15]} r={0.012} mat={m.chrome} />
      {/* リンク：ロッカー（2枚）・タイロッド（2本）・ショック */}
      {LINK && rocker && (
        <>
          {[-0.03, 0.03].map((z) => (
            <group key={z} position={[0, 0, z]}>
              <Extruded shape={rocker} width={0.012} bevel={0.004} bevelSeg={2} mat={m.darkMetal} />
            </group>
          ))}
          {[-0.045, 0.045].map((z) => (
            <Rod key={z} a={link(LINK.B, z)} b={[F[0], F[1], z]} r={0.009} mat={m.darkMetal} />
          ))}
          <MonoShock a={link(LINK.C)} b={S} />
        </>
      )}
      {/* チェーン引き・チェーンスライダー */}
      {[-0.115, 0.115].map((z) => (
        <group key={z} position={[REAR_AXLE[0] - 0.01, REAR_AXLE[1], z]}>
          <RoundedBox args={[0.06, 0.03, 0.04]} radius={0.006} material={m.anodized} />
        </group>
      ))}
      <group position={[-0.26, 0.44, -0.132]} rotation={[0, 0, -0.13]}>
        <RoundedBox args={[0.22, 0.02, 0.012]} radius={0.004} material={m.plastic} />
      </group>
      {/* 後輪・スプロケット・チェーン */}
      <SpokeWheel at={REAR_AXLE} tire={SPEC.rearTire} discs={[0.085]} discR={0.128} />
      <group position={[REAR_AXLE[0], REAR_AXLE[1], CHAIN_Z]}>
        <Extruded shape={SPROCKET_REAR} width={0.005} mat={m.darkMetal} curveSeg={12} />
      </group>
      <group position={ENGINE_SPROCKET}>
        <Extruded shape={SPROCKET_FRONT} width={0.008} mat={m.darkMetal} curveSeg={8} />
      </group>
      <Pipe points={chain} r={0.0068} closed tension={0.3} seg={240} mat={m.darkMetal} />
      {/* リアキャリパー */}
      <group position={[REAR_AXLE[0] + 0.03, REAR_AXLE[1] + 0.12, 0.085]} rotation={[0, 0, 0.3]}>
        <RoundedBox args={[0.04, 0.075, 0.04]} radius={0.008} material={m.darkMetal} />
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
    note: '17 L の大容量タンク。鋼板を深絞りでプレスし、上下のパネルをシーム溶接で合わせる。外観部品なので面ひずみの検査も厳しい。',
    dir: [0.02, 0.4, 0],
    color: '#c8461a',
    Model: Tank,
  },
  {
    id: 'frame',
    name: 'フレーム',
    area: 'frame',
    note: '鋼管のダイヤモンドフレーム。エンジンを強度部材として吊り下げ、ヘッドパイプとピボットの位置精度が走りの素直さを左右する。',
    dir: [0, 0, 0],
    color: '#3a4049',
    Model: Frame,
  },
  {
    id: 'engine',
    name: 'エンジン（並列2気筒）',
    area: 'engine',
    note: '水冷 DOHC 並列2気筒。270°クランクで、V型2気筒に近い鼓動感を出す。クランクケースはアルミダイカスト、シリンダーは精密な機械加工とホーニングで仕上げる。',
    dir: [0, -0.24, 0.6],
    color: '#2a2e34',
    Model: Engine,
  },
  {
    id: 'cooling',
    name: '冷却系（ラジエーター）',
    area: 'engine',
    note: 'エンジンの熱を冷却水で運び、ラジエーターで空気に捨てる。サーモスタットが水温を一定に保ち、渋滞では電動ファンが風を送る。',
    dir: [0.4, 0.05, -0.6],
    color: '#41474f',
    Model: Cooling,
  },
  {
    id: 'exhaust',
    name: '排気系',
    area: 'engine',
    note: '2本のエキゾーストパイプを車体の下で1本にまとめ（2-1 集合）、キャタライザーで排ガスを浄化する。六角断面のマフラーはプレスした板を溶接してつくる。',
    dir: [0, -0.14, 0.85],
    color: '#41474f',
    Model: Exhaust,
  },
  {
    id: 'fairing',
    name: 'カウル・スクリーン',
    area: 'exterior',
    note: '走行風から上半身を守るハーフカウル。樹脂の射出成形で外板をつくり、塗装する。スクリーンはポリカーボネートの板を熱で曲げて成形する。',
    dir: [0.45, 0.35, 0],
    color: '#e8e6e1',
    Model: Fairing,
  },
  {
    id: 'seat',
    name: 'シート・キャリア',
    area: 'exterior',
    note: '樹脂のベースにウレタンを発泡成形し、表皮を張る。長距離を走るアドベンチャーでは、座面の形と硬さの設計が疲れにくさを左右する。',
    dir: [-0.12, 0.36, 0],
    color: '#1d2026',
    Model: Seat,
  },
  {
    id: 'exterior',
    name: '外装（フェンダー・アンダーガード）',
    area: 'exterior',
    note: 'フェンダーとサイドカバーは樹脂の射出成形。エンジン下のアンダーガードはアルミ板のプレス成形で、悪路の石からエンジンを守る。',
    dir: [0, 0.04, -0.85],
    color: '#e8e6e1',
    Model: Exterior,
  },
  {
    id: 'electric',
    name: '電装（灯火・TFT・電子制御）',
    area: 'electric',
    note: 'ECU がライドバイワイヤ、トラクションコントロール、ABS を統合して制御する。ワイヤーハーネスは灯火・メーター・センサーを1本の束でつなぐ。',
    dir: [0.1, 0.45, -0.55],
    color: '#2c7a4b',
    Model: Electrical,
  },
  {
    id: 'front',
    name: 'フロント（倒立フォーク・ハンドル・前輪）',
    area: 'assembly',
    note: '21インチのスポークホイールと倒立フォーク。ダブルディスクとラジアルマウントキャリパーで強い制動力を受け止める。',
    dir: [0.55, 0, 0],
    color: '#1d2026',
    Model: FrontEnd,
  },
  {
    id: 'rear',
    name: 'リア（リンク式モノショック・後輪）',
    area: 'assembly',
    note: 'スイングアームの下のリンクを介して、1本のショックで後輪を支える。リンクの形で、ストロークに応じた硬さの変化（プログレッシブ特性）を設計できる。',
    dir: [-0.5, 0, 0],
    color: '#1d2026',
    mechanism: 'suspension-link',
    Model: RearEnd,
  },
];
