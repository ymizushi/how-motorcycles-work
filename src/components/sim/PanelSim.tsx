import { useMemo, useState } from 'react';
import { Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * 同じ曲げ剛性の板にしたとき、材料ごとの厚さと重さ（1 m² あたり）。
 *  - 幅の同じ板の曲げ剛性は E × t³ に比例する（断面二次モーメント I = b t³ / 12）
 *  - 鋼と同じ剛性にするための厚さ t = t鋼 × (E鋼 / E)^(1/3)、重さ = 密度 × t
 * 値の出典：
 *  - 鋼 E 205 GPa（ヤマハ発動機技報 No.57）、密度 7.8（技報 No.35）
 *  - アルミ合金 E 約 70 GPa（教科書の 69〜79 GPa の範囲から）、密度 2.7（技報 No.35）
 *  - DURABIO（D7340R）曲げ弾性率 2,700 MPa、密度 1.36 g/cm³（三菱ケミカルの物性表の代表値）
 * 樹脂は曲げ弾性率で代用し、温度や時間による変化（クリープ）は無視している。
 */

const MATS = [
  { key: 'steel', label: '鋼', e: 205, rho: 7.8 },
  { key: 'al', label: 'アルミ合金', e: 70, rho: 2.7 },
  { key: 'bio', label: 'バイオ樹脂（DURABIO）', e: 2.7, rho: 1.36 },
] as const;

export default function PanelSim() {
  const [tSteel, setTSteel] = useState(0.8);

  const rows = useMemo(
    () =>
      MATS.map((m) => {
        const t = tSteel * Math.cbrt(MATS[0].e / m.e); // mm
        const kgPerM2 = m.rho * t; // g/cm³ × mm = kg/m²
        return { ...m, t, kgPerM2 };
      }),
    [tSteel],
  );
  const steelKg = rows[0].kgPerM2;
  const lightest = rows.reduce((a, b) => (b.kgPerM2 < a.kgPerM2 ? b : a));

  const W = 300;
  const maxKg = Math.max(...rows.map((r) => r.kgPerM2));
  return (
    <SimCard tag="同じかたさの板にすると、どれが軽い？">
      <Cols>
        <Stack>
          <Slider
            label="基準にする鋼板の厚さ"
            unit="mm"
            min={0.5}
            max={2}
            step={0.05}
            value={tSteel}
            onChange={setTSteel}
            fmt={(v) => v.toFixed(2)}
          />
          <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ color: 'var(--ink-soft)', textAlign: 'left' }}>
                <th>材料</th>
                <th style={{ textAlign: 'right' }}>必要な厚さ</th>
                <th style={{ textAlign: 'right' }}>1 m² の重さ</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key}>
                  <td>{r.label}</td>
                  <td className="mono" style={{ textAlign: 'right' }}>
                    {r.t.toFixed(2)} mm
                  </td>
                  <td className="mono" style={{ textAlign: 'right' }}>
                    {r.kgPerM2.toFixed(2)} kg
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Stack>
        <Stack>
          <svg viewBox={`0 0 ${W} 110`} role="img" aria-label="同じ剛性の板の重さ" style={{ width: '100%' }}>
            {rows.map((r, i) => (
              <g key={r.key}>
                <text x="0" y={22 + i * 32} fontSize="10" fill="var(--ink)">
                  {r.label}
                </text>
                <rect
                  x="0"
                  y={26 + i * 32}
                  width={(r.kgPerM2 / maxKg) * (W - 60)}
                  height="12"
                  rx="2"
                  fill={r.key === lightest.key ? 'var(--ok)' : 'var(--accent)'}
                />
                <text
                  x={(r.kgPerM2 / maxKg) * (W - 60) + 4}
                  y={36 + i * 32}
                  fontSize="10"
                  className="mono"
                  fill="var(--ink)"
                >
                  {((r.kgPerM2 / steelKg) * 100).toFixed(0)} %
                </text>
              </g>
            ))}
          </svg>
        </Stack>
      </Cols>
      <Status ok title={`同じ曲げ剛性なら、いちばん軽いのは ${lightest.label}`}>
        樹脂は鋼の約 6 分の 1 の重さですが、かたさ（弾性率）は約 75 分の 1
        しかありません。同じかたさにするには厚くする必要があり（剛性は厚さの 3
        乗で効く）、それでも鋼よりは軽くなります。樹脂を選ぶ理由は軽さだけでなく、複雑な形を一度でつくれること、さびないこと、色をつけて塗装を省けることにもあります。
      </Status>
      <Note>
        ※
        平らな板を曲げたときの単純な比較です。実際の外装は曲面やリブで剛性を上げるので、この厚さになるわけではありません。
        樹脂の弾性率は曲げ弾性率の代表値（保証値ではない）で、温度が上がると下がります。
      </Note>
    </SimCard>
  );
}
