import { useMemo, useState } from 'react';
import { Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * キャスター角 C、オフセット O、前輪の半径 R からトレール T を計算する。
 *   T = R·tan C − O / cos C（ヤマハ発動機技報 No.47 の式。タイヤの断面形状は無視）
 * 前輪の外径の初期値 603 mm は、ブリヂストンのカタログにある 120/70ZR17 の外径。
 */

export default function TrailSim() {
  const [caster, setCaster] = useState(25);
  const [offset, setOffset] = useState(30); // mm
  const [dia, setDia] = useState(603); // mm

  const r = useMemo(() => {
    const c = (caster * Math.PI) / 180;
    const R = dia / 2;
    const trail = R * Math.tan(c) - offset / Math.cos(c);
    return { c, R, trail };
  }, [caster, offset, dia]);

  // 図：前に進む向きを右（+x）、地面を y = 0。前輪の中心 (0, R)
  const S = 0.32; // px/mm
  const W = 300;
  const H = 240;
  const ox = 170;
  const oy = H - 20;
  const toX = (mm: number) => ox + mm * S;
  const toY = (mm: number) => oy - mm * S;
  const { c, R, trail } = r;
  const px = -offset * Math.cos(c);
  const py = R - offset * Math.sin(c);
  const top = { x: px - Math.sin(c) * 520, y: py + Math.cos(c) * 520 };
  const ground = { x: trail, y: 0 };

  return (
    <SimCard tag="キャスター角とトレール">
      <Cols>
        <Stack>
          <Slider
            label="キャスター角 C"
            unit="°"
            min={15}
            max={35}
            step={0.5}
            value={caster}
            onChange={setCaster}
            fmt={(v) => v.toFixed(1)}
          />
          <Slider
            label="オフセット O（操舵軸から前輪の中心まで）"
            unit="mm"
            min={0}
            max={80}
            step={1}
            value={offset}
            onChange={setOffset}
          />
          <Slider label="前輪の外径" unit="mm" min={500} max={720} step={1} value={dia} onChange={setDia} />
          <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td>R·tan C</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {(R * Math.tan(c)).toFixed(1)} mm
                </td>
              </tr>
              <tr>
                <td>O / cos C</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {(offset / Math.cos(c)).toFixed(1)} mm
                </td>
              </tr>
              <tr>
                <td>トレール T</td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                  {trail.toFixed(1)} mm
                </td>
              </tr>
            </tbody>
          </table>
        </Stack>
        <Stack>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="前輪まわりの形" style={{ width: '100%' }}>
            <rect x="0" y="0" width={W} height={H} fill="var(--paper-2)" />
            <line x1="0" x2={W} y1={oy} y2={oy} stroke="var(--ink-soft)" />
            <circle cx={toX(0)} cy={toY(R)} r={R * S} fill="none" stroke="var(--ink)" strokeWidth="2" />
            <circle cx={toX(0)} cy={toY(R)} r="2.5" fill="var(--ink)" />
            <line
              x1={toX(top.x)}
              y1={toY(top.y)}
              x2={toX(ground.x)}
              y2={toY(0)}
              stroke="var(--accent)"
              strokeWidth="1.6"
              strokeDasharray="6 3"
            />
            <line x1={toX(px)} y1={toY(py)} x2={toX(0)} y2={toY(R)} stroke="var(--ok)" strokeWidth="2" />
            <line x1={toX(0)} x2={toX(trail)} y1={oy + 8} y2={oy + 8} stroke="var(--accent)" strokeWidth="3" />
            <circle cx={toX(0)} cy={oy} r="3" fill="var(--ink)" />
            <text x={toX(Math.min(0, trail))} y={oy + 18} fontSize="12" fill="var(--ink-soft)">
              トレール {trail.toFixed(0)} mm
            </text>
            <text x="4" y="12" fontSize="12" fill="var(--ink-soft)">
              → 進む向き　赤の点線：操舵軸　緑：オフセット
            </text>
          </svg>
        </Stack>
      </Cols>
      <Status
        ok={trail > 0}
        title={trail > 0 ? `トレール ${trail.toFixed(1)} mm` : `トレールが負（${trail.toFixed(1)} mm）`}
      >
        {trail > 0
          ? 'キャスター角を大きくするとトレールは増え、オフセットを大きくするとトレールは減ります。前輪の接地点は、操舵軸が地面と交わる点より後ろにあります。'
          : '前輪の接地点が、操舵軸が地面と交わる点より前に出ました。ふつうのバイクではこうしませんが、負のトレールでも自立して走れる自転車が実験でつくられています。'}
      </Status>
      <Note>
        ※ タイヤの断面の丸みは無視しています。キャスター角、オフセット、外径の組み合わせは自由に動かせる仮の値です。
      </Note>
    </SimCard>
  );
}
