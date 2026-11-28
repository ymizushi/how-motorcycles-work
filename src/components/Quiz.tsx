import { useState } from 'react';
import { addStamp } from '../lib/stamps';

export type QuizItem = {
  q: string;
  choices: string[];
  answer: number;
  explain: string;
};

type Props = {
  /** スタンプID（工程ページの slug） */
  stampId: string;
  items: QuizItem[];
};

export default function Quiz({ stampId, items }: Props) {
  const [picked, setPicked] = useState<(number | null)[]>(() => items.map(() => null));
  const answered = picked.filter((p) => p !== null).length;
  const correct = picked.filter((p, i) => p === items[i].answer).length;
  const allDone = answered === items.length;
  const perfect = allDone && correct === items.length;

  function choose(qi: number, ci: number) {
    if (picked[qi] !== null) return;
    const next = picked.map((p, i) => (i === qi ? ci : p));
    setPicked(next);
    if (next.every((p, i) => p === items[i].answer)) addStamp(stampId);
  }

  return (
    <div className="quiz card" style={{ padding: '20px 20px 8px', margin: '1.4em 0' }}>
      <div className="tag">MINI QUIZ — 全問正解で見学スタンプ</div>
      {items.map((it, qi) => (
        <fieldset key={it.q} style={{ border: 0, padding: 0, margin: '16px 0 20px' }}>
          <legend style={{ fontWeight: 700 }}>
            Q{qi + 1}. {it.q}
          </legend>
          <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
            {it.choices.map((c, ci) => {
              const done = picked[qi] !== null;
              const isAns = ci === it.answer;
              const isPicked = picked[qi] === ci;
              const border = done && isAns ? 'var(--ok)' : done && isPicked ? 'var(--ng)' : 'var(--line)';
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => choose(qi, ci)}
                  disabled={done}
                  aria-pressed={isPicked}
                  style={{
                    textAlign: 'left',
                    padding: '10px 14px',
                    borderRadius: 8,
                    border: `2px solid ${border}`,
                    background: done && isAns ? 'color-mix(in oklab, var(--ok) 12%, transparent)' : 'transparent',
                    color: 'var(--ink)',
                    cursor: done ? 'default' : 'pointer',
                    font: 'inherit',
                  }}
                >
                  {done && isAns ? '◯ ' : done && isPicked ? '× ' : ''}
                  {c}
                </button>
              );
            })}
          </div>
          {picked[qi] !== null && (
            <p style={{ fontSize: '0.92rem', color: 'var(--ink-soft)', margin: '8px 0 0' }}>{it.explain}</p>
          )}
        </fieldset>
      ))}
      {allDone && (
        <div
          role="status"
          style={{
            margin: '0 0 12px',
            padding: '12px 16px',
            borderRadius: 8,
            background: 'var(--paper-2)',
            fontWeight: 700,
          }}
        >
          {perfect
            ? '🏁 全問正解！ 工場マップにスタンプが押されました。'
            : `${items.length}問中 ${correct}問正解。ページを再読み込みすると再挑戦できます。`}
        </div>
      )}
    </div>
  );
}
