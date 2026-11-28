import { OrbitControls } from '@react-three/drei';
import { Canvas, type ThreeEvent } from '@react-three/fiber';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { areaById } from '../../data/areas';
import { url } from '../../lib/url';

/**
 * 分解ビュー（試作）。基本形状だけで組んだ架空のネイキッドバイク。
 * 将来は CAD → glTF に置き換え、パーツ定義（PARTS）だけ差し替える想定。
 * 座標：x = 前方、y = 上、z = 車体左右。単位はおよそ m。
 */

type PartDef = {
  id: string;
  name: string;
  area: string;
  note: string;
  /** 分解時に動く方向 */
  dir: [number, number, number];
  color: string;
  render: () => ReactNode;
};

function Tube({ a, b, r = 0.025 }: { a: [number, number, number]; b: [number, number, number]; r?: number }) {
  const { pos, quat, len } = useMemo(() => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const mid = va.clone().add(vb).multiplyScalar(0.5);
    const d = vb.clone().sub(va);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    return { pos: mid, quat: q, len: d.length() };
  }, [a, b]);
  return (
    <mesh position={pos} quaternion={quat}>
      <cylinderGeometry args={[r, r, len, 16]} />
    </mesh>
  );
}

const HEAD: [number, number, number] = [0.5, 0.98, 0];
const PIVOT: [number, number, number] = [-0.22, 0.5, 0];

const PARTS: PartDef[] = [
  {
    id: 'tank',
    name: '燃料タンク',
    area: 'tank',
    note: '鋼板をプレスで深絞りし、上下のパネルをシーム溶接で合わせる。',
    dir: [0, 1.1, 0],
    color: '#e2561d',
    render: () => (
      <mesh position={[0.18, 1.04, 0]} scale={[0.34, 0.15, 0.19]}>
        <sphereGeometry args={[1, 40, 24]} />
      </mesh>
    ),
  },
  {
    id: 'frame',
    name: 'フレーム',
    area: 'frame',
    note: '鋼管を曲げ、溶接して骨格をつくる。剛性と重さのバランスが設計の要。',
    dir: [0, 0, 0],
    color: '#8fa3b5',
    render: () => (
      <group>
        {[-0.07, 0.07].map((z) => (
          <group key={z}>
            <Tube a={[HEAD[0], HEAD[1], z]} b={[-0.15, 0.88, z]} />
            <Tube a={[-0.15, 0.88, z]} b={[-0.72, 0.9, z]} r={0.018} />
            <Tube a={[HEAD[0], HEAD[1] - 0.05, z]} b={[0.32, 0.42, z]} />
            <Tube a={[0.32, 0.42, z]} b={[PIVOT[0], PIVOT[1], z]} />
            <Tube a={[-0.15, 0.88, z]} b={[PIVOT[0], PIVOT[1], z]} />
          </group>
        ))}
        <Tube a={[HEAD[0], HEAD[1] - 0.08, 0]} b={[HEAD[0] + 0.04, HEAD[1] + 0.08, 0]} r={0.04} />
      </group>
    ),
  },
  {
    id: 'engine',
    name: 'エンジン',
    area: 'engine',
    note: 'アルミのダイカストで外形をつくり、精密な機械加工と組立で仕上げる。',
    dir: [0, -0.6, 0.9],
    color: '#4a5a6b',
    render: () => (
      <group position={[0.08, 0.55, 0]}>
        <mesh>
          <boxGeometry args={[0.42, 0.24, 0.26]} />
        </mesh>
        <mesh position={[0.06, 0.2, 0]} rotation={[0, 0, -0.35]}>
          <boxGeometry args={[0.2, 0.22, 0.22]} />
        </mesh>
        {[0.27, 0.32, 0.37].map((y) => (
          <mesh key={y} position={[0.06 + (y - 0.27) * 0.37, y - 0.07 + 0.2, 0]} rotation={[0, 0, -0.35]}>
            <boxGeometry args={[0.24, 0.012, 0.25]} />
          </mesh>
        ))}
      </group>
    ),
  },
  {
    id: 'exhaust',
    name: 'マフラー',
    area: 'engine',
    note: '排気の音と熱を処理する。ステンレス管の曲げと溶接でつくる。',
    dir: [-0.3, -0.2, 1.2],
    color: '#b8c2cc',
    render: () => (
      <group>
        <Tube a={[0.2, 0.5, 0.12]} b={[0.05, 0.3, 0.16]} r={0.022} />
        <Tube a={[0.05, 0.3, 0.16]} b={[-0.4, 0.38, 0.18]} r={0.022} />
        <mesh position={[-0.6, 0.45, 0.18]} rotation={[0, 0, Math.PI / 2 - 0.25]}>
          <cylinderGeometry args={[0.055, 0.06, 0.36, 24]} />
        </mesh>
      </group>
    ),
  },
  {
    id: 'seat',
    name: 'シート',
    area: 'exterior',
    note: '樹脂のベースにウレタンを発泡させ、表皮を張る。',
    dir: [-0.3, 0.9, 0],
    color: '#2a2f36',
    render: () => (
      <mesh position={[-0.42, 0.97, 0]}>
        <boxGeometry args={[0.46, 0.07, 0.22]} />
      </mesh>
    ),
  },
  {
    id: 'cowl',
    name: 'ヘッドライト・カウル',
    area: 'exterior',
    note: '樹脂の射出成形でつくり、塗装する。灯火は電装エリアで組み込む。',
    dir: [1.0, 0.3, 0],
    color: '#e3e7ea',
    render: () => (
      <group position={[0.66, 1.0, 0]}>
        <mesh scale={[0.6, 1, 1]}>
          <sphereGeometry args={[0.11, 32, 20]} />
        </mesh>
        <mesh position={[0.06, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.075, 0.075, 0.02, 32]} />
          <meshStandardMaterial color="#fff6c8" emissive="#ffe27a" emissiveIntensity={0.6} />
        </mesh>
      </group>
    ),
  },
  {
    id: 'battery',
    name: 'バッテリー・ECU',
    area: 'electric',
    note: 'シート下に電装品を集め、ワイヤーハーネスで全身とつなぐ。',
    dir: [-0.2, 0.2, -1.2],
    color: '#2c7a4b',
    render: () => (
      <mesh position={[-0.32, 0.76, 0]}>
        <boxGeometry args={[0.16, 0.12, 0.12]} />
      </mesh>
    ),
  },
  {
    id: 'front',
    name: 'フロントフォーク・前輪',
    area: 'assembly',
    note: '外部から届く足回り部品を、組立ラインで車体に取り付ける。',
    dir: [1.0, 0, 0],
    color: '#3b4450',
    render: () => (
      <group>
        {[-0.09, 0.09].map((z) => (
          <Tube key={z} a={[HEAD[0] + 0.02, HEAD[1] + 0.06, z]} b={[0.76, 0.33, z]} r={0.022} />
        ))}
        <Tube a={[HEAD[0] - 0.02, HEAD[1] + 0.1, -0.32]} b={[HEAD[0] - 0.02, HEAD[1] + 0.1, 0.32]} r={0.012} />
        <Wheel x={0.76} />
      </group>
    ),
  },
  {
    id: 'rear',
    name: 'スイングアーム・後輪',
    area: 'assembly',
    note: '後輪を支えて上下に動くアーム。アルミの鋳造・押出材でつくることも多い。',
    dir: [-1.0, 0, 0],
    color: '#3b4450',
    render: () => (
      <group>
        {[-0.08, 0.08].map((z) => (
          <Tube key={z} a={[PIVOT[0], PIVOT[1], z]} b={[-0.74, 0.33, z]} r={0.024} />
        ))}
        <Wheel x={-0.74} />
      </group>
    ),
  },
];

function Wheel({ x }: { x: number }) {
  return (
    <group position={[x, 0.33, 0]}>
      <mesh>
        <torusGeometry args={[0.27, 0.07, 16, 48]} />
        <meshStandardMaterial color="#1c1f24" roughness={0.9} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.03, 40]} />
        <meshStandardMaterial color="#9aa6b2" metalness={0.6} roughness={0.35} />
      </mesh>
    </group>
  );
}

function PartGroup({
  def,
  explode,
  selected,
  hovered,
  onSelect,
  onHover,
}: {
  def: PartDef;
  explode: number;
  selected: boolean;
  hovered: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const position: [number, number, number] = [
    def.dir[0] * explode * 0.5,
    def.dir[1] * explode * 0.5,
    def.dir[2] * explode * 0.5,
  ];
  const color = new THREE.Color(def.color);
  const emissive = selected ? '#ff7a3d' : hovered ? '#5fc4e2' : '#000000';

  return (
    <group
      position={position}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onSelect(def.id);
      }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        onHover(def.id);
      }}
      onPointerOut={() => onHover(null)}
    >
      <MaterialScope color={color} emissive={emissive}>
        {def.render()}
      </MaterialScope>
    </group>
  );
}

/**
 * 子メッシュのうち、マテリアル未指定のものに部品色を適用する。
 * （ホイールやライトなど、個別に色を持つメッシュはそのまま）
 */
function MaterialScope({ children, color, emissive }: { children: ReactNode; color: THREE.Color; emissive: string }) {
  const [group, setGroup] = useState<THREE.Group | null>(null);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.25 }), []);

  useEffect(() => {
    mat.color.copy(color);
    mat.emissive.set(emissive);
    mat.emissiveIntensity = emissive === '#000000' ? 0 : 0.35;
  }, [mat, color, emissive]);

  useEffect(() => {
    if (!group) return;
    group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && (!m.material || (m.material as THREE.Material).type === 'MeshBasicMaterial')) {
        m.material = mat;
      }
    });
  });

  return <group ref={setGroup}>{children}</group>;
}

export default function ExplodedBike() {
  const [explode, setExplode] = useState(0.6);
  const [selected, setSelected] = useState<string>('tank');
  const [hovered, setHovered] = useState<string | null>(null);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
  }, []);

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hovered]);

  const part = PARTS.find((p) => p.id === selected);
  const area = part ? areaById(part.area) : undefined;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="card" style={{ position: 'relative', overflow: 'hidden' }}>
        <div style={{ height: 'min(70vh, 560px)', minHeight: 360 }}>
          <Canvas
            camera={{ position: [1.9, 1.3, 2.2], fov: 38 }}
            dpr={[1, 2]}
            fallback={
              <div style={{ padding: 24 }}>
                この端末では3D表示（WebGL）が使えません。下の部品リストから工程ページへ進めます。
              </div>
            }
            onPointerMissed={() => setHovered(null)}
          >
            <ambientLight intensity={0.7} />
            <directionalLight position={[3, 4, 2]} intensity={1.6} />
            <directionalLight position={[-3, 2, -2]} intensity={0.5} />
            <group position={[0, -0.6, 0]}>
              {PARTS.map((p) => (
                <PartGroup
                  key={p.id}
                  def={p}
                  explode={explode}
                  selected={selected === p.id}
                  hovered={hovered === p.id}
                  onSelect={setSelected}
                  onHover={setHovered}
                />
              ))}
              <gridHelper args={[4, 20, '#e2561d', '#7d8b99']} position={[0, -0.02, 0]} />
            </group>
            <OrbitControls
              makeDefault
              enablePan={false}
              minDistance={1.6}
              maxDistance={5}
              autoRotate={!reduced && !hovered}
              autoRotateSpeed={0.6}
            />
          </Canvas>
        </div>
        <div
          style={{
            position: 'absolute',
            left: 12,
            right: 12,
            bottom: 12,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '8px 14px',
            borderRadius: 999,
            background: 'color-mix(in oklab, var(--card) 88%, transparent)',
            border: '1px solid var(--line)',
          }}
        >
          <label htmlFor="explode" className="tag" style={{ whiteSpace: 'nowrap' }}>
            分解
          </label>
          <input
            id="explode"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={explode}
            onChange={(e) => setExplode(Number(e.target.value))}
            style={{ flex: 1, accentColor: 'var(--accent)' }}
          />
          <span className="mono" style={{ fontSize: '0.8rem', width: '3em', textAlign: 'right' }}>
            {Math.round(explode * 100)}%
          </span>
        </div>
      </div>

      <aside style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
        {part && (
          <div className="card" style={{ padding: 18 }} aria-live="polite">
            <div className="tag">
              SELECTED · AREA {String(area?.no ?? '').padStart(2, '0')} {area?.en}
            </div>
            <div style={{ fontSize: '1.3rem', fontWeight: 900, marginTop: 2 }}>{part.name}</div>
            <p style={{ fontSize: '0.9rem', marginTop: 6 }}>{part.note}</p>
            {area && (
              <>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, marginTop: 10 }}>
                  関わる工程（{area.name}エリア）
                </div>
                <ul style={{ fontSize: '0.88rem', marginTop: 4, paddingLeft: '1.2em', listStyle: 'disc' }}>
                  {area.processes.map((pr) => (
                    <li key={pr.id}>
                      {pr.slug ? (
                        <a href={url(`process/${pr.slug}/`)} style={{ color: 'var(--accent)', fontWeight: 700 }}>
                          {pr.name} →
                        </a>
                      ) : (
                        <span>
                          {pr.name} <span style={{ color: 'var(--ink-soft)' }}>（準備中）</span>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
        <div className="card" style={{ padding: 14 }}>
          <div className="tag">PARTS</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
            {PARTS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelected(p.id)}
                aria-pressed={selected === p.id}
                style={{
                  font: 'inherit',
                  fontSize: '0.82rem',
                  padding: '4px 10px',
                  borderRadius: 999,
                  border: `1px solid ${selected === p.id ? 'var(--accent)' : 'var(--line)'}`,
                  background: selected === p.id ? 'color-mix(in oklab, var(--accent) 14%, transparent)' : 'transparent',
                  color: 'var(--ink)',
                  cursor: 'pointer',
                }}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
