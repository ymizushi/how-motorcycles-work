/** 依存ライブラリなしの小さな折れ線グラフ（SVG）。色は CSS 変数で指定する。 */

export type Series = {
  label: string;
  points: [number, number][];
  color: string;
  dashed?: boolean;
};

type Props = {
  series: Series[];
  x: { min: number; max: number; label: string; ticks: number[]; fmt?: (v: number) => string };
  y: { min: number; max: number; label: string; ticks: number[]; fmt?: (v: number) => string };
  /** 縦の目印線（例：サグ位置） */
  markers?: { x: number; color: string; label: string }[];
  title: string;
  height?: number;
  /** viewBox の幅（横長のグラフは大きくすると文字が拡大されすぎない） */
  width?: number;
};

const PAD = { l: 44, r: 10, t: 12, b: 34 };

export default function LineChart({ series, x, y, markers = [], title, height = 200, width = 320 }: Props) {
  const H = height;
  const W = width;
  const sx = (v: number) => PAD.l + ((v - x.min) / (x.max - x.min)) * (W - PAD.l - PAD.r);
  const sy = (v: number) => H - PAD.b - ((v - y.min) / (y.max - y.min)) * (H - PAD.t - PAD.b);
  const fx = x.fmt ?? ((v: number) => String(v));
  const fy = y.fmt ?? ((v: number) => String(v));
  const clampY = (v: number) => Math.min(Math.max(v, y.min), y.max);

  return (
    <figure style={{ margin: 0 }}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={title}
        style={{ width: '100%', height: 'auto', display: 'block' }}
      >
        <title>{title}</title>
        {y.ticks.map((t) => (
          <g key={`y${t}`}>
            <line x1={PAD.l} x2={W - PAD.r} y1={sy(t)} y2={sy(t)} stroke="var(--line)" strokeWidth={0.6} />
            <text x={PAD.l - 6} y={sy(t) + 3.5} textAnchor="end" fontSize={10} fill="var(--ink-soft)" className="mono">
              {fy(t)}
            </text>
          </g>
        ))}
        {x.ticks.map((t) => (
          <text
            key={`x${t}`}
            x={sx(t)}
            y={H - PAD.b + 14}
            textAnchor="middle"
            fontSize={10}
            fill="var(--ink-soft)"
            className="mono"
          >
            {fx(t)}
          </text>
        ))}
        <line x1={PAD.l} x2={W - PAD.r} y1={H - PAD.b} y2={H - PAD.b} stroke="var(--ink-soft)" strokeWidth={1} />
        <text x={(PAD.l + W - PAD.r) / 2} y={H - 4} textAnchor="middle" fontSize={10.5} fill="var(--ink-soft)">
          {x.label}
        </text>
        <text
          x={10}
          y={(PAD.t + H - PAD.b) / 2}
          textAnchor="middle"
          fontSize={10.5}
          fill="var(--ink-soft)"
          transform={`rotate(-90 10 ${(PAD.t + H - PAD.b) / 2})`}
        >
          {y.label}
        </text>
        {markers.map((m) => (
          <line
            key={m.label}
            x1={sx(m.x)}
            x2={sx(m.x)}
            y1={PAD.t}
            y2={H - PAD.b}
            stroke={m.color}
            strokeWidth={1}
            strokeDasharray="3 3"
          >
            <title>{m.label}</title>
          </line>
        ))}
        {series.map((s) => (
          <polyline
            key={s.label}
            fill="none"
            stroke={s.color}
            strokeWidth={2}
            strokeDasharray={s.dashed ? '5 4' : undefined}
            strokeLinejoin="round"
            points={s.points.map(([px, py]) => `${sx(px).toFixed(1)},${sy(clampY(py)).toFixed(1)}`).join(' ')}
          />
        ))}
      </svg>
      <figcaption style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: '0.78rem', color: 'var(--ink-soft)' }}>
        <b style={{ color: 'var(--ink)' }}>{title}</b>
        {series.map((s) => (
          <span key={s.label} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <svg width="18" height="6" aria-hidden="true">
              <line
                x1="0"
                x2="18"
                y1="3"
                y2="3"
                stroke={s.color}
                strokeWidth="2"
                strokeDasharray={s.dashed ? '4 3' : undefined}
              />
            </svg>
            {s.label}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
