import { createContext, useContext, useEffect, useMemo } from 'react';
import * as THREE from 'three';

/**
 * 部品ごとのマテリアル一式。
 * 部品（PartGroup）単位でインスタンスを作るので、選択・ホバー時の発光を部品ごとに付けられる。
 */
export type Mats = {
  /** 部品のテーマ色の塗装 */
  paint: THREE.MeshPhysicalMaterial;
  black: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  alu: THREE.MeshStandardMaterial;
  darkMetal: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  wire: THREE.MeshStandardMaterial;
  lens: THREE.MeshStandardMaterial;
  redLens: THREE.MeshStandardMaterial;
  amberLens: THREE.MeshStandardMaterial;
  /** 樹脂（無塗装の黒い外装部品） */
  plastic: THREE.MeshStandardMaterial;
  /** アルマイト（ブロンズ色の陽極酸化アルミ） */
  anodized: THREE.MeshStandardMaterial;
  /** スクリーン（ポリカーボネート） */
  glass: THREE.MeshPhysicalMaterial;
};

/** 発光（ハイライト）の対象外にするマテリアル */
const SELF_LIT: (keyof Mats)[] = ['lens', 'redLens', 'amberLens', 'glass'];

export function useCreateMats(paintColor: string): Mats {
  const mats = useMemo<Mats>(
    () => ({
      paint: new THREE.MeshPhysicalMaterial({
        color: paintColor,
        metalness: 0.3,
        roughness: 0.32,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
      }),
      black: new THREE.MeshStandardMaterial({ color: '#1d2026', metalness: 0.35, roughness: 0.5 }),
      chrome: new THREE.MeshStandardMaterial({ color: '#e4e8ec', metalness: 1, roughness: 0.12 }),
      alu: new THREE.MeshStandardMaterial({ color: '#b6bec7', metalness: 0.9, roughness: 0.32 }),
      darkMetal: new THREE.MeshStandardMaterial({ color: '#41474f', metalness: 0.7, roughness: 0.42 }),
      plastic: new THREE.MeshStandardMaterial({ color: '#25282d', metalness: 0.05, roughness: 0.65 }),
      anodized: new THREE.MeshStandardMaterial({ color: '#b07a3e', metalness: 0.85, roughness: 0.3 }),
      glass: new THREE.MeshPhysicalMaterial({
        color: '#cfe3f2',
        metalness: 0,
        roughness: 0.04,
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      rubber: new THREE.MeshStandardMaterial({ color: '#151719', metalness: 0, roughness: 0.92 }),
      wire: new THREE.MeshStandardMaterial({ color: '#d9822b', metalness: 0.1, roughness: 0.6 }),
      lens: new THREE.MeshStandardMaterial({
        color: '#fff8dc',
        emissive: '#ffe9a8',
        emissiveIntensity: 0.9,
        roughness: 0.1,
      }),
      redLens: new THREE.MeshStandardMaterial({
        color: '#b3121a',
        emissive: '#ff2a2a',
        emissiveIntensity: 0.5,
        roughness: 0.2,
      }),
      amberLens: new THREE.MeshStandardMaterial({
        color: '#e08a12',
        emissive: '#ffa200',
        emissiveIntensity: 0.4,
        roughness: 0.2,
      }),
    }),
    [paintColor],
  );

  useEffect(
    () => () => {
      for (const m of Object.values(mats)) m.dispose();
    },
    [mats],
  );
  return mats;
}

export function applyHighlight(mats: Mats, color: string | null) {
  for (const [key, m] of Object.entries(mats) as [keyof Mats, THREE.MeshStandardMaterial][]) {
    if (SELF_LIT.includes(key)) continue;
    m.emissive.set(color ?? '#000000');
    m.emissiveIntensity = color ? 0.28 : 0;
  }
}

const MatsContext = createContext<Mats | null>(null);
export const MatsProvider = MatsContext.Provider;

export function useMats(): Mats {
  const m = useContext(MatsContext);
  if (!m) throw new Error('useMats must be used inside MatsProvider');
  return m;
}
