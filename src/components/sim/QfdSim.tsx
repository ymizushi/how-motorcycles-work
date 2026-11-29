import { useMemo, useState } from 'react';
import { Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * 品質表（QFD）の「重要度変換」を、架空のアドベンチャー Model A7 で試す。
 *  - 要求品質（お客様の言葉）ごとに重要度 w をつける
 *  - 要求品質と品質特性（技術の言葉）の関係の強さ r を、◎ と ○ で表す
 *  - 品質特性の重要度 = Σ w × r（重みつきの和）。割合にして並べる
 * 要求品質・品質特性・関係の記号は、この架空の車種のための例。
 * ◎ = 3 点、○ = 1 点という点数も、このシミュレーターでの仮の値（点数のつけ方は組織によってちがう）。
 */

const NEEDS = ['加速が力強い', '長い距離でも疲れない', '給油の回数が少ない', '足がしっかり地面につく', '取り回しが楽'];
const TRAITS = ['最高出力', '車両重量', 'シート高', '燃料タンク容量', '風よけの効果'];
// 2 = ◎、1 = ○、0 = 関係なし（行：要求品質、列：品質特性）
const REL: number[][] = [
  [2, 2, 0, 0, 0],
  [0, 0, 1, 1, 2],
  [1, 1, 0, 2, 0],
  [0, 1, 2, 0, 0],
  [0, 2, 1, 0, 0],
];
const SCORE = [0, 1, 3];
const MARK = ['', '○', '◎'];

export default function QfdSim() {
  const [w, setW] = useState([4, 5, 3, 4, 2]);

  const r = useMemo(() => {
    const raw = TRAITS.map((_, j) => NEEDS.reduce((s, _n, i) => s + w[i] * SCORE[REL[i][j]], 0));
    const sum = raw.reduce((a, b) => a + b, 0) || 1;
    const pct = raw.map((v) => (v / sum) * 100);
    const top = pct.indexOf(Math.max(...pct));
    return { raw, pct, top };
  }, [w]);

  const cell = { padding: '4px 6px', borderBottom: '1px solid var(--line)', textAlign: 'center' as const };
  return (
    <SimCard tag="品質表で、何に力を入れるかを決める（架空の Model A7）">
      <Stack>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', fontSize: '0.8rem', borderCollapse: 'collapse', minWidth: 520 }}>
            <thead>
              <tr>
                <th style={{ ...cell, textAlign: 'left' }}>要求品質（お客様の言葉）</th>
                <th style={cell}>重要度</th>
                {TRAITS.map((t) => (
                  <th key={t} style={cell}>
                    {t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {NEEDS.map((n, i) => (
                <tr key={n}>
                  <td style={{ ...cell, textAlign: 'left' }}>{n}</td>
                  <td className="mono" style={{ ...cell, fontWeight: 700 }}>
                    {w[i]}
                  </td>
                  {TRAITS.map((t, j) => (
                    <td key={t} style={{ ...cell, color: 'var(--accent)', fontWeight: 700 }}>
                      {MARK[REL[i][j]]}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <td style={{ ...cell, textAlign: 'left', fontWeight: 700 }} colSpan={2}>
                  品質特性の重要度
                </td>
                {r.pct.map((p, j) => (
                  <td
                    key={TRAITS[j]}
                    className="mono"
                    style={{ ...cell, fontWeight: 700, color: j === r.top ? 'var(--accent)' : 'var(--ink)' }}
                  >
                    {p.toFixed(0)} %
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
          {NEEDS.map((n, i) => (
            <Slider
              key={n}
              label={`「${n}」の重要度`}
              unit=""
              min={1}
              max={5}
              step={1}
              value={w[i]}
              onChange={(v) => setW((p) => p.map((x, k) => (k === i ? v : x)))}
            />
          ))}
        </div>
        <svg viewBox="0 0 300 110" role="img" aria-label="品質特性の重要度の棒グラフ" style={{ width: '100%' }}>
          {r.pct.map((p, j) => (
            <g key={TRAITS[j]}>
              <text x="0" y={14 + j * 20} fontSize="9" fill="var(--ink)">
                {TRAITS[j]}
              </text>
              <rect
                x="80"
                y={5 + j * 20}
                width={(p / 50) * 200}
                height="12"
                fill={j === r.top ? 'var(--accent)' : 'color-mix(in oklab, var(--accent) 40%, transparent)'}
              />
              <text x={84 + (p / 50) * 200} y={14 + j * 20} fontSize="9" className="mono" fill="var(--ink)">
                {p.toFixed(0)} %
              </text>
            </g>
          ))}
        </svg>
      </Stack>
      <Status ok title={`いちばん力を入れる品質特性：${TRAITS[r.top]}（${r.pct[r.top].toFixed(0)} %）`}>
        品質特性の重要度は、要求品質の重要度に関係の強さ（◎ = 3、○ = 1）をかけて、列ごとに足したものです。
        「加速」を重くすると最高出力と車両重量が、「足つき」を重くするとシート高が上がってきます。
        ただし、最高出力を上げると燃費が悪くなりやすいように、品質特性どうしがぶつかることもあります（背反）。
      </Status>
      <Note>
        ※ 要求品質・品質特性・関係の記号は、架空の車種 Model A7 のための例です。◎ = 3 点、○ = 1
        点という点数も仮の値で、実際の点数のつけ方は組織によってちがいます。
      </Note>
    </SimCard>
  );
}
