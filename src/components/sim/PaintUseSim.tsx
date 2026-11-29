import { useMemo, useState } from 'react';
import { Choice, Cols, Note, SimCard, Slider, Stack, Status } from './ui';

/**
 * スプレー塗装で、必要な塗料の量を「塗着効率」から求める。
 *  - 製品に残る乾いた塗膜の体積：Vdry = 面積 A × 乾燥膜厚 t
 *  - 吹き付ける塗料の体積：V = Vdry ÷ (固形分の体積割合 NV × 塗着効率 TE)
 *  - 塗料の中の溶剤（1 − NV）は、乾くときにすべて空気中に出る（VOC）。
 * 手吹き 20 %・ロボット 30 % は、ヤマハ発動機技報 No.35 のカウリングでの測定例。
 * ベル型静電 54 % は、ヤマハ発動機技報 No.36 の燃料タンク（鋼板）の塗装ラインでの測定例。
 * 固形分の体積割合は塗料ごとにちがうので、ここでは仮の値として選べるようにしている。
 * 希釈シンナーや、ガンの洗浄に使う溶剤は数えていない。
 */

export default function PaintUseSim() {
  const [area, setArea] = useState(1);
  const [film, setFilm] = useState(20);
  const [solids, setSolids] = useState(40);
  const [te, setTe] = useState(20);

  const r = useMemo(() => {
    const dry = area * film; // m² × μm = cm³（1 m² × 1 μm = 1 cm³）
    const paint = dry / ((solids / 100) * (te / 100)); // cm³
    const solvent = paint * (1 - solids / 100);
    const lostSolid = paint * (solids / 100) - dry; // 製品に付かなかった固形分
    return { dry, paint, solvent, lostSolid };
  }, [area, film, solids, te]);

  const base = useMemo(() => (area * film) / ((solids / 100) * 0.2), [area, film, solids]);
  const saving = 1 - r.paint / base;

  const W = 300;
  const total = r.paint;
  const seg = (v: number) => (v / total) * (W - 20);
  return (
    <SimCard tag="塗着効率と、塗料の使用量">
      <Cols>
        <Stack>
          <Slider
            label="塗る面積 A"
            unit="m²"
            min={0.2}
            max={3}
            step={0.1}
            value={area}
            onChange={setArea}
            fmt={(v) => v.toFixed(1)}
          />
          <Slider label="乾いた塗膜の厚さ t" unit="μm" min={10} max={40} step={1} value={film} onChange={setFilm} />
          <Slider
            label="塗料の固形分（体積の割合・仮の値）"
            unit="%"
            min={20}
            max={70}
            step={5}
            value={solids}
            onChange={setSolids}
          />
          <Choice
            label="塗着効率 TE"
            value={te}
            onChange={setTe}
            options={[
              { value: 20, label: '手吹き 20 %' },
              { value: 30, label: 'ロボット 30 %' },
              { value: 54, label: 'ベル型静電 54 %' },
            ]}
          />
          <Slider label="塗着効率 TE（自由に）" unit="%" min={5} max={90} step={1} value={te} onChange={setTe} />
        </Stack>

        <Stack>
          <p className="tag" style={{ margin: 0 }}>
            吹き付けた塗料 {r.paint.toFixed(0)} cm³ のゆくえ
          </p>
          <svg viewBox={`0 0 ${W} 74`} role="img" aria-label="吹き付けた塗料のゆくえ" style={{ width: '100%' }}>
            <rect x="10" y="10" width={seg(r.dry)} height="22" fill="var(--accent)" />
            <rect x={10 + seg(r.dry)} y="10" width={seg(r.lostSolid)} height="22" fill="var(--ng)" opacity="0.6" />
            <rect
              x={10 + seg(r.dry) + seg(r.lostSolid)}
              y="10"
              width={seg(r.solvent)}
              height="22"
              fill="var(--paper-2)"
              stroke="var(--line)"
            />
            <rect x="10" y="44" width="10" height="10" fill="var(--accent)" />
            <text x="24" y="53" fontSize="10" fill="var(--ink)">
              製品に残る塗膜
            </text>
            <rect x="104" y="44" width="10" height="10" fill="var(--ng)" opacity="0.6" />
            <text x="118" y="53" fontSize="10" fill="var(--ink)">
              付かなかった塗料
            </text>
            <rect x="204" y="44" width="10" height="10" fill="var(--paper-2)" stroke="var(--line)" />
            <text x="218" y="53" fontSize="10" fill="var(--ink)">
              蒸発する溶剤
            </text>
          </svg>
          <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td>製品に残る乾いた塗膜 A × t</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {r.dry.toFixed(1)} cm³
                </td>
              </tr>
              <tr>
                <td>吹き付ける塗料 A × t ÷ (NV × TE)</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {r.paint.toFixed(0)} cm³
                </td>
              </tr>
              <tr>
                <td>そのうち空気中に出る溶剤</td>
                <td className="mono" style={{ textAlign: 'right' }}>
                  {r.solvent.toFixed(0)} cm³
                </td>
              </tr>
            </tbody>
          </table>
        </Stack>
      </Cols>

      <Status
        ok={te > 20}
        title={
          te === 20
            ? '塗着効率 20 %：吹き付けた固形分の 5 分の 4 は製品に付きません'
            : `塗着効率 20 % のときより、塗料を ${(saving * 100).toFixed(0)} % ${saving >= 0 ? '減らせます' : '多く使います'}`
        }
      >
        同じ厚さの塗膜をつくるのに必要な塗料は、塗着効率に反比例します。塗着効率を 20 % から 30 %
        に上げるだけで、塗料も、空気中に出る溶剤も、3 分の 2 になります。
      </Status>
      <Note>
        ※ 手吹き 20 %・ロボット 30 % は、ヤマハ発動機技報 No.35 に載っているカウリング（ホワイト系パール）の測定例です。
        部品の形や塗料によって大きく変わります（同じ論文のパネルでは 10 % → 15 %）。ベル型静電 54 % は、同じく技報 No.36
        の燃料タンク（鋼板）での例で、樹脂部品の値ではありません。
        塗料の固形分は仮の値です。実際には塗料に加える希釈シンナーや、洗浄に使う溶剤も空気中に出ます。
      </Note>
    </SimCard>
  );
}
