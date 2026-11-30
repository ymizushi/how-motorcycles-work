import { useMemo, useState } from 'react';
import { Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * ピストン・クランク機構（スライダ・クランク機構）の、ピストンの位置と加速度。
 *  - 位置（クランク中心から） x(θ) = r cosθ + √(l² − r² sin²θ)
 *  - 加速度は x を θ で 2 回微分して ω² をかけたもの（ここでは数値微分）
 *  - 近似式 a ≈ −rω²(cosθ + λ cos2θ)、λ = r/l（1 次と 2 次の成分）
 * 行程 80 mm は Honda X-ADV の主要諸元（内径×行程 77.0×80.0 mm）。
 * 連桿比 λ と往復部分の質量は仮の値。
 */

const N = 361;

export default function CrankSim() {
  const [stroke, setStroke] = useState(80); // mm
  const [lam, setLam] = useState(0.3); // r/l（仮）
  const [rpm, setRpm] = useState(6750);
  const MASS = 0.4; // kg 往復部分（仮）

  const r = useMemo(() => {
    const rr = stroke / 2000; // m
    const l = rr / lam;
    const w = (2 * Math.PI * rpm) / 60;
    const x = (th: number) => rr * Math.cos(th) + Math.sqrt(l * l - rr * rr * Math.sin(th) ** 2);
    const h = 1e-3;
    const exact: number[] = [];
    const first: number[] = [];
    const approx: number[] = [];
    for (let i = 0; i < N; i++) {
      const th = (i * Math.PI) / 180;
      exact.push(((x(th + h) - 2 * x(th) + x(th - h)) / (h * h)) * w * w);
      first.push(-rr * w * w * Math.cos(th));
      approx.push(-rr * w * w * (Math.cos(th) + lam * Math.cos(2 * th)));
    }
    const aTdc = Math.abs(exact[0]);
    const aBdc = Math.abs(exact[180]);
    const meanSpeed = (2 * (stroke / 1000) * rpm) / 60;
    return { exact, first, approx, aTdc, aBdc, meanSpeed, force: MASS * aTdc };
  }, [stroke, lam, rpm]);

  const W = 300;
  const H = 140;
  const amax = Math.max(...r.exact.map(Math.abs), ...r.first.map(Math.abs)) * 1.05;
  const pts = (arr: number[]) =>
    arr.map((v, i) => `${((i / (N - 1)) * W).toFixed(1)},${(H / 2 - (v / amax) * (H / 2 - 8)).toFixed(1)}`).join(' ');
  const g = 9.81;
  return (
    <SimCard tag="ピストンの加速度を計算する">
      <Cols>
        <Stack>
          <Slider
            label="行程（ストローク）"
            unit="mm"
            min={40}
            max={100}
            step={1}
            value={stroke}
            onChange={setStroke}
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
          <Slider label="エンジン回転数" unit="rpm" min={1000} max={12000} step={250} value={rpm} onChange={setRpm} />
          <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td>上死点の加速度</td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                  {Math.round(r.aTdc).toLocaleString()} m/s²（{Math.round(r.aTdc / g).toLocaleString()} G）
                </td>
              </tr>
              <tr>
                <td>下死点の加速度</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {Math.round(r.aBdc).toLocaleString()} m/s²
                </td>
              </tr>
              <tr>
                <td>平均ピストン速度</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {r.meanSpeed.toFixed(1)} m/s
                </td>
              </tr>
              <tr>
                <td>往復部分 {MASS} kg（仮）の慣性力</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {(r.force / 1000).toFixed(1)} kN
                </td>
              </tr>
            </tbody>
          </table>
        </Stack>
        <Stack>
          <svg
            viewBox={`0 0 ${W} ${H + 16}`}
            role="img"
            aria-label="クランク角とピストンの加速度"
            style={{ width: '100%' }}
          >
            <rect x="0" y="0" width={W} height={H} fill="var(--paper-2)" />
            <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="var(--line)" />
            <polyline
              points={pts(r.first)}
              fill="none"
              stroke="var(--ink-soft)"
              strokeDasharray="4 3"
              strokeWidth="1.2"
            />
            <polyline points={pts(r.approx)} fill="none" stroke="var(--ok)" strokeWidth="3" opacity="0.5" />
            <polyline points={pts(r.exact)} fill="none" stroke="var(--accent)" strokeWidth="1.4" />
            <text x="2" y={H + 12} fontSize="12" fill="var(--ink-soft)">
              0°（上死点）
            </text>
            <text x={W / 2 - 22} y={H + 12} fontSize="12" fill="var(--ink-soft)">
              180°（下死点）
            </text>
            <text x={W - 30} y={H + 12} fontSize="12" fill="var(--ink-soft)">
              360°
            </text>
          </svg>
          <p style={{ fontSize: '0.8rem', margin: 0 }}>
            <span style={{ color: 'var(--accent)' }}>━</span> 正確な値　<span style={{ color: 'var(--ok)' }}>━</span> 1
            次 + 2 次の近似　<span style={{ color: 'var(--ink-soft)' }}>┅</span> 1 次だけ
          </p>
        </Stack>
      </Cols>
      <Status ok={r.aTdc > r.aBdc} title={`上死点と下死点の差 ${Math.round(r.aTdc - r.aBdc).toLocaleString()} m/s²`}>
        1 次だけ（点線）なら、上死点と下死点の加速度は同じ大きさです。コンロッドが斜めになる効果で 2 次の成分が加わり、
        上死点のほうが大きくなります。回転数を 2 倍にすると、加速度は 4 倍になります。
      </Status>
      <Note>※ クランクは一定の速さで回るとしています。連桿比と往復部分の質量は仮の値です。</Note>
    </SimCard>
  );
}
