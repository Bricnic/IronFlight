import * as T from "three";
import type { UnderwaterHazardKind, UnderwaterKind } from "./custom-level";
import {
  BUBBLE_GEYSER,
  CLAM_BED,
  GEYSER_BASE,
  UW_BIOLUM,
  UW_COLUMN,
  UW_CORAL,
  UW_HULL,
  UW_TUNNEL,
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

const CORAL_PINK = 0xe85a7a;
const CORAL_ORANGE = 0xe87a3c;
const CORAL_PURPLE = 0x9a5fe0;
const ROCK_GRAY = 0x5a5e63;
const ROCK_DARK = 0x3a3d42;
const WOOD = 0x5a4028;
const WOOD_DARK = 0x3a2818;
const STEEL = 0x8a8fa0;
const GLOW_CYAN = 0x4de8ff;
const GLOW_GREEN = 0x6df29a;
const PEARL = 0xf2ede8;
const KELP = 0x2e7a4a;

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

/** Coral formation: rock base with branching staghorn, polyps and sea fans. */
function buildCoral(root: T.Group): T.Group[] {
  const { w, d } = UW_CORAL;
  const rock = mat(ROCK_GRAY, 0.9);
  mesh(root, new T.CylinderGeometry(w * 0.42, w * 0.55, 1.6, 36), rock, 0, 0.8, 0);
  mesh(root, new T.SphereGeometry(w * 0.32, 36, 24), rock, -w * 0.2, 1.2, w * 0.15);
  mesh(root, new T.SphereGeometry(w * 0.26, 32, 20), mat(ROCK_DARK, 0.9), w * 0.24, 1, -w * 0.18);
  const r = rand(77);
  const mats = [mat(CORAL_PINK, 0.6), mat(CORAL_ORANGE, 0.6), mat(CORAL_PURPLE, 0.6)];
  // Staghorn branches: tapered trunks splitting into tipped fingers.
  for (let b = 0; b < 9; b++) {
    const bx = -w * 0.3 + (b % 3) * w * 0.3 + (r() - 0.5);
    const bz = -w * 0.3 + Math.floor(b / 3) * w * 0.3 + (r() - 0.5);
    const h = 3.5 + r() * 2.5;
    const material = mats[b % 3];
    const trunk = mesh(root, new T.CylinderGeometry(0.22, 0.42, h, 14), material, bx, 1.4 + h / 2, bz);
    trunk.rotation.set((r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4);
    for (let f = 0; f < 4; f++) {
      const fh = 1.2 + r() * 1.4;
      const finger = mesh(root, new T.CylinderGeometry(0.09, 0.16, fh, 10),
        material, bx + (r() - 0.5) * 1.6, 1.4 + h * 0.55 + r() * h * 0.35, bz + (r() - 0.5) * 1.6);
      finger.rotation.set((r() - 0.5) * 1.1, r() * Math.PI * 2, (r() - 0.5) * 1.1);
      mesh(root, new T.SphereGeometry(0.16, 14, 10), mat(PEARL, 0.4),
        finger.position.x, finger.position.y + fh * 0.45, finger.position.z);
    }
  }
  // Polyps: glowing bud clusters studding the rock.
  for (let i = 0; i < 22; i++) {
    const px = -w * 0.4 + r() * w * 0.8;
    const pz = -d * 0.4 + r() * d * 0.8;
    mesh(root, new T.SphereGeometry(0.22 + r() * 0.18, 20, 14),
      mat(GLOW_CYAN, 0.35, { emissive: GLOW_CYAN, emissiveIntensity: 1.1 }),
      px, 1.6 + r() * 1.4, pz);
  }
  // Sea fans: rippled lattice planes on the flanks.
  for (const side of [-1, 1]) {
    const fan = mesh(root, new T.PlaneGeometry(3.4, 3, 10, 8),
      mat(CORAL_PURPLE, 0.65, { side: T.DoubleSide }), side * (w / 2 - 0.6), 3.2, -1 + side);
    fan.rotation.y = side * 0.5;
    const pos = fan.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++)
      pos.setZ(i, Math.sin(pos.getX(i) * 2.2) * 0.22);
    fan.geometry.computeVertexNormals();
    mesh(root, new T.CylinderGeometry(0.12, 0.2, 2.2, 10), mats[2], side * (w / 2 - 0.6), 1.2, -1 + side);
  }
  // Barnacle crust and drifting spores.
  for (let i = 0; i < 14; i++)
    mesh(root, new T.ConeGeometry(0.22, 0.4, 12), mat(0xcfc4ae, 0.9),
      -w * 0.4 + r() * w * 0.8, 1.7, -d * 0.4 + r() * d * 0.8);
  return [];
}

/** Shipwreck hull: listing wreck with ribs, mast, wheel and cargo. */
function buildHull(root: T.Group): T.Group[] {
  const { w, d } = UW_HULL;
  const wood = mat(WOOD, 0.9);
  const dark = mat(WOOD_DARK, 0.9);
  const list = new T.Group();
  list.rotation.z = 0.12;
  list.rotation.x = -0.05;
  root.add(list);
  // Keel and hull shell: curved strakes over exposed ribs.
  mesh(list, new T.BoxGeometry(w, 1, 1.4), dark, 0, 0.7, 0);
  for (let i = 0; i < 12; i++) {
    const rib = mesh(list, new T.TorusGeometry(3.6, 0.35, 12, 40, Math.PI), wood,
      -w / 2 + 1.5 + i * ((w - 3) / 11), 1.2, 0);
    rib.rotation.y = Math.PI / 2;
  }
  for (const side of [-1, 1]) {
    for (let s = 0; s < 5; s++) {
      const strake = mesh(list, new T.BoxGeometry(w * 0.92, 0.55, 0.3), s % 2 ? wood : dark,
        0, 1.8 + s * 1.05, side * (3.4 - s * 0.42));
      strake.rotation.x = side * (0.12 + s * 0.06);
    }
  }
  // Deck, broken mast with yard and crow's nest, ship's wheel.
  mesh(list, new T.BoxGeometry(w * 0.8, 0.4, 5.6), wood, 0, 4.4, 0);
  const mast = mesh(list, new T.CylinderGeometry(0.35, 0.5, 11, 24), dark, -w * 0.1, 9, 0);
  mast.rotation.z = 0.18;
  const yard = mesh(list, new T.CylinderGeometry(0.16, 0.16, 7, 16), wood, -w * 0.1 + 1, 12.4, 0);
  yard.rotation.z = Math.PI / 2 + 0.35;
  mesh(list, new T.CylinderGeometry(1.1, 0.8, 1.2, 24), wood, -w * 0.1 + 0.4, 10.6, 0);
  mesh(list, new T.TorusGeometry(1.1, 0.12, 10, 36), dark, -w * 0.1 + 0.4, 11.2, 0).rotation.x = Math.PI / 2;
  const wheel = new T.Group();
  wheel.position.set(w * 0.28, 6.4, 0);
  wheel.rotation.y = Math.PI / 2;
  const hub = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 0.5, 20), dark);
  hub.rotation.x = Math.PI / 2;
  hub.castShadow = true;
  wheel.add(hub);
  const rim = new T.Mesh(new T.TorusGeometry(1.2, 0.12, 12, 48), wood);
  rim.castShadow = true;
  wheel.add(rim);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const spoke = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 3, 10), wood);
    spoke.rotation.z = a;
    spoke.castShadow = true;
    wheel.add(spoke);
  }
  list.add(wheel);
  // Portholes, anchor, cargo and barnacles.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const px = -w * 0.38 + i * w * 0.15;
      mesh(list, new T.TorusGeometry(0.45, 0.1, 10, 28), mat(STEEL, 0.4, { metalness: 0.7 }), px, 3.4, side * 3.55);
      mesh(list, new T.CircleGeometry(0.42, 28), mat(0x0e1a24, 0.3), px, 3.4, side * 3.56)
        .rotation.y = side > 0 ? 0 : Math.PI;
    }
  }
  const anchor = new T.Group();
  anchor.position.set(w * 0.42, 1.6, d / 2 + 1.5);
  const shank = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 4.4, 16), mat(STEEL, 0.45, { metalness: 0.7 }));
  shank.castShadow = true;
  anchor.add(shank);
  const stock = new T.Mesh(new T.BoxGeometry(2.2, 0.25, 0.25), dark);
  stock.position.y = 1.8;
  anchor.add(stock);
  for (const side of [-1, 1]) {
    const arm = new T.Mesh(new T.TorusGeometry(1, 0.16, 10, 24, Math.PI * 0.7), shank.material);
    arm.position.set(side * 0.7, -1.6, 0);
    arm.rotation.z = side > 0 ? Math.PI * 0.65 : Math.PI * -0.15;
    anchor.add(arm);
  }
  root.add(anchor);
  const r = rand(913);
  for (let i = 0; i < 8; i++) {
    const cx = -w * 0.3 + r() * w * 0.6;
    mesh(list, new T.BoxGeometry(1.4, 1.4, 1.4), i % 2 ? wood : dark, cx, 5.3, (r() - 0.5) * 3);
    mesh(list, new T.CylinderGeometry(0.55, 0.55, 1.4, 24), dark, cx + 1, 5.1, (r() - 0.5) * 3);
  }
  for (let i = 0; i < 20; i++)
    mesh(root, new T.SphereGeometry(0.2 + r() * 0.2, 16, 12), mat(0xcfc4ae, 0.9),
      -w * 0.45 + r() * w * 0.9, 0.4 + r() * 1.4, (r() < 0.5 ? -1 : 1) * (3.2 + r() * 0.6));
  return [];
}

/** Bioluminescent plant: glowing fronds, spore orbs and a pulsing crown. */
function buildBiolum(root: T.Group): T.Group[] {
  const { w } = UW_BIOLUM;
  mesh(root, new T.CylinderGeometry(1.6, 2.2, 1, 32), mat(ROCK_DARK, 0.9), 0, 0.5, 0);
  mesh(root, new T.TorusGeometry(1.9, 0.22, 12, 48), mat(ROCK_GRAY, 0.9), 0, 1, 0).rotation.x = Math.PI / 2;
  const r = rand(151);
  const frondMat = mat(KELP, 0.7, { side: T.DoubleSide });
  // Tall fronds whipping upward from the mound.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + r() * 0.4;
    const h = 3 + r() * 2.4;
    const frond = mesh(root, new T.PlaneGeometry(0.7, h, 1, 8), frondMat,
      Math.cos(a) * 1.1, 1 + h / 2, Math.sin(a) * 1.1);
    frond.rotation.y = -a + Math.PI / 2;
    frond.rotation.x = (r() - 0.5) * 0.5;
    const pos = frond.geometry.attributes.position;
    for (let v = 0; v < pos.count; v++)
      pos.setX(v, pos.getX(v) + Math.sin(pos.getY(v) * 1.8) * 0.3);
    frond.geometry.computeVertexNormals();
  }
  // Spore orbs: glassy glowing spheres on curved stalks.
  const orbMat = mat(GLOW_GREEN, 0.25, { emissive: GLOW_GREEN, emissiveIntensity: 1.8 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const tilt = 0.5 + r() * 0.5;
    const stalk = mesh(root, new T.CylinderGeometry(0.09, 0.14, 3.4, 12),
      mat(0x1f5a34, 0.8), Math.cos(a) * 0.9, 2.2, Math.sin(a) * 0.9);
    stalk.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);
    const ox = Math.cos(a) * (0.9 + Math.sin(tilt) * 1.7);
    const oz = Math.sin(a) * (0.9 + Math.sin(tilt) * 1.7);
    mesh(root, new T.SphereGeometry(0.55 + r() * 0.25, 36, 24), orbMat, ox, 2.2 + Math.cos(tilt) * 1.7, oz);
    mesh(root, new T.TorusGeometry(0.72 + r() * 0.25, 0.05, 8, 40),
      mat(GLOW_CYAN, 0.3, { emissive: GLOW_CYAN, emissiveIntensity: 1.4 }), ox, 2.2 + Math.cos(tilt) * 1.7, oz)
      .rotation.x = Math.PI / 2 + (r() - 0.5) * 0.6;
  }
  // Crown: layered petals around a bright heart.
  mesh(root, new T.SphereGeometry(0.9, 48, 32),
    mat(GLOW_CYAN, 0.2, { emissive: GLOW_CYAN, emissiveIntensity: 2.4 }), 0, 4.6, 0);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const petal = mesh(root, new T.ConeGeometry(0.4, 1.8, 16),
      mat(CORAL_PURPLE, 0.55, { emissive: CORAL_PURPLE, emissiveIntensity: 0.5 }),
      Math.cos(a) * 1.1, 4, Math.sin(a) * 1.1);
    petal.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7);
  }
  void w;
  return [];
}

/** Sunken column: fluted pillar with steps, capital, barnacles and kelp. */
function buildColumn(root: T.Group): T.Group[] {
  const { w, h } = UW_COLUMN;
  const stone = mat(0xb8b0a0, 0.85);
  const stoneDark = mat(0x8a8478, 0.9);
  // Stepped plinth.
  mesh(root, new T.BoxGeometry(w + 2.4, 0.8, w + 2.4), stoneDark, 0, 0.4, 0);
  mesh(root, new T.BoxGeometry(w + 1.4, 0.8, w + 1.4), stone, 0, 1.2, 0);
  mesh(root, new T.CylinderGeometry(w * 0.42, w * 0.5, 0.9, 40), stoneDark, 0, 2, 0);
  // Fluted shaft: high-segment drum with recessed groove strips.
  const shaftH = h - 5;
  mesh(root, new T.CylinderGeometry(w * 0.36, w * 0.42, shaftH, 64), stone, 0, 2.4 + shaftH / 2, 0);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    mesh(root, new T.BoxGeometry(0.18, shaftH * 0.96, 0.18), stoneDark,
      Math.cos(a) * w * 0.375, 2.4 + shaftH / 2, Math.sin(a) * w * 0.375);
  }
  // Capital: abacus slabs, volute scrolls and egg-and-dart ring.
  const capY = 2.4 + shaftH;
  mesh(root, new T.CylinderGeometry(w * 0.55, w * 0.38, 1, 40), stone, 0, capY + 0.5, 0);
  mesh(root, new T.BoxGeometry(w + 1.2, 0.7, w + 1.2), stone, 0, capY + 1.3, 0);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    const scroll = mesh(root, new T.TorusGeometry(0.55, 0.22, 14, 32), stoneDark,
      sx * w * 0.42, capY + 0.4, sz * w * 0.42);
    scroll.rotation.y = sx * sz * Math.PI / 4;
    mesh(root, new T.SphereGeometry(0.24, 20, 14), stone, sx * w * 0.42, capY + 0.4, sz * w * 0.42);
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    mesh(root, new T.SphereGeometry(0.16, 14, 10), stoneDark,
      Math.cos(a) * w * 0.47, capY - 0.1, Math.sin(a) * w * 0.47);
  }
  // Wreck dressing: barnacle colonies, kelp streamers and a fallen chip.
  const r = rand(313);
  for (let i = 0; i < 40; i++) {
    const a = r() * Math.PI * 2;
    const rr = w * 0.38 + r() * 0.2;
    mesh(root, new T.ConeGeometry(0.14 + r() * 0.12, 0.35, 10), mat(0xcfc4ae, 0.9),
      Math.cos(a) * rr, 1 + r() * (shaftH - 1), Math.sin(a) * rr);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const strand = mesh(root, new T.PlaneGeometry(0.5, 4 + r() * 2, 1, 6),
      mat(KELP, 0.75, { side: T.DoubleSide }), Math.cos(a) * (w * 0.4), capY - 2.5, Math.sin(a) * (w * 0.4));
    strand.rotation.y = -a;
  }
  const chip = mesh(root, new T.BoxGeometry(1.6, 0.9, 1.1), stoneDark, w + 1, 0.45, 1.5);
  chip.rotation.y = 0.6;
  return [];
}

/**
 * Glass tunnel: drive-through aquarium arch with rib frames, glass panels,
 * circling fish and kelp beds outside the glass.
 */
function buildTunnel(root: T.Group): T.Group[] {
  const { postW, postH, postD, postX } = UW_TUNNEL;
  const steel = mat(STEEL, 0.4, { metalness: 0.7 });
  const glass = mat(0x9fd4e8, 0.15, { metalness: 0.3, transparent: true, opacity: 0.35, side: T.DoubleSide });
  // Foot posts with base plates (the solid colliders).
  for (const side of [-1, 1]) {
    mesh(root, new T.BoxGeometry(postW + 1.2, 0.5, postD + 1), mat(ROCK_DARK, 0.9), side * postX, 0.25, 0);
    mesh(root, new T.BoxGeometry(postW, postH, postD), steel, side * postX, postH / 2, 0);
    for (let i = 0; i < 5; i++)
      mesh(root, new T.BoxGeometry(postW + 0.5, 0.3, 1), steel, side * postX, 1.5 + i * 1.6, -postD / 2 + 1 + i * ((postD - 2) / 4));
  }
  // Arch ribs over the roadway with glass panels between them.
  const ribs = 7;
  for (let i = 0; i < ribs; i++) {
    const z = -postD / 2 + (i * postD) / (ribs - 1);
    const rib = mesh(root, new T.TorusGeometry(postX, 0.35, 14, 48, Math.PI), steel, 0, postH - 2, z);
    rib.rotation.y = Math.PI / 2;
  }
  const shell = mesh(root, new T.CylinderGeometry(postX + 0.3, postX + 0.3, postD, 48, 4, true, 0, Math.PI), glass, 0, postH - 2, 0);
  shell.rotation.z = Math.PI / 2;
  shell.rotation.y = Math.PI / 2;
  shell.castShadow = false;
  // Bolt rows along every rib foot.
  for (const side of [-1, 1]) {
    for (let i = 0; i < ribs; i++) {
      const z = -postD / 2 + (i * postD) / (ribs - 1);
      mesh(root, new T.SphereGeometry(0.16, 14, 10), steel, side * postX, postH - 1.6, z);
      mesh(root, new T.SphereGeometry(0.16, 14, 10), steel, side * (postX - 0.6), postH - 0.6, z);
    }
  }
  // Fish circling outside the glass and kelp beds at the feet.
  const r = rand(271);
  const fishMat = mat(0xe86a1d, 0.5);
  for (let i = 0; i < 10; i++) {
    const side = i % 2 ? 1 : -1;
    const fx = side * (postX + 2.5 + r() * 2);
    const fy = 2 + r() * 5;
    const fz = -postD / 2 + r() * postD;
    const body = mesh(root, new T.SphereGeometry(0.5, 24, 16), fishMat, fx, fy, fz);
    body.scale.set(1.8, 1, 0.8);
    const tail = mesh(root, new T.ConeGeometry(0.35, 0.8, 12), fishMat, fx - side * 1.2, fy, fz);
    tail.rotation.z = side * Math.PI / 2;
  }
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1;
    mesh(root, new T.CylinderGeometry(0.1, 0.16, 3 + r() * 2, 10), mat(KELP, 0.8),
      side * (postX + 1.5 + r()), 1.5, -postD / 2 + r() * postD);
  }
  return [];
}

/**
 * Clam snapper: giant clam bedded between two rocks. The dungeon view
 * raises the top shell on the snap cycle; the bed rocks stay solid.
 */
function buildClam(root: T.Group): T.Group[] {
  const { w, h, d, x } = CLAM_BED;
  const shellMat = mat(0xb87a9a, 0.55);
  const shellDark = mat(0x7a4a62, 0.6);
  for (const side of [-1, 1]) {
    mesh(root, new T.BoxGeometry(w, h, d), mat(ROCK_GRAY, 0.9), side * x, h / 2, 0);
    mesh(root, new T.SphereGeometry(1.4, 24, 16), mat(ROCK_DARK, 0.9), side * (x + 1.2), h + 0.4, 1);
    mesh(root, new T.SphereGeometry(1.1, 20, 14), mat(ROCK_DARK, 0.9), side * (x - 1), h + 0.2, -1.5);
  }
  // Bottom shell: ridged fan half-buried in the sand bar.
  mesh(root, new T.CylinderGeometry(x, x + 1, 1.2, 36), mat(0xc2b280, 0.95), 0, 0.6, 0);
  const bottom = mesh(root, new T.SphereGeometry(5.2, 56, 28, 0, Math.PI * 2, 0, Math.PI / 2), shellDark, 0, 1, 0);
  bottom.rotation.x = Math.PI;
  bottom.scale.set(1.15, 0.55, 1);
  for (let i = 0; i < 14; i++) {
    const a = (i / 13) * Math.PI - Math.PI / 2;
    const ridge = mesh(root, new T.TorusGeometry(4.4, 0.22, 10, 40, Math.PI / 2), shellMat,
      Math.sin(a) * 1.2, 1.2, Math.cos(a) * 1.2);
    ridge.rotation.y = -a;
    ridge.rotation.x = Math.PI / 2;
  }
  // Mantle glow and pearl bed inside the gape.
  mesh(root, new T.SphereGeometry(3.4, 40, 24),
    mat(GLOW_CYAN, 0.4, { emissive: GLOW_CYAN, emissiveIntensity: 0.9 }), 0, 2.2, 0).scale.set(1.1, 0.35, 0.9);
  const r = rand(419);
  for (let i = 0; i < 6; i++)
    mesh(root, new T.SphereGeometry(0.45 + r() * 0.2, 24, 16),
      mat(PEARL, 0.25, { metalness: 0.35 }), -2 + r() * 4, 2.6, -1.5 + r() * 3);
  // Top shell pivot: slams down on the snap cycle.
  const shell = new T.Group();
  const dome = new T.Mesh(new T.SphereGeometry(5.4, 56, 28, 0, Math.PI * 2, 0, Math.PI / 2), shellMat);
  dome.scale.set(1.15, 0.6, 1);
  dome.castShadow = true;
  dome.receiveShadow = true;
  shell.add(dome);
  for (let i = 0; i < 14; i++) {
    const a = (i / 13) * Math.PI - Math.PI / 2;
    const ridge = new T.Mesh(new T.TorusGeometry(4.6, 0.24, 10, 40, Math.PI / 2), shellDark);
    ridge.position.set(Math.sin(a) * 1.2, 0.4, Math.cos(a) * 1.2);
    ridge.rotation.y = -a;
    ridge.rotation.x = -Math.PI / 2;
    ridge.castShadow = true;
    shell.add(ridge);
  }
  for (let i = 0; i < 18; i++) {
    const a = (i / 17) * Math.PI * 2;
    const tooth = new T.Mesh(new T.ConeGeometry(0.28, 1.1, 12), mat(PEARL, 0.4));
    tooth.position.set(Math.cos(a) * 5.6, -0.9, Math.sin(a) * 5.6);
    tooth.rotation.x = Math.PI;
    tooth.castShadow = true;
    shell.add(tooth);
  }
  const hinge = new T.Mesh(new T.CylinderGeometry(0.8, 0.8, 3.4, 24), shellDark);
  hinge.rotation.x = Math.PI / 2;
  hinge.position.set(0, 0.6, -5.4);
  shell.add(hinge);
  shell.position.y = 8;
  root.add(shell);
  return [shell];
}

/**
 * Eel arc: a moray coiled in a shock pool. Returns the arc pivot, hidden
 * until a discharge lands (the dungeon view flashes it like a storm bolt).
 */
function buildEel(root: T.Group): T.Group[] {
  const pool = mesh(root, new T.CircleGeometry(6.4, 56),
    mat(0x1a5a7a, 0.25, { metalness: 0.35, emissive: 0x0e3a5e, emissiveIntensity: 0.7 }), 0, 0.12, 0);
  pool.rotation.x = -Math.PI / 2;
  pool.receiveShadow = true;
  mesh(root, new T.TorusGeometry(6.4, 0.3, 12, 64), mat(ROCK_DARK, 0.9), 0, 0.2, 0).rotation.x = Math.PI / 2;
  // Coiled moray: tapering body rings rising to a fanged head.
  const skin = mat(0x3d6e35, 0.6);
  const belly = mat(0xc9d46a, 0.6);
  const coils: [number, number, number][] = [[2.6, 1, 0.5], [1.4, 1.7, 1.6], [0, 2.4, 1.2]];
  for (const [cx, cy, cz] of coils) {
    const ring = mesh(root, new T.TorusGeometry(1.7, 0.75, 20, 44), skin, cx, cy, cz);
    ring.rotation.x = Math.PI / 2;
  }
  const neck = mesh(root, new T.CylinderGeometry(0.7, 0.85, 2.6, 28), skin, -1.2, 3.4, -0.8);
  neck.rotation.z = 0.35;
  neck.rotation.x = -0.2;
  const head = mesh(root, new T.SphereGeometry(1.1, 40, 28), skin, -2, 4.6, -1.2);
  head.scale.set(1.3, 1, 0.9);
  mesh(root, new T.SphereGeometry(0.95, 32, 20), belly, -2, 4.3, -1.2).scale.set(1.25, 0.7, 0.85);
  const jaw = mesh(root, new T.BoxGeometry(1.6, 0.35, 1.1), belly, -2.9, 4.1, -1.2);
  jaw.rotation.z = -0.25;
  for (const side of [-1, 1]) {
    mesh(root, new T.SphereGeometry(0.22, 20, 14), mat(0xf2e83c, 0.3, { emissive: 0xd8c53a, emissiveIntensity: 1.6 }),
      -1.7, 5, -1.2 + side * 0.75);
    for (let f = 0; f < 4; f++)
      mesh(root, new T.ConeGeometry(0.09, 0.5, 10), mat(PEARL, 0.35),
        -3.5 + f * 0.35, 4.35, -1.2 + side * 0.45).rotation.x = Math.PI;
  }
  const fin = mesh(root, new T.ConeGeometry(0.5, 2.2, 16), skin, -1.2, 5.6, -1.2);
  fin.scale.set(1, 1, 0.3);
  // Dorsal charge nubs glowing before the strike.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    mesh(root, new T.SphereGeometry(0.28, 20, 14),
      mat(GLOW_CYAN, 0.3, { emissive: GLOW_CYAN, emissiveIntensity: 2 }), Math.cos(a) * 3.4, 1, Math.sin(a) * 3.4);
  }
  // Jagged arc, hidden until a discharge lands.
  const arc = new T.Group();
  const arcMat = mat(0xcfe8ff, 0.2, { emissive: 0x6ac8ff, emissiveIntensity: 3 });
  const segs = 7;
  let ax = 0, az = 0;
  const r = rand(587);
  for (let i = 0; i < segs; i++) {
    const y0 = 9 - (i * 9) / segs;
    const y1 = 9 - ((i + 1) * 9) / segs;
    const nx = (r() - 0.5) * 3, nz = (r() - 0.5) * 3;
    const segLen = Math.hypot(nx - ax, y1 - y0, nz - az);
    const seg = new T.Mesh(new T.CylinderGeometry(0.2, 0.28, segLen, 12), arcMat);
    seg.position.set((ax + nx) / 2, (y0 + y1) / 2, (az + nz) / 2);
    seg.lookAt(nx, y1, nz);
    seg.rotateX(Math.PI / 2);
    arc.add(seg);
    ax = nx;
    az = nz;
  }
  const crown = new T.Mesh(new T.SphereGeometry(1.2, 28, 20), arcMat);
  crown.position.y = 9.4;
  arc.add(crown);
  const shock = new T.Mesh(new T.TorusGeometry(5.6, 0.35, 12, 64), arcMat);
  shock.rotation.x = Math.PI / 2;
  shock.position.y = 0.5;
  arc.add(shock);
  arc.visible = false;
  root.add(arc);
  return [arc];
}

/**
 * Bubble geyser: vent mound, pulsing target ring, shell and burst flash.
 * The shell arcs from the vent mouth to local +Z * range (the aim).
 */
function buildGeyser(root: T.Group): T.Group[] {
  const { w, h } = GEYSER_BASE;
  const rock = mat(ROCK_GRAY, 0.9);
  mesh(root, new T.CylinderGeometry(w + 1.6, w + 2.6, 1.2, 36), rock, 0, 0.6, 0);
  mesh(root, new T.CylinderGeometry(w / 2 + 0.4, w / 2 + 1, h, 32), rock, 0, h / 2 + 0.8, 0);
  const mouth = mesh(root, new T.TorusGeometry(w / 2 + 0.3, 0.3, 14, 44), mat(ROCK_DARK, 0.9), 0, h + 0.8, 0);
  mouth.rotation.x = Math.PI / 2;
  mesh(root, new T.CircleGeometry(w / 2 + 0.2, 36),
    mat(GLOW_CYAN, 0.2, { emissive: GLOW_CYAN, emissiveIntensity: 2 }), 0, h + 0.85, 0).rotation.x = -Math.PI / 2;
  // Bubble column idling above the vent.
  const bubbleMat = mat(0xbfe8ff, 0.15, { metalness: 0.2, transparent: true, opacity: 0.7 });
  const r = rand(659);
  for (let i = 0; i < 16; i++)
    mesh(root, new T.SphereGeometry(0.2 + r() * 0.35, 24, 16), bubbleMat,
      (r() - 0.5) * 3, h + 1 + r() * 5, (r() - 0.5) * 3);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    mesh(root, new T.ConeGeometry(0.5, 1.6 + r(), 14), mat(CORAL_ORANGE, 0.6),
      Math.cos(a) * (w + 1.4), 1.4, Math.sin(a) * (w + 1.4));
  }
  const ring = new T.Mesh(new T.TorusGeometry(BUBBLE_GEYSER.radius, 0.22, 12, 64),
    mat(GLOW_CYAN, 0.3, { emissive: 0x2a9ac8, emissiveIntensity: 2 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 0.25, BUBBLE_GEYSER.range);
  root.add(ring);
  const shell = new T.Group();
  const shellBall = new T.Mesh(new T.SphereGeometry(1.1, 32, 24), bubbleMat);
  shellBall.castShadow = true;
  shell.add(shellBall);
  const shellCore = new T.Mesh(new T.SphereGeometry(0.55, 24, 18),
    mat(GLOW_CYAN, 0.2, { emissive: GLOW_CYAN, emissiveIntensity: 2.6 }));
  shell.add(shellCore);
  shell.visible = false;
  root.add(shell);
  const flash = new T.Group();
  const flashBall = new T.Mesh(new T.SphereGeometry(BUBBLE_GEYSER.radius, 40, 28),
    mat(0xbfe8ff, 0.3, { emissive: 0x6ac8ff, emissiveIntensity: 3, transparent: true, opacity: 0.85 }));
  flashBall.castShadow = false;
  flash.add(flashBall);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const drop = new T.Mesh(new T.SphereGeometry(0.5, 20, 14), bubbleMat);
    drop.position.set(Math.cos(a) * BUBBLE_GEYSER.radius * 0.8, 1 + (i % 3), Math.sin(a) * BUBBLE_GEYSER.radius * 0.8);
    flash.add(drop);
  }
  flash.position.set(0, 1.5, BUBBLE_GEYSER.range);
  flash.visible = false;
  root.add(flash);
  return [shell, flash];
}

export function buildUnderwaterDecor(root: T.Group, kind: UnderwaterKind): T.Group[] {
  if (kind === "coral-formation") return buildCoral(root);
  if (kind === "shipwreck-hull") return buildHull(root);
  if (kind === "biolum-plant") return buildBiolum(root);
  if (kind === "sunken-column") return buildColumn(root);
  return buildTunnel(root);
}

/** Underwater decor rests; hazard motion lives in the dungeon-view poses. */
export function poseUnderwaterDecor(_kind: UnderwaterKind, _pivots: T.Group[], _time: number) {
  // Static: coral, wrecks, plants, columns and tunnels hold their pose.
}

export function buildUnderwaterHazard(root: T.Group, kind: UnderwaterHazardKind): T.Group[] {
  if (kind === "clam-snapper") return buildClam(root);
  if (kind === "eel-arc") return buildEel(root);
  return buildGeyser(root);
}
