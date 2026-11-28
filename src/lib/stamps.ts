/**
 * 見学スタンプ（クイズ正解で押される）。ブラウザの localStorage に保存。
 * 使えない環境（プライベートモード等）でも例外を出さずに動く。
 */
const KEY = 'mm:stamps';

export function getStamps(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    const v = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function addStamp(id: string): void {
  try {
    const s = new Set(getStamps());
    s.add(id);
    localStorage.setItem(KEY, JSON.stringify([...s]));
    window.dispatchEvent(new CustomEvent('mm:stamps'));
  } catch {
    /* 保存できなくても表示は続ける */
  }
}
