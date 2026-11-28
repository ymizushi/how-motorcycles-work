/**
 * リンク式モノショック（リアサスペンション）の簡易モデル。単位は m・rad・N・kg・s。
 *
 * 座標：スイングアームピボットを原点、x = 前方、y = 上。
 * 構成：スイングアーム上のロッカー（三角リンク）を、フレーム側のタイロッドで引き、
 *       ロッカーのもう一つの角にショックの下端をつなぐ。
 * 形状は教育用に数値探索で決めた架空のもの。
 */

export type Vec = [number, number];

export const GEOM = {
  /** スイングアーム長（ピボット〜アクスル） */
  Ls: 0.58,
  /** ロッカー支点：ピボットからスイングアーム沿いの距離 */
  a: 0.12,
  /** ロッカー支点：スイングアーム下側へのオフセット */
  d: 0.02,
  /** タイロッドのフレーム側取付点 */
  F: [-0.003, -0.094] as Vec,
  /** ショック上端（フレーム側） */
  S: [-0.2, 0.13] as Vec,
  /** ロッカー上のタイロッド取付点（ロッカー座標） */
  rB: [0.035, -0.048] as Vec,
  /** ロッカー上のショック取付点（ロッカー座標） */
  rC: [-0.084, 0.061] as Vec,
  /** ショック自由長・ストローク */
  free: 0.29,
  stroke: 0.05,
  /** 純正タイロッド長 */
  L0: 0.139,
} as const;

export const PHYS = {
  /** 後輪にかかるばね上質量（車体の後ろ側＋ライダー） */
  m: 120,
  g: 9.81,
  /** ショックのばね定数 [N/m]（120 N/mm） */
  ks: 120_000,
  /** プリロード [m] */
  preload: 0.012,
  /** ショックの減衰係数 [N·s/m] */
  cs: 7_400,
} as const;

const rot = ([x, y]: Vec, t: number): Vec => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)];
const add = (p: Vec, q: Vec): Vec => [p[0] + q[0], p[1] + q[1]];
export const dist = (p: Vec, q: Vec) => Math.hypot(p[0] - q[0], p[1] - q[1]);

export type Pose = {
  alpha: number;
  axle: Vec;
  A: Vec;
  B: Vec;
  C: Vec;
  shock: number;
  psi: number;
};

function swingarm(alpha: number) {
  const u: Vec = [-Math.cos(alpha), -Math.sin(alpha)];
  const n: Vec = [-u[1], u[0]];
  const below: Vec = n[1] < 0 ? n : [-n[0], -n[1]];
  return {
    axle: [u[0] * GEOM.Ls, u[1] * GEOM.Ls] as Vec,
    A: [u[0] * GEOM.a + below[0] * GEOM.d, u[1] * GEOM.a + below[1] * GEOM.d] as Vec,
  };
}

/** スイングアーム角 alpha でのリンク姿勢（タイロッド長 L）。psi はニュートン法の初期値 */
function pose(alpha: number, L: number, guess: number): Pose | null {
  const { A, axle } = swingarm(alpha);
  const f = (p: number) => dist(add(A, rot(GEOM.rB, p)), GEOM.F) - L;
  let psi = guess;
  for (let k = 0; k < 40; k++) {
    const v = f(psi);
    const h = 1e-6;
    const df = (f(psi + h) - v) / h;
    if (Math.abs(df) < 1e-12) return null;
    const step = Math.max(-0.2, Math.min(0.2, v / df));
    psi -= step;
    if (Math.abs(step) < 1e-12) break;
  }
  if (Math.abs(f(psi)) > 1e-7) return null;
  const C = add(A, rot(GEOM.rC, psi));
  return { alpha, axle, A, B: add(A, rot(GEOM.rB, psi)), C, shock: dist(C, GEOM.S), psi };
}

export type TravelRow = {
  /** トップアウトからのホイールトラベル（上向き） */
  x: number;
  /** ショックの縮み量 */
  s: number;
  /** レバー比 R = dx/ds */
  R: number;
  /** ホイール位置での力 F_w = ks(s + preload)/R */
  Fw: number;
  /** ホイールレート dF_w/dx */
  kw: number;
  pose: Pose;
};

export type Travel = {
  L: number;
  /** トップアウト時のアクスル高さ（フレーム基準） */
  topY: number;
  rows: TravelRow[];
};

/**
 * スイングアーム角 alpha でのリンク姿勢。computeTravel と同じ解の枝をたどるため、
 * 伸び切り側（alpha = 0.35）から少しずつ角度を動かして解く。3D モデルの配置に使う。
 */
export function poseAtAlpha(alpha: number, L: number = GEOM.L0): Pose | null {
  let guess = 0;
  for (let g = -3.1; g < 3.1; g += 0.05) {
    const p = pose(0.35, L, g);
    if (p) {
      guess = p.psi;
      break;
    }
  }
  const steps = 200;
  let last: Pose | null = null;
  for (let i = 0; i <= steps; i++) {
    const a = 0.35 + ((alpha - 0.35) * i) / steps;
    last = pose(a, L, guess);
    if (!last) return null;
    guess = last.psi;
  }
  return last;
}

/** タイロッド長 L でのトラベル特性を計算する */
export function computeTravel(L: number): Travel | null {
  const poses: Pose[] = [];
  let guess = 0;
  for (let g = -3.1; g < 3.1; g += 0.05) {
    const p = pose(0.35, L, g);
    if (p) {
      guess = p.psi;
      break;
    }
  }
  for (let i = 0; i <= 600; i++) {
    const alpha = 0.35 - (0.6 * i) / 600;
    const p = pose(alpha, L, guess);
    if (!p) return null;
    guess = p.psi;
    poses.push(p);
  }
  const i0 = poses.findIndex((p) => p.shock <= GEOM.free);
  if (i0 <= 0) return null;
  const topY = poses[i0].axle[1];
  const raw: { x: number; s: number; pose: Pose }[] = [];
  for (let i = i0; i < poses.length; i++) {
    const s = GEOM.free - poses[i].shock;
    if (s > GEOM.stroke) break;
    raw.push({ x: poses[i].axle[1] - topY, s, pose: poses[i] });
  }
  const rows: TravelRow[] = raw.map((r, i) => {
    const a = raw[Math.max(0, i - 1)];
    const b = raw[Math.min(raw.length - 1, i + 1)];
    const R = (b.x - a.x) / (b.s - a.s);
    return { x: r.x, s: r.s, R, Fw: (PHYS.ks * (r.s + PHYS.preload)) / R, kw: 0, pose: r.pose };
  });
  for (let i = 0; i < rows.length; i++) {
    const a = rows[Math.max(0, i - 1)];
    const b = rows[Math.min(rows.length - 1, i + 1)];
    rows[i].kw = (b.Fw - a.Fw) / (b.x - a.x);
  }
  return { L, topY, rows };
}

/** トラベル x での値を線形補間で取り出す */
export function at(t: Travel, x: number): TravelRow {
  const rows = t.rows;
  if (x <= rows[0].x) return rows[0];
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].x >= x) {
      const a = rows[i - 1];
      const b = rows[i];
      const k = (x - a.x) / (b.x - a.x);
      return {
        x,
        s: a.s + (b.s - a.s) * k,
        R: a.R + (b.R - a.R) * k,
        Fw: a.Fw + (b.Fw - a.Fw) * k,
        kw: a.kw + (b.kw - a.kw) * k,
        pose: k < 0.5 ? a.pose : b.pose,
      };
    }
  }
  return rows[rows.length - 1];
}

export type Static = {
  /** 1G で沈んだときのトラベル（サグ） */
  sag: number;
  R: number;
  kw: number;
  /** 固有振動数 [Hz] */
  fn: number;
  /** 減衰比 */
  zeta: number;
  /** 地面から見た車体の高さの変化（純正比）に使う：アクスル基準の車体位置 */
  rideY: number;
};

/** 静的つり合い（F_w = m g）での諸量 */
export function staticPoint(t: Travel): Static {
  const W = PHYS.m * PHYS.g;
  let lo = t.rows[0].x;
  let hi = t.rows[t.rows.length - 1].x;
  for (let k = 0; k < 60; k++) {
    const mid = (lo + hi) / 2;
    if (at(t, mid).Fw < W) lo = mid;
    else hi = mid;
  }
  const r = at(t, lo);
  const cw = PHYS.cs / (r.R * r.R);
  return {
    sag: lo,
    R: r.R,
    kw: r.kw,
    fn: Math.sqrt(r.kw / PHYS.m) / (2 * Math.PI),
    zeta: cw / (2 * Math.sqrt(r.kw * PHYS.m)),
    // 車体（フレーム）の地上高はアクスル位置の逆。topY + sag が大きいほど車体は低い
    rideY: -(t.topY + lo),
  };
}

/**
 * 段差（高さ h、立ち上がり ramp 秒）を乗り越えたときの車体の上下動。
 * 1/4 車両モデル（タイヤは剛体）：m z'' = F_w(x) + (cs/R²) x' − m g、x = x0 + (y − z)
 * 4 次のルンゲ＝クッタ法で積分し、つり合い位置からの車体変位 z(t) を返す。
 */
export function stepResponse(t: Travel, h = 0.03, tEnd = 1.2, dt = 0.0005, ramp = 0.02) {
  const st = staticPoint(t);
  const xmax = t.rows[t.rows.length - 1].x;
  const t0 = 0.1;
  const road = (tt: number) => (tt < t0 ? 0 : tt > t0 + ramp ? h : (h * (tt - t0)) / ramp);
  const roadV = (tt: number) => (tt >= t0 && tt <= t0 + ramp ? h / ramp : 0);
  const force = (tt: number, z: number, v: number) => {
    const x = st.sag + road(tt) - z;
    const xd = roadV(tt) - v;
    const xc = Math.min(Math.max(x, 0), xmax);
    const r = at(t, xc);
    let F = r.Fw + (PHYS.cs / (r.R * r.R)) * xd;
    if (x > xmax) F += 2e6 * (x - xmax); // バンプストップ
    if (x < 0) F = Math.min(F, 0) + 2e6 * x; // トップアウト
    return F / PHYS.m - PHYS.g;
  };
  const out: [number, number][] = [];
  let z = 0;
  let v = 0;
  let bottomed = false;
  for (let tt = 0; tt <= tEnd; tt += dt) {
    if (Math.round(tt / dt) % 8 === 0) out.push([tt, z]);
    if (st.sag + road(tt) - z > xmax) bottomed = true;
    const k1v = force(tt, z, v);
    const k1z = v;
    const k2v = force(tt + dt / 2, z + (k1z * dt) / 2, v + (k1v * dt) / 2);
    const k2z = v + (k1v * dt) / 2;
    const k3v = force(tt + dt / 2, z + (k2z * dt) / 2, v + (k2v * dt) / 2);
    const k3z = v + (k2v * dt) / 2;
    const k4v = force(tt + dt, z + k3z * dt, v + k3v * dt);
    const k4z = v + k3v * dt;
    z += ((k1z + 2 * k2z + 2 * k3z + k4z) * dt) / 6;
    v += ((k1v + 2 * k2v + 2 * k3v + k4v) * dt) / 6;
  }
  return { points: out, bottomed };
}
