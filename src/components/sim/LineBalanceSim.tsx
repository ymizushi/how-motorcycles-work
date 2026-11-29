import { useMemo, useState } from 'react';
import { Choice, Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * 組立ラインのタクトタイムと、ライン編成（ラインバランス）。
 *  - タクトタイム T = 1 日に使える時間 ÷ 1 日に必要な台数
 *  - 作業を前から順に、工程（作業者）n 人に分ける。いちばん長い工程の時間がサイクルタイム C
 *  - 編成効率 η = 作業時間の合計 ÷ (n × C)
 *  - 必要な工程の数の下限 = 作業時間の合計 ÷ T（切り上げ）
 * 作業と時間は、架空の工場 PLANT No.07 の説明用の値（実在の工場の値ではない）。
 * 作業の順番は入れ替えないとし、分け方は「いちばん長い工程が最短になる」ものを計算で探す。
 */

type Task = { name: string; sec: number; cell?: boolean };

const MODELS: Record<'S' | 'L', { label: string; tasks: Task[] }> = {
  S: {
    label: '小型モデル',
    tasks: [
      { name: 'フレームを載せる', sec: 40 },
      { name: 'エンジン搭載', sec: 75 },
      { name: 'フロントフォーク', sec: 60 },
      { name: 'リアサス・アーム', sec: 70 },
      { name: 'ハーネス', sec: 80 },
      { name: 'ラジエーター・配管', sec: 55 },
      { name: 'ホイール', sec: 65 },
      { name: 'ブレーキ配管', sec: 50 },
      { name: 'タンク・シート', sec: 45, cell: true },
      { name: '外装カバー', sec: 50, cell: true },
    ],
  },
  L: {
    label: '大型モデル',
    tasks: [
      { name: 'フレームを載せる', sec: 40 },
      { name: 'エンジン搭載', sec: 85 },
      { name: 'フロントフォーク', sec: 60 },
      { name: 'リアサス・アーム', sec: 75 },
      { name: 'ハーネス', sec: 110 },
      { name: 'ラジエーター・配管', sec: 70 },
      { name: 'ホイール', sec: 65 },
      { name: 'ブレーキ配管', sec: 60 },
      { name: 'タンク・シート', sec: 55, cell: true },
      { name: 'カウル（大）', sec: 120, cell: true },
      { name: '電装品・ミラー', sec: 60, cell: true },
    ],
  },
};

/** 順番を変えずに n 個に分けて、最大の和を最小にする（動的計画法） */
function partition(times: number[], n: number): number[][] {
  const m = times.length;
  const k = Math.min(n, m);
  const pre = [0];
  for (const t of times) pre.push(pre[pre.length - 1] + t);
  const sum = (a: number, b: number) => pre[b] - pre[a];
  const best: number[][] = Array.from({ length: k + 1 }, () => Array(m + 1).fill(Infinity));
  const cut: number[][] = Array.from({ length: k + 1 }, () => Array(m + 1).fill(0));
  best[0][0] = 0;
  for (let j = 1; j <= k; j++) {
    for (let i = 1; i <= m; i++) {
      for (let p = j - 1; p < i; p++) {
        const v = Math.max(best[j - 1][p], sum(p, i));
        if (v < best[j][i]) {
          best[j][i] = v;
          cut[j][i] = p;
        }
      }
    }
  }
  const groups: number[][] = [];
  let i = m;
  for (let j = k; j >= 1; j--) {
    const p = cut[j][i];
    groups.unshift(times.map((_, idx) => idx).slice(p, i));
    i = p;
  }
  return groups;
}

export default function LineBalanceSim() {
  const [model, setModel] = useState<'S' | 'L'>('S');
  const [bypass, setBypass] = useState<'off' | 'on'>('off');
  const [minutes, setMinutes] = useState(450);
  const [demand, setDemand] = useState(200);
  const [stations, setStations] = useState(6);

  const r = useMemo(() => {
    const all = MODELS[model].tasks;
    const line = bypass === 'on' ? all.filter((t) => !t.cell) : all;
    const cellSec = bypass === 'on' ? all.filter((t) => t.cell).reduce((s, t) => s + t.sec, 0) : 0;
    const takt = (minutes * 60) / demand;
    const total = line.reduce((s, t) => s + t.sec, 0);
    const groups = partition(
      line.map((t) => t.sec),
      stations,
    );
    const loads = groups.map((g) => g.reduce((s, idx) => s + line[idx].sec, 0));
    const cycle = Math.max(...loads);
    const eff = total / (groups.length * cycle);
    const minStations = Math.ceil(total / takt);
    return { line, groups, loads, takt, total, cycle, eff, minStations, cellSec, ok: cycle <= takt };
  }, [model, bypass, minutes, demand, stations]);

  const W = 320;
  const H = 150;
  const top = Math.max(r.cycle, r.takt) * 1.15;
  const bw = (W - 30) / r.groups.length;
  const y = (v: number) => H - 20 - (v / top) * (H - 30);
  return (
    <SimCard tag="タクトタイムと、ラインの編成">
      <Cols>
        <Stack>
          <Choice
            label="流すモデル"
            value={model}
            onChange={setModel}
            options={[
              { value: 'S', label: MODELS.S.label },
              { value: 'L', label: MODELS.L.label },
            ]}
          />
          <Choice
            label="外装まわりの作業"
            value={bypass}
            onChange={setBypass}
            options={[
              { value: 'off', label: 'メインラインで全部やる' },
              { value: 'on', label: '組立セルへ回す' },
            ]}
          />
          <Slider
            label="1 日に使える時間"
            unit="分"
            min={240}
            max={480}
            step={10}
            value={minutes}
            onChange={setMinutes}
          />
          <Slider label="1 日に必要な台数" unit="台" min={60} max={400} step={10} value={demand} onChange={setDemand} />
          <Slider
            label="メインラインの工程の数 n"
            unit="人"
            min={2}
            max={11}
            step={1}
            value={stations}
            onChange={setStations}
          />
        </Stack>

        <Stack>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label="工程ごとの作業時間とタクトタイム"
            style={{ width: '100%' }}
          >
            {r.loads.map((v, i) => (
              <g key={r.groups[i].join('-')}>
                <rect
                  x={25 + i * bw + 3}
                  y={y(v)}
                  width={bw - 6}
                  height={H - 20 - y(v)}
                  fill={v > r.takt ? 'var(--ng)' : 'var(--accent)'}
                  opacity="0.85"
                />
                <text x={25 + i * bw + bw / 2} y={H - 6} fontSize="10" textAnchor="middle" fill="var(--ink-soft)">
                  {i + 1}
                </text>
                <text x={25 + i * bw + bw / 2} y={y(v) - 3} fontSize="9" textAnchor="middle" fill="var(--ink)">
                  {v}
                </text>
              </g>
            ))}
            <line x1="25" x2={W - 5} y1={y(r.takt)} y2={y(r.takt)} stroke="var(--ink)" strokeDasharray="4 3" />
            <text x="27" y={y(r.takt) - 4} fontSize="10" fill="var(--ink)">
              タクト {r.takt.toFixed(0)} 秒
            </text>
          </svg>
          <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td>メインラインの作業時間の合計</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {r.total} 秒
                </td>
              </tr>
              <tr>
                <td>サイクルタイム C（いちばん長い工程）</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {r.cycle} 秒
                </td>
              </tr>
              <tr>
                <td>編成効率 合計 ÷ (n × C)</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {(r.eff * 100).toFixed(0)} %
                </td>
              </tr>
              <tr>
                <td>タクトに間に合う工程の数の下限</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {r.minStations} 人
                </td>
              </tr>
              {bypass === 'on' && (
                <tr>
                  <td>組立セルに回した作業</td>
                  <td className="mono" style={{ textAlign: 'right' }}>
                    {r.cellSec} 秒
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Stack>
      </Cols>

      <Status
        ok={r.ok}
        title={
          r.ok
            ? `サイクルタイム ${r.cycle} 秒 ≦ タクト ${r.takt.toFixed(0)} 秒：必要な台数をつくれます`
            : `サイクルタイム ${r.cycle} 秒 ＞ タクト ${r.takt.toFixed(0)} 秒：赤い工程がラインを止めます`
        }
      >
        ラインの速さは、いちばん遅い工程で決まります。工程の数を増やしても、作業を細かく分けられなければ効率は下がります。
        大型モデルのように作業の多いモデルは、外装まわりの作業を組立セルに回すと、メインラインを同じ速さで流せます。
      </Status>
      <Note>
        ※ 作業の名前と時間は、架空の工場 PLANT No.07
        の説明用の値です。実際のラインでは、作業の順番の制約、作業者の歩く時間、 設備の場所なども考えて工程を分けます。
      </Note>
    </SimCard>
  );
}
