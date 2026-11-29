import { useMemo, useState } from 'react';
import { Choice, Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * パイプ曲げ：曲げの外側・内側のひずみ、外側の肉厚の目安、ハイドロベンドの水圧の目安。
 *  - 曲げの中心線（半径 R）は伸び縮みしないとすると、外側（半径 R + D/2）は D/(2R) だけ伸び、内側は同じだけ縮む。
 *  - 外側の肉厚の単純な見積もり：体積一定・周方向の変化を無視すると t_out = t × R / (R + D/2)
 *    （実際には中立軸が内側にずれるなどで、これより薄くなりにくい。傾向を見るための式）
 *  - 薄肉円管の周方向応力 σ = p D / (2t) が降伏応力 σy に達する内圧：p_y = 2 t σy / D
 * プリセットの寸法は、ヤマハ発動機技報 No.33（ハイドロベンド、2002 年）の表 1 の YZ シリーズ（モトクロス競技車）のエキゾーストパイプ。
 * 表の「現」「新」は、論文が書かれた当時の現行型と新型の意味（2001 年の仕様として載っている）。
 * 降伏応力は仮の値（材料と状態で大きく変わる）。
 */

const PRESETS = {
  old426: { label: 'YZ426F（当時の現行型）', d: 41.3, t: 1.0, r: 80 },
  new426: { label: 'YZ426F（当時の新型）', d: 41.3, t: 0.8, r: 75 },
  new250: { label: 'YZ250F（当時の新型）', d: 38.1, t: 0.85, r: 60 },
} as const;
type PresetKey = keyof typeof PRESETS;

export default function BendSim() {
  const [preset, setPreset] = useState<PresetKey | 'free'>('new250');
  const [d, setD] = useState<number>(PRESETS.new250.d);
  const [t, setT] = useState<number>(PRESETS.new250.t);
  const [r, setR] = useState<number>(PRESETS.new250.r);
  const [sy, setSy] = useState(200);

  const pick = (k: PresetKey | 'free') => {
    setPreset(k);
    if (k !== 'free') {
      setD(PRESETS[k].d);
      setT(PRESETS[k].t);
      setR(PRESETS[k].r);
    }
  };
  const edit = (f: (v: number) => void) => (v: number) => {
    setPreset('free');
    f(v);
  };

  const m = useMemo(() => {
    const strain = d / (2 * r);
    const tOut = (t * r) / (r + d / 2);
    const thin = 1 - tOut / t;
    const pYield = (2 * t * sy) / d;
    return { strain, tOut, thin, pYield, tD: t / d, rD: r / d };
  }, [d, t, r, sy]);

  // 曲げの図（180° 曲げを上から見た図）
  const W = 300;
  const H = 170;
  const s = Math.min(1.3, 110 / (r + d / 2));
  const cx = 150;
  const cy = 30;
  const arc = (rad: number) => `M ${cx - rad * s} ${cy} A ${rad * s} ${rad * s} 0 0 0 ${cx + rad * s} ${cy}`;
  const hard = m.rD < 1.7 || m.tD < 0.02;
  return (
    <SimCard tag="パイプ曲げの、伸び・縮み・うすくなる量">
      <Cols>
        <Stack>
          <Choice
            label="寸法（ヤマハのモトクロス競技車 YZ シリーズの、エキゾーストパイプ）"
            value={preset}
            onChange={pick}
            options={[
              ...(Object.keys(PRESETS) as PresetKey[]).map((k) => ({ value: k, label: PRESETS[k].label })),
              { value: 'free' as const, label: '自由に' },
            ]}
          />
          <Slider
            label="パイプの外径 D"
            unit="mm"
            min={20}
            max={60}
            step={0.1}
            value={d}
            onChange={edit(setD)}
            fmt={(v) => v.toFixed(1)}
          />
          <Slider
            label="肉厚 t"
            unit="mm"
            min={0.5}
            max={3}
            step={0.05}
            value={t}
            onChange={edit(setT)}
            fmt={(v) => v.toFixed(2)}
          />
          <Slider label="曲げ半径 R" unit="mm" min={30} max={200} step={1} value={r} onChange={edit(setR)} />
          <Slider label="降伏応力 σy（仮の値）" unit="MPa" min={150} max={600} step={10} value={sy} onChange={setSy} />
        </Stack>

        <Stack>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="180 度に曲げたパイプ" style={{ width: '100%' }}>
            <path d={arc(r + d / 2)} fill="none" stroke="var(--ng)" strokeWidth="2" />
            <path d={arc(r)} fill="none" stroke="var(--ink-soft)" strokeDasharray="4 3" />
            <path d={arc(r - d / 2)} fill="none" stroke="var(--accent)" strokeWidth="2" />
            <text x={cx} y={cy + (r + d / 2) * s + 14} fontSize="10" textAnchor="middle" fill="var(--ng)">
              外側：{(m.strain * 100).toFixed(0)} % のびる
            </text>
            <text x={cx} y={cy + 14} fontSize="10" textAnchor="middle" fill="var(--accent)">
              内側：{(m.strain * 100).toFixed(0)} % ちぢむ
            </text>
          </svg>
          <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td>肉厚 / 外径 t/D</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {m.tD.toFixed(3)}
                </td>
              </tr>
              <tr>
                <td>曲げ半径 / 外径 R/D</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {m.rD.toFixed(2)}
                </td>
              </tr>
              <tr>
                <td>外側の肉厚の目安 t × R/(R + D/2)</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {m.tOut.toFixed(2)} mm（{(m.thin * 100).toFixed(0)} % 減）
                </td>
              </tr>
              <tr>
                <td>パイプが内圧で降伏しはじめる水圧 2tσy/D</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {m.pYield.toFixed(1)} MPa
                </td>
              </tr>
            </tbody>
          </table>
        </Stack>
      </Cols>

      <Status
        ok={!hard}
        title={
          hard
            ? `R/D = ${m.rD.toFixed(2)}、t/D = ${m.tD.toFixed(3)}：うすくて急な曲げ。内側にシワが出やすい`
            : `R/D = ${m.rD.toFixed(2)}、t/D = ${m.tD.toFixed(3)}：ふつうの曲げ方（心金）で曲げやすい範囲`
        }
      >
        曲げ半径が小さい（R/D が小さい）ほど、外側は大きく伸びてうすくなり、内側は大きく縮みます。肉厚がうすい（t/D
        が小さい）ほど、縮む内側がシワになりやすくなります。ハイドロベンドは、中に水を入れて内側から押し、シワとつぶれを防ぎます。
      </Status>
      <Note>
        ※ 判定の目安（R/D 1.7・t/D 0.02）は、技報の表で「量産困難」とされた当時の新型 YZ250F（R/D
        1.57）と、従来方式で量産できた当時の現行型 YZ426F（R/D 1.94、t/D
        0.024）を分けるためのもので、一般的な基準ではありません。肉厚の式は単純なモデルで、
        実際の肉厚の分布は工具や潤滑の条件で変わります。降伏応力は仮の値です。
      </Note>
    </SimCard>
  );
}
