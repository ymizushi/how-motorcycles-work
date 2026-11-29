import { useMemo, useState } from 'react';
import { Choice, Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * 表面粗さ Ra と Rz を、粗さ曲線から計算する（定義は JIS B 0601:2013）。
 *  - Ra（算術平均粗さ）= 基準長さでの |Z(x)| の平均（Z は平均線からの高さ）
 *  - Rz（最大高さ粗さ）= いちばん高い山の高さ Rp + いちばん深い谷の深さ Rv
 * 番手ごとの凹凸の大きさ、曲線の形、傷の深さと幅は、計算の流れを見るための仮の値。
 * 「深い傷があっても Ra はあまり変わらず、Rz は大きく変わる」ことは、ノリタケの技術講座の測定例による。
 */

type Grit = 'F120' | '#320' | '#800';
const AMP: Record<Grit, number> = { F120: 1.2, '#320': 0.6, '#800': 0.25 }; // µm（仮）
const N = 400;

// 決まった形の「でこぼこ」（毎回同じになるよう、乱数ではなく正弦波の重ね合わせ）
const BASE = Array.from({ length: N }, (_, i) => {
  const x = i / N;
  return (
    Math.sin(2 * Math.PI * 23 * x + 0.3) * 0.55 +
    Math.sin(2 * Math.PI * 41 * x + 1.7) * 0.35 +
    Math.sin(2 * Math.PI * 67 * x + 2.9) * 0.25 +
    Math.sin(2 * Math.PI * 97 * x + 0.8) * 0.18 +
    Math.sin(2 * Math.PI * 131 * x + 4.1) * 0.12
  );
});

export default function RoughnessSim() {
  const [grit, setGrit] = useState<Grit>('#320');
  const [scratch, setScratch] = useState(0); // µm

  const r = useMemo(() => {
    const a = AMP[grit];
    const z0 = BASE.map((b, i) => {
      const d = (i - 250) / 4; // 傷の位置と幅（仮）
      return b * a - scratch * Math.exp(-d * d);
    });
    const mean = z0.reduce((s, v) => s + v, 0) / N;
    const z = z0.map((v) => v - mean);
    const ra = z.reduce((s, v) => s + Math.abs(v), 0) / N;
    const rp = Math.max(...z);
    const rv = -Math.min(...z);
    return { z, ra, rp, rv, rz: rp + rv };
  }, [grit, scratch]);

  const W = 300;
  const H = 120;
  const scale = 18; // px/µm
  const path = r.z
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${((i / (N - 1)) * W).toFixed(1)},${(H / 2 - v * scale).toFixed(1)}`)
    .join(' ');
  return (
    <SimCard tag="表面粗さ Ra と Rz を測る">
      <Cols>
        <Stack>
          <Choice
            label="最後に使った研磨材の番手（数字が大きいほど細かい）"
            value={grit}
            options={(Object.keys(AMP) as Grit[]).map((g) => ({ value: g, label: g }))}
            onChange={setGrit}
          />
          <Slider
            label="1 本だけ残った深い傷（仮）"
            unit="µm"
            min={0}
            max={5}
            step={0.1}
            value={scratch}
            onChange={setScratch}
            fmt={(v) => v.toFixed(1)}
          />
          <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td>Ra（算術平均粗さ）</td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                  {r.ra.toFixed(2)} µm
                </td>
              </tr>
              <tr>
                <td>Rz（最大高さ粗さ）= Rp + Rv</td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                  {r.rp.toFixed(2)} + {r.rv.toFixed(2)} = {r.rz.toFixed(2)} µm
                </td>
              </tr>
            </tbody>
          </table>
        </Stack>
        <Stack>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="粗さ曲線" style={{ width: '100%' }}>
            <rect x="0" y="0" width={W} height={H} fill="var(--paper-2)" />
            <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="var(--line)" strokeDasharray="4 3" />
            <line
              x1="0"
              x2={W}
              y1={H / 2 - r.ra * scale}
              y2={H / 2 - r.ra * scale}
              stroke="var(--ok)"
              strokeDasharray="2 2"
            />
            <line
              x1="0"
              x2={W}
              y1={H / 2 + r.ra * scale}
              y2={H / 2 + r.ra * scale}
              stroke="var(--ok)"
              strokeDasharray="2 2"
            />
            <path d={path} fill="none" stroke="var(--accent)" strokeWidth="1.4" />
            <text x="4" y="12" fontSize="9" fill="var(--ink-soft)">
              粗さ曲線（縦は横よりずっと拡大）
            </text>
            <text x="4" y={H - 4} fontSize="9" fill="var(--ink-soft)">
              点線：平均線　緑：± Ra
            </text>
          </svg>
        </Stack>
      </Cols>
      <Status ok={scratch === 0} title={`Ra ${r.ra.toFixed(2)} µm、Rz ${r.rz.toFixed(2)} µm`}>
        番手を細かくすると、Ra も Rz も小さくなります。ところが、深い傷を 1 本入れると、平均である Ra
        はあまり変わらないのに、 いちばん深い谷を拾う Rz は大きく変わります。塗装の前に傷を見つけたいなら、Ra
        だけを見ていてはいけない、ということです。
      </Status>
      <Note>
        ※ Ra と Rz の定義は JIS B 0601:2013 によります。番手ごとの凹凸の大きさ、曲線の形、傷の深さと幅は仮の値で、
        実際の粗さは研磨材の種類・材料・押しつける力などで大きく変わります。
      </Note>
    </SimCard>
  );
}
