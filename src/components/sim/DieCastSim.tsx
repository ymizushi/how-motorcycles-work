import { useMemo, useState } from 'react';
import { Choice, Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * ダイカストの型締力の見積もり。
 *  - 溶湯の圧力 p が、製品・湯道・オーバーフローを金型の分割面に投影した面積 A を押し広げる：F = p × A
 *  - 型締力がこれを下回ると金型が開き、バリが出る。安全率をかけてマシンの大きさを選ぶ。
 *  - 凝固時間はシボリノフの式 t = B (V/A)^2 に従い、平板なら肉厚の 2 乗に比例する（比で示す）。
 * 値は教育用の目安。
 */

const PARTS = [
  { id: 'case', label: 'クランクケース（片側）', area: 900 },
  { id: 'clutch', label: 'クラッチカバー', area: 520 },
  { id: 'head', label: 'ヘッドカバー', area: 360 },
] as const;

/** 代表的なダイカストマシンの型締力 [t]（呼び） */
const MACHINES = [250, 350, 500, 650, 800, 1000, 1250, 1650, 2500, 3500];
const SAFETY = 1.2;

export default function DieCastSim() {
  const [partId, setPartId] = useState<string>('case');
  const [area, setArea] = useState(900);
  const [p, setP] = useState(60);
  const [wall, setWall] = useState(3.5);

  const r = useMemo(() => {
    const forceN = p * area * 100; // MPa × mm²（cm² × 100）= N
    const ton = forceN / 9806.65;
    const need = ton * SAFETY;
    const machine = MACHINES.find((m) => m >= need);
    return { ton, need, machine, solid: (wall / 3) ** 2 };
  }, [p, area, wall]);

  const pick = (id: string) => {
    setPartId(id);
    const part = PARTS.find((x) => x.id === id);
    if (part) setArea(part.area);
  };

  const barW = 220;
  const maxT = 3500;
  return (
    <SimCard tag="型締力は何トン必要？">
      <Cols>
        <Stack>
          <Choice
            label="部品（投影面積の目安）"
            value={partId}
            options={[
              ...PARTS.map((x) => ({ value: x.id as string, label: x.label })),
              { value: 'custom', label: '自分で決める' },
            ]}
            onChange={pick}
          />
          <Slider
            label="投影面積 A（湯道・オーバーフロー込み）"
            unit="cm²"
            min={100}
            max={2500}
            step={20}
            value={area}
            onChange={(v) => {
              setArea(v);
              setPartId('custom');
            }}
          />
          <Slider label="鋳造圧力 p（増圧後）" unit="MPa" min={20} max={120} step={5} value={p} onChange={setP} />
          <Slider
            label="製品の肉厚"
            unit="mm"
            min={1.5}
            max={10}
            step={0.5}
            value={wall}
            onChange={setWall}
            fmt={(v) => v.toFixed(1)}
          />
        </Stack>

        <div>
          <svg
            viewBox="0 0 320 170"
            role="img"
            aria-label="必要な型締力とマシンの大きさ"
            style={{ width: '100%', height: 'auto' }}
          >
            <text x="0" y="14" fontSize="11" fill="var(--ink-soft)">
              溶湯が金型を押し開く力 F = p × A
            </text>
            <rect x="0" y="24" width={barW} height="16" rx="3" fill="var(--paper-2)" />
            <rect x="0" y="24" width={Math.min((r.ton / maxT) * barW, barW)} height="16" rx="3" fill="var(--accent)" />
            <text x={barW + 8} y="37" fontSize="12" className="mono" fill="var(--ink)">
              {r.ton.toFixed(0)} t
            </text>
            <text x="0" y="62" fontSize="11" fill="var(--ink-soft)">
              安全率 {SAFETY} をかけた必要型締力
            </text>
            <rect x="0" y="70" width={barW} height="16" rx="3" fill="var(--paper-2)" />
            <rect x="0" y="70" width={Math.min((r.need / maxT) * barW, barW)} height="16" rx="3" fill="var(--d2)" />
            <text x={barW + 8} y="83" fontSize="12" className="mono" fill="var(--ink)">
              {r.need.toFixed(0)} t
            </text>
            <text x="0" y="110" fontSize="11" fill="var(--ink-soft)">
              選ぶマシン（呼びの型締力）
            </text>
            {MACHINES.map((m, i) => {
              const on = m === r.machine;
              return (
                <g key={m}>
                  <rect
                    x={i * 32}
                    y="118"
                    width="29"
                    height="22"
                    rx="4"
                    fill={on ? 'var(--accent)' : 'transparent'}
                    stroke={on ? 'var(--accent)' : 'var(--line)'}
                  />
                  <text
                    x={i * 32 + 14.5}
                    y="133"
                    textAnchor="middle"
                    fontSize="8.5"
                    className="mono"
                    fill={on ? 'var(--accent-ink)' : 'var(--ink-soft)'}
                  >
                    {m}
                  </text>
                </g>
              );
            })}
            <text x="0" y="162" fontSize="11" fill="var(--ink)">
              凝固にかかる時間：肉厚 3 mm の{' '}
              <tspan className="mono" fontWeight="700">
                {r.solid.toFixed(2)} 倍
              </tspan>
            </text>
          </svg>
        </div>
      </Cols>

      <Status
        ok={Boolean(r.machine)}
        title={
          r.machine
            ? `◯ ${r.machine} t クラスのダイカストマシンが目安`
            : '× 3,500 t でも足りない（ギガキャスト級の超大型機の領域）'
        }
      >
        型締力が F を下回ると、金型の合わせ目がわずかに開いて溶湯がはみ出し（バリ）、寸法も狂います。
        圧力を上げると巣（すきま）は減りますが、必要なマシンは大きくなります。 肉厚を 2 倍にすると凝固時間は約 4
        倍になり、厚いところほど「引け巣」が残りやすくなります。
      </Status>
      <Note>
        ※ 投影面積と鋳造圧力は教育用の目安です。実際のマシン選定では、金型の受圧中心のずれ、射出のピーク圧、
        金型の大きさ（タイバー間隔）なども確かめます。凝固時間の比はシボリノフの式（平板で V/A ≈
        肉厚/2）によるものです。
      </Note>
    </SimCard>
  );
}
