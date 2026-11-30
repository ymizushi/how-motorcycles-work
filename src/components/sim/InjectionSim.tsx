import { useMemo, useState } from 'react';
import { Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * 吸気管の圧力と吸気温度から 1 回の吸気の空気の質量を見積もり、噴射する燃料の量と時間を計算する。
 *  - 空気の質量 m = η · p · V / (R · T)（理想気体の状態方程式。R = 287 J/(kg·K) は乾燥空気の気体定数）
 *  - 燃料の質量 = m / 14.7（ガソリンの理論空燃比、およその値）
 *  - 行程容積 124.8 cm³ は、Honda R&D Technical Review Vol.16 No.1 の供試エンジン（125 cm³ クラス単気筒）
 * 充てん効率 η とインジェクタの流量は仮の値。
 */

const V = 124.8e-6; // m³
const R_AIR = 287; // J/(kg·K)
const AFR = 14.7;
const ETA = 0.8; // 充てん効率（仮）
const FLOW = 1.2; // g/s インジェクタの流量（仮）

const airMass = (pKpa: number, tC: number) => (ETA * pKpa * 1000 * V) / (R_AIR * (tC + 273.15)); // kg

export default function InjectionSim() {
  const [p, setP] = useState(60); // kPa 吸気管圧力（実際）
  const [t, setT] = useState(25); // ℃ 吸気温度（実際）
  const [err, setErr] = useState(0); // ℃ 温度センサのずれ

  const r = useMemo(() => {
    const mTrue = airMass(p, t);
    const mEcu = airMass(p, t + err); // ECU が見積もった空気の質量
    const fuel = mEcu / AFR; // kg
    const ms = ((fuel * 1000) / FLOW) * 1000; // ms
    const afrReal = mTrue / fuel;
    return { mTrue, mEcu, fuel, ms, afrReal };
  }, [p, t, err]);

  const dev = r.afrReal - AFR;
  const ok = Math.abs(dev) < 0.15;
  return (
    <SimCard tag="燃料の噴射量を計算する">
      <Cols>
        <Stack>
          <Slider
            label="吸気管の圧力（スロットルを開くと上がる）"
            unit="kPa"
            min={20}
            max={100}
            step={1}
            value={p}
            onChange={setP}
          />
          <Slider label="吸い込む空気の温度" unit="℃" min={-10} max={50} step={1} value={t} onChange={setT} />
          <Slider
            label="吸気温度センサのずれ"
            unit="℃"
            min={-20}
            max={20}
            step={1}
            value={err}
            onChange={setErr}
            fmt={(v) => (v > 0 ? `+${v}` : String(v))}
          />
        </Stack>
        <Stack>
          <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td>1 回に吸う空気（実際）</td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                  {(r.mTrue * 1e6).toFixed(1)} mg
                </td>
              </tr>
              <tr>
                <td>ECU の見積もり</td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                  {(r.mEcu * 1e6).toFixed(1)} mg
                </td>
              </tr>
              <tr>
                <td>噴く燃料 = 見積もり ÷ 14.7</td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                  {(r.fuel * 1e6).toFixed(2)} mg
                </td>
              </tr>
              <tr>
                <td>噴射時間（流量 {FLOW} g/s）</td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                  {r.ms.toFixed(2)} ms
                </td>
              </tr>
              <tr>
                <td>実際の空燃比</td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                  {r.afrReal.toFixed(2)}
                </td>
              </tr>
            </tbody>
          </table>
        </Stack>
      </Cols>
      <Status ok={ok} title={`空燃比 ${r.afrReal.toFixed(2)}（ねらい 14.7）`}>
        {ok
          ? '空気の量を正しく見積もれているので、ねらいどおりの空燃比になります。圧力を上げると、空気が増えるぶん噴射時間も長くなります。'
          : dev > 0
            ? '温度を実際より高く見積もったので、空気を少なく見積もり、燃料が足りません（薄い混合気）。'
            : '温度を実際より低く見積もったので、空気を多く見積もり、燃料が多すぎます（濃い混合気）。'}
      </Status>
      <Note>
        ※ 理想気体の状態方程式で、1 回の吸気の空気の質量を見積もっています。充てん効率 {ETA}{' '}
        とインジェクタの流量は仮の値で、 実際の ECU は回転数ごとの補正やエンジン温度の補正、O2
        センサによる補正などを加えます。
      </Note>
    </SimCard>
  );
}
