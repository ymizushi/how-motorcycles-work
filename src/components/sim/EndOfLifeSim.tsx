import { useMemo, useState } from 'react';
import { Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * 1 台のバイクのゆくえ（重量ベース）。
 *  - 再資源化される重さ = 車両の重さ × 再資源化率（2024 年度の全施設平均 97.8 %、二輪車リサイクル自主取り組み実施報告）
 *  - アルミを再生地金にして新地金の代わりに使うと減らせる CO2 = アルミの重さ × (9.24 − 0.309) kg-CO2/kg
 *    （日本アルミニウム協会「アルミニウム VISION 2050」の CO2 原単位）
 * 車両の重さとアルミの割合は仮の値。
 */

const RATE = 97.8;
const CO2_SAVE = 9.24 - 0.309;

export default function EndOfLifeSim() {
  const [mass, setMass] = useState(150);
  const [alPct, setAlPct] = useState(20);
  const [rate, setRate] = useState(RATE);

  const r = useMemo(() => {
    const recycled = (mass * rate) / 100;
    const rest = mass - recycled;
    const al = (mass * alPct) / 100;
    return { recycled, rest, al, co2: al * CO2_SAVE };
  }, [mass, alPct, rate]);

  const W = 300;
  return (
    <SimCard tag="1 台のバイクのゆくえ">
      <Cols>
        <Stack>
          <Slider label="車両の重さ（仮）" unit="kg" min={60} max={300} step={5} value={mass} onChange={setMass} />
          <Slider label="アルミの割合（仮）" unit="%" min={0} max={40} step={1} value={alPct} onChange={setAlPct} />
          <Slider
            label="再資源化率（重量ベース）"
            unit="%"
            min={80}
            max={100}
            step={0.1}
            value={rate}
            onChange={setRate}
            fmt={(v) => v.toFixed(1)}
          />
        </Stack>
        <Stack>
          <svg viewBox={`0 0 ${W} 50`} role="img" aria-label="再資源化される重さと残りの重さ" style={{ width: '100%' }}>
            <rect x="10" y="8" width={((W - 20) * rate) / 100} height="20" fill="var(--ok)" />
            <rect
              x={10 + ((W - 20) * rate) / 100}
              y="8"
              width={((W - 20) * (100 - rate)) / 100}
              height="20"
              fill="var(--ng)"
            />
            <text x="10" y="44" fontSize="10" className="mono" fill="var(--ink)">
              再資源化 {r.recycled.toFixed(1)} kg ／ 残り {r.rest.toFixed(1)} kg
            </text>
          </svg>
          <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td>アルミの重さ</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {r.al.toFixed(1)} kg
                </td>
              </tr>
              <tr>
                <td>アルミを再生地金にして減らせる CO2</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  約 {r.co2.toFixed(0)} kg
                </td>
              </tr>
            </tbody>
          </table>
        </Stack>
      </Cols>
      <Status ok={rate >= 95} title={`再資源化率 ${rate.toFixed(1)} %：残りは ${r.rest.toFixed(1)} kg`}>
        二輪車リサイクルの目標（95 %）は 2013 年に達成され、2024 年度の全施設平均は 97.8 %
        でした。残りには、細かく砕いたあとに出る
        シュレッダーダストが含まれます。タイヤを先に分けるなどしてシュレッダーダストを減らし、再資源化率を上げることが検討されています。
      </Status>
      <Note>
        ※ 再資源化率と CO2
        の原単位は公表されている値です。車両の重さとアルミの割合は仮の値で、車種によって大きくちがいます。 CO2
        の計算は、回収したアルミがすべて再生地金になり、同じ重さの新地金の代わりに使われたとしたときのものです。
      </Note>
    </SimCard>
  );
}
