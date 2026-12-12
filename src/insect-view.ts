import * as T from "three";
import type { InsectHazardKind, InsectKind } from "./custom-level";
import {
  CENTIPEDE,
  FLYTRAP_BED,
  FROG_GULP,
  IN_FLOWER,
  IN_GRASS,
  IN_HONEY,
  IN_LILY,
  IN_TWIG,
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

const LEAF_GREEN = 0x3f8a2a;
const LEAF_DARK = 0x2a5e1c;
const STEM_GREEN = 0x4da63a;
const SOIL = 0x4a3018;
const SOIL_DARK = 0x2e1d0c;
const HONEY_AMBER = 0xe8a833;
const HONEY_DEEP = 0xb87a1d;
const BEESWAX = 0xd8b84a;
const PETAL_PINK = 0xe85a9a;
const PETAL_WHITE = 0xf2ede0;
const POLLEN = 0xe8c53a;
const FROG_GREEN = 0x4da63a;
const FROG_BELLY = 0xc9d46a;
const TONGUE_RED = 0xd83a5a;
const CENTIPEDE_RUST = 0x8a4a1d;
const CENTIPEDE_DARK = 0x5e2f10;
const TWIG_BROWN = 0x6a4a28;
const DEW_BLUE = 0x9fd4e8;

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

/** Grass blade cluster: towering bent blades, dew beads and garden critters. */
function buildGrass(root: T.Group): T.Group[] {
  const { w } = IN_GRASS;
  const r = rand(41);
  mesh(root, new T.CylinderGeometry(w * 0.55, w * 0.7, 1.6, 36), mat(SOIL, 0.95), 0, 0.8, 0);
  mesh(root, new T.TorusGeometry(w * 0.62, 0.4, 12, 48), mat(SOIL_DARK, 0.95), 0, 1.5, 0).rotation.x = Math.PI / 2;
  const bladeMat = mat(LEAF_GREEN, 0.65, { side: T.DoubleSide });
  const ribMat = mat(LEAF_DARK, 0.7);
  // Fourteen whipping blades with ribs and seed heads.
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + r() * 0.5;
    const bx = Math.cos(a) * (0.6 + r() * 1.6);
    const bz = Math.sin(a) * (0.6 + r() * 1.6);
    const h = 11 + r() * 6;
    const blade = mesh(root, new T.PlaneGeometry(1.1, h, 3, 10), bladeMat, bx, 1.4 + h / 2, bz);
    blade.rotation.y = -a + Math.PI / 2;
    blade.rotation.x = (r() - 0.5) * 0.45;
    const pos = blade.geometry.attributes.position;
    for (let v = 0; v < pos.count; v++)
      pos.setX(v, pos.getX(v) * (1 - (pos.getY(v) / h + 0.5) * 0.75) + Math.sin(pos.getY(v) * 0.5) * 0.5);
    blade.geometry.computeVertexNormals();
    const rib = mesh(root, new T.CylinderGeometry(0.06, 0.1, h * 0.95, 8), ribMat, bx, 1.4 + h / 2, bz);
    rib.rotation.copy(blade.rotation);
    mesh(root, new T.ConeGeometry(0.28, 1.1, 12), mat(POLLEN, 0.6),
      bx + (r() - 0.5), 1.4 + h + 0.4, bz + (r() - 0.5));
    mesh(root, new T.CylinderGeometry(0.05, 0.07, 1, 8), ribMat, bx, 1.4 + h - 0.1, bz);
  }
  // Dew beads clinging to the blades.
  const dewMat = mat(DEW_BLUE, 0.1, { metalness: 0.3, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 12; i++)
    mesh(root, new T.SphereGeometry(0.28 + r() * 0.22, 24, 16), dewMat,
      -w * 0.4 + r() * w * 0.8, 2 + r() * 12, -w * 0.4 + r() * w * 0.8);
  // Pebbles, clover and a ladybug at the roots.
  for (let i = 0; i < 8; i++)
    mesh(root, new T.SphereGeometry(0.24 + r() * 0.2, 16, 12), mat(0x8a8f96, 0.9),
      -w * 0.45 + r() * w * 0.9, 1.7, -w * 0.45 + r() * w * 0.9);
  for (let i = 0; i < 5; i++) {
    const cx = -w * 0.35 + r() * w * 0.7, cz = -w * 0.35 + r() * w * 0.7;
    for (let l = 0; l < 3; l++) {
      const a = (l / 3) * Math.PI * 2;
      mesh(root, new T.SphereGeometry(0.4, 20, 14), mat(LEAF_DARK, 0.7),
        cx + Math.cos(a) * 0.4, 1.75, cz + Math.sin(a) * 0.4).scale.set(1, 0.25, 1);
    }
  }
  const bug = new T.Group();
  bug.position.set(w * 0.3, 2, w * 0.25);
  bug.rotation.y = 0.7;
  const shell = new T.Mesh(new T.SphereGeometry(0.55, 28, 20), mat(0xd82a2a, 0.4));
  shell.scale.set(1.2, 0.7, 1);
  shell.castShadow = true;
  bug.add(shell);
  const head = new T.Mesh(new T.SphereGeometry(0.25, 20, 14), mat(0x1a1a1a, 0.5));
  head.position.set(0.65, 0.05, 0);
  bug.add(head);
  for (const [dx, dz] of [[-0.2, 0.3], [-0.2, -0.3], [0.2, 0.35], [0.2, -0.35]] as const) {
    const dot = new T.Mesh(new T.SphereGeometry(0.09, 12, 8), mat(0x1a1a1a, 0.5));
    dot.position.set(dx, 0.32, dz);
    bug.add(dot);
  }
  root.add(bug);
  return [];
}

/**
 * Honeycomb wall: timber-framed beeswax comb with capped cells, open cells
 * brimming with honey, drips and foraging bees on both faces.
 */
function buildHoney(root: T.Group): T.Group[] {
  const { w, h, d } = IN_HONEY;
  const r = rand(97);
  mesh(root, new T.BoxGeometry(w, h, 0.8), mat(0x8a6a3a, 0.85), 0, h / 2, 0);
  const beamMat = mat(TWIG_BROWN, 0.9);
  for (const side of [-1, 1]) {
    mesh(root, new T.BoxGeometry(0.9, h + 0.6, d), beamMat, side * (w / 2 - 0.2), h / 2, 0);
    mesh(root, new T.BoxGeometry(w + 0.6, 0.9, d), beamMat, 0, h / 2 + side * (h / 2 - 0.2), 0);
    for (let i = 0; i < 6; i++)
      mesh(root, new T.SphereGeometry(0.16, 12, 8), mat(0x3a2818, 0.9),
        -w / 2 + 1 + i * ((w - 2) / 5), h / 2 + side * (h / 2 - 0.2), d / 2);
  }
  const waxMat = mat(BEESWAX, 0.6);
  const capMat = mat(0xc89838, 0.65);
  const honeyMat = mat(HONEY_AMBER, 0.25, { emissive: HONEY_DEEP, emissiveIntensity: 0.7 });
  const cols = 9, rows = 5;
  for (const face of [-1, 1]) {
    for (let cx = 0; cx < cols; cx++) {
      for (let cy = 0; cy < rows; cy++) {
        const px = -w / 2 + 1.4 + cx * ((w - 2.8) / (cols - 1));
        const py = h / 2 - 2.9 + cy * (5.8 / (rows - 1));
        const cell = mesh(root, new T.CylinderGeometry(0.62, 0.62, 0.5, 6, 1, true), waxMat,
          px, py, face * 0.55);
        cell.rotation.x = Math.PI / 2;
        (cell.material as T.MeshStandardMaterial).side = T.DoubleSide;
        mesh(root, new T.TorusGeometry(0.6, 0.09, 8, 6), capMat, px, py, face * 0.8);
        if ((cx + cy * 3 + (face > 0 ? 1 : 0)) % 3 === 0) {
          const honey = mesh(root, new T.CircleGeometry(0.5, 24), honeyMat, px, py, face * 0.62);
          if (face < 0) honey.rotation.y = Math.PI;
        } else {
          const cap = mesh(root, new T.CircleGeometry(0.52, 6), capMat, px, py, face * 0.78);
          if (face < 0) cap.rotation.y = Math.PI;
        }
      }
    }
  }
  // Honey drips oozing down the face.
  for (let i = 0; i < 10; i++) {
    const face = i % 2 ? 1 : -1;
    mesh(root, new T.SphereGeometry(0.18 + r() * 0.14, 20, 14), honeyMat,
      -w / 2 + 1 + r() * (w - 2), 1 + r() * (h - 2), face * 0.85).scale.set(1, 1.8, 0.7);
  }
  // Foraging bees with striped bodies and veined wings.
  for (let i = 0; i < 4; i++) {
    const face = i % 2 ? 1 : -1;
    const bee = new T.Group();
    bee.position.set(-w / 2 + 2 + r() * (w - 4), 1.5 + r() * (h - 2), face * 1.6);
    bee.rotation.y = face > 0 ? 0 : Math.PI;
    const body = new T.Mesh(new T.SphereGeometry(0.35, 24, 16), mat(0xe8c53a, 0.55));
    body.scale.set(1.3, 1, 1);
    body.castShadow = true;
    bee.add(body);
    for (const sx of [-0.15, 0.15]) {
      const stripe = new T.Mesh(new T.TorusGeometry(0.33, 0.06, 8, 24), mat(0x1a1a1a, 0.6));
      stripe.position.x = sx;
      stripe.rotation.y = Math.PI / 2;
      bee.add(stripe);
    }
    for (const side of [-1, 1]) {
      const wing = new T.Mesh(new T.CircleGeometry(0.3, 16),
        mat(0xd8ecf2, 0.2, { transparent: true, opacity: 0.6, side: T.DoubleSide }));
      wing.position.set(-0.05, 0.32, side * 0.18);
      wing.rotation.x = -Math.PI / 2 + side * 0.4;
      bee.add(wing);
    }
    root.add(bee);
  }
  void d;
  return [];
}

/** Flower stalk: a towering bloom with veined petals, stamens and visitors. */
function buildFlower(root: T.Group): T.Group[] {
  const { h } = IN_FLOWER;
  const r = rand(173);
  mesh(root, new T.CylinderGeometry(2.2, 3, 1.4, 32), mat(SOIL, 0.95), 0, 0.7, 0);
  mesh(root, new T.TorusGeometry(2.6, 0.3, 10, 40), mat(SOIL_DARK, 0.95), 0, 1.35, 0).rotation.x = Math.PI / 2;
  const stemH = h - 5;
  mesh(root, new T.CylinderGeometry(0.35, 0.55, stemH, 24), mat(STEM_GREEN, 0.7), 0, 1.4 + stemH / 2, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    mesh(root, new T.CylinderGeometry(0.05, 0.07, stemH * 0.9, 6), mat(LEAF_DARK, 0.75),
      Math.cos(a) * 0.42, 1.4 + stemH / 2, Math.sin(a) * 0.42);
  }
  // Clasping leaves up the stem.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const leaf = mesh(root, new T.SphereGeometry(1.3, 28, 18), mat(i % 2 ? LEAF_GREEN : LEAF_DARK, 0.65),
      Math.cos(a) * 1.4, 3 + i * 2.2, Math.sin(a) * 1.4);
    leaf.scale.set(1.4, 0.28, 0.8);
    leaf.rotation.y = -a;
  }
  // The bloom: layered petals around a pollen heart.
  const bloomY = 1.4 + stemH;
  mesh(root, new T.SphereGeometry(0.8, 24, 16), mat(STEM_GREEN, 0.7), 0, bloomY - 0.6, 0);
  for (let ring = 0; ring < 2; ring++) {
    const count = ring ? 8 : 12;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + ring * 0.26;
      const petal = mesh(root, new T.SphereGeometry(ring ? 0.95 : 1.15, 32, 20),
        mat(ring ? PETAL_WHITE : PETAL_PINK, 0.5), Math.cos(a) * (ring ? 1.5 : 2.4), bloomY + ring * 0.5, Math.sin(a) * (ring ? 1.5 : 2.4));
      petal.scale.set(1.5, 0.22, 0.75);
      petal.rotation.y = -a;
      petal.rotation.z = ring ? 0.5 : 0.15;
    }
  }
  mesh(root, new T.SphereGeometry(1.1, 40, 28),
    mat(POLLEN, 0.5, { emissive: 0xa87818, emissiveIntensity: 0.5 }), 0, bloomY + 0.7, 0).scale.set(1, 0.6, 1);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const stamen = mesh(root, new T.CylinderGeometry(0.06, 0.08, 1.6, 10), mat(POLLEN, 0.55),
      Math.cos(a) * 0.7, bloomY + 1.4, Math.sin(a) * 0.7);
    stamen.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4);
    mesh(root, new T.SphereGeometry(0.22, 20, 14), mat(0xe87a1d, 0.5),
      Math.cos(a) * 1, bloomY + 2.1, Math.sin(a) * 1);
  }
  // A butterfly resting on a petal and aphids farming the stem.
  const fly = new T.Group();
  fly.position.set(2.4, bloomY + 0.9, 0.8);
  fly.rotation.y = 0.5;
  const thorax = new T.Mesh(new T.CylinderGeometry(0.09, 0.12, 0.9, 12), mat(0x1a1a1a, 0.6));
  thorax.rotation.z = Math.PI / 2;
  fly.add(thorax);
  for (const side of [-1, 1]) {
    for (const [wx, s] of [[0.25, 0.7], [-0.3, 0.5]] as const) {
      const wing = new T.Mesh(new T.CircleGeometry(s, 24),
        mat(0xe87a1d, 0.5, { side: T.DoubleSide }));
      wing.position.set(wx, 0.1, side * 0.42 * s);
      wing.rotation.x = side * 1.1;
      fly.add(wing);
      const spot = new T.Mesh(new T.CircleGeometry(s * 0.3, 16), mat(0x1a1a1a, 0.6));
      spot.position.set(wx, 0.16, side * 0.5 * s);
      spot.rotation.x = side * 1.1;
      fly.add(spot);
    }
    const antenna = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.7, 6), mat(0x1a1a1a, 0.6));
    antenna.position.set(0.5, 0.3, side * 0.1);
    antenna.rotation.z = -0.6;
    fly.add(antenna);
  }
  root.add(fly);
  for (let i = 0; i < 6; i++) {
    const a = r() * Math.PI * 2;
    mesh(root, new T.SphereGeometry(0.16 + r() * 0.1, 16, 12), mat(0x7ac84a, 0.6),
      Math.cos(a) * 0.55, 3 + r() * 8, Math.sin(a) * 0.55);
  }
  // Grass tufts and fallen petals at the roots.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    mesh(root, new T.ConeGeometry(0.22, 1.4 + r(), 10), mat(LEAF_GREEN, 0.7),
      Math.cos(a) * 2.6, 1.8, Math.sin(a) * 2.6);
  }
  for (let i = 0; i < 5; i++)
    mesh(root, new T.SphereGeometry(0.5, 20, 12), mat(PETAL_PINK, 0.55),
      -2.5 + r() * 5, 1.5, -2.5 + r() * 5).scale.set(1, 0.2, 0.7);
  return [];
}

/** Twig fence: a lashed split-rail run with a woodpile, mushrooms and acorns. */
function buildTwig(root: T.Group): T.Group[] {
  const { w, h } = IN_TWIG;
  const r = rand(229);
  const wood = mat(TWIG_BROWN, 0.9);
  const woodDark = mat(0x4a2f18, 0.9);
  const ropeMat = mat(0xc9a84a, 0.8);
  // Four posts with pointed caps and rope collars.
  for (const [px, pz] of [[-w / 2 + 0.4, -w / 2 + 0.4], [w / 2 - 0.4, -w / 2 + 0.7], [-w / 2 + 0.7, w / 2 - 0.4], [w / 2 - 0.4, w / 2 - 0.4]] as const) {
    mesh(root, new T.CylinderGeometry(0.3, 0.38, h, 16), wood, px, h / 2, pz);
    mesh(root, new T.ConeGeometry(0.32, 0.7, 16), woodDark, px, h + 0.3, pz);
    for (const ry of [1.6, 3.6]) {
      const collar = mesh(root, new T.TorusGeometry(0.36, 0.08, 8, 20), ropeMat, px, ry, pz);
      collar.rotation.x = Math.PI / 2;
    }
  }
  // Zigzag split rails crossing the run (parent-independent aiming:
  // lookAt reads world space but the model root may sit off-origin).
  const railAt = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => {
    const dir = new T.Vector3(x1 - x0, y1 - y0, z1 - z0);
    const len = dir.length();
    const rail = mesh(root, new T.CylinderGeometry(0.2, 0.24, len, 16), wood, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    rail.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
  };
  for (const ry of [1.6, 3.6, 5]) {
    railAt(-w / 2 + 0.4, ry, -w / 2 + 0.4, w / 2 - 0.4, ry + 0.3, -w / 2 + 0.7);
    railAt(w / 2 - 0.4, ry + 0.3, -w / 2 + 0.7, -w / 2 + 0.7, ry, w / 2 - 0.4);
    railAt(-w / 2 + 0.7, ry, w / 2 - 0.4, w / 2 - 0.4, ry + 0.3, w / 2 - 0.4);
  }
  // A stacked woodpile leaning on the fence.
  for (let i = 0; i < 10; i++) {
    const row = Math.floor(i / 4), k = i % 4;
    const log = mesh(root, new T.CylinderGeometry(0.42, 0.42, 2.6, 20), i % 2 ? wood : woodDark,
      -1 + k * 0.85 - row * 0.4, 0.45 + row * 0.78, w / 2 + 0.9);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = 0.15;
    for (const end of [-1.3, 1.3]) {
      const ring = mesh(root, new T.TorusGeometry(0.3, 0.06, 8, 20), mat(0xc9a878, 0.85),
        log.position.x + end * Math.cos(0.15), log.position.y, log.position.z - end * Math.sin(0.15) + w * 0);
      ring.rotation.y = Math.PI / 2 + 0.15;
    }
  }
  // Shelf mushrooms, acorns and ivy.
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1;
    const mx = side * (w / 2 - 0.4), mz = -1.5 + (i >> 1) * 1.5;
    mesh(root, new T.CylinderGeometry(0.12, 0.16, 0.5, 12), mat(0xd8c8a8, 0.8), mx + side * 0.4, 1 + (i % 3), mz);
    mesh(root, new T.SphereGeometry(0.38, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      mat(0xb83a2a, 0.6), mx + side * 0.4, 1.2 + (i % 3), mz);
  }
  for (let i = 0; i < 8; i++) {
    const ax = -w / 2 + r() * w, az = -w / 2 + r() * w;
    mesh(root, new T.SphereGeometry(0.2, 16, 12), mat(0x8a5a2a, 0.8), ax, 0.25, az);
    mesh(root, new T.CylinderGeometry(0.2, 0.14, 0.18, 12), woodDark, ax, 0.45, az);
  }
  for (let i = 0; i < 10; i++)
    mesh(root, new T.CircleGeometry(0.3, 10), mat(LEAF_DARK, 0.75, { side: T.DoubleSide }),
      -w / 2 + r() * w, 0.5 + r() * 4, -w / 2 + (i % 2) * w).rotation.y = (i % 2 ? -1 : 1) * Math.PI / 2 + 0.3;
  return [];
}

/**
 * Lily pad arch: giant stems hold a pad canopy over the roadway with a
 * lotus crown, hanging vines, reeds and pond rings at the feet.
 */
function buildLily(root: T.Group): T.Group[] {
  const { postH, postD, postX } = IN_LILY;
  const r = rand(337);
  const stemMat = mat(STEM_GREEN, 0.7);
  const padMat = mat(LEAF_GREEN, 0.6);
  // Stem clusters rising where the solid posts stand.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const z = -postD / 2 + 1.5 + i * ((postD - 3) / 3);
      mesh(root, new T.CylinderGeometry(0.28, 0.45, postH, 14), stemMat, side * postX, postH / 2, z);
      mesh(root, new T.SphereGeometry(0.5, 16, 12), mat(LEAF_DARK, 0.7), side * postX, 0.6, z);
      const leaf = mesh(root, new T.SphereGeometry(1.1, 20, 12), padMat,
        side * (postX - 1.6), 2.5 + i * 1.8, z + 0.8);
      leaf.scale.set(1.3, 0.2, 1);
    }
    // Pond ripple rings around each stem foot.
    for (let i = 0; i < 3; i++)
      mesh(root, new T.TorusGeometry(1.6 + i * 0.9, 0.09, 8, 48),
        mat(DEW_BLUE, 0.3, { transparent: true, opacity: 0.7 }), side * postX, 0.18, 0).rotation.x = Math.PI / 2;
  }
  // The canopy: a giant notched pad spanning the road.
  const canopyY = postH + 0.4;
  mesh(root, new T.CylinderGeometry(8.6, 8.2, 0.7, 56), padMat, 0, canopyY, 0);
  mesh(root, new T.TorusGeometry(8.5, 0.32, 12, 72), mat(LEAF_DARK, 0.65), 0, canopyY + 0.3, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const vein = mesh(root, new T.CylinderGeometry(0.05, 0.08, 7.6, 6), mat(0x6ab84a, 0.65),
      Math.cos(a) * 4.2, canopyY + 0.4, Math.sin(a) * 4.2);
    vein.rotation.z = Math.PI / 2;
    vein.rotation.y = -a;
  }
  // Lotus crown blooming on the canopy.
  for (let ring = 0; ring < 2; ring++) {
    const count = ring ? 8 : 12;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + ring * 0.3;
      const petal = mesh(root, new T.SphereGeometry(ring ? 0.8 : 1, 28, 18),
        mat(ring ? PETAL_WHITE : PETAL_PINK, 0.5),
        Math.cos(a) * (ring ? 1.1 : 1.9), canopyY + 1 + ring * 0.6, Math.sin(a) * (ring ? 1.1 : 1.9));
      petal.scale.set(1.3, 0.5, 0.7);
      petal.rotation.y = -a;
      petal.rotation.z = ring ? 0.7 : 0.35;
    }
  }
  mesh(root, new T.SphereGeometry(0.8, 28, 20), mat(POLLEN, 0.5), 0, canopyY + 1.6, 0);
  // Hanging vines, reeds and drifting petals around the arch.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const vx = Math.cos(a) * 7.6, vz = Math.sin(a) * 7.6;
    mesh(root, new T.CylinderGeometry(0.07, 0.1, 4 + r() * 3, 8), stemMat, vx, canopyY - 2.5, vz);
    mesh(root, new T.SphereGeometry(0.3, 14, 10), padMat, vx, canopyY - 4.5 - r() * 2, vz).scale.set(1, 0.3, 1);
  }
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1;
    const rx = side * (postX + 1.8 + r()), rz = -postD / 2 + r() * postD;
    mesh(root, new T.CylinderGeometry(0.09, 0.13, 4 + r() * 2, 10), stemMat, rx, 2.2, rz);
    mesh(root, new T.CylinderGeometry(0.22, 0.22, 1.2, 14), mat(0x6a4a28, 0.85), rx, 4.6 + r(), rz);
    mesh(root, new T.SphereGeometry(0.35, 18, 12), mat(DEW_BLUE, 0.15, { transparent: true, opacity: 0.8 }),
      rx + 0.5, 1 + r() * 3, rz + 0.5);
  }
  for (let i = 0; i < 6; i++)
    mesh(root, new T.CylinderGeometry(1.3 + r() * 0.7, 1.4 + r() * 0.7, 0.25, 28), padMat,
      (r() < 0.5 ? -1 : 1) * (postX + 3 + r() * 3), 0.3, -postD / 2 + r() * postD);
  return [];
}

/**
 * Flytrap snapper: a venus flytrap bedded between two soil mounds. The
 * dungeon view slams the top jaw on the snap cycle; the mounds stay solid.
 */
function buildFlytrap(root: T.Group): T.Group[] {
  const { w, h, d, x } = FLYTRAP_BED;
  const r = rand(419);
  const jawMat = mat(LEAF_GREEN, 0.6);
  const mawMat = mat(0xb83a5a, 0.55, { emissive: 0x6e1a34, emissiveIntensity: 0.5 });
  for (const side of [-1, 1]) {
    mesh(root, new T.BoxGeometry(w, h, d), mat(SOIL, 0.95), side * x, h / 2, 0);
    mesh(root, new T.SphereGeometry(1.8, 28, 18), mat(SOIL_DARK, 0.95), side * (x + 0.8), h + 0.2, 1);
    mesh(root, new T.SphereGeometry(1.4, 24, 16), mat(SOIL_DARK, 0.95), side * (x - 0.8), h, -1.4);
    for (let i = 0; i < 5; i++)
      mesh(root, new T.ConeGeometry(0.2, 1 + r(), 10), mat(LEAF_GREEN, 0.7),
        side * x + (r() - 0.5) * 3, h + 0.8, (r() - 0.5) * 6);
  }
  // Root bulb and leaves around the stem.
  mesh(root, new T.SphereGeometry(2, 32, 20), mat(SOIL_DARK, 0.95), 0, 0.8, 0).scale.set(1.4, 0.6, 1.2);
  mesh(root, new T.CylinderGeometry(0.5, 0.8, 2.4, 20), mat(STEM_GREEN, 0.7), 0, 2, 0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leaf = mesh(root, new T.SphereGeometry(1.4, 24, 16), jawMat,
      Math.cos(a) * 3, 1.4, Math.sin(a) * 3);
    leaf.scale.set(1.5, 0.25, 0.8);
    leaf.rotation.y = -a;
  }
  // Bottom jaw: a ridged trap lobe studded with nectar glands.
  const bottom = mesh(root, new T.SphereGeometry(4.8, 56, 28, 0, Math.PI * 2, 0, Math.PI / 2), jawMat, 0, 2.6, 0);
  bottom.rotation.x = Math.PI;
  bottom.scale.set(1.1, 0.5, 1);
  mesh(root, new T.SphereGeometry(3.4, 40, 24), mawMat, 0, 3.4, 0).scale.set(1.05, 0.3, 0.9);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    mesh(root, new T.SphereGeometry(0.22, 16, 12),
      mat(POLLEN, 0.4, { emissive: 0xa87818, emissiveIntensity: 0.8 }),
      Math.cos(a) * 2.6, 3.8, Math.sin(a) * 2.6);
  }
  // Bait flies circling the maw.
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    mesh(root, new T.SphereGeometry(0.22, 14, 10), mat(0x1a1a1a, 0.6),
      Math.cos(a) * 3.4, 5.5 + i * 0.7, Math.sin(a) * 3.4);
  }
  // Top jaw pivot: slams down on the snap cycle.
  const jaw = new T.Group();
  const dome = new T.Mesh(new T.SphereGeometry(5, 56, 28, 0, Math.PI * 2, 0, Math.PI / 2), jawMat);
  dome.scale.set(1.1, 0.55, 1);
  dome.castShadow = true;
  dome.receiveShadow = true;
  jaw.add(dome);
  const maw = new T.Mesh(new T.SphereGeometry(3.6, 40, 24), mawMat);
  maw.scale.set(1.05, 0.4, 0.9);
  maw.position.y = -0.6;
  jaw.add(maw);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const tooth = new T.Mesh(new T.ConeGeometry(0.26, 1.4, 12), mat(0xd8e8c8, 0.5));
    tooth.position.set(Math.cos(a) * 5.1, -1, Math.sin(a) * 5.1);
    tooth.rotation.x = Math.PI;
    tooth.castShadow = true;
    jaw.add(tooth);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const hair = new T.Mesh(new T.CylinderGeometry(0.04, 0.06, 1.8, 8), mat(0xd8e8c8, 0.5));
    hair.position.set(Math.cos(a) * 2.4, -1.4, Math.sin(a) * 2.4);
    jaw.add(hair);
  }
  const midrib = new T.Mesh(new T.CylinderGeometry(0.3, 0.4, 4, 16), mat(STEM_GREEN, 0.7));
  midrib.rotation.x = Math.PI / 2;
  midrib.position.set(0, 1.2, 0);
  jaw.add(midrib);
  jaw.position.y = 8;
  root.add(jaw);
  return [jaw];
}

/**
 * Frog gulp: a bullfrog squatting on a pond pad. Returns the tongue pivot,
 * hidden until a gulp lands (the dungeon view flashes it like a storm bolt).
 */
function buildFrog(root: T.Group): T.Group[] {
  const r = rand(587);
  const skin = mat(FROG_GREEN, 0.55);
  const bellyMat = mat(FROG_BELLY, 0.6);
  // Pond disc with a mud rim, pads and reeds.
  const pond = mesh(root, new T.CircleGeometry(FROG_GULP.radius + 0.4, 56),
    mat(0x2a7ab8, 0.25, { metalness: 0.3, emissive: 0x0e3a5e, emissiveIntensity: 0.6 }), 0, 0.12, 0);
  pond.rotation.x = -Math.PI / 2;
  pond.receiveShadow = true;
  mesh(root, new T.TorusGeometry(FROG_GULP.radius + 0.4, 0.35, 12, 64), mat(SOIL_DARK, 0.95), 0, 0.2, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4;
    mesh(root, new T.CylinderGeometry(0.9 + r() * 0.5, 1 + r() * 0.5, 0.18, 24), mat(LEAF_GREEN, 0.6),
      Math.cos(a) * 4.4, 0.25, Math.sin(a) * 4.4);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rx = Math.cos(a) * 6.8, rz = Math.sin(a) * 6.8;
    mesh(root, new T.CylinderGeometry(0.08, 0.12, 3.5 + r() * 1.5, 10), mat(STEM_GREEN, 0.7), rx, 1.9, rz);
    mesh(root, new T.SphereGeometry(0.3, 16, 12), mat(PETAL_WHITE, 0.5), rx, 3.8 + r(), rz);
  }
  // The bullfrog: squat body, warty back, splayed legs.
  const body = mesh(root, new T.SphereGeometry(2.2, 48, 32), skin, 0, 1.9, 0);
  body.scale.set(1.25, 0.85, 1.1);
  mesh(root, new T.SphereGeometry(1.9, 40, 28), bellyMat, 0, 1.5, 0.4).scale.set(1.15, 0.7, 1);
  const head = mesh(root, new T.SphereGeometry(1.5, 40, 28), skin, 0, 3.1, 1.6);
  head.scale.set(1.3, 0.85, 1);
  for (const side of [-1, 1]) {
    mesh(root, new T.SphereGeometry(0.55, 28, 20),
      mat(0xf2e83c, 0.3, { emissive: 0xd8c53a, emissiveIntensity: 1.2 }), side * 0.95, 4, 1.9);
    mesh(root, new T.SphereGeometry(0.24, 20, 14), mat(0x1a1a1a, 0.4), side * 0.95, 4.05, 2.35);
    const lid = mesh(root, new T.TorusGeometry(0.55, 0.12, 10, 28), skin, side * 0.95, 4, 1.9);
    lid.rotation.x = 0.5;
    // Splayed haunch, shin and webbed toes.
    const thigh = mesh(root, new T.CylinderGeometry(0.65, 0.85, 2.6, 20), skin, side * 2.4, 1.2, -0.4);
    thigh.rotation.z = side * 1.2;
    const shin = mesh(root, new T.CylinderGeometry(0.4, 0.55, 2.4, 18), skin, side * 3.2, 0.7, 0.9);
    shin.rotation.x = 1.1;
    shin.rotation.z = side * 0.3;
    for (let t = 0; t < 3; t++)
      mesh(root, new T.SphereGeometry(0.22, 14, 10), bellyMat, side * (3 + t * 0.45), 0.3, 2.1 - t * 0.2).scale.set(1, 0.6, 1.4);
    const arm = mesh(root, new T.CylinderGeometry(0.35, 0.45, 1.8, 16), skin, side * 1.9, 0.9, 2.2);
    arm.rotation.x = 0.3;
  }
  // Warts and throat sac.
  for (let i = 0; i < 14; i++) {
    const a = r() * Math.PI * 2;
    mesh(root, new T.SphereGeometry(0.16 + r() * 0.14, 14, 10), mat(LEAF_DARK, 0.7),
      Math.cos(a) * (1 + r() * 1.4), 3.3 + r() * 0.5, -0.6 - r() * 1.4);
  }
  mesh(root, new T.SphereGeometry(0.9, 28, 20),
    mat(TONGUE_RED, 0.5, { emissive: 0x7a1a2e, emissiveIntensity: 0.6 }), 0, 2, 2.6).scale.set(1.1, 0.8, 0.6);
  // Gulp flies: bait circling the pond.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.2;
    mesh(root, new T.SphereGeometry(0.2, 14, 10), mat(0x1a1a1a, 0.6),
      Math.cos(a) * 5, 4.5 + (i % 2), Math.sin(a) * 5);
  }
  // The tongue: a sticky arc, hidden until a gulp lands.
  const tongue = new T.Group();
  const tongueMat = mat(TONGUE_RED, 0.4, { emissive: 0xd83a5a, emissiveIntensity: 1.6 });
  const lash = new T.Mesh(new T.CylinderGeometry(0.28, 0.5, 9, 16), tongueMat);
  lash.position.set(0, 5.5, 3.5);
  lash.rotation.x = 0.9;
  tongue.add(lash);
  const tip = new T.Mesh(new T.SphereGeometry(0.9, 28, 20), tongueMat);
  tip.position.set(0, 2.2, 7.2);
  tongue.add(tip);
  for (let i = 0; i < 3; i++) {
    const ring = new T.Mesh(new T.TorusGeometry(1.4 + i * 1.2, 0.18, 10, 40), tongueMat);
    ring.position.set(0, 0.6, 2 + i * 1.8);
    ring.rotation.x = Math.PI / 2;
    tongue.add(ring);
  }
  const shock = new T.Mesh(new T.TorusGeometry(FROG_GULP.radius - 0.4, 0.35, 12, 64), tongueMat);
  shock.rotation.x = Math.PI / 2;
  shock.position.y = 0.5;
  tongue.add(shock);
  tongue.visible = false;
  root.add(tongue);
  return [tongue];
}

/**
 * Centipede patrol: a worn dirt lane with a crawling giant. Returns the
 * rig, which the dungeon view slides along local X (facing +X at rest).
 */
function buildCentipede(root: T.Group): T.Group[] {
  const r = rand(659);
  const shell = mat(CENTIPEDE_RUST, 0.55);
  const dark = mat(CENTIPEDE_DARK, 0.6);
  // The lane: packed dirt, pebbles and cropped tufts along local X.
  const trail = mesh(root, new T.PlaneGeometry(CENTIPEDE.span + 4, 5.5), mat(SOIL, 0.95), 0, 0.1, 0);
  trail.rotation.x = -Math.PI / 2;
  trail.castShadow = false;
  for (let i = 0; i < 12; i++)
    mesh(root, new T.SphereGeometry(0.2 + r() * 0.2, 14, 10), mat(0x8a8f96, 0.9),
      -CENTIPEDE.span / 2 + r() * CENTIPEDE.span, 0.2, (r() < 0.5 ? -1 : 1) * (2.4 + r() * 1.4));
  for (let i = 0; i < 10; i++)
    mesh(root, new T.ConeGeometry(0.2, 0.8 + r() * 0.6, 8), mat(LEAF_GREEN, 0.7),
      -CENTIPEDE.span / 2 + r() * CENTIPEDE.span, 0.5, (r() < 0.5 ? -1 : 1) * (3 + r()));
  for (const end of [-1, 1])
    mesh(root, new T.SphereGeometry(0.8, 20, 14), mat(SOIL_DARK, 0.95), end * (CENTIPEDE.span / 2 + 1), 0.5, 0);
  // The rig: twelve armored segments facing +X with a fanged head.
  const rig = new T.Group();
  const segs = 12;
  for (let i = 0; i < segs; i++) {
    const sx = 5.2 - i * 1.55;
    const seg = new T.Mesh(new T.SphereGeometry(1.45, 28, 18), shell);
    seg.position.set(sx, 1.9, 0);
    seg.scale.set(1.15, 0.95, 1);
    seg.castShadow = seg.receiveShadow = true;
    rig.add(seg);
    const plate = new T.Mesh(new T.SphereGeometry(1, 20, 14), dark);
    plate.position.set(sx, 2.9, 0);
    plate.scale.set(1.1, 0.4, 1);
    plate.castShadow = true;
    rig.add(plate);
    for (const side of [-1, 1]) {
      const leg = new T.Group();
      leg.position.set(sx, 1.5, side * 1.2);
      const upper = new T.Mesh(new T.CylinderGeometry(0.14, 0.18, 1.8, 10), dark);
      upper.position.set(0, 0.3, side * 0.7);
      upper.rotation.x = side * 0.9;
      upper.castShadow = true;
      leg.add(upper);
      const lower = new T.Mesh(new T.CylinderGeometry(0.09, 0.13, 1.7, 10), shell);
      lower.position.set(0, -0.7, side * 1.5);
      lower.rotation.x = side * 0.25;
      lower.castShadow = true;
      leg.add(lower);
      const foot = new T.Mesh(new T.SphereGeometry(0.14, 10, 8), dark);
      foot.position.set(0, -1.5, side * 1.7);
      leg.add(foot);
      leg.userData.leg = i * 2 + (side > 0 ? 1 : 0);
      rig.add(leg);
    }
  }
  // Head: fanged jaws, antennae and clustered eyes.
  const head = new T.Mesh(new T.SphereGeometry(1.7, 36, 24), dark);
  head.position.set(7.2, 2, 0);
  head.scale.set(1.2, 0.9, 1);
  head.castShadow = head.receiveShadow = true;
  rig.add(head);
  for (const side of [-1, 1]) {
    const fang = new T.Mesh(new T.ConeGeometry(0.3, 1.6, 14), mat(0xd8e8c8, 0.5));
    fang.position.set(8.6, 1.4, side * 0.7);
    fang.rotation.z = -1.9;
    fang.castShadow = true;
    rig.add(fang);
    const antenna = new T.Mesh(new T.CylinderGeometry(0.08, 0.12, 3.4, 10), shell);
    antenna.position.set(8.2, 2.9, side * 0.8);
    antenna.rotation.z = -1.1;
    antenna.rotation.y = side * 0.4;
    antenna.castShadow = true;
    rig.add(antenna);
    mesh(rig, new T.SphereGeometry(0.3, 18, 12),
      mat(0xf2e83c, 0.3, { emissive: 0xd8c53a, emissiveIntensity: 1.4 }), 7.6, 2.6, side * 1.35);
    mesh(rig, new T.SphereGeometry(0.2, 14, 10),
      mat(0xf2e83c, 0.3, { emissive: 0xd8c53a, emissiveIntensity: 1.4 }), 6.8, 2.5, side * 1.45);
  }
  const sting = new T.Mesh(new T.ConeGeometry(0.4, 2, 14), dark);
  sting.position.set(-12.6, 2, 0);
  sting.rotation.z = Math.PI / 2 + 0.3;
  sting.castShadow = true;
  rig.add(sting);
  root.add(rig);
  return [rig];
}

export function buildInsectDecor(root: T.Group, kind: InsectKind): T.Group[] {
  if (kind === "grass-blade") return buildGrass(root);
  if (kind === "lily-pad") return buildLily(root);
  if (kind === "honeycomb-wall") return buildHoney(root);
  if (kind === "flower-stalk") return buildFlower(root);
  return buildTwig(root);
}

/** Insect decor rests; hazard motion lives in the dungeon-view poses. */
export function poseInsectDecor(_kind: InsectKind, _pivots: T.Group[], _time: number) {
  // Static: blades, pads, comb, stalks and fences hold their pose.
}

export function buildInsectHazard(root: T.Group, kind: InsectHazardKind): T.Group[] {
  if (kind === "flytrap-snapper") return buildFlytrap(root);
  if (kind === "frog-gulp") return buildFrog(root);
  return buildCentipede(root);
}
