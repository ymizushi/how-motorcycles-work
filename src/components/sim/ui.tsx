/** シミュレーター共通の小さな UI 部品。 */
import { type ReactNode, useId } from 'react';

export function SimCard({ tag, children }: { tag: string; children: ReactNode }) {
  return (
    <div className="card" style={{ padding: 20, margin: '1.4em 0' }}>
      <div className="tag">SIMULATOR — {tag}</div>
      {children}
    </div>
  );
}

export function Cols({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        display: 'grid',
        gap: 20,
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        marginTop: 12,
      }}
    >
      {children}
    </div>
  );
}

export function Stack({ children }: { children: ReactNode }) {
  return <div style={{ display: 'grid', gap: 14, alignContent: 'start' }}>{children}</div>;
}

export function Slider(props: {
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
  fmt?: (v: number) => string;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
        <span>{props.label}</span>
        <span className="mono" style={{ fontWeight: 700 }}>
          {props.fmt ? props.fmt(props.value) : props.value} {props.unit}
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

/** 横並びの選択ボタン（ラジオボタン相当） */
export function Choice<T extends string | number>(props: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
      <legend style={{ fontSize: '0.88rem', marginBottom: 4 }}>{props.label}</legend>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {props.options.map((o) => {
          const on = o.value === props.value;
          return (
            <button
              key={String(o.value)}
              type="button"
              aria-pressed={on}
              onClick={() => props.onChange(o.value)}
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                fontSize: '0.82rem',
                cursor: 'pointer',
                border: `1px solid ${on ? 'var(--accent)' : 'var(--line)'}`,
                background: on ? 'var(--accent)' : 'transparent',
                color: on ? 'var(--accent-ink)' : 'var(--ink)',
                font: 'inherit',
              }}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Status({ ok, title, children }: { ok: boolean; title: ReactNode; children?: ReactNode }) {
  return (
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
      <b>{title}</b>
      {children && <div style={{ fontSize: '0.88rem', marginTop: 4 }}>{children}</div>}
    </div>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return <p style={{ fontSize: '0.78rem', color: 'var(--ink-soft)', marginTop: 8 }}>{children}</p>;
}

/** 0 から max までの、きりのよい目盛り */
export function niceTicks(max: number, count = 4): { max: number; ticks: number[] } {
  const raw = max / count;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw) ?? 10 * p;
  const top = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= top + 1e-9; v += step) ticks.push(Number(v.toFixed(6)));
  return { max: top, ticks };
}
