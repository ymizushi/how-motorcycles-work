import { useMemo, useState } from 'react';
import { Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * ロードシミュレータの「反復修正（イタレーション）」を、いちばん簡単な形で見る。
 *  - 台上の系：応答 y = G × 加振信号 u（本当の伝達の大きさ G は、正確にはわからない）
 *  - テスト加振で測った伝達の大きさ Ĝ を使って、u₀ = 目標 / Ĝ で 1 回目を加振する
 *  - 修正：u_{n+1} = u_n + (目標 − y_n) / Ĝ
 *  - 比 k = G / Ĝ とすると、誤差は 1 回ごとに (1 − k) 倍になる（等比数列）。0 < k < 2 なら収束する
 * 実際のロードシミュレータは、周波数ごとの伝達関数（複素数）と、複数の加振機の行列で同じことをする。
 * 目標・許容誤差・k の値は仮の値。
 */

const N = 10;

export default function IterationSim() {
  const [k, setK] = useState(0.7);
  const [tol, setTol] = useState(5); // %

  const r = useMemo(() => {
    const target = 100;
    const ys: number[] = [];
    let u = target / 1; // Ĝ = 1 とおく（G = k）
    for (let n = 0; n <= N; n++) {
      const y = k * u;
      ys.push(y);
      u = u + (target - y) / 1;
    }
    const errs = ys.map((y) => Math.abs(target - y));
    const hit = errs.findIndex((e) => e <= tol);
    return { ys, errs, hit, converge: k > 0 && k < 2 };
  }, [k, tol]);

  const W = 300;
  const H = 150;
  const top = 200;
  const yPos = (v: number) => H - 20 - (Math.max(0, Math.min(top, v)) / top) * (H - 30);
  const bw = (W - 30) / (N + 1);
  return (
    <SimCard tag="ロードシミュレータの反復修正">
      <Cols>
        <Stack>
          <Slider
            label="本当の伝達 G ÷ 測った伝達 Ĝ（= k、仮）"
            unit=""
            min={0.2}
            max={2.2}
            step={0.05}
            value={k}
            onChange={setK}
            fmt={(v) => v.toFixed(2)}
          />
          <Slider label="許容する誤差（仮）" unit="%" min={1} max={20} step={1} value={tol} onChange={setTol} />
          <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
            <tbody>
              {[0, 1, 2, 3].map((n) => (
                <tr key={n}>
                  <td>{n === 0 ? '1 回目の加振' : `修正 ${n} 回目`}</td>
                  <td className="mono" style={{ textAlign: 'right' }}>
                    応答 {r.ys[n].toFixed(1)}（誤差 {r.errs[n].toFixed(1)} %）
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Stack>
        <Stack>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="反復ごとの応答" style={{ width: '100%' }}>
            <rect
              x="20"
              y={yPos(100 + tol)}
              width={W - 25}
              height={yPos(100 - tol) - yPos(100 + tol)}
              fill="color-mix(in oklab, var(--ok) 25%, transparent)"
            />
            <line x1="20" x2={W - 5} y1={yPos(100)} y2={yPos(100)} stroke="var(--ok)" strokeDasharray="4 3" />
            <text x="22" y={yPos(100) - 3} fontSize="9" fill="var(--ink-soft)">
              目標 100
            </text>
            {r.ys.map((y, n) => (
              <rect
                // biome-ignore lint/suspicious/noArrayIndexKey: 反復の回数そのものが key
                key={n}
                x={22 + n * bw}
                y={yPos(y)}
                width={bw - 4}
                height={H - 20 - yPos(y)}
                fill={r.errs[n] <= tol ? 'var(--ok)' : 'var(--accent)'}
                opacity="0.85"
              />
            ))}
            {r.ys.map((_, n) => (
              <text
                // biome-ignore lint/suspicious/noArrayIndexKey: 反復の回数そのものが key
                key={`t${n}`}
                x={22 + n * bw + (bw - 4) / 2}
                y={H - 6}
                fontSize="8"
                textAnchor="middle"
                fill="var(--ink-soft)"
              >
                {n}
              </text>
            ))}
          </svg>
          <p style={{ fontSize: '0.78rem', margin: 0, color: 'var(--ink-soft)' }}>
            横軸：修正の回数（0 = 1 回目の加振）。縦軸：応答（200 で切っています）
          </p>
        </Stack>
      </Cols>
      <Status
        ok={r.converge && r.hit >= 0}
        title={
          !r.converge
            ? '修正するたびに誤差が大きくなり、収束しません'
            : r.hit < 0
              ? `${N} 回修正しても、誤差が ${tol} % 以内に入りません`
              : r.hit === 0
                ? `1 回目の加振で、誤差が ${tol} % 以内に入りました`
                : `修正 ${r.hit} 回で、誤差が ${tol} % 以内に入りました`
        }
      >
        誤差は 1 回ごとに |1 − k| 倍になります（いまは {Math.abs(1 - k).toFixed(2)}
        倍）。伝達をうまく測れていれば（k が 1 に近い）すぐに収束し、大きくずれていると時間がかかります。k が 2
        をこえると、直すつもりが逆に誤差を広げてしまいます。
      </Status>
      <Note>
        ※ 1
        つの数（G）で表した、いちばん簡単なモデルです。実際の装置は、周波数ごとの伝達関数と、何本もの加振機どうしの干渉（行列）を使います。k
        と許容誤差は仮の値です。
      </Note>
    </SimCard>
  );
}
