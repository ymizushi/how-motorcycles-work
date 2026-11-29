import { useMemo, useState } from 'react';
import { Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * アーク溶接の入熱と、すみ肉溶接ののど厚の計算。
 *  - 入熱 H [J/cm] = 60 × E [V] × I [A] ÷ v [cm/min]（建築鉄骨などで使われる実用式）
 *  - すみ肉溶接ののど厚 a = 脚長 s ÷ √2（直角二等辺三角形の高さ）
 *  - のど断面に働くせん断応力 τ = F ÷ (a × L)
 * 許容せん断応力は、計算の流れを見るための仮の値（設計基準の値ではない）。
 */

const TAU_ALLOW = 60; // MPa（仮の値）

export default function WeldSim() {
  const [amp, setAmp] = useState(120);
  const [volt, setVolt] = useState(18);
  const [speed, setSpeed] = useState(60);
  const [leg, setLeg] = useState(4);
  const [len, setLen] = useState(100);
  const [load, setLoad] = useState(12);

  const r = useMemo(() => {
    const heat = (60 * volt * amp) / speed; // J/cm
    const throat = leg / Math.SQRT2; // mm
    const tau = (load * 1000) / (throat * len); // N/mm² = MPa
    return { heat, throat, tau, ok: tau <= TAU_ALLOW };
  }, [amp, volt, speed, leg, len, load]);

  const W = 300;
  const s = 14; // 1 mm を何 px で描くか（脚長の図）
  const legPx = leg * s;
  return (
    <SimCard tag="入熱と、すみ肉溶接の強さ">
      <Cols>
        <Stack>
          <p className="tag" style={{ margin: 0 }}>
            1. 溶接の条件（入熱）
          </p>
          <Slider label="溶接電流 I" unit="A" min={60} max={300} step={5} value={amp} onChange={setAmp} />
          <Slider label="アーク電圧 E" unit="V" min={12} max={32} step={0.5} value={volt} onChange={setVolt} />
          <Slider label="溶接速度 v" unit="cm/min" min={20} max={150} step={5} value={speed} onChange={setSpeed} />
          <svg viewBox={`0 0 ${W} 54`} role="img" aria-label="入熱の大きさ" style={{ width: '100%', height: 'auto' }}>
            <text x="0" y="14" fontSize="11" fill="var(--ink-soft)">
              入熱 H = 60 × E × I ÷ v
            </text>
            <rect x="0" y="22" width={W - 80} height="16" rx="3" fill="var(--paper-2)" />
            <rect x="0" y="22" width={Math.min(r.heat / 10000, 1) * (W - 80)} height="16" rx="3" fill="var(--accent)" />
            <text x={W - 72} y="35" fontSize="12" className="mono" fill="var(--ink)">
              {(r.heat / 1000).toFixed(2)} kJ/cm
            </text>
          </svg>
        </Stack>

        <Stack>
          <p className="tag" style={{ margin: 0 }}>
            2. すみ肉溶接の強さ（のど厚）
          </p>
          <Slider
            label="脚長 s"
            unit="mm"
            min={2}
            max={8}
            step={0.5}
            value={leg}
            onChange={setLeg}
            fmt={(v) => v.toFixed(1)}
          />
          <Slider label="溶接の長さ L" unit="mm" min={20} max={300} step={10} value={len} onChange={setLen} />
          <Slider label="かかる力 F" unit="kN" min={1} max={60} step={1} value={load} onChange={setLoad} />
          <svg
            viewBox="0 0 300 130"
            role="img"
            aria-label="すみ肉溶接の断面と、のど厚"
            style={{ width: '100%', height: 'auto' }}
          >
            {/* 2 枚の板（L 字） */}
            <rect x="20" y="10" width="14" height="110" fill="var(--paper-2)" stroke="var(--line)" />
            <rect x="20" y="106" width="200" height="14" fill="var(--paper-2)" stroke="var(--line)" />
            {/* 溶接金属（直角二等辺三角形） */}
            <polygon
              points={`34,${106 - legPx} 34,106 ${34 + legPx},106`}
              fill="color-mix(in oklab, var(--accent) 55%, transparent)"
              stroke="var(--accent)"
            />
            {/* のど厚（直角の頂点から斜辺への垂線） */}
            <line
              x1="34"
              y1="106"
              x2={34 + legPx / 2}
              y2={106 - legPx / 2}
              stroke="var(--ink)"
              strokeWidth="1.5"
              strokeDasharray="3 2"
            />
            <text x={44 + legPx} y={100 - legPx / 2} fontSize="11" fill="var(--ink)">
              のど厚 a = s/√2 = {r.throat.toFixed(2)} mm
            </text>
            <text x={40 + legPx} y="102" fontSize="10" fill="var(--ink-soft)">
              脚長 s = {leg.toFixed(1)} mm
            </text>
          </svg>
        </Stack>
      </Cols>

      <Status
        ok={r.ok}
        title={`のど断面のせん断応力 τ = F ÷ (a × L) ≈ ${r.tau.toFixed(0)} MPa ${r.ok ? '≦' : '＞'} 仮の許容値 ${TAU_ALLOW} MPa`}
      >
        入熱を大きくすると、溶け込みは深くなりますが、まわりが熱で変質する範囲（熱影響部）と、冷えたあとの縮み（溶接ひずみ）も大きくなります。
        すみ肉溶接の強さは、見た目の大きさ（脚長）ではなく、三角形のいちばん薄いところ（のど厚）で決まります。
      </Status>
      <Note>
        ※ 入熱の式は、電流・電圧・速度から 1 cm
        あたりに加えた電気のエネルギーを求めるもので、そのすべてが材料に入るわけではありません。 許容せん断応力{' '}
        {TAU_ALLOW} MPa
        は計算の流れを見るための仮の値です。実際の設計では、材料・継手の形・荷重のくり返し（疲労）を考えて、規格や社内基準の値を使います。
      </Note>
    </SimCard>
  );
}
