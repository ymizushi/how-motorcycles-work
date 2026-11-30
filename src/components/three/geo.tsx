import { useMemo } from 'react';
import * as THREE from 'three';

/** 形状づくりのための小さな部品群。単位は m、x = 前方、y = 上、z = 左右。 */

export type V3 = [number, number, number];
export type V2 = [number, number];

const UP = new THREE.Vector3(0, 1, 0);

/** a→b の向きに Y 軸を合わせる位置・回転・長さ */
export function orient(a: V3, b: V3) {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const len = d.length();
  const quat = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
  return { start: va, mid: va.clone().add(vb).multiplyScalar(0.5), quat, len };
}

/** 2点間の直管 */
export function Rod({ a, b, r, mat, seg = 20 }: { a: V3; b: V3; r: number; mat: THREE.Material; seg?: number }) {
  const o = useMemo(() => orient(a, b), [a, b]);
  return (
    <mesh position={o.mid} quaternion={o.quat} material={mat}>
      <cylinderGeometry args={[r, r, o.len, seg]} />
    </mesh>
  );
}

/** 点列をなめらかに通る曲げパイプ（パイプ曲げ工程のイメージそのもの） */
export function Pipe({
  points,
  r,
  mat,
  closed = false,
  tension = 0.5,
  seg,
}: {
  points: V3[];
  r: number;
  mat: THREE.Material;
  closed?: boolean;
  tension?: number;
  seg?: number;
}) {
  const geo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      points.map((p) => new THREE.Vector3(...p)),
      closed,
      'catmullrom',
      tension,
    );
    return new THREE.TubeGeometry(curve, seg ?? Math.max(24, points.length * 16), r, 14, closed);
  }, [points, r, closed, tension, seg]);
  return <mesh geometry={geo} material={mat} />;
}

/**
 * 回転体（旋盤加工・スピニングのイメージ）。profile は [半径, 高さ] の列。
 * a→b の軸に沿って配置する。a が高さ 0 側。
 */
export function Lathe({
  profile,
  a,
  b,
  mat,
  seg = 40,
}: {
  profile: V2[];
  a: V3;
  b: V3;
  mat: THREE.Material;
  seg?: number;
}) {
  const geo = useMemo(
    () =>
      new THREE.LatheGeometry(
        profile.map(([r, h]) => new THREE.Vector2(r, h)),
        seg,
      ),
    [profile, seg],
  );
  const o = useMemo(() => orient(a, b), [a, b]);
  return <mesh geometry={geo} position={o.start} quaternion={o.quat} material={mat} />;
}

/**
 * 側面形状（x-y 平面）を z 方向に押し出した立体。z = 0 を中心に左右対称。
 * bevel で角を丸めると、プレス品や成形品らしい面になる。
 */
export function Extruded({
  shape,
  width,
  bevel = 0,
  bevelSeg = 4,
  z = 0,
  mat,
  curveSeg = 24,
}: {
  shape: THREE.Shape;
  /** 押し出し幅（ベベルを除く） */
  width: number;
  bevel?: number;
  bevelSeg?: number;
  z?: number;
  mat: THREE.Material;
  curveSeg?: number;
}) {
  const geo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: width,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: bevelSeg,
      curveSegments: curveSeg,
    });
    g.translate(0, 0, -width / 2);
    g.computeVertexNormals();
    return g;
  }, [shape, width, bevel, bevelSeg, curveSeg]);
  return <mesh geometry={geo} position={[0, 0, z]} material={mat} />;
}

/** なめらかな閉じた輪郭（点列をスプラインで結ぶ） */
export function smoothShape(points: V2[]): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(points[0][0], points[0][1]);
  s.splineThru([...points.slice(1), points[0]].map(([x, y]) => new THREE.Vector2(x, y)));
  return s;
}

/** 直線でつないだ閉じた輪郭（スプラインのはみ出しがない） */
export function polyShape(points: V2[]): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(points[0][0], points[0][1]);
  for (const [x, y] of points.slice(1)) s.lineTo(x, y);
  s.closePath();
  return s;
}

/** つる巻きばね */
export class Helix extends THREE.Curve<THREE.Vector3> {
  constructor(
    private radius: number,
    private height: number,
    private turns: number,
  ) {
    super();
  }
  getPoint(t: number, target = new THREE.Vector3()) {
    const a = Math.PI * 2 * this.turns * t;
    return target.set(this.radius * Math.cos(a), this.height * t, this.radius * Math.sin(a));
  }
}

/** 歯車（スプロケット）の輪郭 */
export function gearShape(r: number, teeth: number, toothH: number, boreR: number): THREE.Shape {
  const s = new THREE.Shape();
  const n = teeth * 4;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = i % 4;
    const rr = k === 1 || k === 2 ? r + toothH : r;
    const x = Math.cos(a) * rr;
    const y = Math.sin(a) * rr;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  const bore = new THREE.Path();
  bore.absarc(0, 0, boreR, 0, Math.PI * 2, true);
  s.holes.push(bore);
  // 肉抜き穴
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const h = new THREE.Path();
    h.absarc(Math.cos(a) * (r * 0.6), Math.sin(a) * (r * 0.6), r * 0.16, 0, Math.PI * 2, true);
    s.holes.push(h);
  }
  return s;
}

/** 5本スポークのキャストホイール（ダイカスト／鋳造品）の輪郭 */
export function castWheelShape(outer: number, inner: number, hub: number, spokes: number): THREE.Shape {
  const s = new THREE.Shape();
  s.absarc(0, 0, outer, 0, Math.PI * 2, false);
  const step = (Math.PI * 2) / spokes;
  const halfOuter = 0.11; // スポーク根元（リム側）の角度半幅
  const halfHub = 0.42; // ハブ側の角度半幅（太くなる）
  for (let i = 0; i < spokes; i++) {
    const a = i * step;
    const p = new THREE.Path();
    const a1 = a + halfOuter;
    const a2 = a + step - halfOuter;
    p.moveTo(Math.cos(a1) * inner, Math.sin(a1) * inner);
    p.absarc(0, 0, inner, a1, a2, false);
    const h1 = a + step - halfHub;
    const h2 = a + halfHub;
    p.lineTo(Math.cos(h1) * hub, Math.sin(h1) * hub);
    p.absarc(0, 0, hub, h1, h2, true);
    p.closePath();
    s.holes.push(p);
  }
  const axle = new THREE.Path();
  axle.absarc(0, 0, 0.012, 0, Math.PI * 2, true);
  s.holes.push(axle);
  return s;
}

/** ドリルド（穴あき）ブレーキディスクの輪郭 */
export function discShape(outer: number, inner: number, holes: number): THREE.Shape {
  const s = new THREE.Shape();
  s.absarc(0, 0, outer, 0, Math.PI * 2, false);
  const c = new THREE.Path();
  c.absarc(0, 0, inner, 0, Math.PI * 2, true);
  s.holes.push(c);
  const mid = (outer + inner) / 2;
  for (let i = 0; i < holes; i++) {
    const a = (i / holes) * Math.PI * 2;
    const rr = i % 2 === 0 ? mid - 0.008 : mid + 0.008;
    const h = new THREE.Path();
    h.absarc(Math.cos(a) * rr, Math.sin(a) * rr, 0.0045, 0, Math.PI * 2, true);
    s.holes.push(h);
  }
  return s;
}
