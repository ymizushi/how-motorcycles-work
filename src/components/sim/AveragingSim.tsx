import { useId, useMemo, useState } from 'react';

/**
 * 誤差の平均化効果：N 個の接触点のばらばらな誤差を平均すると、ばらつきは σ/√N に小さくなる。
 * 精度の低い道具から、より精度の高いものを生み出せる理由の一つ。
 */

const SIGMA = 10; // µm（1点ごとの誤差のばらつき）
const TRIALS = 400;

/** 再現性のある疑似乱数（描画のたびに結果が揺れないように） */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function gauss(rnd: () => number) {
  const u = Math.max(rnd(), 1e-12);
  const v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export default function AveragingSim() {
  const [n, setN] = useState(16);
  const [seed, setSeed] = useState(7);
  const id = useId();

  const { means, std } = useMemo(() => {
    const rnd = mulberry32(seed);
    const ms: number[] = [];
    for (let t = 0; t < TRIALS; t++) {
      let s = 0;
      for (let i = 0; i < n; i++) s += gauss(rnd) * SIGMA;
      ms.push(s / n);
    }
    const mu = ms.reduce((a, b) => a + b, 0) / ms.length;
    const sd = Math.sqrt(ms.reduce((a, b) => a + (b - mu) ** 2, 0) / ms.length);
    return { means: ms, std: sd };
  }, [n, seed]);

  // ヒストグラム（-30〜+30 µm）
  const bins = 30;
  const lo = -30;
  const hi = 30;
  const counts = new Array(bins).fill(0) as number[];
  for (const m of means) {
    const k = Math.floor(((m - lo) / (hi - lo)) * bins);
    if (k >= 0 && k < bins) counts[k]++;
  }
  const maxC = Math.max(...counts, 1);
  const W = 320;
  const H = 130;

  return (
    <div className="card" style={{ padding: 20, margin: '1.4em 0' }}>
      <div className="tag">SIMULATOR — 誤差は平均すると小さくなる</div>
      <div
        style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', marginTop: 12 }}
      >
        <div style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
          <p style={{ margin: 0, fontSize: '0.9rem' }}>
            1か所ごとの誤差がばらばら（標準偏差 {SIGMA} µm）な接触点を N 個使い、その平均の誤差を {TRIALS}{' '}
            回ためしてみます。
          </p>
          <div>
            <label htmlFor={id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
              <span>接触点の数 N</span>
              <b className="mono">{n}</b>
            </label>
            <input
              id={id}
              type="range"
              min={1}
              max={100}
              step={1}
              value={n}
              onChange={(e) => setN(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--accent)' }}
            />
          </div>
          <table style={{ fontSize: '0.88rem', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td style={{ padding: '4px 0' }}>平均の誤差のばらつき（実験）</td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                  {std.toFixed(2)} µm
                </td>
              </tr>
              <tr>
                <td style={{ padding: '4px 0' }}>理論値 σ/√N</td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 700, color: 'var(--accent)' }}>
                  {(SIGMA / Math.sqrt(n)).toFixed(2)} µm
                </td>
              </tr>
            </tbody>
          </table>
          <button
            type="button"
            onClick={() => setSeed((s) => s + 1)}
            style={{
              justifySelf: 'start',
              font: 'inherit',
              fontSize: '0.85rem',
              fontWeight: 700,
              padding: '6px 14px',
              borderRadius: 999,
              border: '1px solid var(--line)',
              background: 'transparent',
              color: 'var(--ink)',
              cursor: 'pointer',
            }}
          >
            もう一度ためす
          </button>
        </div>
        <figure style={{ margin: 0 }}>
          <svg
            viewBox={`0 0 ${W} ${H + 24}`}
            role="img"
            aria-label="平均の誤差の分布"
            style={{ width: '100%', height: 'auto' }}
          >
            <title>平均の誤差の分布</title>
            {counts.map((c, i) => {
              const bw = W / bins;
              const h = (c / maxC) * H;
              return (
                <rect
                  // biome-ignore lint/suspicious/noArrayIndexKey: ビンは固定の位置
                  key={i}
                  x={i * bw + 1}
                  y={H - h}
                  width={bw - 2}
                  height={h}
                  rx={1.5}
                  fill="var(--accent)"
                  opacity={0.85}
                />
              );
            })}
            <line x1={W / 2} x2={W / 2} y1={0} y2={H} stroke="var(--ink-soft)" strokeDasharray="3 3" />
            <line x1={0} x2={W} y1={H} y2={H} stroke="var(--ink-soft)" />
            {[-30, -15, 0, 15, 30].map((v) => (
              <text
                key={v}
                x={((v - lo) / (hi - lo)) * W}
                y={H + 16}
                textAnchor="middle"
                fontSize={10}
                fill="var(--ink-soft)"
                className="mono"
              >
                {v}
              </text>
            ))}
          </svg>
          <figcaption style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>
            平均の誤差 [µm] の分布。N を増やすほど、山が細く高くなる（0 のまわりに集まる）。
          </figcaption>
        </figure>
      </div>
    </div>
  );
}
