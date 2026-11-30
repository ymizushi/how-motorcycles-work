import { useMemo, useState } from 'react';
import { Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * メインラインの工数を一定にし、工数が多いモデルだけをセルへ回す（AGV バイパス方式の考え方。ヤマハ発動機技報 No.59）。
 * 1 台がラインを出る間隔をピッチ T とすると、セルに必要な作業量は平均で
 *   （工数「中」の割合 × 追加工数 + 工数「大」の割合 × 追加工数）÷ T  [セル何個分]
 * になる。モデルの割合、追加工数、ピッチは仮の値。
 */

export default function CellBypassSim() {
  const [pitch, setPitch] = useState(2); // 分
  const [mid, setMid] = useState(40); // %
  const [big, setBig] = useState(20); // %
  const [cells, setCells] = useState(5);
  const ADD_MID = 6; // 分（仮）
  const ADD_BIG = 12; // 分（仮）

  const r = useMemo(() => {
    const m = Math.min(mid, 100 - big) / 100;
    const b = big / 100;
    const s = 1 - m - b;
    const work = m * ADD_MID + b * ADD_BIG; // 1 台あたり平均のセル作業（分）
    const need = work / pitch; // セル何個分の仕事か
    const util = need / cells;
    // すべてをライン方式で流すなら、いちばん工数の多いモデルにラインを合わせることになる
    const avg = work;
    const lineLoss = ADD_BIG > 0 ? 1 - avg / ADD_BIG : 0;
    return { s, m, b, work, need, util, lineLoss };
  }, [pitch, mid, big, cells]);

  const ok = r.util <= 1;
  const W = 300;
  return (
    <SimCard tag="セルは何個あれば足りる？">
      <Cols>
        <Stack>
          <Slider
            label="メインラインのピッチ（1 台が出てくる間隔）"
            unit="分"
            min={1}
            max={4}
            step={0.1}
            value={pitch}
            onChange={setPitch}
            fmt={(v) => v.toFixed(1)}
          />
          <Slider
            label={`工数「中」のモデルの割合（追加 ${ADD_MID} 分）`}
            unit="%"
            min={0}
            max={100 - big}
            step={5}
            value={Math.min(mid, 100 - big)}
            onChange={setMid}
          />
          <Slider
            label={`工数「大」のモデルの割合（追加 ${ADD_BIG} 分）`}
            unit="%"
            min={0}
            max={100}
            step={5}
            value={big}
            onChange={setBig}
          />
          <Slider label="セルの数" unit="個" min={1} max={10} step={1} value={cells} onChange={setCells} />
        </Stack>
        <Stack>
          <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td>工数「小」の割合（セルを通らない）</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {(r.s * 100).toFixed(0)} %
                </td>
              </tr>
              <tr>
                <td>1 台あたり平均のセル作業</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {r.work.toFixed(1)} 分
                </td>
              </tr>
              <tr>
                <td>必要なセル（平均）= 作業 ÷ ピッチ</td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                  {r.need.toFixed(2)} 個分
                </td>
              </tr>
              <tr>
                <td>セルの稼働率</td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                  {(r.util * 100).toFixed(0)} %
                </td>
              </tr>
            </tbody>
          </table>
          <svg viewBox={`0 0 ${W} 50`} role="img" aria-label="セルの稼働率" style={{ width: '100%' }}>
            {Array.from({ length: cells }, (_, i) => {
              const w = (W - 4 * (cells - 1)) / cells;
              const fill = Math.max(0, Math.min(1, r.need - i));
              return (
                // biome-ignore lint/suspicious/noArrayIndexKey: セルは番号で並ぶだけ
                <g key={i}>
                  <rect x={i * (w + 4)} y="8" width={w} height="30" fill="var(--paper-2)" stroke="var(--line)" />
                  <rect x={i * (w + 4)} y="8" width={w * fill} height="30" fill={ok ? 'var(--ok)' : 'var(--accent)'} />
                </g>
              );
            })}
            <text x="0" y="48" fontSize="9" fill="var(--ink-soft)">
              セル 1 個ずつの忙しさ（塗りが仕事の量）
            </text>
          </svg>
        </Stack>
      </Cols>
      <Status
        ok={ok}
        title={
          ok
            ? `セル ${cells} 個で足りる（稼働率 ${(r.util * 100).toFixed(0)} %）`
            : `セルが足りない（${r.need.toFixed(2)} 個分の仕事）`
        }
      >
        工数の多いモデルの割合が増えたり、ピッチを短くしたりすると、必要なセルが増えます。もし全部をメインラインだけで流すなら、
        いちばん工数の多いモデル（追加 {ADD_BIG} 分）に合わせてラインを長くすることになり、その {ADD_BIG} 分のうち平均{' '}
        {(r.lineLoss * 100).toFixed(0)} % は、工数の少ないモデルのときに手が空いてしまいます。
      </Status>
      <Note>
        ※
        平均の計算だけで、車両がたまたま続けて来たときの待ちは考えていません。モデルの割合、追加の工数、ピッチは仮の値です。
      </Note>
    </SimCard>
  );
}
