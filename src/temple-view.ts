import * as T from "three";
import type { TempleKind } from "./custom-level";
import {
  TEMPLE_ARCH,
  TEMPLE_IDOL,
  TEMPLE_PILLAR,
  TEMPLE_SUN,
  TEMPLE_VINE,
  TEMPLE_WALL,
} from "./dungeon-hazards";

const mat = (color: number, roughness = 0.6, extra: T.MeshStandardMaterialParameters = {}) =>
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

const STONE = 0x9a917f;
const STONE_DARK = 0x6e685a;
const MOSS = 0x4d7a35;
const VINE = 0x3a6b2a;
const LEAF = 0x55a03c;
const GOLD = 0xd8a833;

/** Deterministic pseudo-random for stable scatter between preview and game. */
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

function mossPatch(root: T.Group, x: number, y: number, z: number, s: number, seed: number) {
  const r = rand(seed);
  const m = mesh(
    root,
    new T.SphereGeometry(s, 24, 18),
    mat(MOSS, 0.9),
    x, y, z,
  );
  m.scale.set(1 + r() * 0.6, 0.45, 1 + r() * 0.6);
}

function leafCluster(root: T.Group, x: number, y: number, z: number, n: number, seed: number) {
  const r = rand(seed);
  for (let i = 0; i < n; i++) {
    const leaf = mesh(
      root,
      new T.IcosahedronGeometry(0.55 + r() * 0.5, 1),
      mat(r() > 0.5 ? LEAF : VINE, 0.85),
      x + (r() - 0.5) * 3.2, y + (r() - 0.5) * 2.2, z + (r() - 0.5) * 3.2,
    );
    leaf.scale.set(1.4, 0.5, 1);
    leaf.rotation.set(r() * 3, r() * 3, r() * 3);
  }
}

/** Hanging vine: sagging high-segment tube with leaf clusters. */
function hangingVine(root: T.Group, x: number, topY: number, len: number, seed: number) {
  const r = rand(seed);
  const sway = 1 + r() * 2;
  const curve = new T.CatmullRomCurve3([
    new T.Vector3(x, topY, 0),
    new T.Vector3(x + sway * 0.4, topY - len * 0.35, sway * 0.2),
    new T.Vector3(x - sway * 0.3, topY - len * 0.7, -sway * 0.2),
    new T.Vector3(x + sway * 0.2, topY - len, 0),
  ]);
  mesh(root, new T.TubeGeometry(curve, 48, 0.16, 12), mat(VINE, 0.9));
  leafCluster(root, x, topY - len * 0.4, 0, 5, seed + 7);
  leafCluster(root, x, topY - len * 0.85, 0, 4, seed + 13);
}

/** Carved column: stepped base, fluted high-segment shaft, capital and gold band. */
function buildPillar(root: T.Group): T.Group[] {
  const { w, h } = TEMPLE_PILLAR;
  const stone = mat(STONE, 0.75);
  const dark = mat(STONE_DARK, 0.8);
  mesh(root, new T.BoxGeometry(w * 1.7, 1, w * 1.7), dark, 0, 0.5, 0);
  mesh(root, new T.BoxGeometry(w * 1.4, 0.8, w * 1.4), stone, 0, 1.4, 0);
  const shaftH = h - 4.5;
  mesh(root, new T.CylinderGeometry(w * 0.52, w * 0.62, shaftH, 64, 1), stone, 0, 1.8 + shaftH / 2, 0);
  // Fluting: 16 half-round reeds around the shaft.
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    mesh(
      root,
      new T.CylinderGeometry(0.12, 0.12, shaftH * 0.96, 10),
      dark,
      Math.cos(a) * w * 0.55, 1.8 + shaftH / 2, Math.sin(a) * w * 0.55,
    );
  }
  // Glyph studs: two rings of carved blocks.
  for (const gy of [3.2, h - 4.6]) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + gy;
      const stud = mesh(root, new T.BoxGeometry(0.34, 0.5, 0.22), dark,
        Math.cos(a) * w * 0.6, gy, Math.sin(a) * w * 0.6);
      stud.rotation.y = -a;
    }
  }
  const bandY = h - 3.4;
  const band = mesh(root, new T.TorusGeometry(w * 0.62, 0.22, 16, 64),
    mat(GOLD, 0.35, { metalness: 0.8 }), 0, bandY, 0);
  band.rotation.x = Math.PI / 2;
  mesh(root, new T.CylinderGeometry(w * 0.85, w * 0.6, 1, 48), stone, 0, h - 2.4, 0);
  mesh(root, new T.BoxGeometry(w * 1.7, 0.9, w * 1.7), dark, 0, h - 1.5, 0);
  mesh(root, new T.SphereGeometry(0.8, 32, 24), mat(GOLD, 0.3, { metalness: 0.85 }), 0, h - 0.6, 0);
  mossPatch(root, w * 0.5, 1.1, w * 0.5, 0.7, 11);
  mossPatch(root, -w * 0.55, 2.2, 0.2, 0.55, 23);
  return [];
}

/** Grand entry arch: twin carved pillars, lintel beam, draped vines. */
function buildArch(root: T.Group): T.Group[] {
  const { postH, postX } = TEMPLE_ARCH;
  const stone = mat(STONE, 0.75);
  const dark = mat(STONE_DARK, 0.8);
  for (const side of [-1, 1]) {
    const px = side * postX;
    mesh(root, new T.BoxGeometry(3, 1, 3), dark, px, 0.5, 0);
    mesh(root, new T.CylinderGeometry(0.9, 1.1, postH - 2, 48), stone, px, (postH - 2) / 2 + 1, 0);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      mesh(root, new T.CylinderGeometry(0.1, 0.1, (postH - 2) * 0.94, 8), dark,
        px + Math.cos(a) * 0.95, (postH - 2) / 2 + 1, Math.sin(a) * 0.95);
    }
    mesh(root, new T.BoxGeometry(2.6, 1, 2.6), dark, px, postH - 0.5, 0);
    mossPatch(root, px + 0.8, 1.2, 0.8, 0.6, side * 31 + 5);
  }
  mesh(root, new T.BoxGeometry(postX * 2 + 4, 1.8, 3), stone, 0, postH + 0.9, 0);
  mesh(root, new T.BoxGeometry(postX * 2 + 5, 0.7, 3.6), dark, 0, postH + 2.1, 0);
  for (let i = 0; i < 9; i++) {
    const gx = -postX + ((i + 0.5) / 9) * postX * 2;
    const glyph = mesh(root, new T.BoxGeometry(0.8, 1.1, 0.3), dark, gx, postH + 0.9, 1.55);
    glyph.rotation.z = (i % 3 - 1) * 0.4;
  }
  const gold = mat(GOLD, 0.35, { metalness: 0.8 });
  for (const side of [-1, 1])
    mesh(root, new T.SphereGeometry(0.7, 32, 24), gold, side * (postX + 1.4), postH + 2.8, 0);
  for (let i = 0; i < 5; i++)
    hangingVine(root, -postX + ((i + 0.5) / 5) * postX * 2, postH + 0.1, 3.5 + (i % 3), 101 + i * 17);
  leafCluster(root, -postX - 1, postH + 2.6, 0, 6, 201);
  leafCluster(root, postX + 1, postH + 2.6, 0, 6, 203);
  return [];
}

/** Broken ruin wall: staggered blocks, rubble, moss and ferns. */
function buildWall(root: T.Group): T.Group[] {
  const { w, h } = TEMPLE_WALL;
  const stone = mat(STONE, 0.8);
  const dark = mat(STONE_DARK, 0.85);
  const r = rand(401);
  const blocks = 7;
  for (let i = 0; i < blocks; i++) {
    const bx = -w / 2 + ((i + 0.5) / blocks) * w;
    const bh = h * (0.45 + r() * 0.55);
    mesh(root, new T.BoxGeometry(w / blocks - 0.25, bh, 2), i % 2 ? stone : dark, bx, bh / 2, 0);
    mesh(root, new T.BoxGeometry(w / blocks - 0.25, 0.5, 2.3), dark, bx, bh + 0.2, 0);
    if (r() > 0.4) mossPatch(root, bx, bh * 0.7, 1.05, 0.5 + r() * 0.4, 410 + i);
  }
  for (let i = 0; i < 6; i++) {
    const chunk = mesh(root, new T.IcosahedronGeometry(0.7 + r() * 0.7, 1), dark,
      -w / 2 + r() * w, 0.5, 2.5 + r() * 2);
    chunk.rotation.set(r() * 3, r() * 3, r() * 3);
  }
  leafCluster(root, -w / 2 + 1, h * 0.9, 0, 5, 431);
  leafCluster(root, w / 2 - 1, h * 0.7, 0, 5, 433);
  return [];
}

/** Carved idol head: cranium, brow, eyes, nose, jaw and sun headdress. */
function buildIdol(root: T.Group): T.Group[] {
  const { w, h } = TEMPLE_IDOL;
  const stone = mat(STONE, 0.7);
  const dark = mat(STONE_DARK, 0.75);
  mesh(root, new T.BoxGeometry(w * 1.3, 1.2, w * 1.3), dark, 0, 0.6, 0);
  mesh(root, new T.SphereGeometry(w * 0.42, 64, 48), stone, 0, h * 0.52, 0);
  mesh(root, new T.BoxGeometry(w * 0.5, h * 0.22, w * 0.4), stone, 0, h * 0.24, w * 0.12);
  mesh(root, new T.BoxGeometry(w * 0.62, 0.5, 0.5), dark, 0, h * 0.62, w * 0.36);
  const eyeMat = mat(GOLD, 0.25, { emissive: 0x7a4d00, emissiveIntensity: 0.9, metalness: 0.6 });
  for (const side of [-1, 1])
    mesh(root, new T.SphereGeometry(0.42, 32, 24), eyeMat, side * w * 0.17, h * 0.55, w * 0.38);
  mesh(root, new T.BoxGeometry(0.5, 1.4, 0.5), dark, 0, h * 0.42, w * 0.42);
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * (0.15 + (i / 8) * 0.7);
    const spike = mesh(root, new T.ConeGeometry(0.4, 1.8, 24), mat(GOLD, 0.4, { metalness: 0.7 }),
      Math.cos(a) * w * 0.5, h * 0.52 + Math.sin(a) * w * 0.5, -0.3);
    spike.rotation.z = a - Math.PI / 2;
  }
  const halo = mesh(root, new T.TorusGeometry(w * 0.55, 0.28, 20, 72), dark, 0, h * 0.52, -0.5);
  for (const side of [-1, 1]) {
    const ear = mesh(root, new T.TorusGeometry(0.7, 0.28, 16, 40), dark, side * w * 0.44, h * 0.45, 0);
    ear.rotation.y = Math.PI / 2;
    mesh(root, new T.SphereGeometry(0.34, 24, 18), mat(GOLD, 0.3, { metalness: 0.8 }),
      side * w * 0.44, h * 0.32, 0);
  }
  halo.position.z = -0.5;
  mossPatch(root, -w * 0.3, h * 0.78, w * 0.2, 0.6, 501);
  return [];
}

/** Vine curtain gate: posts, beam and nine hanging vines to drive beneath. */
function buildVineGate(root: T.Group): T.Group[] {
  const { postX } = TEMPLE_VINE;
  const postH = TEMPLE_VINE.postH + 4;
  const wood = mat(0x5a4128, 0.85);
  for (const side of [-1, 1]) {
    mesh(root, new T.CylinderGeometry(0.6, 0.8, postH, 32), wood, side * postX, postH / 2, 0);
    mesh(root, new T.SphereGeometry(0.9, 24, 18), mat(LEAF, 0.85), side * postX, postH + 0.4, 0);
  }
  const beam = mesh(root, new T.CylinderGeometry(0.5, 0.5, postX * 2 + 2, 24), wood, 0, postH, 0);
  beam.rotation.z = Math.PI / 2;
  for (let i = 0; i < 9; i++)
    hangingVine(root, -postX + ((i + 0.5) / 9) * postX * 2, postH - 0.3, i >= 2 && i <= 6 ? 1.8 : 4 + (i % 3), 601 + i * 11);
  return [];
}

/** Golden sun disc on a stepped pedestal; the disc slowly rotates. */
function buildSunDisc(root: T.Group): T.Group[] {
  const { h } = TEMPLE_SUN;
  const dark = mat(STONE_DARK, 0.8);
  mesh(root, new T.BoxGeometry(4.4, 1, 4.4), dark, 0, 0.5, 0);
  mesh(root, new T.BoxGeometry(3.4, 1, 3.4), mat(STONE, 0.75), 0, 1.5, 0);
  mesh(root, new T.CylinderGeometry(0.7, 0.9, h - 4, 32), dark, 0, 2 + (h - 4) / 2, 0);
  const pivot = new T.Group();
  pivot.position.set(0, h - 1.6, 0);
  root.add(pivot);
  const gold = mat(GOLD, 0.3, { metalness: 0.85, emissive: 0x4d3200, emissiveIntensity: 0.5 });
  const disc = mesh(pivot, new T.CylinderGeometry(2.2, 2.2, 0.5, 72), gold, 0, 0, 0);
  disc.rotation.x = Math.PI / 2;
  mesh(pivot, new T.SphereGeometry(0.7, 32, 24), mat(0xffdf8a, 0.25, { emissive: 0xa86a00, emissiveIntensity: 1.2 }), 0, 0, 0.3);
  const rim = mesh(pivot, new T.TorusGeometry(2.2, 0.22, 16, 96), gold, 0, 0, 0);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const ray = mesh(pivot, new T.ConeGeometry(0.32, 1.6, 20), gold, Math.cos(a) * 3, Math.sin(a) * 3, 0);
    ray.rotation.z = a - Math.PI / 2;
  }
  rim.rotation.z = 0;
  mossPatch(root, 1.6, 1.1, 1.6, 0.55, 701);
  return [pivot];
}

export function buildTempleDecor(root: T.Group, kind: TempleKind): T.Group[] {
  if (kind === "temple-pillar") return buildPillar(root);
  if (kind === "jungle-arch") return buildArch(root);
  if (kind === "ruin-wall") return buildWall(root);
  if (kind === "idol-head") return buildIdol(root);
  if (kind === "vine-gate") return buildVineGate(root);
  return buildSunDisc(root);
}

/** The golden sun disc slowly rotates; all other kinds are static stone. */
export function poseTempleDecor(kind: TempleKind, pivots: T.Group[], time: number) {
  if (kind === "sun-disc" && pivots[0]) pivots[0].rotation.z = time * 0.25;
}
