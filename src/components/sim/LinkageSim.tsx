import { useEffect, useId, useMemo, useState } from 'react';
import {
  at,
  computeTravel,
  GEOM,
  PHYS,
  type Pose,
  staticPoint,
  stepResponse,
  type Travel,
  type Vec,
} from '../../lib/linkage';
import LineChart from './LineChart';

/**
 * ローダウンリンク・シミュレーター。
 * タイロッド長を変えると、リンク機構の動き・レバー比・ホイールレート・段差での揺れ方が変わる。
 */

const LOWERING_MM = 12;

// ---- 機構図（m → SVG 座標） -----------------------------------------
const SCALE = 700;
const ORIGIN: Vec = [540, 118];
const P = ([x, y]: Vec): Vec => [ORIGIN[0] + x * SCALE, ORIGIN[1] - y * SCALE];
const pt = (v: Vec) => `${P(v)[0].toFixed(1)},${P(v)[1].toFixed(1)}`;

function Spring({ from, to }: { from: Vec; to: Vec }) {
  const a = P(from);
  const b = P(to);
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const pts: string[] = [];
  const s0 = 0.22;
  const s1 = 0.92;
  const coils = 9;
  pts.push(`${a[0] + ux * len * s0},${a[1] + uy * len * s0}`);
  for (let i = 0; i <= coils * 2; i++) {
    const t = s0 + ((s1 - s0) * i) / (coils * 2);
    const w = i === 0 || i === coils * 2 ? 0 : i % 2 ? 11 : -11;
    pts.push(`${a[0] + ux * len * t + nx * w},${a[1] + uy * len * t + ny * w}`);
  }
  return (
    <g>
      {/* ダンパー本体（下側）とロッド（上側） */}
      <line
        x1={a[0]}
        y1={a[1]}
        x2={a[0] + ux * len * 0.55}
        y2={a[1] + uy * len * 0.55}
        stroke="var(--ink-soft)"
        strokeWidth={3}
      />
      <line
        x1={a[0] + ux * len * 0.5}
        y1={a[1] + uy * len * 0.5}
        x2={b[0]}
        y2={b[1]}
        stroke="var(--ink)"
        strokeWidth={9}
        strokeLinecap="round"
        opacity={0.85}
      />
      <polyline points={pts.join(' ')} fill="none" stroke="var(--accent)" strokeWidth={2.4} strokeLinejoin="round" />
    </g>
  );
}

function Mechanism({ pose, ghost, lowered }: { pose: Pose; ghost: Pose | null; lowered: boolean }) {
  const hatch = (v: Vec) => {
    const [x, y] = P(v);
    return (
      <g>
        <path d={`M${x} ${y} l-9 14 h18 z`} fill="var(--paper-2)" stroke="var(--ink-soft)" strokeWidth={1} />
        <circle cx={x} cy={y} r={4} fill="var(--card)" stroke="var(--ink)" strokeWidth={1.5} />
      </g>
    );
  };
  const joint = (v: Vec) => (
    <circle cx={P(v)[0]} cy={P(v)[1]} r={3.5} fill="var(--card)" stroke="var(--ink)" strokeWidth={1.5} />
  );
  const pivot: Vec = [0, 0];
  return (
    <svg
      viewBox="0 0 640 300"
      role="img"
      aria-label="リンク式リアサスペンションの機構図"
      style={{ width: '100%', height: 'auto', display: 'block' }}
    >
      <defs>
        <clipPath id="mech-clip">
          <rect x="0" y="0" width="640" height="300" />
        </clipPath>
      </defs>
      <g clipPath="url(#mech-clip)">
        {/* フレーム（固定側） */}
        <polyline
          points={`${pt(GEOM.S)} ${pt([0.02, 0.18])} ${pt([0.06, 0.02])} ${pt(GEOM.F)}`}
          fill="none"
          stroke="var(--line)"
          strokeWidth={10}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <text x={P([0.03, 0.2])[0]} y={P([0.03, 0.2])[1] - 6} fontSize={11} fill="var(--ink-soft)">
          フレーム
        </text>

        {/* 後輪（外形のみ） */}
        <circle
          cx={P(pose.axle)[0]}
          cy={P(pose.axle)[1]}
          r={0.31 * SCALE}
          fill="none"
          stroke="var(--line)"
          strokeWidth={14}
          opacity={0.6}
        />
        <circle cx={P(pose.axle)[0]} cy={P(pose.axle)[1]} r={6} fill="var(--ink)" />

        {/* 比較用：純正の 1G 姿勢 */}
        {ghost && (
          <g opacity={0.55}>
            <line
              x1={P(pivot)[0]}
              y1={P(pivot)[1]}
              x2={P(ghost.axle)[0]}
              y2={P(ghost.axle)[1]}
              stroke="var(--ink-soft)"
              strokeWidth={2}
              strokeDasharray="5 4"
            />
            <circle
              cx={P(ghost.axle)[0]}
              cy={P(ghost.axle)[1]}
              r={5}
              fill="none"
              stroke="var(--ink-soft)"
              strokeWidth={1.5}
              strokeDasharray="3 2"
            />
            <text x={P(ghost.axle)[0] + 8} y={P(ghost.axle)[1] + 16} fontSize={10.5} fill="var(--ink-soft)">
              純正の1G位置
            </text>
          </g>
        )}

        {/* スイングアーム */}
        <line
          x1={P(pivot)[0]}
          y1={P(pivot)[1]}
          x2={P(pose.axle)[0]}
          y2={P(pose.axle)[1]}
          stroke="var(--ink)"
          strokeWidth={10}
          strokeLinecap="round"
        />
        <line
          x1={P(pivot)[0]}
          y1={P(pivot)[1]}
          x2={P(pose.A)[0]}
          y2={P(pose.A)[1]}
          stroke="var(--ink)"
          strokeWidth={5}
        />

        {/* ショック */}
        <Spring from={pose.C} to={GEOM.S} />

        {/* タイロッド */}
        <line
          x1={P(pose.B)[0]}
          y1={P(pose.B)[1]}
          x2={P(GEOM.F)[0]}
          y2={P(GEOM.F)[1]}
          stroke={lowered ? 'var(--accent)' : 'var(--cyan)'}
          strokeWidth={6}
          strokeLinecap="round"
        />

        {/* ロッカー（三角リンク） */}
        <polygon
          points={`${pt(pose.A)} ${pt(pose.B)} ${pt(pose.C)}`}
          fill="color-mix(in oklab, var(--cyan) 30%, var(--card))"
          stroke="var(--ink)"
          strokeWidth={1.5}
          strokeLinejoin="round"
        />

        {hatch(pivot)}
        {hatch(GEOM.F)}
        {hatch(GEOM.S)}
        {joint(pose.A)}
        {joint(pose.B)}
        {joint(pose.C)}

        {/* ラベル */}
        <text x={P(GEOM.S)[0] - 70} y={P(GEOM.S)[1] + 4} fontSize={11} fill="var(--ink)">
          ショック
        </text>
        <text
          x={P(GEOM.F)[0]}
          y={P(GEOM.F)[1] + 32}
          textAnchor="middle"
          fontSize={11}
          fill={lowered ? 'var(--accent)' : 'var(--cyan)'}
          fontWeight={700}
        >
          タイロッド{lowered ? '（ローダウン）' : ''}
        </text>
        <text x={P(pose.C)[0] - 12} y={P(pose.C)[1] + 4} textAnchor="end" fontSize={11} fill="var(--ink)">
          ロッカー
        </text>
        <text x={P(pivot)[0] + 12} y={P(pivot)[1] - 8} fontSize={11} fill="var(--ink-soft)">
          ピボット
        </text>
        <text x={P(pose.axle)[0] + 10} y={P(pose.axle)[1] - 10} fontSize={11} fill="var(--ink-soft)">
          後輪アクスル
        </text>
      </g>
    </svg>
  );
}

function pct(a: number, b: number) {
  const v = (b / a - 1) * 100;
  if (Math.abs(v) < 0.5) return '±0%';
  return `${v >= 0 ? '+' : ''}${v.toFixed(0)}%`;
}

export default function LinkageSim() {
  const [dLmm, setDLmm] = useState(LOWERING_MM);
  const [xmm, setXmm] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const idL = useId();
  const idX = useId();

  const stock = useMemo(() => computeTravel(GEOM.L0) as Travel, []);
  const cur = useMemo(() => computeTravel(GEOM.L0 + dLmm / 1000) as Travel, [dLmm]);
  const stStock = useMemo(() => staticPoint(stock), [stock]);
  const stCur = useMemo(() => staticPoint(cur), [cur]);
  const respStock = useMemo(() => stepResponse(stock), [stock]);
  const respCur = useMemo(() => stepResponse(cur), [cur]);

  const maxTravel = cur.rows[cur.rows.length - 1].x;
  const x = xmm === null ? stCur.sag : Math.min(xmm / 1000, maxTravel);
  const row = at(cur, x);
  const ghost = dLmm !== 0 ? at(stock, stStock.sag).pose : null;

  // 「動かす」：ホイールトラベルを往復させる
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const ph = ((now - t0) / 2600) * Math.PI * 2;
      setXmm(((1 - Math.cos(ph)) / 2) * maxTravel * 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, maxTravel]);

  const toMM = (t: Travel, f: (r: Travel['rows'][number]) => number): [number, number][] =>
    t.rows
      .slice(2, -2)
      .filter((_, i) => i % 3 === 0)
      .map((r) => [r.x * 1000, f(r)]);

  const lowered = dLmm !== 0;
  const curLabel = lowered ? `ローダウン（+${dLmm} mm）` : '純正';

  const stats = [
    {
      k: '車体の高さ（純正比）',
      a: '±0 mm',
      b: `${((stCur.rideY - stStock.rideY) * 1000).toFixed(0)} mm`,
      d: '',
    },
    {
      k: '1Gでの沈み込み（サグ）',
      a: `${(stStock.sag * 1000).toFixed(0)} mm`,
      b: `${(stCur.sag * 1000).toFixed(0)} mm`,
      d: pct(stStock.sag, stCur.sag),
    },
    { k: 'レバー比 R（サグ位置）', a: stStock.R.toFixed(2), b: stCur.R.toFixed(2), d: pct(stStock.R, stCur.R) },
    {
      k: 'ホイールレート k_w',
      a: `${(stStock.kw / 1000).toFixed(1)} N/mm`,
      b: `${(stCur.kw / 1000).toFixed(1)} N/mm`,
      d: pct(stStock.kw, stCur.kw),
    },
    {
      k: '固有振動数 f_n',
      a: `${stStock.fn.toFixed(2)} Hz`,
      b: `${stCur.fn.toFixed(2)} Hz`,
      d: pct(stStock.fn, stCur.fn),
    },
    { k: '減衰比 ζ', a: stStock.zeta.toFixed(3), b: stCur.zeta.toFixed(3), d: pct(stStock.zeta, stCur.zeta) },
    {
      k: '残りストローク（サグから）',
      a: `${((stock.rows[stock.rows.length - 1].x - stStock.sag) * 1000).toFixed(0)} mm`,
      b: `${((maxTravel - stCur.sag) * 1000).toFixed(0)} mm`,
      d: pct(stock.rows[stock.rows.length - 1].x - stStock.sag, maxTravel - stCur.sag),
    },
  ];

  const btn = (active: boolean) => ({
    font: 'inherit',
    fontSize: '0.85rem',
    fontWeight: 700,
    padding: '6px 14px',
    borderRadius: 999,
    border: `1px solid ${active ? 'var(--accent)' : 'var(--line)'}`,
    background: active ? 'color-mix(in oklab, var(--accent) 14%, transparent)' : 'transparent',
    color: 'var(--ink)',
    cursor: 'pointer',
  });

  return (
    <div className="card" style={{ padding: 20, margin: '1.4em 0' }}>
      <div className="tag">SIMULATOR — ローダウンリンクで何が変わる？</div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
        <button type="button" style={btn(dLmm === 0)} onClick={() => setDLmm(0)} aria-pressed={dLmm === 0}>
          純正リンク
        </button>
        <button
          type="button"
          style={btn(dLmm === LOWERING_MM)}
          onClick={() => setDLmm(LOWERING_MM)}
          aria-pressed={dLmm === LOWERING_MM}
        >
          ローダウンリンク（+{LOWERING_MM} mm）
        </button>
      </div>

      <div style={{ display: 'grid', gap: 18, marginTop: 14 }}>
        <div>
          <Mechanism pose={row.pose} ghost={ghost} lowered={lowered} />
          <div
            style={{
              display: 'grid',
              gap: 10,
              marginTop: 8,
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            }}
          >
            <div>
              <label htmlFor={idL} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem' }}>
                <span>タイロッド長の変更 ΔL</span>
                <b className="mono">
                  {dLmm >= 0 ? '+' : ''}
                  {dLmm} mm
                </b>
              </label>
              <input
                id={idL}
                type="range"
                min={0}
                max={16}
                step={1}
                value={dLmm}
                onChange={(e) => setDLmm(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent)' }}
              />
            </div>
            <div>
              <label htmlFor={idX} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem' }}>
                <span>ホイールトラベル x</span>
                <b className="mono">
                  {(x * 1000).toFixed(0)} mm（R = {row.R.toFixed(2)}）
                </b>
              </label>
              <input
                id={idX}
                type="range"
                min={0}
                max={Math.floor(maxTravel * 1000)}
                step={1}
                value={Math.round(x * 1000)}
                onChange={(e) => {
                  setPlaying(false);
                  setXmm(Number(e.target.value));
                }}
                style={{ width: '100%', accentColor: 'var(--accent)' }}
              />
              <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                <button type="button" style={btn(playing)} onClick={() => setPlaying((p) => !p)} aria-pressed={playing}>
                  {playing ? '■ 止める' : '▶ 動かす'}
                </button>
                <button
                  type="button"
                  style={btn(false)}
                  onClick={() => {
                    setPlaying(false);
                    setXmm(null);
                  }}
                >
                  1G（サグ）位置へ
                </button>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
          <LineChart
            title="レバー比 R = dx/ds"
            series={[
              { label: '純正', points: toMM(stock, (r) => r.R), color: 'var(--ink-soft)', dashed: true },
              ...(lowered ? [{ label: curLabel, points: toMM(cur, (r) => r.R), color: 'var(--accent)' }] : []),
            ]}
            x={{ min: 0, max: 150, label: 'ホイールトラベル x [mm]', ticks: [0, 50, 100, 150] }}
            y={{ min: 2.2, max: 3.4, label: 'R', ticks: [2.2, 2.6, 3.0, 3.4], fmt: (v) => v.toFixed(1) }}
            markers={[{ x: x * 1000, color: 'var(--cyan)', label: '現在のトラベル' }]}
          />
          <LineChart
            title="ホイールレート k_w = dF_w/dx"
            series={[
              { label: '純正', points: toMM(stock, (r) => r.kw / 1000), color: 'var(--ink-soft)', dashed: true },
              ...(lowered ? [{ label: curLabel, points: toMM(cur, (r) => r.kw / 1000), color: 'var(--accent)' }] : []),
            ]}
            x={{ min: 0, max: 150, label: 'ホイールトラベル x [mm]', ticks: [0, 50, 100, 150] }}
            y={{ min: 10, max: 30, label: 'k_w [N/mm]', ticks: [10, 15, 20, 25, 30] }}
            markers={[
              { x: stStock.sag * 1000, color: 'var(--ink-soft)', label: '純正のサグ' },
              ...(lowered ? [{ x: stCur.sag * 1000, color: 'var(--accent)', label: 'ローダウンのサグ' }] : []),
            ]}
          />
        </div>
      </div>

      <div style={{ marginTop: 18 }}>
        <LineChart
          title="段差（高さ30 mm）に乗り上げたときの車体の上下動"
          height={210}
          width={640}
          series={[
            {
              label: '純正',
              points: respStock.points.map(([t, z]) => [t, z * 1000]),
              color: 'var(--ink-soft)',
              dashed: true,
            },
            ...(lowered
              ? [{ label: curLabel, points: respCur.points.map(([t, z]) => [t, z * 1000]), color: 'var(--accent)' }]
              : []),
          ]}
          x={{ min: 0, max: 1.2, label: '時間 t [s]', ticks: [0, 0.3, 0.6, 0.9, 1.2], fmt: (v) => v.toFixed(1) }}
          y={{ min: -10, max: 45, label: '車体の変位 z [mm]', ticks: [0, 15, 30, 45] }}
        />
      </div>

      <div style={{ overflowX: 'auto', marginTop: 16 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
          <thead>
            <tr>
              {['', '純正', curLabel, '変化'].map((h) => (
                <th
                  key={h}
                  style={{
                    textAlign: 'left',
                    padding: '6px 8px',
                    borderBottom: '2px solid var(--ink)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {stats.map((s) => (
              <tr key={s.k}>
                <td style={{ padding: '6px 8px', borderBottom: '1px solid var(--line)' }}>{s.k}</td>
                <td
                  className="mono"
                  style={{ padding: '6px 8px', borderBottom: '1px solid var(--line)', whiteSpace: 'nowrap' }}
                >
                  {s.a}
                </td>
                <td
                  className="mono"
                  style={{
                    padding: '6px 8px',
                    borderBottom: '1px solid var(--line)',
                    whiteSpace: 'nowrap',
                    fontWeight: 700,
                  }}
                >
                  {s.b}
                </td>
                <td
                  className="mono"
                  style={{ padding: '6px 8px', borderBottom: '1px solid var(--line)', color: 'var(--accent)' }}
                >
                  {lowered ? s.d : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: '0.78rem', color: 'var(--ink-soft)', marginTop: 8 }}>
        ※ 架空の車両による教育用モデルです（ばね上質量 {PHYS.m} kg、ばね定数 {PHYS.ks / 1000} N/mm、プリロード{' '}
        {PHYS.preload * 1000} mm、減衰係数 {PHYS.cs.toLocaleString()}{' '}
        N·s/m、タイヤは剛体）。運動方程式を4次のルンゲ＝クッタ法で数値的に解いています。
      </p>
    </div>
  );
}
