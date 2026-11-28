import { useMemo, useState } from 'react';
import { Choice, Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * 旋削の理論表面粗さ。工具の先端（半径 r の円弧）が、1 回転ごとに送り f だけずれて削る。
 *   最大高さ   Rz ≈ f² / (8r)
 *   算術平均   Ra ≈ f² / (32√3 r) ≈ 0.0321 f² / r
 * 回転数 n = 1000 v / (π D)、送り速度 = f n、長さ L の加工時間 = L / (f n)。
 * 構成刃先・工具摩耗・振動などは無視した理論値。
 */

const NOSES = [0.2, 0.4, 0.8, 1.2];
const TARGETS = [
  { value: 3.2, label: 'Ra 3.2（一般の旋削面）' },
  { value: 1.6, label: 'Ra 1.6（はめあい面）' },
  { value: 0.8, label: 'Ra 0.8（精密）' },
];
const L = 100; // mm

export default function SurfaceSim() {
  const [f, setF] = useState(0.15);
  const [rn, setRn] = useState(0.8);
  const [v, setV] = useState(200);
  const [D, setD] = useState(40);
  const [target, setTarget] = useState(1.6);

  const r = useMemo(() => {
    const rz = ((f * f) / (8 * rn)) * 1000; // µm
    const ra = ((f * f) / (32 * Math.sqrt(3) * rn)) * 1000;
    const n = (1000 * v) / (Math.PI * D);
    const vf = f * n;
    return { rz, ra, n, vf, time: (L / vf) * 60 };
  }, [f, rn, v, D]);

  // 断面プロファイル：送り f ごとに半径 r の円弧が並ぶ（縦は拡大）
  const W = 300;
  const span = 1.2; // 表示する長さ [mm]
  const sx = W / span;
  const zMax = Math.max(r.rz, 1) / 1000;
  const sy = 60 / Math.max(zMax, 0.004);
  const pts: string[] = [];
  for (let i = 0; i <= 300; i++) {
    const x = (i / 300) * span;
    const k = Math.round(x / f);
    const dx = x - k * f;
    const z = rn - Math.sqrt(Math.max(rn * rn - dx * dx, 0)); // 円弧の底からの高さ [mm]
    pts.push(`${(x * sx).toFixed(1)},${(80 - z * sy).toFixed(1)}`);
  }

  const ok = r.ra <= target;
  return (
    <SimCard tag="送りと刃先の丸みで、面の粗さはどう変わる？">
      <Cols>
        <Stack>
          <Slider
            label="送り f（1回転あたり）"
            unit="mm/rev"
            min={0.02}
            max={0.4}
            step={0.01}
            value={f}
            onChange={setF}
            fmt={(x) => x.toFixed(2)}
          />
          <Choice
            label="刃先の丸み（ノーズ半径 r）"
            value={rn}
            options={NOSES.map((x) => ({ value: x, label: `r ${x} mm` }))}
            onChange={setRn}
          />
          <Slider label="切削速度 v" unit="m/min" min={50} max={400} step={10} value={v} onChange={setV} />
          <Slider label="工作物の直径 D" unit="mm" min={10} max={120} step={2} value={D} onChange={setD} />
          <Choice label="図面の指示" value={target} options={TARGETS} onChange={setTarget} />
        </Stack>
        <div>
          <svg
            viewBox={`0 0 ${W} 120`}
            role="img"
            aria-label="削った面の断面（縦方向を拡大）"
            style={{ width: '100%', height: 'auto' }}
          >
            <text x="0" y="12" fontSize="10.5" fill="var(--ink-soft)">
              削った面の断面（縦は約 {Math.round(sy / sx)} 倍に拡大）
            </text>
            <polyline
              points={`0,110 ${pts.join(' ')} ${W},110`}
              fill="color-mix(in oklab, var(--accent) 22%, transparent)"
              stroke="var(--accent)"
              strokeWidth="1.5"
            />
            <line
              x1="0"
              x2={W}
              y1={80 - (r.rz / 1000) * sy}
              y2={80 - (r.rz / 1000) * sy}
              stroke="var(--ink-soft)"
              strokeDasharray="3 3"
            />
            <text
              x={W - 2}
              y={76 - (r.rz / 1000) * sy}
              textAnchor="end"
              fontSize="10"
              className="mono"
              fill="var(--ink-soft)"
            >
              Rz {r.rz.toFixed(2)} µm
            </text>
          </svg>
          <table
            className="mono"
            style={{ width: '100%', fontSize: '0.85rem', marginTop: 8, borderCollapse: 'collapse' }}
          >
            <tbody>
              {[
                ['算術平均粗さ Ra', `${r.ra.toFixed(2)} µm`],
                ['最大高さ Rz', `${r.rz.toFixed(2)} µm`],
                ['主軸の回転数 n', `${Math.round(r.n).toLocaleString()} min⁻¹`],
                ['送り速度 f·n', `${Math.round(r.vf).toLocaleString()} mm/min`],
                [`長さ ${L} mm を削る時間`, `${r.time.toFixed(1)} 秒`],
              ].map(([k, val]) => (
                <tr key={k} style={{ borderBottom: '1px solid var(--line)' }}>
                  <td style={{ padding: '3px 0', fontFamily: 'inherit', color: 'var(--ink-soft)' }}>{k}</td>
                  <td style={{ padding: '3px 0', textAlign: 'right', fontWeight: 700 }}>{val}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Cols>
      <Status
        ok={ok}
        title={
          ok
            ? `◯ 図面の Ra ${target} を満たす（理論値）`
            : `× Ra ${target} に届かない → 送りを下げるか、丸みの大きい刃先に`
        }
      >
        粗さは送りの <b>2 乗</b> に比例し、刃先の丸みに反比例します。送りを半分にすると粗さは 1/4
        になりますが、加工時間は 2 倍。
        「どこまで滑らかにするか」と「何秒で削るか」のつり合いを決めるのが、生産技術の仕事です。
      </Status>
      <Note>
        ※ 構成刃先・工具摩耗・びびり振動・材料のむしれを無視した理論値です。実際の Ra はこれより大きくなるのがふつうで、
        さらに滑らかな面（シリンダーの内面、クランクのジャーナル）は研削やホーニングで仕上げます。
      </Note>
    </SimCard>
  );
}
