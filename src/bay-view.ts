import * as T from "three";
import type { BayHazardKind, BayKind } from "./custom-level";
import {
  BAY_CHEST,
  BAY_CRANE,
  BAY_HULL,
  BAY_MAST,
  BAY_PALM,
  BAY_SKULL,
  CANNON,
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

const WOOD = 0x6b4a26;
const WOOD_DARK = 0x4a3018;
const IRON = 0x2b2f34;
const GOLD = 0xd8a833;
const FROND = 0x2e7a3a;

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

/** Swaying palm: ringed trunk, eight drooping fronds and coconuts. */
function buildPalm(root: T.Group): T.Group[] {
  const { h } = BAY_PALM;
  const trunkMat = mat(0x7a5a36, 0.9);
  const segs = 7;
  let px = 0;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs;
    const y0 = t0 * (h - 2), y1 = t1 * (h - 2);
    const x1 = px + 0.35;
    const seg = mesh(root, new T.CylinderGeometry(0.5 - t1 * 0.15, 0.55 - t0 * 0.15, y1 - y0 + 0.2, 32),
      trunkMat, (px + x1) / 2, (y0 + y1) / 2, 0);
    seg.rotation.z = -0.22;
    const ring = mesh(root, new T.TorusGeometry(0.52 - t0 * 0.15, 0.09, 10, 40), mat(0x5a4128, 0.9), px, y0 + 0.1, 0);
    ring.rotation.x = Math.PI / 2;
    px = x1;
  }
  const topX = px, topY = h - 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const frond = new T.Group();
    frond.position.set(topX, topY, 0);
    frond.rotation.y = a;
    root.add(frond);
    for (let s = 0; s < 3; s++) {
      const leaf = mesh(frond, new T.CylinderGeometry(0.06, 0.5 - s * 0.12, 2.2, 12),
        mat(s % 2 ? FROND : 0x3a9448, 0.85), 1.1 + s * 1.9, -0.3 - s * 0.75, 0);
      leaf.rotation.z = -Math.PI / 2 - 0.25 - s * 0.22;
      leaf.scale.z = 0.35;
    }
  }
  const r = rand(901);
  for (let i = 0; i < 5; i++)
    mesh(root, new T.SphereGeometry(0.42, 28, 20), mat(0x5a3d1e, 0.8),
      topX + (r() - 0.5) * 1.6, topY - 0.7 - r() * 0.5, (r() - 0.5) * 1.6);
  return [];
}

/** Ship's mast: raked spar, yard, furled sail, rigging and crow's nest. */
function buildMast(root: T.Group): T.Group[] {
  const { h } = BAY_MAST;
  const spar = mat(WOOD, 0.8);
  mesh(root, new T.CylinderGeometry(1.4, 1.8, 1, 40), mat(WOOD_DARK, 0.85), 0, 0.5, 0);
  const mast = mesh(root, new T.CylinderGeometry(0.35, 0.55, h, 48), spar, 0, h / 2, 0);
  mast.rotation.z = 0.03;
  for (const y of [h * 0.3, h * 0.55, h * 0.8]) {
    const band = mesh(root, new T.TorusGeometry(0.5, 0.08, 8, 40), mat(IRON, 0.5, { metalness: 0.7 }), 0, y, 0);
    band.rotation.x = Math.PI / 2;
  }
  const yard = mesh(root, new T.CylinderGeometry(0.22, 0.22, 11, 28), spar, 0, h * 0.78, 0);
  yard.rotation.z = Math.PI / 2;
  const sail = mesh(root, new T.CylinderGeometry(0.7, 0.7, 9.5, 32), mat(0xe8dcc2, 0.85), 0, h * 0.78 - 0.9, 0);
  sail.rotation.z = Math.PI / 2;
  for (let i = 0; i < 6; i++)
    mesh(root, new T.TorusGeometry(0.72, 0.05, 8, 32), mat(WOOD_DARK, 0.85), -3.9 + i * 1.56, h * 0.78 - 0.9, 0).rotation.y = Math.PI / 2;
  // Rigging: forestay, backstay and shrouds.
  const rope = mat(0x3a2c1c, 0.9);
  for (const [x2, z2] of [[5.5, 0], [-5.5, 0], [0, 5.5], [0, -5.5]] as const) {
    const top = new T.Vector3(0, h * 0.95, 0);
    const foot = new T.Vector3(x2, 0, z2);
    const len = top.distanceTo(foot);
    const stay = mesh(root, new T.CylinderGeometry(0.06, 0.06, len, 8), rope,
      (top.x + foot.x) / 2, (top.y + foot.y) / 2, (top.z + foot.z) / 2);
    stay.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      foot.clone().sub(top).normalize(),
    );
  }
  mesh(root, new T.CylinderGeometry(1.1, 0.9, 1.2, 40), spar, 0, h * 0.55, 0);
  const nestRim = mesh(root, new T.TorusGeometry(1.1, 0.12, 10, 48), mat(WOOD_DARK, 0.85), 0, h * 0.55 + 0.6, 0);
  nestRim.rotation.x = Math.PI / 2;
  // Skull flag snapping from the truck.
  mesh(root, new T.BoxGeometry(0.08, 1.6, 2.4), mat(0x0a0a0c, 0.8), 0.1, h - 0.6, 1.4);
  mesh(root, new T.SphereGeometry(0.4, 24, 18), mat(0xf2ede0, 0.6), 0.15, h - 0.4, 1.4);
  for (const dz of [-0.35, 0.35]) {
    const bone = mesh(root, new T.CylinderGeometry(0.07, 0.07, 0.9, 10), mat(0xf2ede0, 0.6), 0.15, h - 1.0, 1.4 + dz);
    bone.rotation.x = Math.PI / 2;
    bone.rotation.z = dz > 0 ? 0.6 : -0.6;
  }
  return [];
}

/** Spilling treasure chest: iron-banded oak, mounded gold and coins. */
function buildChest(root: T.Group): T.Group[] {
  const { w, h, d } = BAY_CHEST;
  const oak = mat(0x5a3d1e, 0.75);
  mesh(root, new T.BoxGeometry(w, h * 0.6, d), oak, 0, (h * 0.6) / 2, 0);
  const lid = mesh(root, new T.CylinderGeometry(d / 2, d / 2, w, 40, 1, false, 0, Math.PI), oak, 0, h * 0.6, 0);
  lid.rotation.z = Math.PI / 2;
  lid.rotation.y = Math.PI / 2;
  for (const x of [-w / 2 + 0.4, 0, w / 2 - 0.4]) {
    mesh(root, new T.BoxGeometry(0.25, h * 0.62, d + 0.06), mat(IRON, 0.45, { metalness: 0.75 }), x, (h * 0.6) / 2, 0);
    const hoop = mesh(root, new T.TorusGeometry(d / 2 + 0.02, 0.09, 8, 40), mat(IRON, 0.45, { metalness: 0.75 }), x, h * 0.6, 0);
    hoop.rotation.y = Math.PI / 2;
  }
  mesh(root, new T.BoxGeometry(0.5, 0.6, 0.2), mat(GOLD, 0.3, { metalness: 0.85 }), 0, h * 0.45, d / 2 + 0.05);
  const r = rand(911);
  for (let i = 0; i < 14; i++) {
    const piece = mesh(root, new T.IcosahedronGeometry(0.22 + r() * 0.25, 1),
      mat(GOLD, 0.3, { metalness: 0.85 }), (r() - 0.5) * (w + 2.5), 0.2 + r() * 0.4, d / 2 + r() * 2);
    piece.rotation.set(r() * 3, r() * 3, r() * 3);
  }
  for (let i = 0; i < 10; i++)
    mesh(root, new T.CylinderGeometry(0.16, 0.16, 0.05, 24), mat(GOLD, 0.25, { metalness: 0.9 }),
      (r() - 0.5) * (w + 3), 0.08, (r() - 0.5) * (d + 4));
  return [];
}

/** Beached hull: ribbed hull section with deck, rails and portholes. */
function buildHull(root: T.Group): T.Group[] {
  const { w, h, d } = BAY_HULL;
  const oak = mat(0x4a3018, 0.85);
  mesh(root, new T.BoxGeometry(w, h * 0.55, d), oak, 0, (h * 0.55) / 2, 0);
  // Bow taper: stacked shrinking boxes toward +X.
  for (let i = 0; i < 4; i++)
    mesh(root, new T.BoxGeometry(2.2, h * 0.5 - i * 0.5, d - i * 2), oak, w / 2 + 1 + i * 2, (h * 0.5 - i * 0.5) / 2 + 0.2, 0);
  // Hull ribs up both flanks.
  for (const side of [-1, 1])
    for (let i = 0; i < 12; i++) {
      const rib = mesh(root, new T.BoxGeometry(0.5, h * 0.6, 0.3), mat(WOOD, 0.85),
        -w / 2 + 1 + i * ((w - 2) / 11), h * 0.32, side * (d / 2 + 0.1));
      rib.rotation.x = side * 0.12;
    }
  // Deck planks and rail posts.
  for (let i = 0; i < 9; i++)
    mesh(root, new T.BoxGeometry(w - 1, 0.25, 0.9), mat(WOOD, 0.85), 0, h * 0.55 + 0.1, -d / 2 + 0.8 + i * ((d - 1.6) / 8));
  for (const side of [-1, 1])
    for (let i = 0; i < 10; i++)
      mesh(root, new T.CylinderGeometry(0.12, 0.14, 1.4, 14), oak,
        -w / 2 + 1 + i * ((w - 2) / 9), h * 0.55 + 0.9, side * (d / 2 - 0.4));
  for (const side of [-1, 1]) {
    const rail = mesh(root, new T.CylinderGeometry(0.1, 0.1, w - 1, 12), oak, 0, h * 0.55 + 1.6, side * (d / 2 - 0.4));
    rail.rotation.z = Math.PI / 2;
  }
  // Portholes: brass rings with dark glass.
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const ring = mesh(root, new T.TorusGeometry(0.45, 0.1, 10, 32), mat(GOLD, 0.35, { metalness: 0.8 }),
        -w / 2 + 2.5 + i * ((w - 5) / 5), h * 0.35, side * (d / 2 + 0.15));
      ring.rotation.y = Math.PI / 2;
      mesh(root, new T.CircleGeometry(0.42, 28), mat(0x0a1420, 0.2, { metalness: 0.4 }),
        -w / 2 + 2.5 + i * ((w - 5) / 5), h * 0.35, side * (d / 2 + 0.16));
    }
  // Stern lanterns.
  for (const side of [-1, 1])
    mesh(root, new T.SphereGeometry(0.4, 24, 18),
      mat(0xffc861, 0.3, { emissive: 0xa86a00, emissiveIntensity: 1.5 }), -w / 2 - 0.3, h * 0.6, side * 2);
  return [];
}

/** Dock crane: timber gantry with jib, rope and a hanging crate. */
function buildCrane(root: T.Group): T.Group[] {
  const { h } = BAY_CRANE;
  const oak = mat(WOOD, 0.85);
  mesh(root, new T.CylinderGeometry(2.6, 3, 0.8, 56), mat(WOOD_DARK, 0.85), 0, 0.4, 0);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    mesh(root, new T.CylinderGeometry(0.3, 0.4, h - 4, 48), oak, sx * 1.4, (h - 4) / 2, sz * 1.4);
    mesh(root, new T.CylinderGeometry(0.45, 0.55, 0.6, 40), mat(WOOD_DARK, 0.85), sx * 1.4, 1.0, sz * 1.4);
  }
  for (const y of [3, 6, 9]) {
    for (const rot of [0, Math.PI / 2]) {
      const bar = mesh(root, new T.CylinderGeometry(0.12, 0.12, 2.8, 24), oak, 0, y, 0);
      bar.rotation.z = Math.PI / 2;
      bar.rotation.y = rot;
    }
  }
  mesh(root, new T.BoxGeometry(4, 1, 4), oak, 0, h - 3.5, 0);
  const jib = mesh(root, new T.CylinderGeometry(0.25, 0.35, 9, 40), oak, 3.5, h - 1.5, 0);
  jib.rotation.z = Math.PI / 2 - 0.18;
  mesh(root, new T.CylinderGeometry(0.3, 0.4, 3, 32), oak, -1.5, h - 2.2, 0);
  const drum = mesh(root, new T.CylinderGeometry(0.6, 0.6, 1.4, 56), mat(WOOD_DARK, 0.85), 0, h - 2.6, 0);
  drum.rotation.x = Math.PI / 2;
  for (const dz of [-0.7, 0.7]) {
    const flange = mesh(root, new T.TorusGeometry(0.65, 0.08, 12, 56), mat(IRON, 0.5, { metalness: 0.7 }), 0, h - 2.6, dz);
    flange.rotation.x = 0;
  }
  for (const px of [2.5, 7.0]) {
    const pulley = mesh(root, new T.TorusGeometry(0.4, 0.1, 12, 48), mat(IRON, 0.45, { metalness: 0.75 }), px, h - 1.1 - (px - 2.5) * 0.06, 0);
    pulley.rotation.y = Math.PI / 2;
  }
  mesh(root, new T.CylinderGeometry(0.06, 0.06, 6, 16), mat(0x3a2c1c, 0.9), 7.2, h - 4.5, 0);
  mesh(root, new T.BoxGeometry(1.8, 1.8, 1.8), oak, 7.2, h - 8.4, 0);
  for (let i = 0; i < 4; i++)
    mesh(root, new T.BoxGeometry(1.9, 0.18, 1.9), mat(IRON, 0.5, { metalness: 0.7 }), 7.2, h - 9.1 + i * 0.5, 0);
  for (let i = 0; i < 6; i++) {
    const link = mesh(root, new T.TorusGeometry(0.14, 0.045, 8, 24), mat(IRON, 0.45, { metalness: 0.75 }), 7.2, h - 7.6 + i * 0.22, 0);
    link.rotation.y = (i % 2) * Math.PI / 2;
  }
  const hook = mesh(root, new T.TorusGeometry(0.35, 0.09, 12, 40), mat(IRON, 0.45, { metalness: 0.75 }), 7.2, h - 7.9, 0);
  hook.rotation.z = 0.6;
  return [];
}

/** Skull rock: sea stack with a carved skull face watching the course. */
function buildSkullRock(root: T.Group): T.Group[] {
  const { w, h, d } = BAY_SKULL;
  const r = rand(921);
  const rockGeo = new T.SphereGeometry(1, 56, 40);
  const pos = rockGeo.attributes.position as T.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const n = 0.85 + r() * 0.3;
    pos.setXYZ(i, pos.getX(i) * w * 0.5 * n, pos.getY(i) * h * 0.5 * n, pos.getZ(i) * d * 0.5 * n);
  }
  rockGeo.computeVertexNormals();
  mesh(root, rockGeo, mat(0x6a6f75, 0.9), 0, h * 0.42, 0);
  const dark = mat(0x14161a, 0.9);
  for (const side of [-1, 1])
    mesh(root, new T.SphereGeometry(1.1, 32, 24), dark, side * w * 0.2, h * 0.55, d * 0.42);
  mesh(root, new T.ConeGeometry(0.5, 1.2, 24), dark, 0, h * 0.38, d * 0.46);
  for (let i = 0; i < 6; i++)
    mesh(root, new T.BoxGeometry(0.4, 0.7, 0.3), mat(0xe8e2d2, 0.7), -1.25 + i * 0.5, h * 0.18, d * 0.44);
  // Barnacle clusters and gull perches.
  for (let i = 0; i < 12; i++)
    mesh(root, new T.ConeGeometry(0.25 + r() * 0.2, 0.5, 16), mat(0xd8d2c2, 0.85),
      (r() - 0.5) * w * 0.8, h * 0.1 + r() * h * 0.25, d * 0.4 + r() * 0.3);
  return [];
}

export function buildBayDecor(root: T.Group, kind: BayKind): T.Group[] {
  if (kind === "palm-tree") return buildPalm(root);
  if (kind === "pirate-mast") return buildMast(root);
  if (kind === "treasure-chest") return buildChest(root);
  if (kind === "ship-hull") return buildHull(root);
  if (kind === "dock-crane") return buildCrane(root);
  return buildSkullRock(root);
}

/** Bay decor stands against the sea wind; hazard motion lives in poseBayHazard. */
export function poseBayDecor(_kind: BayKind, _pivots: T.Group[], _time: number) {
  // Static: palms, masts, chests, hulls, cranes and skulls hold their pose.
}

/**
 * Deck cannon aimed down local +Z with a live ball mesh. Returns the ball
 * pivot; the dungeon view positions it from the physics body while a shot
 * is in flight and hides it otherwise.
 */
export function buildCannon(root: T.Group): T.Group[] {
  const oak = mat(WOOD, 0.85);
  const iron = mat(IRON, 0.4, { metalness: 0.8 });
  // Carriage cheeks and axle.
  for (const side of [-1, 1])
    mesh(root, new T.BoxGeometry(0.4, 1.1, 3.4), oak, side * 0.9, 0.9, 0);
  const axle = mesh(root, new T.CylinderGeometry(0.16, 0.16, 2.6, 20), oak, 0, 0.75, 0.3);
  axle.rotation.x = Math.PI / 2;
  // Spoked carriage wheels.
  for (const side of [-1, 1]) {
    const wheel = mesh(root, new T.TorusGeometry(0.75, 0.14, 14, 44), oak, side * 1.25, 0.75, 0.3);
    wheel.rotation.y = Math.PI / 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spoke = mesh(root, new T.CylinderGeometry(0.06, 0.06, 1.3, 8), oak,
        side * 1.25, 0.75 + Math.sin(a) * 0.3, 0.3 + Math.cos(a) * 0.3);
      spoke.rotation.x = a;
    }
    mesh(root, new T.SphereGeometry(0.2, 20, 14), iron, side * 1.25, 0.75, 0.3);
  }
  // Barrel: tapered high-segment tube with muzzle rings and cascabel.
  const barrel = mesh(root, new T.CylinderGeometry(0.42, 0.55, 3.6, 56), iron, 0, 1.7, 0.4);
  barrel.rotation.x = Math.PI / 2;
  for (const [z, rr] of [[2.0, 0.5], [0.6, 0.55], [-0.9, 0.62]] as const) {
    const ring = mesh(root, new T.TorusGeometry(rr, 0.09, 12, 56), iron, 0, 1.7, z);
    ring.rotation.x = 0;
  }
  mesh(root, new T.SphereGeometry(0.3, 28, 20), iron, 0, 1.7, -1.6);
  mesh(root, new T.CylinderGeometry(0.05, 0.05, 0.5, 12), mat(GOLD, 0.4, { metalness: 0.7 }), 0, 2.3, -0.6);
  // Ready-stack pyramid beside the carriage.
  const r = rand(931);
  for (let layer = 0; layer < 3; layer++)
    for (let i = 0; i < 3 - layer; i++)
      mesh(root, new T.SphereGeometry(CANNON.ballRadius * 0.9, 28, 20), iron,
        2.2 + (i - (2 - layer) / 2) * 1.7, CANNON.ballRadius + layer * 1.5, -1 + r() * 0.1);
  // Live ball, hidden until a shot is in flight.
  const ball = new T.Group();
  const shot = new T.Mesh(new T.SphereGeometry(CANNON.ballRadius, 36, 28), iron);
  shot.castShadow = true;
  ball.add(shot);
  ball.visible = false;
  root.add(ball);
  return [ball];
}

/** Kraken tentacle: foam collar and a tapering sucker-lined arm. */
export function buildKraken(root: T.Group): T.Group[] {
  mesh(root, new T.CylinderGeometry(4.5, 5, 1, 56), mat(0x1a4a6a, 0.6), 0, 0.2, 0);
  const foam = mesh(root, new T.TorusGeometry(4.2, 0.7, 18, 72), mat(0xe8f2f5, 0.7), 0, 0.7, 0);
  foam.rotation.x = Math.PI / 2;
  const r = rand(941);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    mesh(root, new T.SphereGeometry(0.5 + r() * 0.4, 20, 14), mat(0xe8f2f5, 0.7),
      Math.cos(a) * 4.2, 0.6 + r() * 0.4, Math.sin(a) * 4.2);
  }
  const pivot = new T.Group();
  pivot.position.set(0, 0.8, 0);
  root.add(pivot);
  const skin = mat(0x7a2a4a, 0.55);
  const pale = mat(0xd8a0b0, 0.6);
  // Each child starts at its parent's upper joint, with overlapping rounded skin.
  const joints=[pivot];
  const cupGeo=new T.TorusGeometry(0.22,0.092,10,24);
  for(let i=0;i<16;i++){
    const t=i/16, radius=1.48*(1-t)+0.18, joint=joints[i];
    mesh(joint,new T.CylinderGeometry(radius-0.09,radius,0.71,32),skin,0,0.32,0);
    mesh(joint,new T.SphereGeometry(radius,32,14),skin,0,0,0);
    for(const side of [-1,1]){
      const cup=mesh(joint,cupGeo,pale,side*radius*0.36,0.28,radius*0.9);
      cup.scale.setScalar(1-t*0.68);
      cup.rotation.y=side*0.33;
    }
    if(i<15){
      const child=new T.Group();
      child.position.y=0.64;
      joint.add(child);
      joints.push(child);
    }
  }
  return joints;
}

export function buildBayHazard(root: T.Group, kind: BayHazardKind): T.Group[] {
  if (kind === "cannon") return buildCannon(root);
  return buildKraken(root);
}

/**
 * Kraken slam cycle: raised and swaying while open, crashing down as the
 * trap shuts. Cannon balls are positioned from physics, not from openness.
 */
export function poseBayHazard(kind: BayHazardKind, pivots: T.Group[], open: number, time: number, yaw = 0) {
  if (kind === "kraken-tentacle" && pivots[0]) {
    // Only turn the arm. Its suckers face local +Z and the foam stays rooted.
    pivots[0].rotation.set((1 - open) * 1.43, yaw, 0, "YXZ");
    for(let i=0;i<pivots.length;i++){
      const part=pivots[i];
      if(i>0)part.rotation.x=open*0.15*Math.cos(time*2.9-i*0.32)+(1-open)*(i<5?0.049:-0.006);
      part.rotation.z=open*0.1*Math.sin(time*2.2-i*0.37);
    }
  }
}
