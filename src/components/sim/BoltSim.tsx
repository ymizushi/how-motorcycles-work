import { useMemo, useState } from 'react';
import { Choice, Cols, Note, SimCard, Stack, Status } from './ui';

/**
 * ボルト締付けの軸力のばらつき（M8×1.25、強度区分 10.9 を想定）。
 *  トルク法：F = T / (K d)。トルク係数 K は摩擦（潤滑・表面）でばらつき、軸力のばらつきに直結する。
 *  塑性域締付け：降伏点を少し越えるまで回して止める（角度法・こう配法）。軸力はボルトの降伏軸力で決まり、
 *               摩擦のばらつきの影響が小さい。ねじりが加わる分、引張だけのときより低い軸力で降伏する。
 * 値は教育用の目安。乱数は毎回同じ列（擬似乱数）を使う。
 */

const D = 8; // mm
const AS = 36.6; // 有効断面積 mm²（M8×1.25）
const YIELD = 940; // MPa（10.9 の下限耐力）
const K_MEAN = 0.18;
const N = 400;

const SCATTER = [
  { value: 0.01, label: '小（潤滑を管理）' },
  { value: 0.02, label: '中' },
  { value: 0.035, label: '大（油・汚れが不ぞろい）' },
];

/** 再現性のある擬似乱数（mulberry32）と正規乱数 */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function normal(rand: () => number) {
  const u = Math.max(rand(), 1e-12);
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** ねじりを含めたときの降伏軸力 [kN]：σ_eq = √(σ² + 3τ²) = σy を、K から求めた τ/σ で解く（簡易） */
function yieldAxial(k: number, sy: number) {
  // ねじ部トルク ≒ 全トルクの約半分として τ/σ ≈ 0.5·k·d·F·16/(π d_s³) ÷ (F/As) を近似
  const ds = Math.sqrt((4 * AS) / Math.PI);
  const ratio = (0.5 * k * D * 16 * AS) / (Math.PI * ds ** 3);
  return (sy * AS) / Math.sqrt(1 + 3 * ratio * ratio) / 1000;
}

export default function BoltSim() {
  const [method, setMethod] = useState<'torque' | 'yield'>('torque');
  const [sd, setSd] = useState(0.02);

  const fyNominal = yieldAxial(K_MEAN, YIELD);
  const torque = (K_MEAN * (D / 1000) * fyNominal * 1000 * 0.7).toFixed(1); // 降伏の 70 % を狙うトルク [N·m]

  const r = useMemo(() => {
    const rand = rng(20261129);
    const T = Number(torque);
    const vals: number[] = [];
    for (let i = 0; i < N; i++) {
      const k = Math.max(0.08, K_MEAN + sd * normal(rand));
      const sy = YIELD * (1.06 + 0.03 * normal(rand)); // 実際の耐力は下限よりやや高く、±3 % ほどばらつく
      const fy = yieldAxial(k, sy);
      const fTorque = (T * (1 + 0.015 * normal(rand))) / (k * (D / 1000)) / 1000;
      vals.push(method === 'torque' ? Math.min(fTorque, fy) : fy * (1.0 + 0.01 * normal(rand)));
    }
    const mean = vals.reduce((a, b) => a + b, 0) / N;
    const s = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / (N - 1));
    return { vals, mean, s, min: Math.min(...vals), max: Math.max(...vals) };
  }, [method, sd, torque]);

  // ヒストグラム
  const lo = 10;
  const hi = 40;
  const bins = 30;
  const counts = new Array(bins).fill(0);
  for (const v of r.vals) {
    const b = Math.floor(((v - lo) / (hi - lo)) * bins);
    if (b >= 0 && b < bins) counts[b]++;
  }
  const cMax = Math.max(...counts, 1);
  const W = 320;
  const H = 150;
  const bw = (W - 20) / bins;
  const x = (v: number) => 10 + ((v - lo) / (hi - lo)) * (W - 20);

  const spread = (3 * r.s) / r.mean;
  return (
    <SimCard tag="同じ力で締めたのに、軸力がそろわない？">
      <Cols>
        <Stack>
          <Choice
            label="締め方"
            value={method}
            options={[
              { value: 'torque', label: `トルク法（${torque} N·m で止める）` },
              { value: 'yield', label: '塑性域締付け（角度法）' },
            ]}
            onChange={setMethod}
          />
          <Choice label="摩擦（トルク係数 K）のばらつき" value={sd} options={SCATTER} onChange={setSd} />
          <p style={{ fontSize: '0.85rem', margin: 0 }}>
            M8×1.25・強度区分 10.9 のボルトを <b>{N} 本</b> 締めたときの、締付け軸力の分布です。 トルク係数 K の平均は{' '}
            {K_MEAN}。
          </p>
        </Stack>
        <div>
          <svg
            viewBox={`0 0 ${W} ${H + 24}`}
            role="img"
            aria-label="締付け軸力のヒストグラム"
            style={{ width: '100%', height: 'auto' }}
          >
            <rect
              x={x(fyNominal * 1.0)}
              y="4"
              width={x(hi) - x(fyNominal)}
              height={H - 4}
              fill="color-mix(in oklab, var(--ng) 8%, transparent)"
            />
            <text x={x(fyNominal) + 4} y="16" fontSize="9.5" fill="var(--ng)">
              降伏域
            </text>
            {counts.map((c, i) => (
              <rect
                // biome-ignore lint/suspicious/noArrayIndexKey: 固定長のビン
                key={i}
                x={10 + i * bw + 0.5}
                y={H - (c / cMax) * (H - 24)}
                width={bw - 1}
                height={(c / cMax) * (H - 24)}
                fill="var(--accent)"
              />
            ))}
            <line x1="10" x2={W - 10} y1={H} y2={H} stroke="var(--ink-soft)" />
            {[10, 15, 20, 25, 30, 35, 40].map((t) => (
              <text
                key={t}
                x={x(t)}
                y={H + 13}
                textAnchor="middle"
                fontSize="9.5"
                className="mono"
                fill="var(--ink-soft)"
              >
                {t}
              </text>
            ))}
            <text x={W / 2} y={H + 24} textAnchor="middle" fontSize="10" fill="var(--ink-soft)">
              締付け軸力 [kN]
            </text>
          </svg>
        </div>
      </Cols>
      <Status
        ok={spread < 0.15}
        title={`平均 ${r.mean.toFixed(1)} kN、ばらつき ±${(spread * 100).toFixed(0)} %（±3σ）、最小 ${r.min.toFixed(1)} 〜 最大 ${r.max.toFixed(1)} kN`}
      >
        {method === 'torque'
          ? 'トルク法では、回す力の大部分がねじ面と座面の摩擦に消え、ボルトを伸ばす（軸力を生む）のに使われるのは 1〜2 割ほど。摩擦が少し変わるだけで軸力は大きくばらつきます。ばらつきの下側でも緩まないよう、平均は低めに狙うしかありません。'
          : '塑性域締付けでは、ボルトが降伏し始めたところで止めるので、軸力は材料の強さでほぼ決まり、摩擦の影響を受けにくくなります。そのぶんボルトはわずかに伸びたままになるため、再使用できないと指定されることがあります。'}
      </Status>
      <Note>
        ※ 簡易モデルです。トルク係数・耐力のばらつきは教育用の仮定値で、実際の値は JIS B 1083 の考え方に沿って、
        締付け試験（JIS B 1084）で確かめます。ねじ部のねじりは「全トルクの約半分がねじ面に働く」として近似しています。
      </Note>
    </SimCard>
  );
}
