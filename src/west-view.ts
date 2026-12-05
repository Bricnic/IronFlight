import * as T from "three";
import type { WestHazardKind, WestKind } from "./custom-level";
import {
  WEST_ARCH,
  WEST_CART,
  WEST_MINE,
  WEST_SALOON,
  WEST_TOWER,
  WEST_WINDMILL,
} from "./dungeon-hazards";

const mat = (color: number, roughness = 0.7, extra: T.MeshStandardMaterialParameters = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness: 0.05, ...extra });

function mesh(
  root: T.Object3D,
  geometry: T.BufferGeometry,
  material: T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const m = new T.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  root.add(m);
  return m;
}

const ROCK = 0xa5522e;
const ROCK_DARK = 0x7c3a1e;
const TIMBER = 0x6b4a26;
const TIMBER_DARK = 0x4a3018;
const IRON = 0x3a3f45;
const GOLD = 0xd8a833;

function rand(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Red-rock canyon arch: strata-banded pillars and a rough-hewn span. */
function buildCanyonArch(root: T.Group): T.Group[] {
  const { postH, postX } = WEST_ARCH;
  const r = rand(801);
  for (const side of [-1, 1]) {
    const px = side * postX;
    mesh(root, new T.CylinderGeometry(2.2, 2.8, 1.2, 56), mat(ROCK_DARK, 0.85), px, 0.6, 0);
    const bands = 6;
    for (let i = 0; i < bands; i++) {
      const t0 = i / bands, t1 = (i + 1) / bands;
      const by = 1.2 + ((postH - 2) * (t0 + t1)) / 2;
      mesh(
        root,
        new T.CylinderGeometry(1.5 - t1 * 0.3, 1.5 - t0 * 0.3 + 0.15, ((postH - 2) / bands) * 1.04, 64),
        mat(i % 2 ? ROCK : 0xb8623a, 0.85),
        px, by, 0,
      );
      const ring = mesh(root, new T.TorusGeometry(1.62 - t1 * 0.3, 0.12, 12, 56), mat(ROCK_DARK, 0.9), px, by, 0);
      ring.rotation.x = Math.PI / 2;
    }
    mesh(root, new T.BoxGeometry(3.4, 1, 3.4), mat(ROCK_DARK, 0.85), px, postH - 0.5, 0);
    mesh(root, new T.CylinderGeometry(2, 2.4, 0.8, 56), mat(ROCK, 0.85), px, postH - 1.3, 0);
    for (let i = 0; i < 8; i++)
      mesh(root, new T.IcosahedronGeometry(0.5 + r() * 0.5, 1), mat(ROCK_DARK, 0.9),
        px + (r() - 0.5) * 5, 0.4, (r() - 0.5) * 5 + 2);
  }
  mesh(root, new T.BoxGeometry(postX * 2 + 5, 2.2, 3.6), mat(ROCK, 0.85), 0, postH + 1.1, 0);
  mesh(root, new T.BoxGeometry(postX * 2 + 6, 0.8, 4.2), mat(ROCK_DARK, 0.9), 0, postH + 2.6, 0);
  for (let i = 0; i < 11; i++) {
    const sx = -postX + ((i + 0.5) / 11) * postX * 2;
    mesh(root, new T.BoxGeometry(0.9, 1.4, 0.4), mat(ROCK_DARK, 0.9), sx, postH + 1.1, 1.9);
  }
  return [];
}

/** Gold-mine entrance: heavy timber set, dark bore, ore pile and lantern. */
function buildMineShaft(root: T.Group): T.Group[] {
  const { w, h, d } = WEST_MINE;
  const timber = mat(TIMBER, 0.85);
  const dark = mat(TIMBER_DARK, 0.9);
  // Rock facade: stacked strata drums behind the timber set.
  for (let i = 0; i < 3; i++)
    mesh(root, new T.CylinderGeometry(w * 0.75 - i * 0.5, w * 0.85 - i * 0.5, 2.2, 56),
      mat(i % 2 ? ROCK_DARK : ROCK, 0.9), 0, 1.1 + i * 2.1, -d / 2 - 1.5);
  mesh(root, new T.BoxGeometry(w * 0.62, h * 0.72, 1), mat(0x090604, 0.95), 0, (h * 0.72) / 2 + 0.2, -d / 2 + 0.6);
  for (const side of [-1, 1]) {
    mesh(root, new T.CylinderGeometry(0.5, 0.6, h, 32), timber, side * w * 0.33, h / 2, 1);
    mesh(root, new T.CylinderGeometry(0.45, 0.55, h * 0.8, 28), dark, side * w * 0.45, (h * 0.8) / 2, -1);
    for (let i = 0; i < 3; i++) {
      const hoop = mesh(root, new T.TorusGeometry(0.62, 0.07, 8, 32), dark, side * w * 0.33, 1.5 + i * 2, 1);
      hoop.rotation.x = Math.PI / 2;
    }
  }
  const cap = mesh(root, new T.CylinderGeometry(0.55, 0.55, w * 0.78, 32), timber, 0, h - 0.3, 1);
  cap.rotation.z = Math.PI / 2;
  mesh(root, new T.BoxGeometry(w * 0.9, 0.8, 1.4), dark, 0, h * 0.55, -1);
  for (let i = 0; i < 10; i++)
    mesh(root, new T.BoxGeometry(w * 0.72, 0.5, 0.18), i % 2 ? timber : dark, 0, 1 + i * 0.62, 1.75);
  for (let i = 0; i < 4; i++) {
    const brace = mesh(root, new T.BoxGeometry(0.5, h * 0.5, 0.5), dark, -w * 0.2 + i * w * 0.14, h * 0.35, 1.2);
    brace.rotation.z = (i % 2 ? -1 : 1) * 0.5;
  }
  // Narrow-gauge rails running out of the bore.
  const steel = mat(0x8a8f96, 0.4, { metalness: 0.8 });
  for (const side of [-1, 1])
    mesh(root, new T.BoxGeometry(0.18, 0.18, 9), steel, side * 0.9, 0.35, d / 2 + 3);
  for (let i = 0; i < 8; i++)
    mesh(root, new T.BoxGeometry(2.4, 0.22, 0.5), dark, 0, 0.2, d / 2 - 0.5 + i * 1.1);
  const r = rand(811);
  for (let i = 0; i < 16; i++) {
    const nugget = mesh(root, new T.IcosahedronGeometry(0.35 + r() * 0.4, 1),
      mat(i % 3 ? 0x7a6a55 : GOLD, 0.6, i % 3 ? {} : { metalness: 0.7 }),
      w / 2 + 1 + r() * 2.5, 0.3 + r() * 0.5, (r() - 0.5) * 4);
    nugget.rotation.set(r() * 3, r() * 3, r() * 3);
  }
  mesh(root, new T.SphereGeometry(0.4, 24, 18),
    mat(0xffc861, 0.3, { emissive: 0xa86a00, emissiveIntensity: 1.6 }), 0, h - 1.4, 1.9);
  mesh(root, new T.CylinderGeometry(0.08, 0.08, 1.2, 12), dark, 0, h - 0.7, 1.9);
  return [];
}

/** Water tower: timber legs, riveted tank, cone roof and spout. */
function buildWaterTower(root: T.Group): T.Group[] {
  const { h } = WEST_TOWER;
  const timber = mat(TIMBER, 0.85);
  const tankY = h - 4.5;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    const leg = mesh(root, new T.CylinderGeometry(0.28, 0.36, tankY, 20), timber, sx * 1.7, tankY / 2, sz * 1.7);
    leg.rotation.z = -sx * 0.06;
    leg.rotation.x = sz * 0.06;
  }
  for (const y of [tankY * 0.35, tankY * 0.7]) {
    for (const [x1, z1, x2, z2] of [[-1.6, -1.6, 1.6, -1.6], [1.6, -1.6, 1.6, 1.6], [1.6, 1.6, -1.6, 1.6], [-1.6, 1.6, -1.6, -1.6]] as const) {
      const len = Math.hypot(x2 - x1, z2 - z1);
      const bar = mesh(root, new T.CylinderGeometry(0.12, 0.12, len, 10), timber, (x1 + x2) / 2, y, (z1 + z2) / 2);
      bar.rotation.y = Math.atan2(x2 - x1, z2 - z1);
      bar.rotation.x = Math.PI / 2;
    }
  }
  const tankMat = mat(0x7a4a2a, 0.7);
  mesh(root, new T.CylinderGeometry(2.6, 2.6, 3.6, 56), tankMat, 0, tankY + 1.8, 0);
  for (const y of [tankY + 0.6, tankY + 1.8, tankY + 3]) {
    const band = mesh(root, new T.TorusGeometry(2.62, 0.1, 10, 64), mat(IRON, 0.5, { metalness: 0.7 }), 0, y, 0);
    band.rotation.x = Math.PI / 2;
  }
  mesh(root, new T.ConeGeometry(3, 1.6, 56), mat(0x4a3018, 0.8), 0, tankY + 4.4, 0);
  const spout = mesh(root, new T.CylinderGeometry(0.22, 0.3, 3, 16), mat(IRON, 0.5, { metalness: 0.7 }), 1.8, tankY - 0.6, 0);
  spout.rotation.z = 0.5;
  for (let i = 0; i < 7; i++)
    mesh(root, new T.BoxGeometry(0.7, 0.12, 0.12), timber, -2.1, 1 + i * 1.1, 0);
  return [];
}

/** Saloon front: porch, balcony rail, glowing windows and a sign board. */
function buildSaloon(root: T.Group): T.Group[] {
  const { w, h, d } = WEST_SALOON;
  const plank = mat(0x8a5f36, 0.8);
  const dark = mat(TIMBER_DARK, 0.85);
  mesh(root, new T.BoxGeometry(w, h, d), plank, 0, h / 2, 0);
  mesh(root, new T.BoxGeometry(w + 1, 0.8, d + 1.6), dark, 0, h + 0.4, 0);
  mesh(root, new T.BoxGeometry(w + 0.6, 1.6, 0.4), dark, 0, h - 0.4, d / 2 + 0.1);
  const sign = mesh(root, new T.BoxGeometry(7, 1.1, 0.25), mat(0xf2e3c2, 0.7), 0, h - 0.4, d / 2 + 0.3);
  sign.rotation.y = 0;
  for (let i = 0; i < 6; i++)
    mesh(root, new T.BoxGeometry(0.5, 0.7, 0.3), mat(0x3a2412, 0.8), -2.5 + i, h - 0.4, d / 2 + 0.35);
  // Plank siding grooves across the front.
  for (let i = 0; i < 20; i++)
    mesh(root, new T.BoxGeometry(0.18, h - 1, 0.12), dark, -w / 2 + 0.6 + i * ((w - 1.2) / 19), h / 2, d / 2 + 0.04);
  // Porch posts and balcony rail with turned balusters.
  for (const px of [-w / 2 + 1, -w / 4, 0, w / 4, w / 2 - 1]) {
    mesh(root, new T.CylinderGeometry(0.22, 0.26, 3.4, 24), dark, px, 1.7, d / 2 + 2);
    mesh(root, new T.CylinderGeometry(0.18, 0.22, 2.4, 20), dark, px, 4.6, d / 2 + 2);
    mesh(root, new T.SphereGeometry(0.3, 20, 14), dark, px, 5.9, d / 2 + 2);
  }
  for (let i = 0; i < 18; i++) {
    const bx = -w / 2 + 1 + ((i + 0.5) / 18) * (w - 2);
    mesh(root, new T.CylinderGeometry(0.09, 0.12, 1.1, 16), dark, bx, 4.15, d / 2 + 2);
    mesh(root, new T.SphereGeometry(0.12, 14, 10), dark, bx, 4.78, d / 2 + 2);
  }
  mesh(root, new T.BoxGeometry(w - 1, 0.7, 0.3), dark, 0, 3.7, d / 2 + 2);
  mesh(root, new T.BoxGeometry(w - 1, 0.25, 2.6), plank, 0, 3.45, d / 2 + 1);
  mesh(root, new T.BoxGeometry(w - 1, 0.25, 2.6), dark, 0, 0.15, d / 2 + 1);
  // Water barrels and a hitching rail by the porch.
  for (const bx of [-w / 2 - 1.5, w / 2 + 1.5]) {
    mesh(root, new T.CylinderGeometry(0.7, 0.6, 1.6, 36), plank, bx, 0.8, d / 2 + 1);
    for (const hy of [0.35, 1.25]) {
      const hoop = mesh(root, new T.TorusGeometry(0.68, 0.05, 8, 40), dark, bx, hy, d / 2 + 1);
      hoop.rotation.x = Math.PI / 2;
    }
  }
  for (const side of [-1, 1])
    mesh(root, new T.CylinderGeometry(0.12, 0.14, 1.2, 16), dark, side * (w / 2 + 3.2), 0.6, d / 2 + 1);
  const rail = mesh(root, new T.CylinderGeometry(0.1, 0.1, w + 6.4, 14), dark, 0, 1.2, d / 2 + 1);
  rail.rotation.z = Math.PI / 2;
  mesh(root, new T.CylinderGeometry(0.5, 0.6, 2.5, 24), mat(0x6b5a48, 0.85), w / 4, h + 1.2, -1);
  const glow = mat(0xffc861, 0.3, { emissive: 0x7a4d00, emissiveIntensity: 1.1 });
  for (const px of [-w / 2 + 2.5, w / 2 - 2.5]) {
    mesh(root, new T.BoxGeometry(2.2, 2.6, 0.2), glow, px, 5.6, d / 2 + 0.05);
    mesh(root, new T.BoxGeometry(2.2, 2.2, 0.2), glow, px, 1.6, d / 2 + 0.05);
    mesh(root, new T.BoxGeometry(0.25, 2.6, 0.25), dark, px, 5.6, d / 2 + 0.1);
  }
  for (const side of [-1, 1]) {
    const door = mesh(root, new T.BoxGeometry(0.9, 2, 0.15), dark, side * 0.5, 1.2, d / 2 + 0.15);
    door.rotation.y = side * 0.35;
  }
  return [];
}

/** Ore cart: riveted tub on a rail bogie, heaped with gold. */
function buildGoldCart(root: T.Group): T.Group[] {
  const { w, h, d } = WEST_CART;
  const tub = mat(0x5a5f65, 0.5, { metalness: 0.6 });
  mesh(root, new T.BoxGeometry(w, h * 0.5, d), tub, 0, h * 0.75, 0);
  mesh(root, new T.BoxGeometry(w * 0.8, h * 0.4, d * 0.9), mat(IRON, 0.5, { metalness: 0.7 }), 0, h * 0.35, 0);
  for (const side of [-1, 1]) {
    mesh(root, new T.BoxGeometry(0.12, h * 0.5, d), tub, side * (w / 2 + 0.02), h * 0.75, 0);
    for (const zz of [-d / 2 + 0.5, 0, d / 2 - 0.5])
      mesh(root, new T.BoxGeometry(0.16, h * 0.55, 0.18), mat(IRON, 0.5, { metalness: 0.7 }), side * (w / 2 + 0.04), h * 0.75, zz);
  }
  const r = rand(821);
  for (let i = 0; i < 12; i++) {
    const nugget = mesh(root, new T.IcosahedronGeometry(0.28 + r() * 0.3, 1),
      mat(GOLD, 0.35, { metalness: 0.8 }), (r() - 0.5) * (w - 0.8), h + r() * 0.4, (r() - 0.5) * (d - 0.8));
    nugget.rotation.set(r() * 3, r() * 3, r() * 3);
  }
  // Tub rivets: two rows of dome heads per side.
  for (const side of [-1, 1])
    for (let i = 0; i < 12; i++)
      mesh(root, new T.SphereGeometry(0.09, 14, 10), mat(IRON, 0.4, { metalness: 0.8 }),
        side * (w / 2 + 0.1), 0.9 + (i % 2) * 0.5, -d / 2 + 0.4 + Math.floor(i / 2) * ((d - 0.8) / 5));
  const wheelMat = mat(IRON, 0.45, { metalness: 0.75 });
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    const wx = sx * (w / 2 - 0.1), wz = sz * (d / 2 - 0.7);
    const wheel = mesh(root, new T.CylinderGeometry(0.42, 0.42, 0.2, 48), wheelMat, wx, 0.42, wz);
    wheel.rotation.z = Math.PI / 2;
    const hub = mesh(root, new T.CylinderGeometry(0.12, 0.12, 0.26, 20), wheelMat, wx, 0.42, wz);
    hub.rotation.z = Math.PI / 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spoke = mesh(root, new T.CylinderGeometry(0.045, 0.045, 0.72, 8), wheelMat,
        wx, 0.42 + Math.sin(a) * 0.18, wz + Math.cos(a) * 0.18);
      spoke.rotation.x = a;
    }
  }
  for (const side of [-1, 1])
    mesh(root, new T.BoxGeometry(0.14, 0.14, 8), wheelMat, side * (w / 2 - 0.1), 0.1, 0);
  for (let i = 0; i < 9; i++)
    mesh(root, new T.BoxGeometry(w - 0.6, 0.1, 0.4), mat(TIMBER_DARK, 0.9), 0, 0.06, -3.6 + i * 0.9);
  // Brake stand with a spoked hand wheel.
  mesh(root, new T.CylinderGeometry(0.07, 0.07, 1.2, 12), wheelMat, w / 2 - 0.3, 1.4, -d / 2 - 0.2);
  const brake = mesh(root, new T.TorusGeometry(0.35, 0.06, 10, 32), wheelMat, w / 2 - 0.3, 2.05, -d / 2 - 0.2);
  brake.rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const spoke = mesh(root, new T.CylinderGeometry(0.035, 0.035, 0.62, 8), wheelMat, w / 2 - 0.3, 2.05, -d / 2 - 0.2);
    spoke.rotation.z = a;
  }
  return [];
}

/** Windmill pump: lattice tower with a spinning fan and tail vane. */
function buildWindmill(root: T.Group): T.Group[] {
  const { h } = WEST_WINDMILL;
  const steel = mat(0x9aa0a8, 0.45, { metalness: 0.7 });
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    const leg = mesh(root, new T.CylinderGeometry(0.14, 0.2, h - 3, 24), steel, sx * 1.2, (h - 3) / 2, sz * 1.2);
    leg.rotation.z = -sx * 0.08;
    leg.rotation.x = sz * 0.08;
    mesh(root, new T.CylinderGeometry(0.3, 0.4, 0.5, 24), steel, sx * 1.6, 0.25, sz * 1.6);
  }
  for (const y of [2.5, 5, 7.5, 10]) {
    for (const rot of [0, Math.PI / 2]) {
      const bar = mesh(root, new T.CylinderGeometry(0.07, 0.07, 2.2, 16), steel, 0, y, 0);
      bar.rotation.z = Math.PI / 2;
      bar.rotation.y = rot;
    }
  }
  mesh(root, new T.BoxGeometry(1.4, 1, 1.4), steel, 0, h - 2.5, 0);
  mesh(root, new T.CylinderGeometry(0.5, 0.6, 1.2, 32), steel, 0, h - 2.2, 0);
  // Stock tank and pump rod at the base.
  mesh(root, new T.CylinderGeometry(1.6, 1.6, 1.4, 48), mat(0x7a4a2a, 0.7), 2.8, 0.7, 1.5);
  for (const y of [0.4, 1.0]) {
    const band = mesh(root, new T.TorusGeometry(1.62, 0.07, 8, 56), steel, 2.8, y, 1.5);
    band.rotation.x = Math.PI / 2;
  }
  mesh(root, new T.CylinderGeometry(0.09, 0.09, h - 3, 16), steel, 0.4, (h - 3) / 2, 0.4);
  const pivot = new T.Group();
  pivot.position.set(0, h - 2, 0.9);
  root.add(pivot);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const blade = mesh(pivot, new T.BoxGeometry(0.5, 1.7, 0.08), mat(0xc7ccd4, 0.4, { metalness: 0.6 }),
      Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0);
    blade.rotation.z = a + 0.5;
  }
  mesh(pivot, new T.TorusGeometry(2, 0.09, 16, 72), steel, 0, 0, 0);
  mesh(pivot, new T.TorusGeometry(1.1, 0.07, 12, 56), steel, 0, 0, 0);
  mesh(pivot, new T.SphereGeometry(0.3, 32, 24), steel, 0, 0, 0.1);
  mesh(root, new T.BoxGeometry(0.1, 1.2, 1.6), steel, 0, h - 2, -1.2);
  const vane = mesh(root, new T.TorusGeometry(0.7, 0.06, 8, 40), steel, 0, h - 2, -2.1);
  vane.rotation.y = Math.PI / 2;
  return [pivot];
}

export function buildWestDecor(root: T.Group, kind: WestKind): T.Group[] {
  if (kind === "canyon-arch") return buildCanyonArch(root);
  if (kind === "mine-shaft") return buildMineShaft(root);
  if (kind === "water-tower") return buildWaterTower(root);
  if (kind === "saloon-facade") return buildSaloon(root);
  if (kind === "gold-cart") return buildGoldCart(root);
  return buildWindmill(root);
}

/** Windmill fans spin; every other kind stands still against the desert wind. */
export function poseWestDecor(kind: WestKind, pivots: T.Group[], time: number) {
  if (kind === "windmill-pump" && pivots[0]) pivots[0].rotation.z = time * 1.4;
}

/** Drive-wheel radius for train wheel-spin sync in the dungeon view. */
export const TRAIN_WHEEL_R = 0.9;

/**
 * Iron-horse consist along local X: the locomotive leads toward +X (the
 * direction of travel at yaw 0) with the tender and two ore cars trailing.
 * Returns the drive-wheel pivots for spin sync while running.
 */
export function buildTrain(root: T.Group): T.Group[] {
  const wheels: T.Group[] = [];
  const spin = (x: number, z: number, r: number, mat_: T.Material) => {
    const pivot = new T.Group();
    pivot.position.set(x, r, z);
    root.add(pivot);
    // Torus default plane is XY: axle along Z, rolling along X. No rotation.
    const tire = new T.Mesh(new T.TorusGeometry(r, r * 0.18, 14, 40), mat_);
    tire.castShadow = true;
    pivot.add(tire);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spoke = new T.Mesh(new T.CylinderGeometry(r * 0.09, r * 0.09, r * 1.7, 8), mat_);
      spoke.castShadow = true;
      spoke.rotation.z = a;
      pivot.add(spoke);
    }
    wheels.push(pivot);
  };
  const boilerMat = mat(0x1d2126, 0.45, { metalness: 0.6 });
  const cabMat = mat(0x7a1f1f, 0.6);
  const brass = mat(0xc9973f, 0.3, { metalness: 0.85 });
  const steel = mat(0x8a8f96, 0.4, { metalness: 0.8 });
  // Centered on the 34-long collider: nose cowcatcher at +16, tail car at -15.
  const ex = 9.3;
  // Frame and cowcatcher.
  mesh(root, new T.BoxGeometry(11, 0.7, 3.2), mat(0x4a3018, 0.8), ex, 1, 0);
  for (let i = 0; i < 7; i++) {
    const bar = mesh(root, new T.BoxGeometry(0.18, 0.18, 2.6), steel, ex + 6.2, 0.7, -1.3 + i * 0.43);
    bar.rotation.z = 0.6;
  }
  // Boiler with brass bands, domes and balloon stack.
  const boiler = mesh(root, new T.CylinderGeometry(1.5, 1.5, 8, 48), boilerMat, ex, 2.6, 0);
  boiler.rotation.z = Math.PI / 2;
  for (const dx of [-2.5, 0, 2.5]) {
    const band = mesh(root, new T.TorusGeometry(1.52, 0.09, 10, 56), brass, ex + dx, 2.6, 0);
    band.rotation.y = Math.PI / 2;
  }
  mesh(root, new T.SphereGeometry(1.5, 40, 24), boilerMat, ex + 4, 2.6, 0);
  const lamp = mesh(root, new T.SphereGeometry(0.5, 24, 18),
    mat(0xffe9a8, 0.25, { emissive: 0xa86a00, emissiveIntensity: 2 }), ex + 5.2, 2.9, 0);
  lamp.name = "train-headlamp";
  mesh(root, new T.CylinderGeometry(0.45, 0.6, 1.6, 28), boilerMat, ex + 2.5, 4.6, 0);
  mesh(root, new T.CylinderGeometry(1, 0.55, 1, 36), boilerMat, ex + 2.5, 5.7, 0);
  for (const dx of [0.2, 1.4])
    mesh(root, new T.SphereGeometry(0.55, 28, 20), brass, ex - dx, 4.2, 0);
  // Cab with glowing windows.
  mesh(root, new T.BoxGeometry(3.4, 3, 3.2), cabMat, ex - 5.2, 2.9, 0);
  mesh(root, new T.BoxGeometry(3.8, 0.4, 3.6), mat(0x2b2f34, 0.6), ex - 5.2, 4.6, 0);
  const glow = mat(0xffc861, 0.3, { emissive: 0x7a4d00, emissiveIntensity: 1.4 });
  for (const side of [-1, 1])
    mesh(root, new T.BoxGeometry(1.4, 1, 0.15), glow, ex - 5.2, 3.4, side * 1.65);
  for (const dx of [-3.4, -1.2, 1.2]) for (const side of [-1, 1]) spin(ex - dx, side * 1.55, TRAIN_WHEEL_R, steel);
  // Tender and two ore cars trail behind.
  const tenderX = ex - 9.5;
  mesh(root, new T.BoxGeometry(4.5, 0.6, 3), mat(0x4a3018, 0.8), tenderX, 1, 0);
  mesh(root, new T.BoxGeometry(4.2, 2, 2.8), cabMat, tenderX, 2.3, 0);
  mesh(root, new T.BoxGeometry(3.6, 0.5, 2.2), mat(0x14161a, 0.9), tenderX, 3.4, 0);
  for (const dx of [-1.4, 1.4]) for (const side of [-1, 1]) spin(tenderX + dx, side * 1.45, 0.6, steel);
  for (let c = 0; c < 2; c++) {
    const cx = tenderX - 5.5 - c * 7;
    const frame = mesh(root, new T.BoxGeometry(6, 0.6, 3), mat(0x4a3018, 0.8), cx, 1, 0);
    if (c === 1) frame.name = "train-tail";
    mesh(root, new T.BoxGeometry(5.6, 1.8, 2.8), mat(0x5a5f65, 0.5, { metalness: 0.6 }), cx, 2.2, 0);
    const r = rand(830 + c);
    for (let i = 0; i < 7; i++)
      mesh(root, new T.IcosahedronGeometry(0.4 + r() * 0.35, 1),
        mat(GOLD, 0.35, { metalness: 0.8 }), cx + (r() - 0.5) * 4.4, 3.2 + r() * 0.3, (r() - 0.5) * 1.8);
    for (const dx of [-2, 2]) for (const side of [-1, 1]) spin(cx + dx, side * 1.45, 0.6, steel);
  }
  return wheels;
}

export function buildWestHazard(root: T.Group, kind: WestHazardKind): T.Group[] {
  if (kind === "train") return buildTrain(root);
  return [];
}
