import { useMemo, useState } from 'react';
import { Choice, Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * 電線 1 本の抵抗・電圧降下・発熱・重さを計算する。
 *  - 軟銅の体積抵抗率は 20 ℃ で 1/58 Ω·mm²/m（万国標準軟銅 100 % IACS。ASTM B193）
 *  - アルミ電線は導電率 60 % IACS（住友電工の標準アルミ電線）→ 抵抗率は銅の 1/0.60 倍
 *  - アルミの比重は銅の約 1/3（同じ論文）
 * 電源電圧 12 V、許容する電圧降下 2 %、太さの選択肢は、計算の流れを見るための仮の値。
 */

type Metal = 'cu' | 'al';
const RHO_CU = 1 / 58; // Ω·mm²/m（20 ℃）
const METAL: Record<Metal, { label: string; rho: number; density: number }> = {
  cu: { label: '銅（100 % IACS）', rho: RHO_CU, density: 1 },
  al: { label: 'アルミ（60 % IACS）', rho: RHO_CU / 0.6, density: 1 / 3 },
};
const SIZES = [0.5, 0.75, 1.25, 2.0]; // mm²（仮の選択肢）
const VBAT = 12; // V（仮）
const ALLOW = 0.02; // 許容する電圧降下の割合（仮）

export default function WireDropSim() {
  const [metal, setMetal] = useState<Metal>('cu');
  const [size, setSize] = useState('0.5');
  const [len, setLen] = useState(2); // m
  const [amp, setAmp] = useState(5); // A

  const r = useMemo(() => {
    const a = Number(size);
    const m = METAL[metal];
    const R = (m.rho * len) / a; // Ω
    const dv = amp * R; // V
    const p = amp * amp * R; // W
    const mass = (a * len * m.density) / (0.5 * len); // 銅 0.5 mm² の同じ長さを 1 とした重さ
    return { R, dv, p, ratio: dv / VBAT, mass };
  }, [metal, size, len, amp]);

  const ok = r.ratio <= ALLOW;
  const W = 300;
  const bar = Math.min(1, r.ratio / (ALLOW * 3));
  return (
    <SimCard tag="電線の太さと電圧降下">
      <Cols>
        <Stack>
          <Choice
            label="導体の材料"
            value={metal}
            options={(Object.keys(METAL) as Metal[]).map((k) => ({ value: k, label: METAL[k].label }))}
            onChange={setMetal}
          />
          <Choice
            label="電線の太さ（公称断面積）"
            value={size}
            options={SIZES.map((s) => ({ value: String(s), label: `${s} mm²` }))}
            onChange={setSize}
          />
          <Slider
            label="電線の長さ"
            unit="m"
            min={0.5}
            max={4}
            step={0.1}
            value={len}
            onChange={setLen}
            fmt={(v) => v.toFixed(1)}
          />
          <Slider
            label="流れる電流"
            unit="A"
            min={0.5}
            max={20}
            step={0.5}
            value={amp}
            onChange={setAmp}
            fmt={(v) => v.toFixed(1)}
          />
        </Stack>
        <Stack>
          <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td>抵抗 R = ρL / A</td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                  {(r.R * 1000).toFixed(1)} mΩ
                </td>
              </tr>
              <tr>
                <td>電圧降下 ΔV = IR</td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                  {r.dv.toFixed(3)} V（{(r.ratio * 100).toFixed(2)} %）
                </td>
              </tr>
              <tr>
                <td>発熱 P = I²R</td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                  {r.p.toFixed(2)} W
                </td>
              </tr>
              <tr>
                <td>導体の重さ（銅 0.5 mm² を 1）</td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                  {r.mass.toFixed(2)}
                </td>
              </tr>
            </tbody>
          </table>
          <svg viewBox={`0 0 ${W} 40`} role="img" aria-label="電圧降下の割合" style={{ width: '100%' }}>
            <rect x="0" y="12" width={W} height="14" fill="var(--paper-2)" />
            <rect x="0" y="12" width={W * bar} height="14" fill={ok ? 'var(--ok)' : 'var(--accent)'} />
            <line x1={W / 3} x2={W / 3} y1="6" y2="32" stroke="var(--ink)" strokeDasharray="3 2" />
            <text x={W / 3 + 4} y="9" fontSize="9" fill="var(--ink-soft)">
              許容 {ALLOW * 100} %（仮）
            </text>
          </svg>
        </Stack>
      </Cols>
      <Status ok={ok} title={`電圧降下 ${(r.ratio * 100).toFixed(2)} %（電源 ${VBAT} V に対して）`}>
        電線が長いほど、細いほど、電流が大きいほど、電圧は大きく下がり、電線は熱くなります。アルミは銅より電気を通しにくいので、
        同じ電圧降下にするには太くする必要がありますが、軽いので、太くしても銅より軽くできます。
      </Status>
      <Note>
        ※ 抵抗率は 20 ℃
        の値で、温度が上がると抵抗は大きくなります。端子やコネクタの接触抵抗は入れていません。電源電圧、許容する電圧降下、太さの選択肢は仮の値です。
      </Note>
    </SimCard>
  );
}
