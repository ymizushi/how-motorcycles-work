import { useMemo, useState } from 'react';
import { Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * 新地金と再生地金を混ぜたときの、不純物（Ni）の量と CO2 の量（加重平均）。
 *  - 混ぜた材料の成分 = x × 再生地金の成分 + (1 − x) × 新地金の成分（x は再生地金の割合）
 *  - CO2 原単位：新地金 9.24、再生地金 0.309 kg-CO2/kg（日本アルミニウム協会「アルミニウム VISION 2050」）
 *  - 再生地金の Ni 0.5 %、新地金の Ni 0.0 % は、ヤマハ発動機技報 No.59 のシリンダーの成分表（RC / VC）の値
 * Ni の上限は、計算の流れを見るための仮の値（実際の上限は部品ごとに試験で決める）。
 */

const CO2_VIRGIN = 9.24;
const CO2_RECYCLED = 0.309;

export default function RecycleMixSim() {
  const [x, setX] = useState(30);
  const [niRc, setNiRc] = useState(0.5);
  const [limit, setLimit] = useState(0.2);

  const r = useMemo(() => {
    const f = x / 100;
    const ni = f * niRc; // 新地金の Ni は 0 とする
    const co2 = f * CO2_RECYCLED + (1 - f) * CO2_VIRGIN;
    const xMax = Math.min(1, limit / niRc);
    const co2AtMax = xMax * CO2_RECYCLED + (1 - xMax) * CO2_VIRGIN;
    return { ni, co2, ok: ni <= limit, xMax, cut: 1 - co2 / CO2_VIRGIN, cutAtMax: 1 - co2AtMax / CO2_VIRGIN };
  }, [x, niRc, limit]);

  const W = 300;
  const bar = (v: number, max: number) => (Math.min(v, max) / max) * (W - 20);
  return (
    <SimCard tag="再生地金をどこまで混ぜられるか">
      <Cols>
        <Stack>
          <Slider label="再生地金の割合 x" unit="%" min={0} max={100} step={1} value={x} onChange={setX} />
          <Slider
            label="再生地金に含まれる Ni"
            unit="%"
            min={0.1}
            max={1}
            step={0.05}
            value={niRc}
            onChange={setNiRc}
            fmt={(v) => v.toFixed(2)}
          />
          <Slider
            label="Ni の上限（仮の値）"
            unit="%"
            min={0.05}
            max={0.5}
            step={0.01}
            value={limit}
            onChange={setLimit}
            fmt={(v) => v.toFixed(2)}
          />
        </Stack>

        <Stack>
          <p className="tag" style={{ margin: 0 }}>
            混ぜた材料の Ni
          </p>
          <svg viewBox={`0 0 ${W} 40`} role="img" aria-label="混ぜた材料の Ni の量" style={{ width: '100%' }}>
            <rect x="10" y="6" width={W - 20} height="16" rx="3" fill="var(--paper-2)" />
            <rect x="10" y="6" width={bar(r.ni, 1)} height="16" rx="3" fill={r.ok ? 'var(--ok)' : 'var(--ng)'} />
            <line
              x1={10 + bar(limit, 1)}
              x2={10 + bar(limit, 1)}
              y1="2"
              y2="26"
              stroke="var(--ink)"
              strokeDasharray="3 2"
            />
            <text x="10" y="37" fontSize="10" className="mono" fill="var(--ink)">
              {r.ni.toFixed(3)} %（上限 {limit.toFixed(2)} %）
            </text>
          </svg>
          <p className="tag" style={{ margin: 0 }}>
            1 kg つくるときの CO2
          </p>
          <svg viewBox={`0 0 ${W} 40`} role="img" aria-label="1 kg あたりの CO2" style={{ width: '100%' }}>
            <rect x="10" y="6" width={W - 20} height="16" rx="3" fill="var(--paper-2)" />
            <rect x="10" y="6" width={bar(r.co2, CO2_VIRGIN)} height="16" rx="3" fill="var(--accent)" />
            <text x="10" y="37" fontSize="10" className="mono" fill="var(--ink)">
              {r.co2.toFixed(2)} kg-CO2/kg（新地金だけのときより {(r.cut * 100).toFixed(0)} % 少ない）
            </text>
          </svg>
          <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td>上限を守れる再生地金の割合の最大</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {(r.xMax * 100).toFixed(0)} %
                </td>
              </tr>
              <tr>
                <td>そのときの CO2 の削減</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {(r.cutAtMax * 100).toFixed(0)} %
                </td>
              </tr>
            </tbody>
          </table>
        </Stack>
      </Cols>

      <Status
        ok={r.ok}
        title={
          r.ok
            ? `Ni ${r.ni.toFixed(3)} % ≦ 上限 ${limit.toFixed(2)} %：この割合なら混ぜられます`
            : `Ni ${r.ni.toFixed(3)} % ＞ 上限 ${limit.toFixed(2)} %：再生地金を減らすか、Ni の少ない再生地金を選ぶ必要があります`
        }
      >
        混ぜた材料の成分も CO2 も、割合で重みをつけた平均（加重平均）で決まります。再生地金を増やすほど CO2
        は減りますが、不純物も増えます。不純物の少ない再生地金を集められれば（Ni を下げれば）、もっと混ぜられます。
      </Status>
      <Note>
        ※ CO2 の値は日本アルミニウム協会の数値、Ni の値はヤマハ発動機技報のシリンダーの成分表の値です。Ni
        の上限は仮の値で、実際には部品ごとに試験をして決めます。Zn・Mn など、ほかの不純物は省いています。
      </Note>
    </SimCard>
  );
}
