import { OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { at, computeTravel, GEOM, type Pose, staticPoint, type Travel, type Vec } from '../../lib/linkage';
import { Extruded, Helix, orient, polyShape, Rod, type V3 } from './geo';

/**
 * ローダウンリンクを 3D で見る。
 * リンクの形・寸法は、上の 2D シミュレーター（src/lib/linkage.ts）と同じ架空の機構。
 * 座標はスイングアームピボットが原点、x = 前方、y = 上、z = 左右（単位 m）。フレームを固定して、後輪が上下する。
 */

const LOWERING_MM = 12;
const TIRE_R = 0.31; // 後輪の半径（見た目のための仮の値）
const SIDE = 0.13; // フレームの左右の間隔の半分

type Mats = Record<'frame' | 'arm' | 'link' | 'pin' | 'shock' | 'spring' | 'tire' | 'rim', THREE.Material>;

function useMats(ghost: boolean): Mats {
  return useMemo(() => {
    const m = (color: string, metal = 0.3, rough = 0.5) =>
      new THREE.MeshStandardMaterial({
        color,
        metalness: metal,
        roughness: rough,
        transparent: ghost,
        opacity: ghost ? 0.28 : 1,
        depthWrite: !ghost,
      });
    return {
      frame: m('#5b6470', 0.4, 0.45),
      arm: m('#b9c0c8', 0.7, 0.3),
      link: m(ghost ? '#6b7785' : '#2f6fd6', 0.4, 0.4),
      pin: m('#d8dde3', 0.8, 0.25),
      shock: m('#c9a14a', 0.6, 0.35),
      spring: m(ghost ? '#8a96a3' : '#e2561d', 0.3, 0.4),
      tire: m('#26282c', 0, 0.85),
      rim: m('#9aa3ad', 0.7, 0.3),
    };
  }, [ghost]);
}

const v3 = (p: Vec, z = 0): V3 => [p[0], p[1], z];
const lerp2 = (p: Vec, q: Vec, k: number): Vec => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];

/** ショック（ロッド・ダンパー本体・ばね）。C（ロッカー側）から S（フレーム側）へ */
function Shock({ c, s, mats }: { c: Vec; s: Vec; mats: Mats }) {
  const o = useMemo(() => orient(v3(c), v3(s)), [c, s]);
  const spring = useMemo(() => new THREE.TubeGeometry(new Helix(0.03, 1, 7), 160, 0.005, 8, false), []);
  return (
    <group position={o.start} quaternion={o.quat}>
      <mesh position={[0, o.len * 0.25, 0]} material={mats.pin}>
        <cylinderGeometry args={[0.008, 0.008, o.len * 0.5, 12]} />
      </mesh>
      <mesh position={[0, o.len * 0.72, 0]} material={mats.shock}>
        <cylinderGeometry args={[0.022, 0.022, o.len * 0.56, 24]} />
      </mesh>
      <mesh geometry={spring} position={[0, o.len * 0.2, 0]} scale={[1, o.len * 0.6, 1]} material={mats.spring} />
    </group>
  );
}

/** フレーム側（固定）：ピボット、タイロッドの取付点 F、ショックの取付点 S */
function FrameStub({ mats }: { mats: Mats }) {
  const lo: Vec = [0.06, -0.13];
  const hi: Vec = [0.06, 0.21];
  const top: Vec = [GEOM.S[0], GEOM.S[1] + 0.07];
  return (
    <group>
      {/* 手前側（+z）のフレームは、リンクが隠れないように省略（奥側だけ描く） */}
      <Rod a={v3(lo, -SIDE)} b={v3(hi, -SIDE)} r={0.016} mat={mats.frame} />
      <Rod a={v3(hi, -SIDE)} b={v3(top, -SIDE)} r={0.016} mat={mats.frame} />
      <Rod a={v3(top, -SIDE)} b={v3(GEOM.S, -SIDE)} r={0.01} mat={mats.frame} />
      <Rod a={[0, 0, -SIDE]} b={v3([0.06, 0], -SIDE)} r={0.014} mat={mats.frame} />
      <Rod a={v3(GEOM.F, -SIDE)} b={v3([0.06, GEOM.F[1]], -SIDE)} r={0.01} mat={mats.frame} />
      <Rod a={[0, 0, -SIDE - 0.02]} b={[0, 0, SIDE + 0.02]} r={0.011} mat={mats.pin} />
      <Rod a={v3(GEOM.F, -SIDE)} b={v3(GEOM.F, 0.05)} r={0.006} mat={mats.pin} />
      <Rod a={v3(GEOM.S, -SIDE)} b={v3(GEOM.S, 0.03)} r={0.006} mat={mats.pin} />
    </group>
  );
}

/** 動く部分（スイングアーム・ロッカー・タイロッド・ショック・後輪） */
function Moving({ pose, mats }: { pose: Pose; mats: Mats }) {
  const rocker = useMemo(() => polyShape([pose.A, pose.B, pose.C]), [pose]);
  // ロッカーの支点を受ける、スイングアーム下の腕の付け根
  const root = lerp2([0, 0], pose.axle, GEOM.a / GEOM.Ls);
  // 左右をつなぐ棒は、ショックと当たらないよう後ろ寄りに
  const brace = lerp2([0, 0], pose.axle, 0.4);
  return (
    <group>
      {/* スイングアーム（左右 2 本と、つなぎの棒、ロッカーを受ける腕） */}
      {[-0.1, 0.1].map((z) => (
        <Rod key={z} a={[0, 0, z]} b={v3(pose.axle, z)} r={0.017} mat={mats.arm} />
      ))}
      <Rod a={v3(brace, -0.1)} b={v3(brace, 0.1)} r={0.013} mat={mats.arm} />
      {[-1, 1].map((k) => (
        <Rod key={k} a={v3(root, k * 0.1)} b={v3(pose.A, k * 0.045)} r={0.009} mat={mats.arm} />
      ))}
      {/* ロッカー（2 枚の三角板）。A = スイングアーム側の支点、B = タイロッド、C = ショック */}
      {[-0.026, 0.026].map((z) => (
        <Extruded key={z} shape={rocker} width={0.008} bevel={0.003} bevelSeg={1} z={z} mat={mats.link} />
      ))}
      <Rod a={v3(pose.A, -0.05)} b={v3(pose.A, 0.05)} r={0.006} mat={mats.pin} />
      <Rod a={v3(pose.B, -0.05)} b={v3(pose.B, 0.05)} r={0.006} mat={mats.pin} />
      <Rod a={v3(pose.C, -0.032)} b={v3(pose.C, 0.032)} r={0.006} mat={mats.pin} />
      {/* タイロッド（B → フレームの F）。ローダウンリンクはこの部品の長さを変える */}
      {[-0.04, 0.04].map((z) => (
        <Rod key={z} a={v3(pose.B, z)} b={v3(GEOM.F, z)} r={0.007} mat={mats.link} />
      ))}
      <Shock c={pose.C} s={GEOM.S} mats={mats} />
      {/* 後輪 */}
      <group position={v3(pose.axle)}>
        <mesh material={mats.tire}>
          <torusGeometry args={[TIRE_R - 0.05, 0.05, 16, 48]} />
        </mesh>
        <mesh material={mats.rim}>
          <torusGeometry args={[TIRE_R - 0.105, 0.008, 8, 48]} />
        </mesh>
        <Rod a={[0, 0, -0.115]} b={[0, 0, 0.115]} r={0.01} mat={mats.pin} />
      </group>
    </group>
  );
}

function Scene({ pose, ghost }: { pose: Pose; ghost: Pose | null }) {
  const solid = useMats(false);
  const faint = useMats(true);
  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[1.5, 2, 2]} intensity={1.4} />
      <directionalLight position={[-2, 1, -1]} intensity={0.5} />
      <FrameStub mats={solid} />
      <Moving pose={pose} mats={solid} />
      {ghost && <Moving pose={ghost} mats={faint} />}
      <OrbitControls makeDefault target={[-0.17, -0.02, 0]} enablePan={false} minDistance={0.35} maxDistance={2.2} />
    </>
  );
}

const btn = (on: boolean): React.CSSProperties => ({
  font: 'inherit',
  fontSize: '0.85rem',
  fontWeight: 700,
  padding: '6px 14px',
  borderRadius: 999,
  border: `1px solid ${on ? 'var(--accent)' : 'var(--line)'}`,
  background: on ? 'color-mix(in oklab, var(--accent) 14%, transparent)' : 'transparent',
  color: 'var(--ink)',
  cursor: 'pointer',
});

const td: React.CSSProperties = {
  textAlign: 'right',
  padding: '2px 0 2px 6px',
  fontWeight: 'inherit',
  whiteSpace: 'nowrap',
};

export default function LinkageView3D() {
  const [lowered, setLowered] = useState(true);
  const [xmm, setXmm] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);

  const stock = useMemo(() => computeTravel(GEOM.L0) as Travel, []);
  const low = useMemo(() => computeTravel(GEOM.L0 + LOWERING_MM / 1000) as Travel, []);
  const stStock = useMemo(() => staticPoint(stock), [stock]);
  const stLow = useMemo(() => staticPoint(low), [low]);
  const cur = lowered ? low : stock;
  const st = lowered ? stLow : stStock;
  const maxTravel = cur.rows[cur.rows.length - 1].x;
  const x = xmm === null ? st.sag : Math.min(xmm / 1000, maxTravel);
  const row = at(cur, x);
  // うすい色：純正のタイロッドで、1G で止まっているときの姿勢（2D シミュレーターと同じ比べ方）
  const ghostRow = at(stock, stStock.sag);
  const dropMm = (stLow.rideY - stStock.rideY) * 1000;

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const ph = ((now - t0) / 3200) * Math.PI * 2;
      setXmm(((1 - Math.cos(ph)) / 2) * maxTravel * 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, maxTravel]);

  const choose = (v: boolean) => {
    setLowered(v);
    if (!playing) setXmm(null);
  };

  return (
    <div className="card" style={{ padding: 16, margin: '1.6em 0' }}>
      <p className="tag">3D VIEW — リアサスペンションのリンク</p>
      <div
        style={{
          height: 'min(60vh, 420px)',
          minHeight: 300,
          marginTop: 8,
          borderRadius: 8,
          overflow: 'hidden',
          background: 'var(--paper-2, var(--card))',
          touchAction: 'none',
        }}
      >
        <Canvas camera={{ position: [0.12, 0.14, 0.82], fov: 40 }} dpr={[1, 2]}>
          <Scene pose={row.pose} ghost={lowered ? ghostRow.pose : null} />
        </Canvas>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
        <button type="button" style={btn(!lowered)} aria-pressed={!lowered} onClick={() => choose(false)}>
          純正のタイロッド
        </button>
        <button type="button" style={btn(lowered)} aria-pressed={lowered} onClick={() => choose(true)}>
          ローダウンリンク（+{LOWERING_MM} mm）
        </button>
        <button type="button" style={btn(playing)} aria-pressed={playing} onClick={() => setPlaying((p) => !p)}>
          {playing ? '止める' : '後輪を上下させる'}
        </button>
        <button
          type="button"
          style={btn(false)}
          onClick={() => {
            setPlaying(false);
            setXmm(null);
          }}
        >
          1G の位置へ
        </button>
      </div>
      <label style={{ display: 'block', marginTop: 12, fontSize: '0.88rem' }}>
        ホイールトラベル（伸び切りから）：<span className="mono">{(x * 1000).toFixed(0)} mm</span>
        <input
          type="range"
          min={0}
          max={Math.round(maxTravel * 1000)}
          step={1}
          value={Math.round(x * 1000)}
          onChange={(e) => {
            setPlaying(false);
            setXmm(Number(e.target.value));
          }}
          style={{ width: '100%', accentColor: 'var(--accent)' }}
        />
      </label>
      <table style={{ width: '100%', fontSize: '0.8rem', borderCollapse: 'collapse', marginTop: 8 }}>
        <thead>
          <tr style={{ color: 'var(--ink-soft)' }}>
            <th />
            <th style={td}>タイロッド</th>
            <th style={td}>ショック縮み</th>
            <th style={td}>レバー比</th>
          </tr>
        </thead>
        <tbody className="mono">
          <tr>
            <td style={{ whiteSpace: 'nowrap' }}>いま</td>
            <td style={td}>{(cur.L * 1000).toFixed(0)} mm</td>
            <td style={{ ...td, fontWeight: 700 }}>{(row.s * 1000).toFixed(1)} mm</td>
            <td style={{ ...td, fontWeight: 700 }}>{row.R.toFixed(2)}</td>
          </tr>
          {lowered && (
            <tr style={{ color: 'var(--ink-soft)' }}>
              <td style={{ whiteSpace: 'nowrap' }}>純正 1G</td>
              <td style={td}>{(stock.L * 1000).toFixed(0)} mm</td>
              <td style={td}>{(ghostRow.s * 1000).toFixed(1)} mm</td>
              <td style={td}>{ghostRow.R.toFixed(2)}</td>
            </tr>
          )}
        </tbody>
      </table>
      <p style={{ fontSize: '0.85rem', marginTop: 10 }}>
        ドラッグで回転、ホイールやピンチで拡大。フレーム（灰色）は固定で、後輪が上下します。リンクが見えるように、手前側のフレームは省いています。
        {lowered
          ? `「1G の位置へ」を押すと、ライダーが乗って止まったときの姿勢になります。表の「純正 1G」は、うすい色で重ねた純正の 1G の姿勢です。純正よりも後輪がフレームに近い位置で止まるので、そのぶん車体が下がります（このモデルでは約 ${Math.abs(dropMm).toFixed(0)} mm）。`
          : 'ローダウンリンクに切りかえると、純正の 1G の姿勢がうすい色で重なります。'}
      </p>
      <p style={{ fontSize: '0.78rem', color: 'var(--ink-soft)', marginTop: 4 }}>
        ※ リンクの形と寸法は、上のシミュレーターと同じ架空のものです。タイヤの大きさは見た目のための仮の値です。
      </p>
    </div>
  );
}
