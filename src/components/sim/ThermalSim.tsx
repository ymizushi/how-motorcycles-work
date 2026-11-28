import { useId, useState } from 'react';

/**
 * 熱変位の計算機：ΔL = α · L · ΔT
 * 工作機械の部材が温度で伸びる量を、許容誤差や髪の毛の太さと比べる。
 */

const MATERIALS = [
  { id: 'castiron', name: '鋳鉄（ベッド・コラム）', alpha: 10.5e-6 },
  { id: 'steel', name: '鋼（主軸・ボールねじ）', alpha: 11.7e-6 },
  { id: 'al', name: 'アルミ合金', alpha: 23e-6 },
  { id: 'granite', name: '御影石（測定用の定盤）', alpha: 7e-6 },
  { id: 'invar', name: 'インバー（低膨張合金）', alpha: 1.2e-6 },
] as const;

const HAIR_UM = 70;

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
        <b className="mono">
          {props.value} {props.unit}
        </b>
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

export default function ThermalSim() {
  const [matId, setMatId] = useState<(typeof MATERIALS)[number]['id']>('steel');
  const [L, setL] = useState(1000);
  const [dT, setDT] = useState(1);
  const [tolUm, setTolUm] = useState(5);
  const selectId = useId();
  const mat = MATERIALS.find((m) => m.id === matId) ?? MATERIALS[1];
  const dLum = mat.alpha * (L / 1000) * dT * 1e6;
  const over = dLum > tolUm;
  const barMax = Math.max(HAIR_UM, dLum, tolUm) * 1.1;
  const bar = (v: number) => `${Math.min((v / barMax) * 100, 100)}%`;

  return (
    <div className="card" style={{ padding: 20, margin: '1.4em 0' }}>
      <div className="tag">CALCULATOR — 温度が1℃変わると、機械は何µm伸びる？</div>
      <div
        style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', marginTop: 12 }}
      >
        <div style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
          <div>
            <label htmlFor={selectId} style={{ fontSize: '0.88rem' }}>
              材料
            </label>
            <select
              id={selectId}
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
                  {m.name}（α ≈ {(m.alpha * 1e6).toFixed(1)}×10⁻⁶/K）
                </option>
              ))}
            </select>
          </div>
          <Slider label="部材の長さ L" unit="mm" min={100} max={3000} step={100} value={L} onChange={setL} />
          <Slider
            label="温度変化 ΔT"
            unit="K（℃）"
            min={0.1}
            max={10}
            step={0.1}
            value={dT}
            onChange={(v) => setDT(Number(v.toFixed(1)))}
          />
          <Slider
            label="求められる精度（許容誤差）"
            unit="µm"
            min={1}
            max={20}
            step={1}
            value={tolUm}
            onChange={setTolUm}
          />
        </div>

        <div style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
          <div style={{ fontSize: '0.88rem' }}>伸び ΔL = α · L · ΔT</div>
          <div
            className="mono"
            style={{ fontSize: '2.2rem', fontWeight: 700, lineHeight: 1.1, color: over ? 'var(--ng)' : 'var(--ok)' }}
          >
            {dLum < 10 ? dLum.toFixed(2) : dLum.toFixed(1)} <span style={{ fontSize: '1rem' }}>µm</span>
          </div>
          {[
            { label: '熱による伸び', v: dLum, color: over ? 'var(--ng)' : 'var(--ok)' },
            { label: '許容誤差', v: tolUm, color: 'var(--cyan)' },
            { label: '髪の毛の太さ（約）', v: HAIR_UM, color: 'var(--ink-soft)' },
          ].map((b) => (
            <div key={b.label}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                <span>{b.label}</span>
                <span className="mono">{b.v < 10 ? b.v.toFixed(2) : b.v.toFixed(0)} µm</span>
              </div>
              <div style={{ height: 8, borderRadius: 4, background: 'var(--paper-2)' }}>
                <div
                  style={{
                    width: bar(b.v),
                    height: '100%',
                    borderRadius: 4,
                    background: b.color,
                    transition: 'width .2s',
                  }}
                />
              </div>
            </div>
          ))}
          <div
            role="status"
            style={{
              marginTop: 4,
              padding: '10px 14px',
              borderRadius: 8,
              fontSize: '0.88rem',
              background: over
                ? 'color-mix(in oklab, var(--ng) 12%, transparent)'
                : 'color-mix(in oklab, var(--ok) 12%, transparent)',
            }}
          >
            {over
              ? `熱による伸びだけで許容誤差の ${(dLum / tolUm).toFixed(1)} 倍。温度管理や補正なしでは、この精度は出せません。`
              : '許容誤差の範囲内。ただし実際は、主軸の発熱や室温の変化が重なります。'}
          </div>
        </div>
      </div>
      <p style={{ fontSize: '0.78rem', color: 'var(--ink-soft)', marginTop: 10 }}>
        ※ 線膨張係数 α
        は代表的な目安です（材料の成分や温度域で変わります）。部材全体が一様に温まると仮定した簡易計算です。
      </p>
    </div>
  );
}
