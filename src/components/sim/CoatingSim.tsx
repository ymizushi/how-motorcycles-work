import { useMemo, useState } from 'react';
import { Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * 燃料タンク用の Sn-Zn めっき鋼板：めっき層の Zn の量で、性質がどう変わるか。
 * 区切りの値は、新日鉄技報 第378号（2003）「鉛フリー燃料タンク用鋼板」の記述による。
 *  - 塩水中では Zn 約 1.5 % 以上で鋼板より卑な電位、4 % 以上でほぼ一定。有機酸の液では 4 % 付近で鋼板より卑。
 *  - Zn 4〜5 % を超えると、塩水・有機酸の両方で犠牲防食がはたらく。
 *  - 共晶組成（約 9 %）以下では Zn が細かく分散。11 % を超えるあたりから粗大な Zn の結晶ができ、Zn が溶け出しすぎる。
 *  - 最適は、操業のばらつきも見込んで 8 ± 1 %。
 */

type Zone = { from: number; to: number; label: string; ok: boolean };
const ZONES: Zone[] = [
  { from: 0, to: 4.5, label: '犠牲防食がはたらかない（Zn が少ない）', ok: false },
  { from: 4.5, to: 7, label: '犠牲防食がはたらく', ok: true },
  { from: 7, to: 9, label: '最適（8 ± 1 %）', ok: true },
  { from: 9, to: 11, label: '共晶をこえる', ok: true },
  { from: 11, to: 25, label: '粗大な Zn の結晶ができ、Zn が溶け出しすぎる', ok: false },
];

export default function CoatingSim() {
  const [zn, setZn] = useState(8);
  const zone = useMemo(() => ZONES.find((z) => zn >= z.from && zn < z.to) ?? ZONES[ZONES.length - 1], [zn]);
  const saltLess = zn >= 1.5;
  const acidLess = zn >= 4;

  const W = 300;
  const x = (v: number) => 10 + (v / 25) * (W - 20);
  // めっき層の断面のイメージ（共晶以下は細かい点、11 % 超は針状の粗い結晶）
  const dots = Array.from({ length: Math.round(zn * 3) }, (_, i) => i);
  return (
    <SimCard tag="Sn-Zn めっきの、Zn の量の決め方">
      <Cols>
        <Stack>
          <Slider
            label="めっき層の Zn の量"
            unit="質量%"
            min={0}
            max={25}
            step={0.5}
            value={zn}
            onChange={setZn}
            fmt={(v) => v.toFixed(1)}
          />
          <svg viewBox={`0 0 ${W} 60`} role="img" aria-label="Zn の量と性質の区切り" style={{ width: '100%' }}>
            {ZONES.map((z) => (
              <rect
                key={z.from}
                x={x(z.from)}
                y="10"
                width={x(z.to) - x(z.from)}
                height="18"
                fill={
                  z.from === 7
                    ? 'var(--ok)'
                    : z.ok
                      ? 'color-mix(in oklab, var(--ok) 35%, transparent)'
                      : 'color-mix(in oklab, var(--ng) 35%, transparent)'
                }
              />
            ))}
            <line x1={x(zn)} x2={x(zn)} y1="4" y2="34" stroke="var(--ink)" strokeWidth="2" />
            {[0, 4.5, 9, 11, 25].map((v) => (
              <text key={v} x={x(v)} y="46" fontSize="9" textAnchor="middle" fill="var(--ink-soft)">
                {v}
              </text>
            ))}
            <text x={x(8)} y="58" fontSize="9" textAnchor="middle" fill="var(--ink)">
              最適 8 ± 1
            </text>
          </svg>
          <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td>塩水の中で、鋼板より溶けやすい（卑）か</td>
                <td style={{ textAlign: 'right' }}>{saltLess ? 'はい（約 1.5 % 以上）' : 'いいえ'}</td>
              </tr>
              <tr>
                <td>劣化ガソリンの酸（有機酸）の中で、鋼板より卑か</td>
                <td style={{ textAlign: 'right' }}>{acidLess ? 'はい（約 4 % 以上）' : 'いいえ'}</td>
              </tr>
            </tbody>
          </table>
        </Stack>

        <Stack>
          <p className="tag" style={{ margin: 0 }}>
            めっき層の断面（イメージ）
          </p>
          <svg viewBox="0 0 300 120" role="img" aria-label="めっき層の断面のイメージ" style={{ width: '100%' }}>
            <rect x="10" y="20" width="280" height="40" fill="color-mix(in oklab, var(--ink-soft) 25%, transparent)" />
            <text x="16" y="34" fontSize="10" fill="var(--ink)">
              めっき層（Sn に Zn が混ざる）
            </text>
            {zn <= 11
              ? dots.map((i) => (
                  <circle key={i} cx={20 + ((i * 37) % 265)} cy={42 + ((i * 13) % 14)} r="1.6" fill="var(--accent)" />
                ))
              : dots
                  .slice(0, 18)
                  .map((i) => (
                    <line
                      key={i}
                      x1={20 + ((i * 53) % 250)}
                      y1={56}
                      x2={30 + ((i * 53) % 250)}
                      y2={40}
                      stroke="var(--ng)"
                      strokeWidth="2.5"
                    />
                  ))}
            <rect x="10" y="60" width="280" height="40" fill="var(--paper-2)" stroke="var(--line)" />
            <text x="16" y="84" fontSize="10" fill="var(--ink)">
              鋼板（鉄）
            </text>
            <text x="16" y="114" fontSize="10" fill="var(--ink-soft)">
              {zn <= 9
                ? 'Zn が細かく散らばる（共晶以下）'
                : zn <= 11
                  ? '共晶をこえはじめる'
                  : '粗い針状の Zn の結晶（過共晶）'}
            </text>
          </svg>
        </Stack>
      </Cols>

      <Status ok={zone.ok} title={`Zn ${zn.toFixed(1)} %：${zone.label}`}>
        Zn は鉄よりイオンになりやすいので、傷で鉄が見えても、先に Zn が溶けて鉄を守ります（犠牲防食）。ただし Zn
        が多すぎると、粗い Zn の結晶が先に溶け出して、めっきが早く減ってしまいます。そのあいだを狙って 8 ± 1 %
        に決めています。
      </Status>
      <Note>
        ※ 区切りの値は新日鉄技報 第378号の試験結果の記述によります。境目はくっきり決まるものではなく、色分けは目安です。
        断面の図はイメージで、実際の組織の写真ではありません。
      </Note>
    </SimCard>
  );
}
