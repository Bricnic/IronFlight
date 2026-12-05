import * as T from "three";
import type { SakuraHazardKind, SakuraKind } from "./custom-level";
import {
  HANABI,
  HANABI_BASE,
  LEAPING_KOI,
  PETAL_GUST,
  SAKURA_BAMBOO,
  SAKURA_LANTERN,
  SAKURA_POND,
  SAKURA_TORII,
  SAKURA_TREE,
} from "./dungeon-hazards";

const mat = (color: number, roughness = 0.6, extra: T.MeshStandardMaterialParameters = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness: 0.1, ...extra });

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

const VERMILION = 0xc73e1d;
const DARK_RED = 0x7a2313;
const BLOSSOM = 0xf4a7c3;
const BLOSSOM_DEEP = 0xe87aa8;
const BLOSSOM_PALE = 0xfbd3e4;
const BARK = 0x4a3428;
const STONE = 0x9a958c;
const STONE_DARK = 0x6e6a62;
const BAMBOO = 0x4d7a35;
const BAMBOO_LIGHT = 0x6fa04f;
const WATER = 0x2b7de2;
const KOI_ORANGE = 0xe86a1d;
const KOI_WHITE = 0xf2ede0;

/** Deterministic scatter so every tree shares the same silhouette language. */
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

/** Cherry-blossom tree: gnarled trunk, limbs, and layered petal canopy. */
function buildTree(root: T.Group): T.Group[] {
  const bark = mat(BARK, 0.9);
  mesh(root, new T.CylinderGeometry(0.7, 1.1, SAKURA_TREE.trunkH, 24), bark, 0, SAKURA_TREE.trunkH / 2, 0);
  const r = rand(77);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + r() * 0.6;
    const limb = mesh(root, new T.CylinderGeometry(0.28, 0.45, 4.6, 16), bark,
      Math.cos(a) * 1.6, SAKURA_TREE.trunkH - 0.6, Math.sin(a) * 1.6);
    limb.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7);
  }
  const pinks = [BLOSSOM, BLOSSOM_DEEP, BLOSSOM_PALE, BLOSSOM, BLOSSOM_DEEP, BLOSSOM_PALE];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + r() * 0.8;
    const rr = SAKURA_TREE.canopyR * (0.45 + r() * 0.35);
    mesh(root, new T.IcosahedronGeometry(rr, 4), mat(pinks[i % pinks.length], 0.75),
      Math.cos(a) * SAKURA_TREE.canopyR * 0.55,
      SAKURA_TREE.canopyY + (r() - 0.4) * 2.4,
      Math.sin(a) * SAKURA_TREE.canopyR * 0.55);
  }
  mesh(root, new T.IcosahedronGeometry(SAKURA_TREE.canopyR * 0.62, 4), mat(BLOSSOM_PALE, 0.75),
    0, SAKURA_TREE.canopyY + 1.6, 0);
  // Fallen-petal skirt ringing the trunk.
  const skirt = mesh(root, new T.CircleGeometry(3.4, 40), mat(BLOSSOM_PALE, 0.85), 0, 0.07, 0);
  skirt.rotation.x = -Math.PI / 2;
  return [];
}

/** Torii gate: vermilion posts, double lintels with upturned eaves. */
function buildTorii(root: T.Group): T.Group[] {
  const red = mat(VERMILION, 0.55);
  const dark = mat(DARK_RED, 0.6);
  const { postW, postH, postD, postX } = SAKURA_TORII;
  for (const side of [-1, 1]) {
    mesh(root, new T.CylinderGeometry(postW / 2, postW * 0.62, postH, 48), red, side * postX, postH / 2, 0);
    mesh(root, new T.CylinderGeometry(postW * 0.72, postW * 0.8, 0.7, 48), dark, side * postX, 0.35, 0);
    mesh(root, new T.BoxGeometry(postW + 1.6, 0.5, postD + 1.6), mat(STONE, 0.85), side * postX, 0.1, 0);
    const collar = mesh(root, new T.TorusGeometry(postW * 0.58, 0.14, 16, 48), dark, side * postX, postH - 1.4, 0);
    collar.rotation.x = Math.PI / 2;
  }
  // Hanging shimenawa rope with paper zigzags under the top lintel.
  const rope = mesh(root, new T.CylinderGeometry(0.16, 0.16, postX * 2 - 1, 20), mat(0x8a6a3a, 0.9), 0, postH - 0.4, 0);
  rope.rotation.z = Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const x = -postX + 2 + i * ((postX * 2 - 4) / 3);
    const shide = mesh(root, new T.BoxGeometry(0.28, 1.1, 0.08), mat(0xf2ede0, 0.8), x, postH - 1.1, 0);
    shide.rotation.z = (i % 2 ? -1 : 1) * 0.35;
  }
  // Top lintel with upturned eaves; second lintel ties the posts.
  mesh(root, new T.BoxGeometry(postX * 2 + 4.4, 1.1, postD + 0.6), dark, 0, postH + 0.4, 0);
  for (const side of [-1, 1]) {
    const eave = mesh(root, new T.BoxGeometry(2.2, 0.7, postD + 0.4), dark, side * (postX + 2.6), postH + 1.1, 0);
    eave.rotation.z = side * 0.28;
  }
  mesh(root, new T.BoxGeometry(postX * 2 + 0.6, 0.8, postD), red, 0, postH - 1.2, 0);
  mesh(root, new T.BoxGeometry(1.6, 1.1, 0.3), mat(0x2b2f34, 0.5), 0, postH - 0.4, postD / 2 + 0.05);
  return [];
}

/** Stone lantern: stacked base, pillar, glowing firebox, cap and jewel. */
function buildLantern(root: T.Group): T.Group[] {
  const stone = mat(STONE, 0.85);
  const dark = mat(STONE_DARK, 0.9);
  const glow = mat(0xffc46b, 0.4, { emissive: 0xff9a2a, emissiveIntensity: 1.6 });
  mesh(root, new T.BoxGeometry(2, 0.5, 2), dark, 0, 0.25, 0);
  mesh(root, new T.CylinderGeometry(1.15, 1.3, 0.35, 56), stone, 0, 0.65, 0);
  mesh(root, new T.CylinderGeometry(0.55, 0.7, 1.4, 48), stone, 0, 1.2, 0);
  const shaftRing = mesh(root, new T.TorusGeometry(0.62, 0.09, 12, 48), dark, 0, 1.2, 0);
  shaftRing.rotation.x = Math.PI / 2;
  mesh(root, new T.BoxGeometry(1.7, 0.4, 1.7), dark, 0, 2.1, 0);
  mesh(root, new T.BoxGeometry(1.3, 1.1, 1.3), stone, 0, 2.85, 0);
  for (const [x, z, ry] of [[0, 0.66, 0], [0, -0.66, Math.PI], [0.66, 0, Math.PI / 2], [-0.66, 0, -Math.PI / 2]] as const) {
    const win = mesh(root, new T.PlaneGeometry(0.7, 0.7), glow, x, 2.85, z);
    win.rotation.y = ry;
    const frame = mesh(root, new T.TorusGeometry(0.42, 0.05, 8, 28), dark, x, 2.85, z);
    if (ry === 0 || ry === Math.PI) frame.position.z = z > 0 ? 0.67 : -0.67;
    else frame.position.x = x > 0 ? 0.67 : -0.67;
    frame.rotation.y = ry;
  }
  const eave = mesh(root, new T.TorusGeometry(1.35, 0.16, 14, 64), dark, 0, 3.5, 0);
  eave.rotation.x = Math.PI / 2;
  mesh(root, new T.ConeGeometry(1.5, 0.9, 48), dark, 0, 3.95, 0);
  mesh(root, new T.SphereGeometry(0.32, 28, 20), stone, 0, 4.6, 0);
  return [];
}

/** Koi pond: still water, stone rim, lilies and circling carp. */
function buildPond(root: T.Group): T.Group[] {
  const water = mesh(root, new T.CircleGeometry(SAKURA_POND.r, 56),
    mat(WATER, 0.25, { metalness: 0.35, emissive: 0x123a6e, emissiveIntensity: 0.5 }), 0, 0.12, 0);
  water.rotation.x = -Math.PI / 2;
  const rim = mesh(root, new T.TorusGeometry(SAKURA_POND.r + 0.4, 0.55, 14, 64), mat(STONE, 0.85), 0, 0.3, 0);
  rim.rotation.x = Math.PI / 2;
  const r = rand(31);
  for (let i = 0; i < 8; i++) {
    const a = r() * Math.PI * 2, d = 1 + r() * (SAKURA_POND.r - 2);
    mesh(root, new T.CylinderGeometry(0.5 + r() * 0.4, 0.55 + r() * 0.4, 0.12, 18),
      mat(BAMBOO, 0.8), Math.cos(a) * d, 0.18, Math.sin(a) * d);
  }
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const koi = new T.Group();
    const body = new T.Mesh(new T.SphereGeometry(0.45, 20, 14),
      mat(i % 2 ? KOI_WHITE : KOI_ORANGE, 0.5));
    body.scale.set(1.8, 0.7, 0.8);
    body.castShadow = true;
    koi.add(body);
    const tail = new T.Mesh(new T.ConeGeometry(0.35, 0.9, 12), body.material);
    tail.rotation.z = Math.PI / 2;
    tail.position.x = -1.1;
    tail.castShadow = true;
    koi.add(tail);
    koi.position.set(Math.cos(a) * 3.4, 0.25, Math.sin(a) * 3.4);
    koi.rotation.y = -a + Math.PI / 2;
    root.add(koi);
  }
  return [];
}

/** Bamboo cluster: tall jointed culms with leaf sprays. */
function buildBamboo(root: T.Group): T.Group[] {
  const r = rand(53);
  for (let i = 0; i < 7; i++) {
    const x = (r() - 0.5) * SAKURA_BAMBOO.w;
    const z = (r() - 0.5) * SAKURA_BAMBOO.d;
    const h = SAKURA_BAMBOO.h * (0.75 + r() * 0.4);
    mesh(root, new T.CylinderGeometry(0.22, 0.3, h, 14), mat(BAMBOO, 0.7), x, h / 2, z);
    for (let j = 1; j <= 3; j++) {
      const ring = mesh(root, new T.TorusGeometry(0.3, 0.06, 8, 20), mat(BAMBOO_LIGHT, 0.7), x, (h / 4) * j, z);
      ring.rotation.x = Math.PI / 2;
    }
    for (let j = 0; j < 5; j++) {
      const leaf = mesh(root, new T.PlaneGeometry(0.5, 1.6),
        mat(BAMBOO_LIGHT, 0.7, { side: T.DoubleSide }),
        x + (r() - 0.5) * 1.6, h - 0.6 - r() * 1.6, z + (r() - 0.5) * 1.6);
      leaf.rotation.set(r() * 0.9 - 0.45, r() * Math.PI * 2, r() * 0.9 - 0.45);
    }
  }
  return [];
}

/**
 * Leaping koi: giant carp facing local +X (the leap axis). Returns the
 * body pivot; the dungeon view arcs it across the road each period.
 */
function buildKoi(root: T.Group): T.Group[] {
  const koi = new T.Group();
  const skin = mat(KOI_ORANGE, 0.45);
  const body = new T.Mesh(new T.SphereGeometry(1.5, 48, 32), skin);
  body.scale.set(2.2, 1, 0.9);
  body.castShadow = true;
  koi.add(body);
  const patch = new T.Mesh(new T.SphereGeometry(1.52, 32, 20, 0, Math.PI * 2, 0, 1.1),
    mat(KOI_WHITE, 0.45));
  patch.scale.set(2.2, 1, 0.9);
  patch.position.y = 0.25;
  patch.castShadow = true;
  koi.add(patch);
  const tail = new T.Mesh(new T.ConeGeometry(1.1, 2.2, 24), skin);
  tail.rotation.z = -Math.PI / 2;
  tail.scale.set(1, 1, 0.35);
  tail.position.x = -4.2;
  tail.castShadow = true;
  koi.add(tail);
  for (const side of [-1, 1]) {
    const fin = new T.Mesh(new T.ConeGeometry(0.5, 1.6, 16), skin);
    fin.rotation.set(side * 0.7, 0, Math.PI / 2 + side * 0.4);
    fin.scale.set(1, 1, 0.4);
    fin.position.set(0.4, -0.5, side * 1.1);
    fin.castShadow = true;
    koi.add(fin);
    const eye = new T.Mesh(new T.SphereGeometry(0.22, 16, 12), mat(0x1a1a1a, 0.3));
    eye.position.set(2.6, 0.45, side * 0.85);
    koi.add(eye);
  }
  for (const side of [-1, 1]) {
    const barbel = new T.Mesh(new T.CylinderGeometry(0.05, 0.02, 1.4, 8), skin);
    barbel.rotation.z = Math.PI / 2 + side * 0.25;
    barbel.position.set(3.6, -0.2, side * 0.4);
    koi.add(barbel);
  }
  koi.visible = false;
  root.add(koi);
  // Paired splash ponds mark the leap endpoints on the ground.
  for (const side of [-1, 1]) {
    const pool = new T.Mesh(new T.CircleGeometry(3.2, 36),
      mat(WATER, 0.25, { metalness: 0.35, emissive: 0x123a6e, emissiveIntensity: 0.5 }));
    pool.rotation.x = -Math.PI / 2;
    pool.position.set((side * LEAPING_KOI.span) / 2, 0.1, 0);
    pool.receiveShadow = true;
    root.add(pool);
  }
  return [koi];
}

/**
 * Hanabi mortar: launch tube, pulsing target ring, shell and blast flash.
 * The shell arcs from the tube mouth to local +Z * range (the aim).
 */
function buildHanabi(root: T.Group): T.Group[] {
  const iron = mat(0x2b2f34, 0.5, { metalness: 0.7 });
  const { w, h, d } = HANABI_BASE;
  mesh(root, new T.CylinderGeometry(w / 2 + 0.2, w / 2 + 0.5, 0.6, 28), iron, 0, 0.3, 0);
  mesh(root, new T.CylinderGeometry(w / 2, w / 2 + 0.15, h, 28), iron, 0, h / 2 + 0.4, 0);
  for (const y of [1.2, 2.2]) {
    const hoop = mesh(root, new T.TorusGeometry(w / 2 + 0.1, 0.09, 10, 36),
      mat(0xd8a833, 0.35, { metalness: 0.8 }), 0, y, 0);
    hoop.rotation.x = Math.PI / 2;
  }
  const ring = new T.Mesh(new T.TorusGeometry(HANABI.radius, 0.22, 12, 64),
    mat(0xff5a3c, 0.35, { emissive: 0xff3a1a, emissiveIntensity: 2 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 0.25, HANABI.range);
  root.add(ring);
  const shell = new T.Group();
  const shellBall = new T.Mesh(new T.SphereGeometry(0.7, 24, 18),
    mat(0xffd34d, 0.3, { emissive: 0xff9a2a, emissiveIntensity: 2.4 }));
  shellBall.castShadow = true;
  shell.add(shellBall);
  shell.visible = false;
  root.add(shell);
  const flash = new T.Group();
  const flashBall = new T.Mesh(new T.SphereGeometry(HANABI.radius, 32, 20),
    mat(0xffd34d, 0.3, { emissive: 0xff7a1a, emissiveIntensity: 3, transparent: true, opacity: 0.85 }));
  flashBall.castShadow = false;
  flash.add(flashBall);
  flash.position.set(0, 1.5, HANABI.range);
  flash.visible = false;
  root.add(flash);
  return [shell, flash];
}

/**
 * Torii slammer: torii frame with a heavy beam pivot. The dungeon view
 * drops the beam on the snap cycle; the posts stay solid.
 */
function buildSlammer(root: T.Group): T.Group[] {
  const red = mat(VERMILION, 0.55);
  const dark = mat(DARK_RED, 0.6);
  const { postW, postH, postD, postX } = SAKURA_TORII;
  for (const side of [-1, 1]) {
    mesh(root, new T.CylinderGeometry(postW / 2, postW * 0.62, postH, 48), red, side * postX, postH / 2, 0);
    mesh(root, new T.CylinderGeometry(postW * 0.72, postW * 0.8, 0.7, 48), dark, side * postX, 0.35, 0);
    mesh(root, new T.BoxGeometry(postW + 1.6, 0.5, postD + 1.6), mat(STONE, 0.85), side * postX, 0.1, 0);
    const collar = mesh(root, new T.TorusGeometry(postW * 0.58, 0.14, 16, 48), dark, side * postX, postH - 1.4, 0);
    collar.rotation.x = Math.PI / 2;
    const lamp = mesh(root, new T.SphereGeometry(0.55, 28, 20),
      mat(0xf2ede0, 0.5, { emissive: 0xffb03a, emissiveIntensity: 1.2 }), side * (postX - 1.6), postH - 2.6, 0);
    lamp.scale.set(1, 1.25, 1);
    mesh(root, new T.CylinderGeometry(0.06, 0.06, 1.6, 10), dark, side * (postX - 1.6), postH - 1.4, 0);
  }
  mesh(root, new T.BoxGeometry(postX * 2 + 4.4, 1.1, postD + 0.6), dark, 0, postH + 0.4, 0);
  for (const side of [-1, 1]) {
    const eave = mesh(root, new T.BoxGeometry(2.2, 0.7, postD + 0.4), dark, side * (postX + 2.6), postH + 1.1, 0);
    eave.rotation.z = side * 0.28;
  }
  const beam = new T.Group();
  const log = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, postX * 2 - 1.5, 40), red);
  log.rotation.z = Math.PI / 2;
  log.castShadow = true;
  log.receiveShadow = true;
  beam.add(log);
  for (const side of [-1, 1]) {
    const cap = new T.Mesh(new T.CylinderGeometry(1.15, 1.15, 0.5, 40), dark);
    cap.rotation.z = Math.PI / 2;
    cap.position.set(side * (postX - 1), 0, 0);
    cap.castShadow = true;
    beam.add(cap);
    const band = new T.Mesh(new T.TorusGeometry(1.12, 0.09, 12, 48),
      mat(0xd8a833, 0.35, { metalness: 0.8 }));
    band.rotation.y = Math.PI / 2;
    band.position.set(side * (postX - 2.2), 0, 0);
    beam.add(band);
    const rope = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 3, 10), mat(0x8a6a3a, 0.85));
    rope.position.set(side * (postX - 1), 2.2, 0);
    beam.add(rope);
  }
  beam.position.y = postH - 1;
  root.add(beam);
  return [beam];
}

/**
 * Petal gust: faint zone tint plus a streaming petal pivot the dungeon
 * view animates while the gust blows (local +Z is downstream).
 */
function buildGust(root: T.Group): T.Group[] {
  const tint = new T.Mesh(new T.PlaneGeometry(PETAL_GUST.halfW * 2, PETAL_GUST.halfD * 2),
    mat(BLOSSOM_PALE, 0.9, { transparent: true, opacity: 0.28 }));
  tint.rotation.x = -Math.PI / 2;
  tint.position.y = 0.09;
  tint.receiveShadow = true;
  root.add(tint);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    mesh(root, new T.CylinderGeometry(0.5, 0.65, 0.5, 32), mat(STONE, 0.85),
      sx * PETAL_GUST.halfW, 0.25, sz * PETAL_GUST.halfD);
    mesh(root, new T.CylinderGeometry(0.16, 0.2, 2.6, 24), mat(BARK, 0.85),
      sx * PETAL_GUST.halfW, 1.3, sz * PETAL_GUST.halfD);
    mesh(root, new T.SphereGeometry(0.42, 32, 24),
      mat(BLOSSOM, 0.4, { emissive: BLOSSOM_DEEP, emissiveIntensity: 1.2 }),
      sx * PETAL_GUST.halfW, 2.8, sz * PETAL_GUST.halfD);
  }
  const petals = new T.Group();
  const r = rand(913);
  const petalMat = mat(BLOSSOM_DEEP, 0.55, {
    side: T.DoubleSide,
    emissive: BLOSSOM_DEEP,
    emissiveIntensity: 0.55,
  });
  for (let i = 0; i < 44; i++) {
    const petal = new T.Mesh(new T.PlaneGeometry(0.85, 0.6), petalMat);
    // Individually posed every frame: exempt from geometry consolidation.
    petal.userData.animate = true;
    petals.add(petal);
  }
  petals.visible = false;
  root.add(petals);
  return [petals];
}

export function buildSakuraDecor(root: T.Group, kind: SakuraKind): T.Group[] {
  if (kind === "sakura-tree") return buildTree(root);
  if (kind === "torii-gate") return buildTorii(root);
  if (kind === "stone-lantern") return buildLantern(root);
  if (kind === "koi-pond") return buildPond(root);
  return buildBamboo(root);
}

/** Sakura decor rests; hazard motion lives in the dungeon-view poses. */
export function poseSakuraDecor(_kind: SakuraKind, _pivots: T.Group[], _time: number) {
  // Static: trees, gates, lanterns, ponds and bamboo hold their pose.
}

export function buildSakuraHazard(root: T.Group, kind: SakuraHazardKind): T.Group[] {
  if (kind === "leaping-koi") return buildKoi(root);
  if (kind === "hanabi-mortar") return buildHanabi(root);
  if (kind === "torii-slammer") return buildSlammer(root);
  return buildGust(root);
}
