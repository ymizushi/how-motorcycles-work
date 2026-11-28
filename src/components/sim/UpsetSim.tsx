import { useMemo, useState } from 'react';
import LineChart from './LineChart';
import { Choice, Cols, Note, niceTicks, SimCard, Slider, Stack, Status } from './ui';

/**
 * 円柱のすえ込み（据え込み）鍛造の荷重。スラブ法による近似：
 *   平均圧力 p = σf (1 + 2μr / 3h)、荷重 F = p × π r²
 * 体積一定 r² h = r0² h0 から、つぶすほど r が大きく h が小さくなり、摩擦の項が急に効いてくる。
 * 流動応力 σf は温度ごとの代表値（ひずみ・速度による変化は無視）。
 */

const TEMPS = [
  { value: 'hot', label: '熱間 約1,200 °C', sigma: 80 },
  { value: 'warm', label: '温間 約800 °C', sigma: 250 },
  { value: 'cold', label: '冷間（室温）', sigma: 600 },
] as const;

const MUS = [
  { value: 0.05, label: 'μ 0.05（よく潤滑）' },
  { value: 0.15, label: 'μ 0.15（ふつう）' },
  { value: 0.3, label: 'μ 0.3（ほぼ焼付き）' },
];

function curve(d0: number, h0: number, sigma: number, mu: number) {
  const r0 = d0 / 2;
  const pts: [number, number][] = [];
  for (let i = 0; i <= 80; i++) {
    const red = (i / 80) * 0.85; // 圧下率 0〜85 %
    const h = h0 * (1 - red);
    const r = r0 * Math.sqrt(h0 / h);
    const pAvg = sigma * (1 + (2 * mu * r) / (3 * h));
    pts.push([red * 100, (pAvg * Math.PI * r * r) / 1000]); // kN
  }
  return pts;
}

export default function UpsetSim() {
  const [d0, setD0] = useState(40);
  const [h0, setH0] = useState(60);
  const [temp, setTemp] = useState<string>('hot');
  const [mu, setMu] = useState(0.15);
  const [red, setRed] = useState(70);

  const sigma = TEMPS.find((t) => t.value === temp)?.sigma ?? 80;
  const r = useMemo(() => {
    const withMu = curve(d0, h0, sigma, mu);
    const noMu = curve(d0, h0, sigma, 0);
    const h = h0 * (1 - red / 100);
    const rr = (d0 / 2) * Math.sqrt(h0 / h);
    const factor = 1 + (2 * mu * rr) / (3 * h);
    const F = (sigma * factor * Math.PI * rr * rr) / 1000;
    return { withMu, noMu, h, d: rr * 2, factor, F };
  }, [d0, h0, sigma, mu, red]);

  const yMax = Math.max(...r.withMu.map((p) => p[1]));
  const yt = niceTicks(yMax);
  const ton = (r.F * 1000) / 9806.65;

  // 形の図（断面）
  const S = 80 / Math.max(h0, r.d, d0);
  return (
    <SimCard tag="つぶすほど、なぜ急に重くなる？">
      <Cols>
        <Stack>
          <Choice
            label="材料の温度（炭素鋼）"
            value={temp}
            options={TEMPS.map((t) => ({ value: t.value as string, label: t.label }))}
            onChange={setTemp}
          />
          <Choice label="金型との摩擦" value={mu} options={MUS} onChange={setMu} />
          <Slider label="素材の直径 d₀" unit="mm" min={20} max={80} step={2} value={d0} onChange={setD0} />
          <Slider label="素材の高さ h₀" unit="mm" min={20} max={120} step={5} value={h0} onChange={setH0} />
          <Slider label="つぶす量（圧下率）" unit="%" min={10} max={85} step={1} value={red} onChange={setRed} />
        </Stack>
        <div>
          <svg
            viewBox="0 0 320 110"
            role="img"
            aria-label="つぶす前と後の断面"
            style={{ width: '100%', height: 'auto' }}
          >
            <text x="70" y="12" textAnchor="middle" fontSize="10.5" fill="var(--ink-soft)">
              前
            </text>
            <rect
              x={70 - (d0 * S) / 2}
              y={100 - h0 * S}
              width={d0 * S}
              height={h0 * S}
              fill="var(--paper-2)"
              stroke="var(--ink-soft)"
            />
            <text x="220" y="12" textAnchor="middle" fontSize="10.5" fill="var(--ink-soft)">
              後（側面がたる形にふくらむ）
            </text>
            {(() => {
              const w = r.d * S;
              const hh = r.h * S;
              const bulge = Math.min(w * 0.08 * (mu / 0.15), w * 0.2);
              const x0 = 220 - w / 2 + bulge / 2;
              const x1 = 220 + w / 2 - bulge / 2;
              const yt0 = 100 - hh;
              return (
                <path
                  d={`M${x0} ${yt0} H${x1} Q${x1 + bulge * 1.6} ${100 - hh / 2} ${x1} 100 H${x0} Q${x0 - bulge * 1.6} ${100 - hh / 2} ${x0} ${yt0} Z`}
                  fill="color-mix(in oklab, var(--accent) 25%, transparent)"
                  stroke="var(--accent)"
                />
              );
            })()}
            <line x1="0" x2="320" y1="100.5" y2="100.5" stroke="var(--ink-soft)" />
          </svg>
          <LineChart
            title="荷重と圧下率"
            height={190}
            series={[
              { label: `摩擦あり（μ=${mu}）`, points: r.withMu, color: 'var(--accent)' },
              { label: '摩擦なし', points: r.noMu, color: 'var(--ink-soft)', dashed: true },
            ]}
            x={{ min: 0, max: 85, label: '圧下率 [%]', ticks: [0, 20, 40, 60, 80] }}
            y={{ min: 0, max: yt.max, label: '荷重 [kN]', ticks: yt.ticks }}
            markers={[{ x: red, color: 'var(--ink)', label: '今の圧下率' }]}
          />
        </div>
      </Cols>
      <Status ok={ton < 1000} title={`必要な荷重 ≈ ${r.F.toFixed(0)} kN（約 ${ton.toFixed(0)} t）`}>
        高さ {r.h.toFixed(1)} mm・直径 {r.d.toFixed(1)} mm。摩擦による割り増し 1 + 2μr/3h ={' '}
        <span className="mono">{r.factor.toFixed(2)}</span> 倍。 薄く広くなるほど（r/h
        が大きいほど）摩擦が材料の流れを止め、荷重が急に増えます。
        型鍛造の「バリ」が薄いすき間を通るのは、この効果で型の中の圧力を高め、隅まで材料を押し込むためです。
      </Status>
      <Note>
        ※ スラブ法の近似式で、流動応力は温度ごとの代表値（ひずみ・ひずみ速度による変化は無視）。
        実際の鍛造荷重は、型の形・温度の下がり方・加工速度で大きく変わり、FEM（有限要素法）で見積もります。
      </Note>
    </SimCard>
  );
}
