import { useId, useMemo, useState } from 'react';

/**
 * 深絞りシミュレーター（円筒容器の簡易モデル）
 *  - 板厚一定・コーナー半径無視とし、表面積一定から素板径を求める：D = √(d² + 4dh)
 *  - 絞り比 β = D/d を限界絞り比 LDR と比べ、1回で絞れるか／何回必要かを判定
 *  - 側壁が耐えられる荷重の目安：F_lim = π·d·t·σB
 * 値は教育用の目安。
 */

const MATERIALS = [
  { id: 'mild', name: '軟鋼板（深絞り用）', ldr: 2.1, uts: 300 },
  { id: 'hss', name: '高張力鋼板', ldr: 1.9, uts: 590 },
  { id: 'al', name: 'アルミ合金板', ldr: 1.95, uts: 260 },
  { id: 'sus', name: 'ステンレス鋼板', ldr: 2.0, uts: 600 },
] as const;

/** 再絞り1回あたりの絞り比の目安 */
const REDRAW = 1.25;

function Slider(props: {
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
        <span>{props.label}</span>
        <span className="mono" style={{ fontWeight: 700 }}>
          {props.value} {props.unit}
        </span>
      </label>
      <input
        id={id}
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
        style={{ width: '100%', accentColor: 'var(--accent)' }}
      />
    </div>
  );
}

export default function DeepDrawSim() {
  const [d, setD] = useState(100);
  const [h, setH] = useState(40);
  const [t, setT] = useState(1.0);
  const [matId, setMatId] = useState<(typeof MATERIALS)[number]['id']>('mild');
  const mat = MATERIALS.find((m) => m.id === matId) ?? MATERIALS[0];

  const r = useMemo(() => {
    const D = Math.sqrt(d * d + 4 * d * h);
    const beta = D / d;
    let stages = 1;
    if (beta > mat.ldr) {
      // 1回目は LDR まで、以降は REDRAW ずつ
      let cur = D / mat.ldr;
      while (cur > d * 1.0001) {
        cur /= REDRAW;
        stages++;
      }
    }
    const fLimN = Math.PI * d * t * mat.uts; // N（mm×mm×MPa）
    return { D, beta, stages, fLimKN: fLimN / 1000, fLimTon: fLimN / 9806.65 };
  }, [d, h, t, mat]);

  const ok = r.stages === 1;
  // 図のスケール
  const S = 150 / Math.max(r.D, 1);
  const gaugeMax = 3;

  return (
    <div className="card" style={{ padding: 20, margin: '1.4em 0' }}>
      <div className="tag">SIMULATOR — 深絞りで何回かかる？</div>
      <div
        style={{
          display: 'grid',
          gap: 20,
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          marginTop: 12,
        }}
      >
        <div style={{ display: 'grid', gap: 14, alignContent: 'start' }}>
          <div>
            <label htmlFor="mat" style={{ fontSize: '0.88rem' }}>
              材料
            </label>
            <select
              id="mat"
              value={matId}
              onChange={(e) => setMatId(e.target.value as typeof matId)}
              style={{
                width: '100%',
                padding: '6px 8px',
                borderRadius: 6,
                border: '1px solid var(--line)',
                background: 'var(--paper)',
                color: 'var(--ink)',
                font: 'inherit',
              }}
            >
              {MATERIALS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}（LDR≈{m.ldr}）
                </option>
              ))}
            </select>
          </div>
          <Slider label="容器の直径 d" unit="mm" min={40} max={200} step={5} value={d} onChange={setD} />
          <Slider label="容器の深さ h" unit="mm" min={5} max={200} step={5} value={h} onChange={setH} />
          <Slider
            label="板厚 t"
            unit="mm"
            min={0.6}
            max={2.0}
            step={0.1}
            value={t}
            onChange={(v) => setT(Number(v.toFixed(1)))}
          />
        </div>

        <div>
          <svg
            viewBox="0 0 320 210"
            role="img"
            aria-label="素板と絞った容器の比較図"
            style={{ width: '100%', height: 'auto' }}
          >
            {/* 素板（上から見た円） */}
            <text x="85" y="14" textAnchor="middle" fontSize="11" fill="var(--ink-soft)">
              素板（上から）
            </text>
            <circle
              cx="85"
              cy="105"
              r={(r.D * S) / 2}
              fill="color-mix(in oklab, var(--accent) 18%, transparent)"
              stroke="var(--accent)"
              strokeWidth="1.5"
            />
            <circle cx="85" cy="105" r={(d * S) / 2} fill="none" stroke="var(--ink-soft)" strokeDasharray="3 3" />
            <text x="85" y="200" textAnchor="middle" fontSize="12" className="mono" fill="var(--ink)">
              D = {r.D.toFixed(1)} mm
            </text>

            {/* 容器（断面） */}
            <text x="245" y="14" textAnchor="middle" fontSize="11" fill="var(--ink-soft)">
              容器（断面）
            </text>
            {(() => {
              const w = d * S;
              const hh = Math.min(h * S, 160);
              const x0 = 245 - w / 2;
              const y0 = 30;
              return (
                <path
                  d={`M${x0} ${y0} V${y0 + hh} H${x0 + w} V${y0}`}
                  fill="none"
                  stroke={ok ? 'var(--ok)' : 'var(--ng)'}
                  strokeWidth={Math.max(2, t * 2)}
                  strokeLinejoin="round"
                />
              );
            })()}
            <text x="245" y="200" textAnchor="middle" fontSize="12" className="mono" fill="var(--ink)">
              d {d} × h {h} mm
            </text>
          </svg>

          {/* 絞り比ゲージ */}
          <div style={{ marginTop: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
              <span>
                絞り比 β = D/d = <b className="mono">{r.beta.toFixed(2)}</b>
              </span>
              <span className="mono">LDR {mat.ldr}</span>
            </div>
            <div
              style={{ position: 'relative', height: 10, borderRadius: 5, background: 'var(--paper-2)', marginTop: 4 }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: `${Math.min(((r.beta - 1) / (gaugeMax - 1)) * 100, 100)}%`,
                  background: ok ? 'var(--ok)' : 'var(--ng)',
                  borderRadius: 5,
                  transition: 'width .2s',
                }}
              />
              <div
                title="限界絞り比"
                style={{
                  position: 'absolute',
                  top: -3,
                  bottom: -3,
                  width: 2,
                  left: `${((mat.ldr - 1) / (gaugeMax - 1)) * 100}%`,
                  background: 'var(--ink)',
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div
        role="status"
        style={{
          marginTop: 16,
          padding: '12px 16px',
          borderRadius: 8,
          background: ok
            ? 'color-mix(in oklab, var(--ok) 12%, transparent)'
            : 'color-mix(in oklab, var(--ng) 12%, transparent)',
        }}
      >
        <b>{ok ? '◯ 1回の絞りで成形できそう' : `× 1回では割れるおそれ → 約 ${r.stages} 工程（再絞り）が必要`}</b>
        <div style={{ fontSize: '0.88rem', marginTop: 4 }}>
          側壁が耐えられる荷重の目安 F<sub>lim</sub> = π·d·t·σ<sub>B</sub> ≈{' '}
          <span className="mono">
            {r.fLimKN.toFixed(0)} kN（約 {r.fLimTon.toFixed(1)} t）
          </span>
          。絞りに必要な力がこれを超えると、底の角で破断します。
        </div>
      </div>
      <p style={{ fontSize: '0.78rem', color: 'var(--ink-soft)', marginTop: 8 }}>
        ※ 板厚一定・コーナー半径なしの簡易モデルです。LDR・引張強さ σ<sub>B</sub>{' '}
        は代表的な目安値で、実際は材料規格・潤滑・金型形状で変わります。
      </p>
    </div>
  );
}
