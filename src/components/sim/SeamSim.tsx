import { useMemo, useState } from 'react';
import { Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * 抵抗シーム溶接：電流を「流す・休む」をくり返しながら電極の輪を転がすと、ナゲットが一定の間隔で並ぶ。
 *  - ナゲットの間隔 p = 溶接速度 v × (通電時間 + 休止時間)
 *  - となりのナゲットと重なれば（p < ナゲットの長さ L）、継ぎ目はすき間なくつながり、燃料がもれない
 *  - 1 回の通電で出るジュール熱 Q = I² R t（R は接触部の抵抗。仮の値）
 * 溶接速度 2 m/min と板厚 1.0 mm は、新日鉄技報 第378号のシーム溶接試験の条件。ナゲットの下限 2t も同じ報告による。
 * 通電・休止の時間（60 Hz のサイクル数）、ナゲットの長さ、抵抗の値は、計算の流れを見るための仮の値。
 */

const HZ = 60;

export default function SeamSim() {
  const [speed, setSpeed] = useState(2); // m/min
  const [on, setOn] = useState(3); // cycles
  const [off, setOff] = useState(2); // cycles
  const [len, setLen] = useState(5); // mm
  const [amp, setAmp] = useState(15); // kA
  const [resist, setResist] = useState(100); // μΩ
  const t = 1.0; // mm

  const r = useMemo(() => {
    const v = (speed * 1000) / 60; // mm/s
    const period = (on + off) / HZ; // s
    const pitch = v * period; // mm
    const overlap = 1 - pitch / len;
    const q = (amp * 1000) ** 2 * (resist * 1e-6) * (on / HZ); // J
    return { v, pitch, overlap, q, sealed: pitch < len, nuggetOk: len >= 2 * t };
  }, [speed, on, off, len, amp, resist]);

  const W = 300;
  const scale = 10; // px/mm
  const count = Math.floor((W - 20) / (r.pitch * scale)) + 1;
  return (
    <SimCard tag="シーム溶接の、ナゲットのつながり">
      <Cols>
        <Stack>
          <Slider
            label="溶接速度 v"
            unit="m/min"
            min={0.5}
            max={5}
            step={0.1}
            value={speed}
            onChange={setSpeed}
            fmt={(x) => x.toFixed(1)}
          />
          <Slider label="通電（仮）" unit="サイクル" min={1} max={8} step={1} value={on} onChange={setOn} />
          <Slider label="休止（仮）" unit="サイクル" min={0} max={8} step={1} value={off} onChange={setOff} />
          <Slider
            label="ナゲットの長さ L（仮）"
            unit="mm"
            min={1}
            max={8}
            step={0.1}
            value={len}
            onChange={setLen}
            fmt={(x) => x.toFixed(1)}
          />
          <Slider label="溶接電流 I" unit="kA" min={8} max={22} step={0.5} value={amp} onChange={setAmp} />
          <Slider
            label="接触部の抵抗 R（仮）"
            unit="μΩ"
            min={20}
            max={300}
            step={10}
            value={resist}
            onChange={setResist}
          />
        </Stack>
        <Stack>
          <svg viewBox={`0 0 ${W} 70`} role="img" aria-label="並んだナゲット" style={{ width: '100%' }}>
            <rect x="0" y="22" width={W} height="26" fill="var(--paper-2)" stroke="var(--line)" />
            {Array.from({ length: count }, (_, i) => i * r.pitch).map((pos) => (
              <ellipse
                key={pos}
                cx={10 + pos * scale + (len * scale) / 2}
                cy="35"
                rx={(len * scale) / 2}
                ry="8"
                fill="color-mix(in oklab, var(--accent) 55%, transparent)"
                stroke="var(--accent)"
              />
            ))}
            <text x="0" y="14" fontSize="10" fill="var(--ink-soft)">
              溶接の向き →（1 mm = 10 px）
            </text>
            <text x="0" y="66" fontSize="10" className="mono" fill="var(--ink)">
              間隔 p = {r.pitch.toFixed(2)} mm、重なり {(r.overlap * 100).toFixed(0)} %
            </text>
          </svg>
          <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td>溶接速度</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {r.v.toFixed(1)} mm/s
                </td>
              </tr>
              <tr>
                <td>1 回の通電のジュール熱 Q = I²Rt</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {r.q.toFixed(0)} J
                </td>
              </tr>
              <tr>
                <td>ナゲットの下限 2t（板厚 1.0 mm）</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {r.nuggetOk ? '満たす' : '足りない'}
                </td>
              </tr>
            </tbody>
          </table>
        </Stack>
      </Cols>
      <Status
        ok={r.sealed && r.nuggetOk}
        title={
          !r.nuggetOk
            ? 'ナゲットが小さすぎます（下限 2t = 2 mm）'
            : r.sealed
              ? `となりのナゲットと ${(r.overlap * 100).toFixed(0)} % 重なり、継ぎ目がすき間なくつながります`
              : 'ナゲットのあいだにすき間ができます。燃料がもれるおそれがあります'
        }
      >
        速く溶接するほど、また休む時間が長いほど、ナゲットの間隔は広がります。ジュール熱は電流の 2
        乗に比例するので、電流を少し上げるだけで発熱は大きく増えます（上げすぎると、溶けた金属が飛び散る「ちり」が出ます）。
      </Status>
      <Note>
        ※ 溶接速度 2 m/min・板厚 1.0 mm・ナゲットの下限 2t
        は新日鉄技報の試験条件です。通電・休止の時間、ナゲットの長さ、
        接触部の抵抗は仮の値で、実際には材料・めっき・加圧力で大きく変わります。ナゲットの長さも、本当は電流や速度で変わります。
      </Note>
    </SimCard>
  );
}
