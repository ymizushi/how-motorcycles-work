import { useMemo, useState } from 'react';
import { Choice, Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * 貨物を運ぶときの CO2 排出量 = 重さ（トン）× 距離（km）× 原単位（g-CO2/トンキロ）。
 * 原単位は国土交通省「モーダルシフトとは」の 2024 年度試算：
 *   トラック（営業用貨物車）195、船舶 41、鉄道 19 g-CO2/トンキロ。
 * 梱包した 1 台の重さ、台数、距離、トラックで運ぶ区間の長さは仮の値。
 */

const G = { truck: 195, ship: 41, rail: 19 } as const;

export default function ModalShiftSim() {
  const [units, setUnits] = useState(40); // 台
  const [kg, setKg] = useState(250); // kg / 台（梱包込み、仮）
  const [dist, setDist] = useState(800); // km
  const [share, setShare] = useState(0); // % 船または鉄道に切りかえる割合
  const [mode, setMode] = useState<'ship' | 'rail'>('ship');

  const r = useMemo(() => {
    const t = (units * kg) / 1000;
    const tkm = t * dist;
    const all = (tkm * G.truck) / 1000; // kg-CO2
    const s = share / 100;
    const mix = (tkm * ((1 - s) * G.truck + s * G[mode])) / 1000;
    return { t, tkm, all, mix, cut: 1 - mix / all };
  }, [units, kg, dist, share, mode]);

  const W = 300;
  const max = r.all || 1;
  return (
    <SimCard tag="運び方で CO2 はどれだけ変わる？">
      <Cols>
        <Stack>
          <Slider label="運ぶ台数" unit="台" min={1} max={200} step={1} value={units} onChange={setUnits} />
          <Slider
            label="梱包した 1 台の重さ（仮）"
            unit="kg"
            min={100}
            max={400}
            step={10}
            value={kg}
            onChange={setKg}
          />
          <Slider label="運ぶ距離" unit="km" min={50} max={1500} step={50} value={dist} onChange={setDist} />
          <Choice
            label="切りかえ先"
            value={mode}
            options={[
              { value: 'ship', label: '船舶（41 g）' },
              { value: 'rail', label: '鉄道（19 g）' },
            ]}
            onChange={setMode}
          />
          <Slider
            label={`距離のうち${mode === 'ship' ? '船' : '鉄道'}で運ぶ割合`}
            unit="%"
            min={0}
            max={100}
            step={5}
            value={share}
            onChange={setShare}
          />
        </Stack>
        <Stack>
          <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td>輸送量（重さ × 距離）</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {r.tkm.toFixed(0)} トンキロ
                </td>
              </tr>
              <tr>
                <td>全部トラックなら</td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                  {r.all.toFixed(0)} kg-CO2
                </td>
              </tr>
              <tr>
                <td>切りかえた場合</td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                  {r.mix.toFixed(0)} kg-CO2
                </td>
              </tr>
            </tbody>
          </table>
          <svg viewBox={`0 0 ${W} 84`} role="img" aria-label="CO2 排出量の比較" style={{ width: '100%' }}>
            <text x="0" y="14" fontSize="14" fill="var(--ink-soft)">
              全部トラック
            </text>
            <rect x="0" y="20" width={W} height="18" fill="var(--ink-soft)" />
            <text x="0" y="58" fontSize="14" fill="var(--ink-soft)">
              切りかえ後
            </text>
            <rect x="0" y="64" width={(W * r.mix) / max} height="18" fill="var(--ok)" />
          </svg>
        </Stack>
      </Cols>
      <Status ok={r.cut > 0.3} title={`CO2 を ${(r.cut * 100).toFixed(0)} % 減らせる`}>
        CO2 の量は、重さと距離のかけ算（トンキロ）に比例します。同じトンキロでも、船舶はトラックのおよそ
        1/5、鉄道はおよそ 1/10 です。 ただし、港や駅までと、港や駅からの区間はトラックで運ぶ必要があります。
      </Status>
      <Note>
        ※ 原単位は国土交通省の 2024 年度試算で、車種や船の種類を区別しない平均です。梱包した 1
        台の重さ、台数、距離は仮の値です。
      </Note>
    </SimCard>
  );
}
