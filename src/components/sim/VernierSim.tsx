import { useMemo, useState } from 'react';
import { Choice, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * ノギスの副尺（バーニヤ目盛）。
 *  - 副尺は (k·n − 1) mm を n 等分してある。1 目盛は k − 1/n mm で、本尺の k 目盛より 1/n mm だけ短い。
 *  - 副尺の 0 が本尺の目盛から f mm 進んでいると、副尺の i = f·n 番目の線が本尺の線とそろう。
 *  - 読み = 本尺の mm（副尺の 0 の左）＋ i × 1/n mm
 * 39 mm を 20 等分（0.05 mm）、49 mm を 50 等分（0.02 mm）は、新潟精機のノギスの取扱説明書の値。
 */

type Kind = 'v20' | 'v50';
const KINDS: Record<Kind, { n: number; k: number; label: string; every: number }> = {
  v20: { n: 20, k: 2, label: '0.05 mm（39 mm を 20 等分）', every: 2 },
  v50: { n: 50, k: 1, label: '0.02 mm（49 mm を 50 等分）', every: 5 },
};

const W = 640;
const BTN = {
  font: 'inherit',
  fontSize: '0.85rem',
  fontWeight: 700,
  padding: '6px 14px',
  borderRadius: 999,
  border: '1px solid var(--line)',
  background: 'transparent',
  color: 'var(--ink)',
  cursor: 'pointer',
} as const;
const X0 = 40;

function read(x: number, n: number) {
  let mm = Math.floor(x + 1e-9);
  let i = Math.round((x - mm) * n);
  if (i === n) {
    mm += 1;
    i = 0;
  }
  return { mm, i, value: mm + i / n };
}

export default function VernierSim() {
  const [kind, setKind] = useState<Kind>('v20');
  const [x, setX] = useState(23.45);
  const [quiz, setQuiz] = useState(false);
  const [answer, setAnswer] = useState('');
  const [judge, setJudge] = useState<null | boolean>(null);
  const [score, setScore] = useState({ ok: 0, all: 0 });

  const { n, k, every } = KINDS[kind];
  const d = k - 1 / n; // 副尺 1 目盛 [mm]
  const len = n * d; // 副尺の全長 [mm]
  const s = (W - 2 * X0) / len; // px/mm
  const r = useMemo(() => read(x, n), [x, n]);
  const hit = r.mm + r.i * k; // 副尺の i 番目の線とそろう本尺の線 [mm]

  const sx = (mm: number) => X0 + (mm - x) * s;
  const mainLines: number[] = [];
  for (let m = Math.ceil(x - X0 / s); m <= Math.floor(x + (W - X0) / s); m++) if (m >= 0) mainLines.push(m);

  // 拡大鏡：そろった線のまわり ±2.5 mm
  const zs = W / 5;
  const zx = (mm: number) => W / 2 + (mm - hit) * zs;
  const zMain: number[] = [];
  for (let m = Math.ceil(hit - 2.5); m <= Math.floor(hit + 2.5); m++) zMain.push(m);
  const zVer: number[] = [];
  for (let i = 0; i <= n; i++) {
    const p = x + i * d;
    if (Math.abs(p - hit) <= 2.5) zVer.push(i);
  }

  const newQuestion = () => {
    const t = Math.floor(Math.random() * 140 * n) / n + 1;
    setX(Number(t.toFixed(2)));
    setQuiz(true);
    setAnswer('');
    setJudge(null);
  };
  const check = () => {
    const a = Number(answer.replace(',', '.'));
    const ok = Number.isFinite(a) && Math.abs(a - r.value) < 1e-6;
    setJudge(ok);
    setScore((p) => ({ ok: p.ok + (ok ? 1 : 0), all: p.all + 1 }));
  };

  return (
    <SimCard tag="副尺を読んでみよう">
      <Stack>
        <Choice
          label="副尺の種類（最小読取値）"
          value={kind}
          options={(Object.keys(KINDS) as Kind[]).map((v) => ({ value: v, label: KINDS[v].label }))}
          onChange={(v) => {
            setKind(v);
            setJudge(null);
            if (quiz) setQuiz(false);
          }}
        />
        <div style={{ opacity: quiz ? 0.4 : 1 }}>
          <Slider
            label="ジョウの開き（はさんだものの長さ）"
            unit="mm"
            min={0}
            max={150}
            step={0.01}
            value={x}
            onChange={(v) => {
              if (!quiz) setX(v);
            }}
            fmt={(v) => (quiz ? '？' : v.toFixed(2))}
          />
        </div>

        <svg viewBox={`0 0 ${W} 120`} role="img" aria-label="本尺と副尺の目盛り" style={{ width: '100%' }}>
          <rect x="0" y="4" width={W} height="54" fill="var(--paper-2)" />
          <rect x={X0 - 14} y="60" width={len * s + 28} height="56" fill="var(--paper-2)" stroke="var(--line)" />
          {mainLines.map((m) => {
            const h = m % 10 === 0 ? 26 : m % 5 === 0 ? 18 : 11;
            const on = m === hit;
            return (
              <g key={`m${m}`}>
                <line
                  x1={sx(m)}
                  x2={sx(m)}
                  y1={58 - h}
                  y2="58"
                  stroke={on ? 'var(--accent)' : 'var(--ink)'}
                  strokeWidth={on ? 2.5 : 1}
                />
                {m % 10 === 0 && (
                  <text x={sx(m)} y="22" fontSize="12" textAnchor="middle" fill="var(--ink)">
                    {m / 10}
                  </text>
                )}
              </g>
            );
          })}
          {Array.from({ length: n + 1 }, (_, i) => i).map((i) => {
            const X = X0 + i * d * s;
            const long = i % every === 0;
            const on = i === r.i;
            return (
              <g key={`v${i}`}>
                <line
                  x1={X}
                  x2={X}
                  y1="60"
                  y2={long ? 82 : 72}
                  stroke={on ? 'var(--accent)' : 'var(--ink)'}
                  strokeWidth={on ? 2.5 : 1}
                />
                {long && (
                  <text x={X} y="96" fontSize="11" textAnchor="middle" fill="var(--ink)">
                    {(i / every) % 10 === 0 && i > 0 ? 0 : i / every}
                  </text>
                )}
              </g>
            );
          })}
          <text x="4" y="52" fontSize="10" fill="var(--ink-soft)">
            本尺
          </text>
          <text x="4" y="110" fontSize="10" fill="var(--ink-soft)">
            副尺
          </text>
        </svg>

        <div>
          <p style={{ fontSize: '0.82rem', margin: '0 0 4px' }}>
            拡大鏡：そろった線のまわり（左右 2.5 mm）。となりの線は、1/{n} mm ずつずれていく
          </p>
          <svg viewBox={`0 0 ${W} 70`} role="img" aria-label="そろった線の拡大" style={{ width: '100%' }}>
            <rect x="0" y="0" width={W} height="70" fill="var(--paper-2)" stroke="var(--line)" />
            {zMain.map((m) => (
              <line
                key={`zm${m}`}
                x1={zx(m)}
                x2={zx(m)}
                y1="6"
                y2="34"
                stroke={m === hit ? 'var(--accent)' : 'var(--ink)'}
                strokeWidth={m === hit ? 3 : 1.5}
              />
            ))}
            {zVer.map((i) => (
              <g key={`zv${i}`}>
                <line
                  x1={zx(x + i * d)}
                  x2={zx(x + i * d)}
                  y1="36"
                  y2="62"
                  stroke={i === r.i ? 'var(--accent)' : 'var(--ink)'}
                  strokeWidth={i === r.i ? 3 : 1.5}
                />
              </g>
            ))}
            <line x1="0" x2={W} y1="35" y2="35" stroke="var(--line)" />
          </svg>
        </div>

        {!quiz ? (
          <Status ok title={`読み = 本尺 ${r.mm} mm ＋ 副尺 ${r.i} 目 × 1/${n} mm = ${r.value.toFixed(2)} mm`}>
            副尺の 0 の左にある本尺の目盛りで「mm」を読み、次に、本尺の線とぴったりそろう副尺の線を探します。
            {kind === 'v20' && ' 副尺の数字 1 は 0.1 mm、つまり 2 目盛ぶんです。'}
            {kind === 'v50' && ' 副尺の数字 1 は 0.1 mm、つまり 5 目盛ぶんです。'}
            0.01 mm きざみで動かすと、そろう線が途中で入れかわるのがわかります。
          </Status>
        ) : (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <label style={{ fontSize: '0.9rem' }}>
              読みは{' '}
              <input
                inputMode="decimal"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') check();
                }}
                style={{
                  width: '7em',
                  padding: '4px 6px',
                  border: '1px solid var(--line)',
                  borderRadius: 6,
                  background: 'transparent',
                  color: 'var(--ink)',
                  font: 'inherit',
                }}
              />{' '}
              mm
            </label>
            <button type="button" style={BTN} onClick={check}>
              答え合わせ
            </button>
          </div>
        )}
        {quiz && judge !== null && (
          <Status
            ok={judge}
            title={judge ? `正解！ ${r.value.toFixed(2)} mm` : `おしい。正しい読みは ${r.value.toFixed(2)} mm`}
          >
            本尺 {r.mm} mm、そろっている副尺の線は {r.i} 目（{(r.i / n).toFixed(2)} mm）です。
          </Status>
        )}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" style={BTN} onClick={newQuestion}>
            {quiz ? '次の問題' : '問題を出す'}
          </button>
          {quiz && (
            <button
              type="button"
              style={BTN}
              onClick={() => {
                setQuiz(false);
                setJudge(null);
              }}
            >
              自由に動かす
            </button>
          )}
          {score.all > 0 && (
            <span className="mono" style={{ fontSize: '0.85rem' }}>
              {score.all} 問中 {score.ok} 問正解
            </span>
          )}
        </div>
      </Stack>
      <Note>
        ※ 39 mm を 20 等分（0.05 mm）と 49 mm を 50 等分（0.02 mm）は、市販のノギスの取扱説明書にある構成です。
        ジョウの開きが最小読取値の倍数でないときは、いちばん近い線がそろって見えます。
      </Note>
    </SimCard>
  );
}
