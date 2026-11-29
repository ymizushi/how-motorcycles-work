import { useMemo, useState } from 'react';
import LineChart from './LineChart';
import { Choice, Cols, Note, niceTicks, SimCard, Slider, Stack, Status } from './ui';

/**
 * 電着塗装の「つきまわり」のしくみを見る、単純化したモデル（数値はすべて相対値）。
 *  - 外側（電極に近い）と内側（パイプの奥、電極から遠い）の 2 か所を考える。
 *  - その場所に流れる電流 i = V ÷ (液の抵抗 R + 塗膜の抵抗 ρ × 膜厚 δ)
 *  - 塗膜は流れた電気の量に比例して増える（ファラデーの法則）：dδ/dt = k × i
 *  塗膜が電気を通しにくい（ρ が大きい）ほど、厚くなった外側の電流が減り、内側にも塗膜がつく。
 */

const STEPS = 180; // 3 分を 1 秒刻み
const R_OUT = 1; // 外側の液の抵抗（相対値）

function simulate(rIn: number, rho: number, volt: number) {
  const k = 0.12;
  let dOut = 0;
  let dIn = 0;
  const out: [number, number][] = [[0, 0]];
  const inn: [number, number][] = [[0, 0]];
  for (let s = 1; s <= STEPS; s++) {
    dOut += k * (volt / (R_OUT + rho * dOut));
    dIn += k * (volt / (rIn + rho * dIn));
    if (s % 5 === 0) {
      out.push([s / 60, dOut]);
      inn.push([s / 60, dIn]);
    }
  }
  return { out, inn, dOut, dIn };
}

export default function EdCoatSim() {
  const [depth, setDepth] = useState(6);
  const [film, setFilm] = useState<'high' | 'none'>('high');
  const [volt, setVolt] = useState(1);

  const r = useMemo(() => simulate(depth, film === 'high' ? 0.5 : 0, volt), [depth, film, volt]);
  const ratio = r.dIn / r.dOut;
  const y = niceTicks(Math.max(r.dOut, 1));

  return (
    <SimCard tag="パイプの奥まで、塗料は届く？">
      <Cols>
        <Stack>
          <Slider
            label="内側の遠さ（液の抵抗、外側の何倍）"
            unit="倍"
            min={1}
            max={15}
            step={0.5}
            value={depth}
            onChange={setDepth}
            fmt={(v) => v.toFixed(1)}
          />
          <Choice
            label="塗膜の性質"
            value={film}
            options={[
              { value: 'high', label: '電気を通しにくい（本物の塗膜）' },
              { value: 'none', label: '電気を通してしまう（仮想）' },
            ]}
            onChange={setFilm}
          />
          <Slider
            label="電圧（相対値）"
            unit=""
            min={0.5}
            max={2}
            step={0.1}
            value={volt}
            onChange={setVolt}
            fmt={(v) => v.toFixed(1)}
          />
          <p style={{ margin: 0, fontSize: '0.9rem' }}>
            3 分後の膜厚の比（内側 ÷ 外側）：<b className="mono">{(ratio * 100).toFixed(0)} %</b>
          </p>
        </Stack>
        <LineChart
          title="外側と内側の膜厚の増え方"
          series={[
            { label: '外側（電極に近い）', points: r.out, color: 'var(--accent)' },
            { label: '内側（パイプの奥）', points: r.inn, color: 'var(--d2)' },
          ]}
          x={{ min: 0, max: 3, label: '時間 [分]', ticks: [0, 1, 2, 3] }}
          y={{ min: 0, max: y.max, label: '膜厚（相対値）', ticks: y.ticks }}
        />
      </Cols>
      <Status
        ok={film === 'high'}
        title={
          film === 'high'
            ? `内側にも外側の ${(ratio * 100).toFixed(0)} % の厚さがついた`
            : `内側は外側の ${(ratio * 100).toFixed(0)} % しかつかない`
        }
      >
        {film === 'high'
          ? '塗膜がつくほど、その場所は電気が流れにくくなります。すると電流は、まだ塗膜のない奥のほうへ回り込みます。これが「つきまわり」です。'
          : '塗膜が電気を通してしまうと、電極に近い外側にばかり電流が流れ続け、奥はいつまでも薄いままです。'}
      </Status>
      <Note>
        ※
        しくみを見るための単純なモデルで、膜厚・時間・電圧はすべて相対値です。実際の膜厚の分布は、車体の形、穴の位置、塗料の性質、電圧のかけ方などで決まり、
        現場では電界の解析や、実物を切って測る方法で確かめます。
      </Note>
    </SimCard>
  );
}
