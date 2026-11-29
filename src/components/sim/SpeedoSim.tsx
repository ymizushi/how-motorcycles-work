import { useMemo, useState } from 'react';
import { Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * 完成車検査の速度計の検査：ローラーの上で後輪を回し、速度計が 40 km/h を指したときの実際の速度を測る。
 *  - ローラーの速度 V2 [km/h] = π × ローラーの直径 [m] × 回転数 [rpm] × 60 / 1000
 *  - 基準（二輪自動車、平成 19 年 1 月 1 日以降に製作）：10 (V1 − 8) / 11 ≦ V2 ≦ (100/94) V1
 *    （道路運送車両の保安基準の細目を定める告示 第226条）
 * ローラーの直径は仮の値。
 */

const V1 = 40;
const LOW = (10 * (V1 - 8)) / 11; // ≈ 29.09
const HIGH = (100 / 94) * V1; // ≈ 42.55

export default function SpeedoSim() {
  const [dia, setDia] = useState(190); // mm（仮）
  const [rpm, setRpm] = useState(1050);

  const r = useMemo(() => {
    const v2 = (Math.PI * (dia / 1000) * rpm * 60) / 1000; // km/h
    const ok = v2 >= LOW && v2 <= HIGH;
    const err = (V1 - v2) / v2; // 速度計がどれだけ多めに表示しているか
    return { v2, ok, err };
  }, [dia, rpm]);

  const W = 300;
  const x = (v: number) => 10 + ((v - 20) / 30) * (W - 20);
  return (
    <SimCard tag="速度計の検査（ローラーの上で 40 km/h）">
      <Cols>
        <Stack>
          <Slider label="ローラーの直径（仮）" unit="mm" min={150} max={250} step={1} value={dia} onChange={setDia} />
          <Slider label="ローラーの回転数" unit="rpm" min={500} max={1500} step={5} value={rpm} onChange={setRpm} />
          <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td>速度計の表示 V1</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {V1} km/h
                </td>
              </tr>
              <tr>
                <td>ローラーの速度（実際の速度）V2</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {r.v2.toFixed(1)} km/h
                </td>
              </tr>
              <tr>
                <td>速度計の表示の上乗せ (V1 − V2) / V2</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {(r.err * 100).toFixed(1)} %
                </td>
              </tr>
            </tbody>
          </table>
        </Stack>
        <Stack>
          <svg viewBox={`0 0 ${W} 70`} role="img" aria-label="合格の範囲と、測った速度" style={{ width: '100%' }}>
            <rect x="10" y="20" width={W - 20} height="18" fill="color-mix(in oklab, var(--ng) 30%, transparent)" />
            <rect
              x={x(LOW)}
              y="20"
              width={x(HIGH) - x(LOW)}
              height="18"
              fill="color-mix(in oklab, var(--ok) 55%, transparent)"
            />
            <line x1={x(r.v2)} x2={x(r.v2)} y1="12" y2="46" stroke="var(--ink)" strokeWidth="2" />
            {[20, 30, 40, 50].map((v) => (
              <text key={v} x={x(v)} y="58" fontSize="9" textAnchor="middle" fill="var(--ink-soft)">
                {v}
              </text>
            ))}
            <text x={x(LOW)} y="12" fontSize="9" fill="var(--ink)">
              {LOW.toFixed(1)}
            </text>
            <text x={x(HIGH) - 24} y="12" fontSize="9" fill="var(--ink)">
              {HIGH.toFixed(1)}
            </text>
            <text x="10" y="68" fontSize="9" fill="var(--ink-soft)">
              実際の速度 V2（km/h）。緑が合格の範囲
            </text>
          </svg>
        </Stack>
      </Cols>
      <Status
        ok={r.ok}
        title={
          r.ok
            ? `合格：${LOW.toFixed(1)} ≦ ${r.v2.toFixed(1)} ≦ ${HIGH.toFixed(1)} km/h`
            : r.v2 > HIGH
              ? `不合格：実際の速度が速すぎる（速度計が少なく表示している）`
              : `不合格：実際の速度が遅すぎる（速度計が多く表示しすぎている）`
        }
      >
        基準は「速度計が実際より少なく表示する」ことに厳しく、「多めに表示する」ことには広めです。速度計が実際より遅い速度を表示すると、知らないうちにスピードを出しすぎてしまうからだと考えられます。
      </Status>
      <Note>
        ※ 基準の式は、国土交通省の細目告示 第226条の、平成 19 年 1 月 1
        日以降に製作された二輪自動車のものです。ローラーの直径は仮の値で、 実際の速度計試験機の形はいろいろです。
      </Note>
    </SimCard>
  );
}
