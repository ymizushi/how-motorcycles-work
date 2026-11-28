/** base（GitHub Pages のリポジトリ名パス）を考慮したサイト内 URL を返す。 */
export function url(path = ''): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const clean = path.replace(/^\//, '');
  return `${base}/${clean}`;
}
