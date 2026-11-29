import { useMemo, useState } from 'react';
import { Choice, Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * 工程能力指数と管理図。
 *  - 寸法は正規分布 N(μ, σ²) に従うとする。規格は 中心 ± TOL。
 *  - Cp = (USL − LSL) / 6σ、Cpk = min(USL − μ, μ − LSL) / 3σ
 *  - 規格外の割合は正規分布の裾の面積（ppm = 100 万個あたりの個数）
 *  - 管理図（X̄ 管理図）：大きさ n の群の平均を打点。管理限界は 中心線 ± 3σ/√n
 *    （管理限界は工程のばらつきから決める線で、規格とは別物）
 * データは固定の乱数の種から作る（何度開いても同じ並び）。
 */

const TOL = 10; // µm（規格 ±10 µm）
const N = 5; // 群の大きさ
const GROUPS = 25;
const SHIFT_FROM = 13; // この群から平均がずれる（1 始まり）

/** 相補誤差関数（Numerical Recipes の erfcc。相対誤差 1.2×10⁻⁷ 以下） */
function erfc(x: number): number {
  const z = Math.abs(x);
  const t = 1 / (1 + 0.5 * z);
  const r =
    t *
    Math.exp(
      -z * z -
        1.26551223 +
        t *
          (1.00002368 +
            t *
              (0.37409196 +
                t *
                  (0.09678418 +
                    t *
                      (-0.18628806 +
                        t *
                          (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))),
    );
  return x >= 0 ? r : 2 - r;
}
/** 標準正規分布で Z より大きい確率 */
const upperTail = (z: number) => 0.5 * erfc(z / Math.SQRT2);

/** 決まった種から、標準正規分布の乱数列をつくる（mulberry32 + ボックス＝ミュラー法） */
function normals(count: number, seed: number): number[] {
  let a = seed >>> 0;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out: number[] = [];
  while (out.length < count) {
    const u = Math.max(rand(), 1e-12);
    const v = rand();
    const r = Math.sqrt(-2 * Math.log(u));
    out.push(r * Math.cos(2 * Math.PI * v), r * Math.sin(2 * Math.PI * v));
  }
  return out.slice(0, count);
}
const BASE = normals(GROUPS * N, 20261129);

const fmtPpm = (p: number) => {
  const ppm = p * 1e6;
  if (ppm >= 100) return `${Math.round(ppm).toLocaleString()} ppm`;
  if (ppm >= 1) return `${ppm.toFixed(1)} ppm`;
  return `${ppm.toFixed(2)} ppm`;
};

export default function SpcSim() {
  const [sigma, setSigma] = useState(2.0);
  const [shift, setShift] = useState(3);
  const [when, setWhen] = useState<'all' | 'later'>('later');

  const r = useMemo(() => {
    const mu = shift;
    const cp = (2 * TOL) / (6 * sigma);
    const cpk = Math.min(TOL - mu, mu + TOL) / (3 * sigma);
    const out = upperTail((TOL - mu) / sigma) + upperTail((TOL + mu) / sigma);
    // 群の平均
    const means = Array.from({ length: GROUPS }, (_, g) => {
      const m = when === 'all' || g + 1 >= SHIFT_FROM ? mu : 0;
      let s = 0;
      for (let k = 0; k < N; k++) s += m + sigma * BASE[g * N + k];
      return s / N;
    });
    const lim = (3 * sigma) / Math.sqrt(N);
    return { mu, cp, cpk, out, means, lim };
  }, [sigma, shift, when]);

  // 分布の図
  const W = 320;
  const H = 130;
  const xr = 16; // 表示範囲 ±16 µm
  const sx = (v: number) => 20 + ((v + xr) / (2 * xr)) * (W - 40);
  const pdf = (v: number) => Math.exp(-0.5 * ((v - r.mu) / sigma) ** 2);
  const pts: string[] = [];
  for (let i = 0; i <= 160; i++) {
    const v = -xr + (2 * xr * i) / 160;
    pts.push(`${sx(v).toFixed(1)},${(H - 24 - pdf(v) * (H - 44)).toFixed(1)}`);
  }

  // 管理図
  const CH = 150;
  const cy = (v: number) => CH / 2 - (v / 8) * (CH / 2 - 14);
  const cx = (g: number) => 34 + (g / (GROUPS - 1)) * (W - 50);
  const outIdx = r.means.map((m) => Math.abs(m) > r.lim);
  const firstOut = outIdx.findIndex(Boolean);

  return (
    <SimCard tag="規格の中に、どれだけ余裕をもって収まっている？">
      <Cols>
        <Stack>
          <Slider
            label="ばらつき σ（標準偏差）"
            unit="µm"
            min={1}
            max={5}
            step={0.1}
            value={sigma}
            onChange={setSigma}
            fmt={(v) => v.toFixed(1)}
          />
          <Slider
            label="平均のずれ（規格の中心から）"
            unit="µm"
            min={-6}
            max={6}
            step={0.5}
            value={shift}
            onChange={setShift}
            fmt={(v) => (v > 0 ? `+${v.toFixed(1)}` : v.toFixed(1))}
          />
          <Choice
            label="平均がずれるのは"
            value={when}
            options={[
              { value: 'later', label: `第 ${SHIFT_FROM} 群から` },
              { value: 'all', label: '最初から' },
            ]}
            onChange={setWhen}
          />
          <p className="mono" style={{ margin: 0, fontSize: '0.95rem' }}>
            Cp = {r.cp.toFixed(2)}　Cpk = {r.cpk.toFixed(2)}
          </p>
          <p style={{ margin: 0, fontSize: '0.88rem' }}>
            規格外になる見込み：<b className="mono">{fmtPpm(r.out)}</b>
          </p>
        </Stack>

        <div>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label="寸法の分布と規格"
            style={{ width: '100%', height: 'auto' }}
          >
            <text x="0" y="12" fontSize="11" fill="var(--ink-soft)">
              寸法の分布（規格 ±{TOL} µm）
            </text>
            <rect
              x={sx(-xr)}
              y="18"
              width={sx(-TOL) - sx(-xr)}
              height={H - 42}
              fill="color-mix(in oklab, var(--ng) 10%, transparent)"
            />
            <rect
              x={sx(TOL)}
              y="18"
              width={sx(xr) - sx(TOL)}
              height={H - 42}
              fill="color-mix(in oklab, var(--ng) 10%, transparent)"
            />
            <polyline points={pts.join(' ')} fill="none" stroke="var(--accent)" strokeWidth="2" />
            {[-TOL, 0, TOL].map((v) => (
              <g key={v}>
                <line
                  x1={sx(v)}
                  x2={sx(v)}
                  y1="18"
                  y2={H - 24}
                  stroke={v === 0 ? 'var(--line)' : 'var(--ng)'}
                  strokeDasharray={v === 0 ? '3 3' : undefined}
                />
                <text x={sx(v)} y={H - 10} fontSize="10" textAnchor="middle" className="mono" fill="var(--ink-soft)">
                  {v === 0 ? '中心' : v > 0 ? `上限 +${v}` : `下限 ${v}`}
                </text>
              </g>
            ))}
          </svg>

          <svg
            viewBox={`0 0 ${W} ${CH}`}
            role="img"
            aria-label="X バー管理図"
            style={{ width: '100%', height: 'auto', marginTop: 8 }}
          >
            <text x="0" y="10" fontSize="11" fill="var(--ink-soft)">
              X̄ 管理図（{N} 個ずつの平均）
            </text>
            {[
              { v: r.lim, label: 'UCL' },
              { v: 0, label: 'CL' },
              { v: -r.lim, label: 'LCL' },
            ].map((l) => (
              <g key={l.label}>
                <line
                  x1="34"
                  x2={W - 16}
                  y1={cy(l.v)}
                  y2={cy(l.v)}
                  stroke={l.v === 0 ? 'var(--ink-soft)' : 'var(--d2)'}
                  strokeDasharray={l.v === 0 ? undefined : '4 3'}
                />
                <text x="30" y={cy(l.v) + 3} fontSize="9" textAnchor="end" className="mono" fill="var(--ink-soft)">
                  {l.label}
                </text>
              </g>
            ))}
            {when === 'later' && (
              <line
                x1={cx(SHIFT_FROM - 1.5)}
                x2={cx(SHIFT_FROM - 1.5)}
                y1="16"
                y2={CH - 6}
                stroke="var(--line)"
                strokeDasharray="2 3"
              />
            )}
            <polyline
              points={r.means
                .map((m, g) => `${cx(g).toFixed(1)},${cy(Math.max(-8, Math.min(8, m))).toFixed(1)}`)
                .join(' ')}
              fill="none"
              stroke="var(--ink-soft)"
              strokeWidth="1"
            />
            {r.means.map((m, g) => (
              <circle
                // biome-ignore lint/suspicious/noArrayIndexKey: 群の番号がそのまま識別子
                key={g}
                cx={cx(g)}
                cy={cy(Math.max(-8, Math.min(8, m)))}
                r={outIdx[g] ? 4 : 2.6}
                fill={outIdx[g] ? 'var(--ng)' : 'var(--ink)'}
              />
            ))}
          </svg>
        </div>
      </Cols>

      <Status
        ok={r.cpk >= 1.33}
        title={
          r.cpk >= 1.33
            ? `◯ Cpk ${r.cpk.toFixed(2)}：規格に対して余裕がある（目安 1.33 以上）`
            : r.cpk >= 1
              ? `△ Cpk ${r.cpk.toFixed(2)}：規格には入るが余裕が少ない`
              : `× Cpk ${r.cpk.toFixed(2)}：規格外がふだんから出る状態`
        }
      >
        Cp は「ばらつきの小ささ」だけを、Cpk は「平均のずれ」まで含めて評価します。平均がずれると、Cp は変わらなくても
        Cpk は下がります。
        {firstOut >= 0
          ? ` 管理図では第 ${firstOut + 1} 群が管理限界の外に出ました。規格外の品物が出る前に、「工程に何か起きた」と気づけるのが管理図の役目です。`
          : ' 管理図の点は管理限界の中にあります。'}
      </Status>
      <Note>
        ※ 架空の寸法（規格 ±{TOL} µm）と、決まった乱数で作ったデータです。管理限界は、ずれる前の工程のばらつき σ から
        中心線 ± 3σ/√{N} で引いています。
        実際には、データが正規分布に近いか、工程が安定しているかを確かめてから工程能力指数を使います。
      </Note>
    </SimCard>
  );
}
