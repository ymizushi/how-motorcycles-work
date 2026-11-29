import { useMemo, useState } from 'react';
import { Choice, Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * 射出成形の冷却時間。
 * 厚さ h の板の両面を温度 Tw の金型で冷やすとき、中心の温度が取出し温度 Te まで下がる時間を、
 * 平板の熱伝導の解（フーリエ級数の第 1 項）で近似する：
 *   t = h² / (π² α) × ln( (4/π) × (Tm − Tw) / (Te − Tw) )
 * 冷却時間は肉厚の 2 乗に比例し、熱拡散率 α に反比例する。
 * 物性・温度は教育用の目安。
 */

const RESINS = [
  { id: 'pp', label: 'PP', alpha: 0.1, tm: 230, te: 90 },
  { id: 'abs', label: 'ABS', alpha: 0.12, tm: 240, te: 95 },
] as const;

const OTHER = 12; // 冷却以外（型の開閉・射出・保圧・取出し）にかかる時間 [s]（仮の値）

export default function MoldCoolSim() {
  const [resin, setResin] = useState<string>('pp');
  const [h, setH] = useState(2.5);
  const [tw, setTw] = useState(40);

  const r = useMemo(() => {
    const m = RESINS.find((x) => x.id === resin) ?? RESINS[0];
    const ratio = ((4 / Math.PI) * (m.tm - tw)) / (m.te - tw);
    const t = ((h * h) / (Math.PI ** 2 * m.alpha)) * Math.log(ratio);
    const t2 = ((2 * 2) / (Math.PI ** 2 * m.alpha)) * Math.log(ratio);
    const cycle = t + OTHER;
    return { m, t, rel: t / t2, cycle, perHour: 3600 / cycle };
  }, [resin, h, tw]);

  const W = 320;
  const maxT = 60;
  const bw = W - 90;
  return (
    <SimCard tag="肉厚を増やすと、冷えるまで何秒？">
      <Cols>
        <Stack>
          <Choice
            label="樹脂"
            value={resin}
            options={RESINS.map((x) => ({ value: x.id as string, label: x.label }))}
            onChange={setResin}
          />
          <Slider
            label="肉厚 h"
            unit="mm"
            min={1}
            max={6}
            step={0.1}
            value={h}
            onChange={setH}
            fmt={(v) => v.toFixed(1)}
          />
          <Slider label="金型の温度 Tw" unit="°C" min={20} max={80} step={5} value={tw} onChange={setTw} />
          <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-soft)' }}>
            溶けた樹脂 {r.m.tm} °C → 取り出せる温度 {r.m.te} °C、熱拡散率 {r.m.alpha} mm²/s（目安）
          </p>
        </Stack>

        <div>
          <svg
            viewBox={`0 0 ${W} 150`}
            role="img"
            aria-label="冷却時間と1時間あたりの個数"
            style={{ width: '100%', height: 'auto' }}
          >
            <text x="0" y="14" fontSize="11" fill="var(--ink-soft)">
              冷却時間
            </text>
            <rect x="0" y="22" width={bw} height="16" rx="3" fill="var(--paper-2)" />
            <rect x="0" y="22" width={Math.min(r.t / maxT, 1) * bw} height="16" rx="3" fill="var(--d2)" />
            <text x={bw + 8} y="35" fontSize="12" className="mono" fill="var(--ink)">
              {r.t.toFixed(1)} s
            </text>
            <text x="0" y="62" fontSize="11" fill="var(--ink-soft)">
              1 サイクル（冷却 + その他 {OTHER} s）
            </text>
            <rect x="0" y="70" width={bw} height="16" rx="3" fill="var(--paper-2)" />
            <rect
              x="0"
              y="70"
              width={Math.min(r.cycle / (maxT + OTHER), 1) * bw}
              height="16"
              rx="3"
              fill="var(--accent)"
            />
            <text x={bw + 8} y="83" fontSize="12" className="mono" fill="var(--ink)">
              {r.cycle.toFixed(1)} s
            </text>
            <text x="0" y="115" fontSize="12" fill="var(--ink)">
              1 時間に{' '}
              <tspan className="mono" fontWeight="700">
                {Math.floor(r.perHour)}
              </tspan>{' '}
              個（1 個取りの金型）
            </text>
            <text x="0" y="138" fontSize="12" fill="var(--ink)">
              冷却時間は肉厚 2 mm の{' '}
              <tspan className="mono" fontWeight="700">
                {r.rel.toFixed(2)} 倍
              </tspan>
              （= ({h.toFixed(1)}/2)²）
            </text>
          </svg>
        </div>
      </Cols>

      <Status
        ok={r.rel <= 2}
        title={
          r.rel <= 2
            ? `◯ 冷却時間は肉厚 2 mm のときの ${r.rel.toFixed(2)} 倍`
            : `△ 肉厚 2 mm のときの ${r.rel.toFixed(2)} 倍：冷えるのに時間がかかり、厚いところには、ひけ（へこみ）も出やすい`
        }
      >
        肉厚を 2 倍にすると、冷却時間は約 4 倍になります。熱は表面から逃げるので、中心から表面までの距離の 2
        乗で時間がかかるからです。 冷却は 1
        サイクルの中でいちばん長いことが多く、肉厚を薄くそろえることが、品質とコストの両方に効きます。
      </Status>
      <Note>
        ※ 両面を同じ温度の金型で冷やす平板の近似です。樹脂の物性、取出し温度、冷却以外の時間（{OTHER}{' '}
        s）は教育用の目安で、実際は材料メーカーのデータや流動・冷却解析（CAE）で決めます。{' '}
      </Note>
    </SimCard>
  );
}
