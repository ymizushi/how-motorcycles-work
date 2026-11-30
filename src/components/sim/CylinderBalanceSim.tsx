import { useMemo, useState } from 'react';
import { Choice, Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * 気筒の並べ方と、往復部分の慣性力（1次・2次）・慣性偶力。
 *  気筒 i のクランクピンの角度を φi、位置（クランク軸方向）を zi とすると、上下方向の力は
 *    1次：Σ cos(θ + φi)、2次：λ Σ cos 2(θ + φi)（どちらも m r ω² を 1 とした大きさ）
 *  車体を前後にゆらす偶力は Σ zi × 力。
 *  ピストン 1 個ぶんの 1 次の力の最大値を 1 とする。気筒の間隔は 1（相対値）。連桿比 λ は仮の値。
 */

type Layout = 'single' | 'twin360' | 'twin180' | 'twin270' | 'triple' | 'four' | 'fourCross';
const LAYOUTS: Record<Layout, { label: string; phases: number[]; firing: number[] }> = {
  single: { label: '単気筒', phases: [0], firing: [720] },
  twin360: { label: '2気筒 360°', phases: [0, 0], firing: [360, 360] },
  twin180: { label: '2気筒 180°', phases: [0, 180], firing: [180, 540] },
  twin270: { label: '2気筒 270°', phases: [0, 270], firing: [270, 450] },
  triple: { label: '3気筒 120°', phases: [0, 120, 240], firing: [240, 240, 240] },
  four: { label: '4気筒 180°', phases: [0, 180, 180, 0], firing: [180, 180, 180, 180] },
  fourCross: { label: '4気筒 90°', phases: [0, 90, 270, 180], firing: [180, 90, 180, 270] },
};

const N = 361;
const rad = (d: number) => (d * Math.PI) / 180;

export default function CylinderBalanceSim() {
  const [layout, setLayout] = useState<Layout>('twin270');
  const [lam, setLam] = useState(0.3);

  const r = useMemo(() => {
    const { phases } = LAYOUTS[layout];
    const n = phases.length;
    const zs = phases.map((_, i) => i - (n - 1) / 2);
    const f1: number[] = [];
    const f2: number[] = [];
    const m1: number[] = [];
    const m2: number[] = [];
    for (let k = 0; k < N; k++) {
      const th = rad(k);
      let a = 0;
      let b = 0;
      let c = 0;
      let d = 0;
      phases.forEach((p, i) => {
        const x1 = Math.cos(th + rad(p));
        const x2 = lam * Math.cos(2 * (th + rad(p)));
        a += x1;
        b += x2;
        c += zs[i] * x1;
        d += zs[i] * x2;
      });
      f1.push(a);
      f2.push(b);
      m1.push(c);
      m2.push(d);
    }
    const amp = (arr: number[]) => Math.max(...arr.map(Math.abs));
    return { f1, f2, m1, m2, A: { f1: amp(f1), f2: amp(f2), m1: amp(m1), m2: amp(m2) } };
  }, [layout, lam]);

  const W = 300;
  const H = 70;
  const scale = Math.max(1, r.A.f1, r.A.f2, r.A.m1, r.A.m2);
  const path = (arr: number[]) =>
    arr
      .map(
        (v, i) =>
          `${i === 0 ? 'M' : 'L'}${((i / (N - 1)) * W).toFixed(1)},${(H / 2 - (v / scale) * (H / 2 - 4)).toFixed(1)}`,
      )
      .join(' ');
  const z = (v: number) => (Math.abs(v) < 1e-9 ? 0 : v);
  const rows: [string, number, string][] = [
    ['1次の慣性力', z(r.A.f1), 'var(--accent)'],
    ['2次の慣性力', z(r.A.f2), 'var(--ok)'],
    ['1次の慣性偶力', z(r.A.m1), 'var(--ink)'],
    ['2次の慣性偶力', z(r.A.m2), 'var(--ink-soft)'],
  ];
  const { firing } = LAYOUTS[layout];
  const even = firing.every((f) => f === firing[0]);
  const ok = r.A.f1 < 1e-9 && r.A.f2 < 1e-9;

  return (
    <SimCard tag="気筒の並べ方と振動">
      <Cols>
        <Stack>
          <Choice
            label="気筒の数とクランクの角度"
            value={layout}
            options={(Object.keys(LAYOUTS) as Layout[]).map((k) => ({ value: k, label: LAYOUTS[k].label }))}
            onChange={setLayout}
          />
          <Slider
            label="連桿比 λ = r / l（仮）"
            unit=""
            min={0.2}
            max={0.4}
            step={0.01}
            value={lam}
            onChange={setLam}
            fmt={(v) => v.toFixed(2)}
          />
          <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
            <tbody>
              {rows.map(([label, v, color]) => (
                <tr key={label}>
                  <td>
                    <span style={{ color }}>━</span> {label}
                  </td>
                  <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                    {v === 0 ? '0（打ち消し合う）' : v.toFixed(2)}
                  </td>
                </tr>
              ))}
              <tr>
                <td>点火の間隔</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {firing.map((f) => `${f}°`).join(' → ')}
                </td>
              </tr>
            </tbody>
          </table>
        </Stack>
        <Stack>
          <svg
            viewBox={`0 0 ${W} ${H * 2 + 24}`}
            role="img"
            aria-label="クランク角と慣性力・偶力"
            style={{ width: '100%' }}
          >
            <text x="0" y="10" fontSize="11" fill="var(--ink-soft)">
              上下の慣性力
            </text>
            <g transform="translate(0 12)">
              <rect width={W} height={H} fill="var(--paper-2)" />
              <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="var(--line)" />
              <path d={path(r.f1)} fill="none" stroke="var(--accent)" strokeWidth="1.6" />
              <path d={path(r.f2)} fill="none" stroke="var(--ok)" strokeWidth="1.6" />
            </g>
            <text x="0" y={H + 22} fontSize="11" fill="var(--ink-soft)">
              前後にゆらす偶力
            </text>
            <g transform={`translate(0 ${H + 24})`}>
              <rect width={W} height={H} fill="var(--paper-2)" />
              <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="var(--line)" />
              <path d={path(r.m1)} fill="none" stroke="var(--ink)" strokeWidth="1.6" />
              <path d={path(r.m2)} fill="none" stroke="var(--ink-soft)" strokeWidth="1.6" strokeDasharray="4 3" />
            </g>
          </svg>
          <p style={{ fontSize: '0.8rem', margin: 0, color: 'var(--ink-soft)' }}>横軸：クランク 1 回転（0〜360°）</p>
        </Stack>
      </Cols>
      <Status
        ok={ok}
        title={`${LAYOUTS[layout].label}：${ok ? '上下の力は打ち消し合う' : '上下の力が残る'}／点火は${even ? '等間隔' : '不等間隔'}`}
      >
        ピストン 1 個ぶんの 1 次の力を 1
        として、全部の気筒の力と偶力をたし合わせています。力が打ち消し合っても、気筒の位置がちがうので、車体を前後にゆらす偶力が残ることがあります。
      </Status>
      <Note>
        ※
        往復部分の質量と回転半径はすべての気筒で同じ、気筒は等間隔に一列に並ぶとしています。クランクの回転部分のつり合いと、燃焼の力は入れていません。連桿比は仮の値です。
      </Note>
    </SimCard>
  );
}
