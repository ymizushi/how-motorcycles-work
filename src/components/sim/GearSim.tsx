import { useMemo, useState } from 'react';
import { Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * ギヤ比と駆動力・速度。
 *  変速比と減速比は Honda X-ADV の主要諸元（2026 年 1 月現在）。
 *  総減速比 i = 1 次減速比 × 変速比 × 2 次減速比
 *  後輪の駆動力 F = T·i·η / r、車速 v = 2πr·n / (60·i)
 * 後輪の外径、伝達効率 η、車両とライダーの質量は仮の値（走行抵抗は考えない）。
 */

const PRIMARY = 1.921;
const FINAL = 2.235;
const GEARS = [2.666, 1.904, 1.454, 1.178, 0.967, 0.815];

export default function GearSim() {
  const [torque, setTorque] = useState(69); // N·m
  const [rpm, setRpm] = useState(4750);
  const [dia, setDia] = useState(600); // mm（仮）
  const ETA = 0.9; // 伝達効率（仮）
  const MASS = 237 + 65; // kg 車両重量 + ライダー（ライダーは仮）

  const rows = useMemo(() => {
    const r = dia / 2000; // m
    return GEARS.map((g, k) => {
      const i = PRIMARY * g * FINAL;
      const F = (torque * i * ETA) / r;
      const v = ((2 * Math.PI * r * rpm) / (60 * i)) * 3.6;
      return { gear: k + 1, g, i, F, v, a: F / MASS };
    });
  }, [torque, rpm, dia]);

  const W = 300;
  const fmax = Math.max(...rows.map((x) => x.F));
  const vmax = Math.max(...rows.map((x) => x.v));
  return (
    <SimCard tag="ギヤごとの駆動力と速さ">
      <Cols>
        <Stack>
          <Slider label="エンジンのトルク" unit="N·m" min={20} max={80} step={1} value={torque} onChange={setTorque} />
          <Slider label="エンジン回転数" unit="rpm" min={1000} max={7000} step={250} value={rpm} onChange={setRpm} />
          <Slider label="後輪の外径（仮）" unit="mm" min={550} max={680} step={1} value={dia} onChange={setDia} />
          <table style={{ width: '100%', fontSize: '0.8rem', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ color: 'var(--ink-soft)' }}>
                <td>段</td>
                <td style={{ textAlign: 'right' }}>総減速比</td>
                <td style={{ textAlign: 'right' }}>駆動力</td>
                <td style={{ textAlign: 'right' }}>速さ</td>
              </tr>
            </thead>
            <tbody className="mono">
              {rows.map((x) => (
                <tr key={x.gear}>
                  <td>{x.gear} 速</td>
                  <td style={{ textAlign: 'right' }}>{x.i.toFixed(2)}</td>
                  <td style={{ textAlign: 'right' }}>{Math.round(x.F).toLocaleString()} N</td>
                  <td style={{ textAlign: 'right' }}>{x.v.toFixed(0)} km/h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Stack>
        <Stack>
          <svg viewBox={`0 0 ${W} 200`} role="img" aria-label="ギヤごとの駆動力と速さ" style={{ width: '100%' }}>
            <text x="0" y="12" fontSize="11" fill="var(--ink-soft)">
              駆動力（オレンジ）と速さ（緑）
            </text>
            {rows.map((x, k) => {
              const y = 24 + k * 29;
              return (
                <g key={x.gear}>
                  <text x="0" y={y + 13} fontSize="11" fill="var(--ink)">
                    {x.gear}
                  </text>
                  <rect x="16" y={y} width={((W - 20) * x.F) / fmax} height="11" fill="var(--accent)" />
                  <rect x="16" y={y + 13} width={((W - 20) * x.v) / vmax} height="11" fill="var(--ok)" />
                </g>
              );
            })}
          </svg>
        </Stack>
      </Cols>
      <Status
        ok
        title={`1 速は 6 速より駆動力が ${(rows[0].F / rows[5].F).toFixed(2)} 倍、速さは 1/${(rows[5].v / rows[0].v).toFixed(2)}`}
      >
        同じエンジンの回転数とトルクでも、ローギヤ（1
        速）は総減速比が大きいので、後輪を押す力が大きく、そのかわり速さは小さくなります。 駆動力 ×
        速さ（＝仕事率）は、どのギヤでも同じです。1 速での加速度は、抵抗を無視すると {rows[0].a.toFixed(1)} m/s² です。
      </Status>
      <Note>
        ※ 変速比・減速比は Honda X-ADV
        の主要諸元の値です。トルクと回転数は自由に動かせ、実際のエンジンのトルクの出方（トルクカーブ）とは関係ありません。
        後輪の外径、伝達効率 {ETA}、ライダーの体重 65 kg
        は仮の値で、空気抵抗や転がり抵抗、タイヤのすべり、前輪の浮き上がりは考えていません。
      </Note>
    </SimCard>
  );
}
