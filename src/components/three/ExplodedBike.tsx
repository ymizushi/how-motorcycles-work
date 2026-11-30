import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Canvas, type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { areaById } from '../../data/areas';
import { url } from '../../lib/url';
import { PARTS, type PartDef } from './bikeParts';
import { applyHighlight, MatsProvider, useCreateMats } from './materials';

/**
 * 分解ビュー。部品ごとに手続き的にモデリングした架空のネイキッドバイク。
 * 将来は CAD → glTF のモデルに差し替える場合も、PARTS の Model だけ入れ替えればよい。
 */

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
  const ref = useRef<THREE.Group>(null);
  const mats = useCreateMats(def.color);

  useEffect(() => {
    applyHighlight(mats, selected ? '#ff7a3d' : hovered ? '#5fc4e2' : null);
  }, [mats, selected, hovered]);

  // 分解量の変化をなめらかに追従させる
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    const k = 1 - Math.exp(-dt * 10);
    g.position.x += (def.dir[0] * explode - g.position.x) * k;
    g.position.y += (def.dir[1] * explode - g.position.y) * k;
    g.position.z += (def.dir[2] * explode - g.position.z) * k;
  });

  // モデル本体は一度だけ要素化し、分解スライダー操作のたびに作り直さない
  const model = useMemo(
    () => (
      <MatsProvider value={mats}>
        <def.Model />
      </MatsProvider>
    ),
    [mats, def],
  );

  return (
    <group
      ref={ref}
      name={`part:${def.id}`}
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
      {model}
    </group>
  );
}

/** 開発中だけ、部品の干渉チェック用にシーンを window に出す（本番ビルドには入らない） */
function DevExpose({ setExplode }: { setExplode: (v: number) => void }) {
  const { scene, camera, gl } = useThree();
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    (window as unknown as { __bike: unknown }).__bike = { scene, camera, gl, THREE, setExplode };
  }, [scene, camera, gl, setExplode]);
  return null;
}

/** 写真スタジオ風のライティング（外部 HDR を読み込まず、その場で環境マップを生成） */
function Studio() {
  return (
    <Environment resolution={256} frames={1}>
      <Lightformer form="rect" intensity={3} position={[0, 4, 0]} rotation-x={Math.PI / 2} scale={[6, 3, 1]} />
      <Lightformer form="rect" intensity={2} position={[4, 1.5, 2]} rotation-y={-Math.PI / 2.5} scale={[4, 1.2, 1]} />
      <Lightformer form="rect" intensity={1.4} position={[-4, 1.2, -1]} rotation-y={Math.PI / 2} scale={[4, 1, 1]} />
      <Lightformer form="ring" color="#ffd2b0" intensity={1.2} position={[0, 1, 5]} scale={2} />
    </Environment>
  );
}

export default function ExplodedBike() {
  const [explode, setExplode] = useState(0.5);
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
        <div style={{ height: 'min(72vh, 600px)', minHeight: 380 }}>
          <Canvas
            camera={{ position: [2.55, 1.15, 3.0], fov: 34 }}
            dpr={[1, 2]}
            fallback={
              <div style={{ padding: 24 }}>
                この端末では3D表示（WebGL）が使えません。右の部品リストから工程ページへ進めます。
              </div>
            }
            onPointerMissed={() => setHovered(null)}
          >
            <Studio />
            <DevExpose setExplode={setExplode} />
            <ambientLight intensity={0.25} />
            <directionalLight position={[3, 5, 2]} intensity={1.2} />
            <group position={[0.05, -0.68, 0]} name="bike-root">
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
              <ContactShadows position={[0, 0, 0]} opacity={0.55} scale={5} blur={2.4} far={1.8} resolution={512} />
              <gridHelper args={[5, 25, '#e2561d', '#7d8b99']} position={[0, -0.002, 0]} />
            </group>
            <OrbitControls
              makeDefault
              enablePan={false}
              minDistance={1.4}
              maxDistance={6}
              maxPolarAngle={Math.PI * 0.55}
              autoRotate={!reduced && !hovered}
              autoRotateSpeed={0.5}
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
            {part.mechanism && (
              <a
                href={url(`mechanism/${part.mechanism}/`)}
                className="btn"
                style={{ marginTop: 10, fontSize: '0.85rem', padding: '0.45em 1em' }}
              >
                しくみラボで動きを見る →
              </a>
            )}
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
