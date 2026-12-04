import * as T from "three";
import type { MedievalHazardKind, MedievalKind } from "./custom-level";
import {
  CATAPULT,
  MED_BANNER,
  MED_DRAW,
  MED_GATE,
  MED_HUT,
  MED_TOWER,
  MED_WALL,
} from "./dungeon-hazards";

const mat = (color: number, roughness = 0.75, extra: T.MeshStandardMaterialParameters = {}) =>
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

const STONE = 0x9a958a;
const STONE_DARK = 0x6e6963;
const TIMBER = 0x6b4a26;
const CRIMSON = 0x9a1f2e;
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

/** Curtain wall: ashlar courses, battlements and arrow loops. */
function buildWall(root: T.Group): T.Group[] {
  const { w, h, d } = MED_WALL;
  const stone = mat(STONE, 0.85);
  const dark = mat(STONE_DARK, 0.9);
  const courses = 5;
  for (let i = 0; i < courses; i++) {
    const t0 = i / courses;
    mesh(root, new T.BoxGeometry(w, (h / courses) * 1.02, d), i % 2 ? stone : mat(0x8a857a, 0.85),
      0, (h / courses) * (i + 0.5), 0);
    for (let j = 0; j < 9; j++)
      mesh(root, new T.BoxGeometry(0.18, h / courses - 0.15, 0.1), dark,
        -w / 2 + 1 + j * ((w - 2) / 8) + (i % 2) * 0.9, (h / courses) * (i + 0.5), d / 2 + 0.02);
    void t0;
  }
  const merlons = 9;
  for (let i = 0; i < merlons; i++)
    mesh(root, new T.BoxGeometry(w / merlons - 0.5, 1.1, d), stone, -w / 2 + ((i + 0.5) / merlons) * w, h + 0.55, 0);
  for (let i = 0; i < 5; i++)
    mesh(root, new T.BoxGeometry(0.35, 1.2, 0.2), dark, -w / 2 + 2 + i * ((w - 4) / 4), h * 0.55, d / 2 + 0.02);
  // Wall walk: rear parapet posts and torch brackets.
  for (let i = 0; i < 10; i++)
    mesh(root, new T.CylinderGeometry(0.12, 0.14, 1.2, 16), dark, -w / 2 + 1 + i * ((w - 2) / 9), h + 0.6, -d / 2 + 0.4);
  for (let i = 0; i < 4; i++) {
    const tx = -w / 2 + 2.5 + i * ((w - 5) / 3);
    mesh(root, new T.CylinderGeometry(0.08, 0.1, 1.4, 14), dark, tx, h * 0.72, d / 2 + 0.5);
    mesh(root, new T.CylinderGeometry(0.22, 0.16, 0.4, 20), mat(0x2b2f34, 0.5, { metalness: 0.7 }), tx, h * 0.72 + 0.8, d / 2 + 0.5);
    mesh(root, new T.SphereGeometry(0.22, 24, 18),
      mat(0xffb03a, 0.4, { emissive: 0xff7a1a, emissiveIntensity: 1.8 }), tx, h * 0.72 + 1.1, d / 2 + 0.5);
  }
  for (const sx of [-w / 2 + 0.5, w / 2 - 0.5]) {
    mesh(root, new T.CylinderGeometry(1.6, 1.9, h + 2, 40), stone, sx, (h + 2) / 2, 0);
    mesh(root, new T.CylinderGeometry(2.1, 2.1, 0.8, 40), dark, sx, h + 2.2, 0);
    mesh(root, new T.ConeGeometry(1.9, 1.6, 40), mat(CRIMSON, 0.7), sx, h + 3.4, 0);
  }
  const r = rand(1101);
  for (let i = 0; i < 6; i++)
    mesh(root, new T.IcosahedronGeometry(0.5 + r() * 0.5, 1), dark,
      -w / 2 + r() * w, 0.4, d / 2 + 1 + r() * 1.5);
  return [];
}

/** Gatehouse arch: twin drums, portcullis teeth and a heraldic rose. */
function buildGate(root: T.Group): T.Group[] {
  const { postH, postX } = MED_GATE;
  const stone = mat(STONE, 0.85);
  const dark = mat(STONE_DARK, 0.9);
  for (const side of [-1, 1]) {
    const px = side * postX;
    mesh(root, new T.CylinderGeometry(1.7, 2, postH, 48), stone, px, postH / 2, 0);
    for (const y of [postH * 0.3, postH * 0.6, postH * 0.85]) {
      const band = mesh(root, new T.TorusGeometry(1.78, 0.12, 10, 56), dark, px, y, 0);
      band.rotation.x = Math.PI / 2;
    }
    mesh(root, new T.CylinderGeometry(2.2, 2.2, 1, 48), dark, px, postH + 0.5, 0);
    mesh(root, new T.ConeGeometry(2, 2.2, 48), mat(CRIMSON, 0.7), px, postH + 2, 0);
    mesh(root, new T.SphereGeometry(0.35, 24, 18), mat(GOLD, 0.3, { metalness: 0.85 }), px, postH + 3.3, 0);
    for (let i = 0; i < 3; i++)
      mesh(root, new T.BoxGeometry(0.3, 1, 0.2), dark, px, 3 + i * 3, 1.85);
  }
  mesh(root, new T.BoxGeometry(postX * 2 + 4, 2, 3.4), stone, 0, postH + 0.4, 0);
  for (let i = 0; i < 8; i++)
    mesh(root, new T.BoxGeometry(1.2, 0.9, 3.4), i % 2 ? stone : dark,
      -postX + ((i + 0.5) / 8) * postX * 2, postH + 1.8, 0);
  // Raised portcullis: teeth and crossbars high above the road.
  for (let i = 0; i < 11; i++)
    mesh(root, new T.CylinderGeometry(0.09, 0.09, 3.2, 12), mat(0x2b2f34, 0.5, { metalness: 0.7 }),
      -postX + 1.5 + (i / 10) * (postX * 2 - 3), postH - 2.2, 0);
  for (const y of [postH - 1.2, postH - 2.4, postH - 3.4])
    mesh(root, new T.BoxGeometry(postX * 2 - 2.5, 0.25, 0.25), mat(0x2b2f34, 0.5, { metalness: 0.7 }), 0, y, 0);
  const rose = mesh(root, new T.CylinderGeometry(1.1, 1.1, 0.3, 32), mat(CRIMSON, 0.6), 0, postH + 0.4, 1.8);
  rose.rotation.x = Math.PI / 2;
  mesh(root, new T.SphereGeometry(0.35, 24, 18), mat(GOLD, 0.3, { metalness: 0.85 }), 0, postH + 0.4, 2.0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    mesh(root, new T.BoxGeometry(0.28, 0.5, 0.1), mat(GOLD, 0.3, { metalness: 0.85 }),
      Math.cos(a) * 0.7, postH + 0.4 + Math.sin(a) * 0.7, 1.95);
  }
  return [];
}

/** Guard tower: tall drum with arrow loops, brazier and pennant. */
function buildTower(root: T.Group): T.Group[] {
  const { w, h } = MED_TOWER;
  const stone = mat(STONE, 0.85);
  const dark = mat(STONE_DARK, 0.9);
  mesh(root, new T.CylinderGeometry(w * 0.62, w * 0.72, 1.5, 56), dark, 0, 0.75, 0);
  const bands = 6;
  for (let i = 0; i < bands; i++) {
    const t0 = i / bands, t1 = (i + 1) / bands;
    mesh(root, new T.CylinderGeometry(w * 0.5 - t1 * 0.4, w * 0.5 - t0 * 0.4 + 0.1, ((h - 3) / bands) * 1.04, 64),
      i % 2 ? stone : mat(0x8a857a, 0.85), 0, 1.5 + ((h - 3) * (t0 + t1)) / 2, 0);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    mesh(root, new T.BoxGeometry(0.35, 1.4, 0.3), dark, Math.cos(a) * w * 0.48, h * 0.55, Math.sin(a) * w * 0.48);
    const sill = mesh(root, new T.BoxGeometry(0.6, 0.2, 0.4), stone, Math.cos(a) * w * 0.49, h * 0.55 - 0.8, Math.sin(a) * w * 0.49);
    sill.rotation.y = -a;
  }
  // Balcony ring with posts and a war door below.
  const balcony = mesh(root, new T.TorusGeometry(w * 0.58, 0.18, 12, 72), dark, 0, h * 0.78, 0);
  balcony.rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    mesh(root, new T.CylinderGeometry(0.07, 0.09, 1.1, 12), dark, Math.cos(a) * w * 0.58, h * 0.78 + 0.55, Math.sin(a) * w * 0.58);
  }
  mesh(root, new T.BoxGeometry(1.6, 2.6, 0.3), mat(TIMBER, 0.8), 0, 1.3, w * 0.62);
  const doorArch = mesh(root, new T.TorusGeometry(1.0, 0.18, 10, 40, Math.PI), stone, 0, 2.6, w * 0.62);
  doorArch.rotation.z = 0;
  mesh(root, new T.BoxGeometry(0.9, 1.4, 0.12), mat(CRIMSON, 0.65), 0, h * 0.35, w * 0.52);
  mesh(root, new T.CylinderGeometry(w * 0.62, w * 0.62, 1, 64), dark, 0, h - 1.5, 0);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    mesh(root, new T.BoxGeometry(0.9, 1, 0.5), stone, Math.cos(a) * w * 0.55, h - 0.5, Math.sin(a) * w * 0.55);
  }
  // Brazier with a live coal bed.
  mesh(root, new T.CylinderGeometry(0.9, 0.5, 0.8, 32), mat(0x2b2f34, 0.5, { metalness: 0.7 }), 0, h + 0.2, 0);
  mesh(root, new T.CylinderGeometry(0.75, 0.75, 0.25, 32),
    mat(0xff7a1a, 0.4, { emissive: 0xff4400, emissiveIntensity: 1.6 }), 0, h + 0.65, 0);
  mesh(root, new T.CylinderGeometry(0.08, 0.08, 2.5, 12), dark, 0, h + 1.5, -1.2);
  mesh(root, new T.BoxGeometry(0.08, 1.1, 1.6), mat(CRIMSON, 0.6), 0, h + 2.1, -0.4);
  return [];
}

/** Drawbridge gate: gatehouse drums with the raised bridge slab overhead. */
function buildDrawbridge(root: T.Group): T.Group[] {
  const { postH, postX } = MED_DRAW;
  const stone = mat(STONE, 0.85);
  const dark = mat(STONE_DARK, 0.9);
  const oak = mat(TIMBER, 0.8);
  for (const side of [-1, 1]) {
    const px = side * postX;
    mesh(root, new T.BoxGeometry(3, postH, 3), stone, px, postH / 2, 0);
    mesh(root, new T.BoxGeometry(3.6, 0.8, 3.6), dark, px, postH + 0.4, 0);
    for (let i = 0; i < 3; i++)
      mesh(root, new T.BoxGeometry(0.9, 0.9, 3.6), i % 2 ? stone : dark, px - 1.2 + i * 1.2, postH + 1.2, 0);
    for (const wy of [4, 7, 10]) {
      const hoop = mesh(root, new T.TorusGeometry(0.5, 0.12, 10, 32), mat(0x2b2f34, 0.5, { metalness: 0.7 }), px, wy, 1.6);
      hoop.rotation.x = 0;
    }
  }
  // The bridge slab, raised vertical overhead with planks and bands.
  mesh(root, new T.BoxGeometry(postX * 2 - 3, 9, 0.8), oak, 0, postH + 4.5, 0);
  for (let i = 0; i < 10; i++)
    mesh(root, new T.BoxGeometry(0.2, 9, 0.9), mat(0x4a3018, 0.85), -postX + 2.5 + i * ((postX * 2 - 5) / 9), postH + 4.5, 0);
  for (const y of [postH + 1.5, postH + 4.5, postH + 7.5])
    mesh(root, new T.BoxGeometry(postX * 2 - 3, 0.5, 0.95), mat(0x2b2f34, 0.5, { metalness: 0.7 }), 0, y, 0);
  // Chains from the drums to the raised slab.
  for (const side of [-1, 1])
    for (let i = 0; i < 8; i++) {
      const link = mesh(root, new T.TorusGeometry(0.22, 0.07, 8, 20), mat(0x2b2f34, 0.45, { metalness: 0.75 }),
        side * (postX - 1 - i * 0.4), postH + 0.8 + i * 0.65, 0);
      link.rotation.y = (i % 2) * Math.PI / 2;
    }
  return [];
}

/** Banner pole: shield banner with gold sigil between spear posts. */
function buildBanner(root: T.Group): T.Group[] {
  const { h } = MED_BANNER;
  const dark = mat(0x2b2f34, 0.5, { metalness: 0.7 });
  mesh(root, new T.CylinderGeometry(0.9, 1.1, 0.4, 44), mat(STONE_DARK, 0.9), 0, 0.2, 0);
  mesh(root, new T.CylinderGeometry(0.6, 0.8, 0.8, 44), mat(STONE, 0.85), 0, 0.8, 0);
  const stepRing = mesh(root, new T.TorusGeometry(0.85, 0.08, 10, 48), mat(GOLD, 0.3, { metalness: 0.85 }), 0, 0.45, 0);
  stepRing.rotation.x = Math.PI / 2;
  mesh(root, new T.CylinderGeometry(0.16, 0.24, h, 40), dark, 0, h / 2 + 0.8, 0);
  mesh(root, new T.ConeGeometry(0.3, 0.9, 32), mat(GOLD, 0.3, { metalness: 0.85 }), 0, h + 1.2, 0);
  mesh(root, new T.SphereGeometry(0.18, 24, 18), mat(GOLD, 0.3, { metalness: 0.85 }), 0, h + 0.6, 0);
  for (const y of [2.5, 5, 7.5]) {
    const collar = mesh(root, new T.TorusGeometry(0.24, 0.06, 8, 36), mat(GOLD, 0.3, { metalness: 0.85 }), 0, y, 0);
    collar.rotation.x = Math.PI / 2;
  }
  const cross = mesh(root, new T.CylinderGeometry(0.09, 0.09, 3.4, 16), dark, 0, h - 0.4, 0);
  cross.rotation.z = Math.PI / 2;
  // Swallowtail banner with a gold tower sigil.
  mesh(root, new T.BoxGeometry(2.6, 1.8, 0.1), mat(CRIMSON, 0.65), 0, h - 1.6, 0);
  for (const side of [-1, 1])
    mesh(root, new T.BoxGeometry(0.7, 0.8, 0.1), mat(CRIMSON, 0.65), side * 1.05, h - 2.8, 0);
  mesh(root, new T.BoxGeometry(0.9, 1.1, 0.14), mat(GOLD, 0.35, { metalness: 0.8 }), 0, h - 1.6, 0);
  for (let i = 0; i < 3; i++)
    mesh(root, new T.BoxGeometry(0.2, 0.3, 0.16), mat(GOLD, 0.35, { metalness: 0.8 }), -0.3 + i * 0.3, h - 0.9, 0);
  for (let i = 0; i < 5; i++)
    mesh(root, new T.SphereGeometry(0.09, 16, 12), mat(GOLD, 0.3, { metalness: 0.85 }),
      -1.2 + i * 0.6, h - 2.55, 0);
  return [];
}

/** Village hut: timber frame, plaster, thatch roof and a lit window. */
function buildHut(root: T.Group): T.Group[] {
  const { w, h, d } = MED_HUT;
  const plaster = mat(0xe8dcc2, 0.85);
  const beam = mat(0x4a3018, 0.85);
  mesh(root, new T.BoxGeometry(w, h * 0.62, d), plaster, 0, (h * 0.62) / 2, 0);
  // Timber framing front and back.
  for (const sz of [-1, 1]) {
    for (let i = 0; i < 6; i++)
      mesh(root, new T.BoxGeometry(0.3, h * 0.62, 0.15), beam, -w / 2 + 0.5 + i * ((w - 1) / 5), (h * 0.62) / 2, sz * (d / 2 + 0.03));
    mesh(root, new T.BoxGeometry(w, 0.3, 0.15), beam, 0, h * 0.62 - 0.2, sz * (d / 2 + 0.03));
    const brace = mesh(root, new T.BoxGeometry(0.3, 2.2, 0.15), beam, -w / 4, 1.4, sz * (d / 2 + 0.03));
    brace.rotation.z = 0.6;
    const brace2 = mesh(root, new T.BoxGeometry(0.3, 2.2, 0.15), beam, w / 4, 1.4, sz * (d / 2 + 0.03));
    brace2.rotation.z = -0.6;
  }
  // Stone foundation drum and layered thatched roof slopes.
  mesh(root, new T.CylinderGeometry(w * 0.62, w * 0.68, 0.7, 56), mat(STONE_DARK, 0.9), 0, 0.35, 0);
  for (const side of [-1, 1])
    for (let i = 0; i < 5; i++)
      mesh(root, new T.CylinderGeometry(0.55, 0.62, w + 1.2 - i * 0.5, 48, 1, false, 0, Math.PI),
        mat(i % 2 ? 0xa8824a : 0x96713c, 0.95), 0, h * 0.62 + 0.5 + i * 0.55, side * (d / 4 - i * 0.32)).rotation.z = Math.PI / 2;
  for (let i = 0; i < 6; i++)
    mesh(root, new T.SphereGeometry(0.35, 20, 14), mat(0xa8824a, 0.95),
      -w / 2 + 0.6 + i * ((w - 1.2) / 5), h * 0.62 + 3.4, 0);
  mesh(root, new T.CylinderGeometry(0.35, 0.45, d * 0.7, 48), mat(0x8a857a, 0.9), w / 4, h + 0.6, 0);
  mesh(root, new T.CylinderGeometry(0.5, 0.4, 0.4, 40), mat(STONE_DARK, 0.9), w / 4, h + 1.6, 0);
  for (let i = 0; i < 3; i++)
    mesh(root, new T.SphereGeometry(0.4 + i * 0.15, 28, 20), mat(0xd8d8de, 0.9), w / 4 + i * 0.3, h + 2 + i * 0.7, 0);
  // Door, glowing windows and a woodpile.
  mesh(root, new T.BoxGeometry(1.4, 2.2, 0.15), beam, -w / 4, 1.1, d / 2 + 0.05);
  mesh(root, new T.SphereGeometry(0.12, 16, 12), mat(GOLD, 0.3, { metalness: 0.85 }), -w / 4 + 0.45, 1.1, d / 2 + 0.15);
  const glow = mat(0xffc861, 0.3, { emissive: 0x7a4d00, emissiveIntensity: 1.2 });
  for (const px of [w / 4 - 0.7, w / 4 + 0.7]) {
    mesh(root, new T.BoxGeometry(0.9, 1.1, 0.12), glow, px, 1.8, d / 2 + 0.04);
    mesh(root, new T.BoxGeometry(0.12, 1.1, 0.14), beam, px, 1.8, d / 2 + 0.05);
    mesh(root, new T.BoxGeometry(0.9, 0.12, 0.14), beam, px, 1.8, d / 2 + 0.05);
  }
  const r = rand(1111);
  for (let i = 0; i < 8; i++) {
    const log = mesh(root, new T.CylinderGeometry(0.22, 0.22, 1.4, 16), beam,
      w / 2 + 0.8, 0.25 + Math.floor(i / 3) * 0.45, -1 + (i % 3) * 0.5);
    log.rotation.x = Math.PI / 2;
    void r;
  }
  return [];
}

export function buildMedievalDecor(root: T.Group, kind: MedievalKind): T.Group[] {
  if (kind === "castle-wall") return buildWall(root);
  if (kind === "castle-gate") return buildGate(root);
  if (kind === "guard-tower") return buildTower(root);
  if (kind === "drawbridge") return buildDrawbridge(root);
  if (kind === "banner-pole") return buildBanner(root);
  return buildHut(root);
}

/** Castle decor stands its ground; siege motion lives in the catapult pose. */
export function poseMedievalDecor(_kind: MedievalKind, _pivots: T.Group[], _time: number) {
  // Static: walls, gates, towers, bridges, banners and huts hold their pose.
}

/**
 * Siege catapult aimed down local +Z. Returns [armPivot, stonePivot]: the
 * dungeon view swings the arm on each release and tracks the live stone
 * from its physics body while a shot is in flight.
 */
export function buildCatapult(root: T.Group): T.Group[] {
  const oak = mat(TIMBER, 0.8);
  const dark = mat(0x4a3018, 0.85);
  const iron = mat(0x2b2f34, 0.45, { metalness: 0.75 });
  // Frame: A-frames, rails and cross braces.
  for (const side of [-1, 1]) {
    for (const dz of [-1.8, 1.8]) {
      const leg = mesh(root, new T.CylinderGeometry(0.28, 0.36, 4.2, 40), oak, side * 1.5, 2.1, dz);
      leg.rotation.x = dz > 0 ? -0.25 : 0.25;
    }
    mesh(root, new T.BoxGeometry(0.5, 0.5, 5.4), oak, side * 1.5, 0.4, 0);
    const brace = mesh(root, new T.CylinderGeometry(0.16, 0.16, 4.6, 24), dark, side * 1.5, 2.2, 0);
    brace.rotation.x = 0.75;
    for (const wy of [1.2, 2.6]) {
      const strap = mesh(root, new T.TorusGeometry(0.42, 0.06, 8, 36), iron, side * 1.5, wy, -1.8);
      strap.rotation.x = Math.PI / 2;
    }
  }
  const axle = mesh(root, new T.CylinderGeometry(0.22, 0.22, 3.8, 40), dark, 0, 3.9, 0);
  axle.rotation.z = Math.PI / 2;
  // Wheels with spokes and iron tyres.
  for (const [sx, sz] of [[-1, -1.8], [1, -1.8], [-1, 1.8], [1, 1.8]] as const) {
    const wheel = mesh(root, new T.TorusGeometry(0.85, 0.16, 20, 72), oak, sx * 1.9, 0.85, sz);
    wheel.rotation.y = Math.PI / 2;
    const tyre = mesh(root, new T.TorusGeometry(1.0, 0.05, 8, 72), iron, sx * 1.9, 0.85, sz);
    tyre.rotation.y = Math.PI / 2;
    mesh(root, new T.CylinderGeometry(0.2, 0.2, 0.3, 24), iron, sx * 1.9, 0.85, sz).rotation.z = Math.PI / 2;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const spoke = mesh(root, new T.CylinderGeometry(0.07, 0.07, 1.5, 10), oak,
        sx * 1.9, 0.85 + Math.sin(a) * 0.35, sz + Math.cos(a) * 0.35);
      spoke.rotation.x = a;
    }
  }
  // Throwing arm on its pivot, winched down at rest.
  const arm = new T.Group();
  arm.position.set(0, 3.9, 0);
  arm.rotation.x = -0.55;
  root.add(arm);
  mesh(arm, new T.BoxGeometry(0.5, 0.5, 6.5), oak, 0, 0, 1.2);
  mesh(arm, new T.CylinderGeometry(0.7, 0.7, 0.4, 28), dark, 0, 0, 4.2).rotation.x = Math.PI / 2;
  for (const dz of [-1.5, 0.5, 2.5]) {
    const band = mesh(arm, new T.TorusGeometry(0.4, 0.07, 8, 28), iron, 0, 0, dz);
    band.rotation.x = 0;
  }
  // Ready-stone pyramid beside the frame.
  const r = rand(1121);
  for (let i = 0; i < 6; i++)
    mesh(root, new T.IcosahedronGeometry(0.8 + r() * 0.3, 2), mat(STONE_DARK, 0.9),
      3.2 + (r() - 0.5), 0.8 + Math.floor(i / 3) * 1.4, -1.5 + (i % 3) * 1.5);
  // Live stone, hidden until a shot is in flight.
  const stone = new T.Group();
  const shot = new T.Mesh(new T.IcosahedronGeometry(CATAPULT.ballRadius, 2), mat(STONE_DARK, 0.9));
  shot.castShadow = true;
  stone.add(shot);
  stone.visible = false;
  root.add(stone);
  return [arm, stone];
}

export function buildMedievalHazard(root: T.Group, kind: MedievalHazardKind): T.Group[] {
  if (kind === "catapult") return buildCatapult(root);
  return [];
}
