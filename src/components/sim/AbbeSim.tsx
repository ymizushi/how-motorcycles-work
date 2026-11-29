import { useMemo, useState } from 'react';
import { Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * アッベの原理：はかりたいものと目盛りが一直線上にないと、わずかな傾きが誤差になる。
 *  - ノギス：目盛り（本尺）と、はさむ点が h だけ離れている。ジョウが θ 傾くと、誤差 ≈ h·tanθ（傾きに比例）
 *  - 外側マイクロメータ：目盛り（スピンドル）とはさむ点が一直線。誤差 ≈ L(1 − cosθ) ≈ Lθ²/2（傾きの 2 乗に比例）
 * h・θ・L はすべて計算の流れを見るための仮の値。
 */

export default function AbbeSim() {
  const [h, setH] = useState(30); // mm
  const [arcmin, setArcmin] = useState(2); // ′
  const [len, setLen] = useState(25); // mm

  const r = useMemo(() => {
    const th = (arcmin / 60) * (Math.PI / 180);
    const caliper = h * Math.tan(th) * 1000; // µm
    const micro = len * (1 - Math.cos(th)) * 1000; // µm
    return { th, caliper, micro };
  }, [h, arcmin, len]);

  const W = 300;
  const tilt = Math.min(r.th * 600, 0.35); // 図では大きく見せる
  const baseY = 20;
  return (
    <SimCard tag="アッベの原理：目盛りから離れてはかると">
      <Cols>
        <Stack>
          <Slider
            label="目盛りから、はさむ点までの距離 h（仮）"
            unit="mm"
            min={0}
            max={60}
            step={1}
            value={h}
            onChange={setH}
          />
          <Slider
            label="ジョウの傾き θ（仮）"
            unit="′（分）"
            min={0}
            max={10}
            step={0.5}
            value={arcmin}
            onChange={setArcmin}
            fmt={(v) => v.toFixed(1)}
          />
          <Slider
            label="マイクロメータではかる長さ L（仮）"
            unit="mm"
            min={5}
            max={100}
            step={5}
            value={len}
            onChange={setLen}
          />
          <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td>ノギス h·tanθ</td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                  {r.caliper.toFixed(1)} µm
                </td>
              </tr>
              <tr>
                <td>マイクロメータ L(1 − cosθ)</td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                  {r.micro < 0.01 ? r.micro.toExponential(1) : r.micro.toFixed(2)} µm
                </td>
              </tr>
            </tbody>
          </table>
        </Stack>
        <Stack>
          <svg viewBox={`0 0 ${W} 150`} role="img" aria-label="ノギスのジョウの傾きと誤差" style={{ width: '100%' }}>
            {/* 本尺 */}
            <rect x="20" y={baseY} width="260" height="14" fill="var(--paper-2)" stroke="var(--ink)" />
            <text x="24" y={baseY + 11} fontSize="9" fill="var(--ink-soft)">
              本尺（目盛り）
            </text>
            {/* 固定ジョウ */}
            <rect x="60" y={baseY + 14} width="10" height={20 + h * 1.6} fill="var(--line)" />
            {/* 動くジョウ（傾く） */}
            <g transform={`rotate(${(tilt * 180) / Math.PI} 190 ${baseY + 14})`}>
              <rect x="180" y={baseY + 14} width="10" height={20 + h * 1.6} fill="var(--accent)" opacity="0.8" />
            </g>
            <line
              x1="190"
              x2="190"
              y1={baseY + 14}
              y2={baseY + 40 + h * 1.6}
              stroke="var(--ink-soft)"
              strokeDasharray="3 3"
            />
            <text x="200" y={baseY + 30 + h * 0.8} fontSize="10" fill="var(--ink)">
              h = {h} mm
            </text>
            <text x="20" y="146" fontSize="9" fill="var(--ink-soft)">
              傾きは図では大きくかいています
            </text>
          </svg>
        </Stack>
      </Cols>
      <Status
        ok={r.caliper < 25}
        title={`同じ傾き ${arcmin.toFixed(1)}′ で、ノギスは約 ${r.caliper.toFixed(1)} µm、マイクロメータは ${r.micro < 0.01 ? '0.01 µm 未満' : `約 ${r.micro.toFixed(2)} µm`}`}
      >
        ノギスの誤差は傾きに比例し、目盛りから離れた点ではさむほど大きくなります。マイクロメータは目盛りと測る点が一直線なので、
        誤差は傾きの 2
        乗に比例するほど小さくなります。ノギスを使うときに「できるだけジョウの根元ではさむ」のはこのためです。
      </Status>
      <Note>
        ※ h・θ・L は仮の値です。実際のノギスの傾きは、ジョウのすき間（ガタ）や、かける力の大きさで変わります。1′（1
        分）は 1/60 度です。緑は、ノギスの誤差が 25 µm（0.05 mm の副尺の、読み取りの半分）より小さいときです。
      </Note>
    </SimCard>
  );
}
