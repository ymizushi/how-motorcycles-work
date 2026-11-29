import { useMemo, useState } from 'react';
import { Choice, Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * ダイカストで巻き込む空気の量を、ボイルの法則とシャルルの法則で見積もる。
 *  - 型の中に残っている空気（圧力 p0）の一部 f が、溶けたアルミに閉じ込められるとする（f は仮定）。
 *  - 1 気圧・20 °C に戻したときの空気の体積を、アルミ 100 g あたりで表す：
 *      Vgas = f × (p0 / 101.3) × (100 / ρ)     ρ = 2.7 g/cm³（アルミの密度）
 *  - 鋳造圧力 p1 で押し縮められた巣の体積（温度の変化は無視）：Vpore = f × V × p0 / p1
 *  - 熱処理の温度まで温めると、同じ圧力なら体積は絶対温度に比例して増える（シャルルの法則）。
 * 比べる目安の「3 cm³/100 g」は、ヤマハ発動機が CF ダイキャストで達成したと報告しているガス量
 * （重力鋳造品なみ）。この値は溶けたアルミに溶けている水素なども含むので、空気だけを数える
 * このモデルとは厳密には同じものではない。
 */

const P_ATM = 101.3; // kPa
const RHO = 2.7; // g/cm³
const CF_GAS = 3; // cm³/100 g（ヤマハ技報 No.35 の値）
const T_ROOM = 20; // °C
const T_SOL = 490; // °C（ADC12 の短時間溶体化処理の研究で使われた温度の一例）

export default function CastGasSim() {
  const [p0, setP0] = useState<number>(P_ATM);
  const [trap, setTrap] = useState(10);
  const [p1, setP1] = useState(60);
  const [vol, setVol] = useState(800);

  const r = useMemo(() => {
    const f = trap / 100;
    const gasPer100g = f * (p0 / P_ATM) * (100 / RHO); // cm³（1 気圧・20 °C 換算）
    const poreAtCast = (f * vol * (p0 / 1000)) / p1; // cm³（kPa → MPa にそろえる）
    const expand = (T_SOL + 273) / (T_ROOM + 273);
    return { gasPer100g, poreAtCast, poreHot: poreAtCast * expand, expand, ok: gasPer100g <= CF_GAS };
  }, [p0, trap, p1, vol]);

  const W = 300;
  const barMax = 10; // cm³/100 g
  const x = (v: number) => (Math.min(v, barMax) / barMax) * (W - 20);
  return (
    <SimCard tag="型の中の空気と、ガス巣">
      <Cols>
        <Stack>
          <Choice
            label="型の中の空気の圧力 p0（射出の直前）"
            value={p0}
            onChange={setP0}
            options={[
              { value: P_ATM, label: '大気圧のまま 101 kPa' },
              { value: 30, label: '30 kPa' },
              { value: 10, label: '10 kPa' },
              { value: 3, label: 'CF の高真空 3 kPa' },
            ]}
          />
          <Slider
            label="閉じ込められる空気の割合 f（仮定）"
            unit="%"
            min={1}
            max={30}
            step={1}
            value={trap}
            onChange={setTrap}
          />
          <Slider label="鋳造圧力 p1" unit="MPa" min={20} max={100} step={5} value={p1} onChange={setP1} />
          <Slider label="製品の体積 V" unit="cm³" min={100} max={3000} step={100} value={vol} onChange={setVol} />
        </Stack>

        <Stack>
          <p className="tag" style={{ margin: 0 }}>
            アルミ 100 g あたりの空気（1 気圧・20 °C に戻した体積）
          </p>
          <svg viewBox={`0 0 ${W} 70`} role="img" aria-label="アルミ 100 g あたりの空気の量" style={{ width: '100%' }}>
            <rect x="10" y="14" width={W - 20} height="20" rx="3" fill="var(--paper-2)" />
            <rect x="10" y="14" width={x(r.gasPer100g)} height="20" rx="3" fill={r.ok ? 'var(--ok)' : 'var(--ng)'} />
            <line x1={10 + x(CF_GAS)} x2={10 + x(CF_GAS)} y1="8" y2="40" stroke="var(--ink)" strokeDasharray="3 2" />
            <text x={14 + x(CF_GAS)} y="52" fontSize="10" fill="var(--ink-soft)">
              CF の報告値 {CF_GAS} cm³/100 g
            </text>
            <text x="10" y="66" fontSize="11" className="mono" fill="var(--ink)">
              {r.gasPer100g.toFixed(2)} cm³/100 g{r.gasPer100g > barMax ? '（目盛りの外）' : ''}
            </text>
          </svg>
          <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td>鋳造圧力で押し縮められた巣の体積（製品全体）</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {r.poreAtCast.toFixed(3)} cm³
                </td>
              </tr>
              <tr>
                <td>
                  {T_SOL} °C まで温めたとき（同じ圧力なら × {r.expand.toFixed(2)}）
                </td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {r.poreHot.toFixed(3)} cm³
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
            ? `空気の量は ${r.gasPer100g.toFixed(2)} cm³/100 g。CF の報告値（${CF_GAS} cm³/100 g）以下です`
            : `空気の量は ${r.gasPer100g.toFixed(2)} cm³/100 g。CF の報告値（${CF_GAS} cm³/100 g）を超えています`
        }
      >
        閉じ込められる空気の量は、型の中の空気の圧力 p0 に比例します（ボイルの法則）。p0 を 101 kPa から 3 kPa
        にすると、同じ割合 f を巻き込んでも、空気は約 1/34 になります。
        押し縮められた巣は小さく見えますが、熱処理や溶接で温めると、ガスがふくらもうとして表面がふくれることがあります（ブリスター）。
      </Status>
      <Note>
        ※ 閉じ込められる空気の割合 f
        は、計算の流れを見るための仮定の値です（実際の値は製品の形や射出の条件で大きく変わります）。 CF
        の報告値は溶けたアルミに含まれる水素なども合わせた量なので、空気だけを数えるこのモデルとは厳密には同じではありません。
        巣の体積の計算では、溶けた金属の熱でガスが温まることは無視しています。
      </Note>
    </SimCard>
  );
}
