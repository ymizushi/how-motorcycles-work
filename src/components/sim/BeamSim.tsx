import { useMemo, useState } from 'react';
import { Choice, Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * 片持ちはり（丸パイプ）のたわみと剛性、重さ。CAE が複雑な形で計算していることを、いちばん簡単な形で手計算する。
 *  - 断面二次モーメント I = π (D⁴ − d⁴) / 64、d = D − 2t
 *  - 先端に力 F をかけたときのたわみ δ = F L³ / (3 E I)、剛性 k = F / δ
 *  - 1 m あたりの重さ = 密度 × 断面積
 * ヤング率：鋼 205 GPa（ヤマハ発動機技報 No.57 の解析条件の値）、アルミ合金 70 GPa（教科書の 69〜79 GPa の範囲から）。
 * 密度：鋼 7.8、アルミ 2.7 g/cm³（ヤマハ発動機技報 No.35 の図の値）。
 */

const MAT = {
  steel: { label: '鋼', e: 205, rho: 7.8 },
  al: { label: 'アルミ合金', e: 70, rho: 2.7 },
} as const;
type MatKey = keyof typeof MAT;

function calc(mat: MatKey, d: number, t: number, l: number, f: number) {
  const di = Math.max(d - 2 * t, 0);
  const i = (Math.PI * (d ** 4 - di ** 4)) / 64; // mm⁴
  const e = MAT[mat].e * 1000; // N/mm²
  const delta = (f * l ** 3) / (3 * e * i); // mm
  const area = (Math.PI * (d ** 2 - di ** 2)) / 4; // mm²
  const kgPerM = (MAT[mat].rho * area) / 1000; // g/cm³ × mm² → kg/m
  return { i, delta, k: f / delta, kgPerM };
}

export default function BeamSim() {
  const [mat, setMat] = useState<MatKey>('steel');
  const [d, setD] = useState(28.6);
  const [t, setT] = useState(1.6);
  const [l, setL] = useState(500);
  const [f, setF] = useState(500);

  const r = useMemo(() => calc(mat, d, t, l, f), [mat, d, t, l, f]);
  // 比べる基準：鋼・外径 28.6・肉厚 1.6（同じ長さと力）
  const ref = useMemo(() => calc('steel', 28.6, 1.6, l, f), [l, f]);

  const W = 300;
  const H = 120;
  const scale = Math.min(40 / Math.max(r.delta, 1e-6), 8); // たわみを見やすく拡大
  const shown = Math.min(r.delta * scale, 40);
  const x0 = 30;
  const x1 = 280;
  const y0 = 40;
  const stiffRatio = r.k / ref.k;
  const massRatio = r.kgPerM / ref.kgPerM;
  return (
    <SimCard tag="パイプのたわみと剛性（片持ちはり）">
      <Cols>
        <Stack>
          <Choice
            label="材料"
            value={mat}
            onChange={setMat}
            options={(Object.keys(MAT) as MatKey[]).map((k) => ({ value: k, label: MAT[k].label }))}
          />
          <Slider
            label="外径 D"
            unit="mm"
            min={15}
            max={80}
            step={0.1}
            value={d}
            onChange={setD}
            fmt={(v) => v.toFixed(1)}
          />
          <Slider
            label="肉厚 t"
            unit="mm"
            min={0.8}
            max={6}
            step={0.1}
            value={t}
            onChange={setT}
            fmt={(v) => v.toFixed(1)}
          />
          <Slider label="長さ L" unit="mm" min={100} max={1000} step={10} value={l} onChange={setL} />
          <Slider label="先端の力 F" unit="N" min={100} max={3000} step={50} value={f} onChange={setF} />
        </Stack>

        <Stack>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="片持ちはりのたわみ" style={{ width: '100%' }}>
            <rect x="10" y="20" width="20" height="60" fill="var(--paper-2)" stroke="var(--line)" />
            <line x1={x0} y1={y0} x2={x1} y2={y0} stroke="var(--line)" strokeDasharray="4 3" />
            <path
              d={`M ${x0} ${y0} Q ${(x0 + x1) / 2} ${y0} ${x1} ${y0 + shown}`}
              fill="none"
              stroke="var(--accent)"
              strokeWidth={Math.max(2, Math.min(d / 6, 10))}
              strokeLinecap="round"
            />
            <line x1={x1} y1={y0 + shown - 30} x2={x1} y2={y0 + shown - 6} stroke="var(--ng)" strokeWidth="2" />
            <polygon
              points={`${x1 - 4},${y0 + shown - 10} ${x1 + 4},${y0 + shown - 10} ${x1},${y0 + shown - 3}`}
              fill="var(--ng)"
            />
            <text x={x1 - 6} y={y0 + shown + 18} fontSize="10" textAnchor="end" fill="var(--ink)">
              たわみ {r.delta.toFixed(2)} mm（図は拡大）
            </text>
          </svg>
          <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td>断面二次モーメント I</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {(r.i / 1000).toFixed(1)} × 10³ mm⁴
                </td>
              </tr>
              <tr>
                <td>剛性 k = F/δ</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {r.k.toFixed(0)} N/mm（基準の {stiffRatio.toFixed(2)} 倍）
                </td>
              </tr>
              <tr>
                <td>1 m あたりの重さ</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {r.kgPerM.toFixed(2)} kg/m（基準の {massRatio.toFixed(2)} 倍）
                </td>
              </tr>
            </tbody>
          </table>
        </Stack>
      </Cols>

      <Status
        ok={stiffRatio >= 1 && massRatio <= 1}
        title={`基準（鋼・外径 28.6 mm・肉厚 1.6 mm）とくらべて、剛性 ${stiffRatio.toFixed(2)} 倍・重さ ${massRatio.toFixed(2)} 倍`}
      >
        アルミは鋼の約 3 分の 1 の重さですが、ヤング率も約 3 分の 1 です。同じ太さでは、たわみが約 3
        倍になります。そこで、アルミのフレームは管を太くします。I は外径のほぼ 4
        乗で効くので、太くすると、重さをあまり増やさずに剛性を取りもどせます（アルミ・外径 40 mm・肉厚 2.4 mm
        を試してみよう）。
      </Status>
      <Note>
        ※
        先端に力をかけた片持ちはりという、いちばん簡単な形の計算です。実際のフレームは管が立体的につながり、曲げとねじりが同時にかかるので、
        CAE（有限要素法）で形を細かい要素に分けて計算します。基準の寸法は説明用の値です。
      </Note>
    </SimCard>
  );
}
