import * as T from "three";
import type { NeonHazardKind, NeonKind } from "./custom-level";
import {
  LASER_GRID,
  NEON_BILLBOARD,
  NEON_BRIDGE,
  NEON_PYLON,
  NEON_SIGNAL,
  NEON_SUN,
  NEON_VENT,
} from "./dungeon-hazards";

const mat = (color: number, roughness = 0.5, extra: T.MeshStandardMaterialParameters = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness: 0.3, ...extra });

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

const NEON_PINK = 0xff2a7a;
const NEON_CYAN = 0x29e6ff;
const NEON_AMBER = 0xffb03a;
const DARK = 0x14161c;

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

/** Neon pylon: stacked dark drums wrapped in glowing light rings. */
function buildPylon(root: T.Group): T.Group[] {
  const { w, h } = NEON_PYLON;
  mesh(root, new T.CylinderGeometry(w, w * 1.3, 1, 56), mat(DARK, 0.6), 0, 0.5, 0);
  const baseRing = mesh(root, new T.TorusGeometry(w * 1.05, 0.1, 12, 64),
    mat(NEON_CYAN, 0.3, { emissive: NEON_CYAN, emissiveIntensity: 2 }), 0, 1.0, 0);
  baseRing.rotation.x = Math.PI / 2;
  const colors = [NEON_PINK, NEON_CYAN, NEON_PINK, NEON_AMBER];
  const drums = 4;
  for (let i = 0; i < drums; i++) {
    const y0 = 1 + (i / drums) * (h - 2);
    mesh(root, new T.CylinderGeometry(w * 0.5, w * 0.55, (h - 2) / drums + 0.15, 48),
      mat(DARK, 0.55), 0, y0 + (h - 2) / drums / 2, 0);
    const strip = mesh(root, new T.TorusGeometry(w * 0.54, 0.1, 12, 64),
      mat(colors[i], 0.3, { emissive: colors[i], emissiveIntensity: 2.2 }), 0, y0 + 0.4, 0);
    strip.rotation.x = Math.PI / 2;
  }
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const)
    mesh(root, new T.CylinderGeometry(0.07, 0.07, h - 2, 16),
      mat(NEON_CYAN, 0.3, { emissive: NEON_CYAN, emissiveIntensity: 2 }), sx * w * 0.5, h / 2 + 0.5, sz * w * 0.5);
  mesh(root, new T.CylinderGeometry(0.12, 0.12, 1.2, 20), mat(DARK, 0.6), 0, h - 0.2, 0);
  mesh(root, new T.OctahedronGeometry(0.8, 2),
    mat(NEON_PINK, 0.25, { emissive: NEON_PINK, emissiveIntensity: 2.4 }), 0, h + 0.6, 0);
  const crown = mesh(root, new T.TorusGeometry(1.1, 0.08, 10, 56),
    mat(NEON_AMBER, 0.3, { emissive: NEON_AMBER, emissiveIntensity: 2 }), 0, h + 0.6, 0);
  crown.rotation.x = Math.PI / 2;
  return [];
}

/** Holographic billboard: truss frame with a glowing pixel-dot screen. */
function buildBillboard(root: T.Group): T.Group[] {
  const { w, h } = NEON_BILLBOARD;
  mesh(root, new T.CylinderGeometry(2.2, 2.6, 0.8, 48), mat(DARK, 0.6), 0, 0.4, 0);
  for (const side of [-1, 1]) {
    mesh(root, new T.CylinderGeometry(0.35, 0.45, h * 0.45, 36), mat(DARK, 0.6), side * w * 0.32, h * 0.225, 0);
    const collar = mesh(root, new T.TorusGeometry(0.45, 0.07, 10, 40),
      mat(NEON_PINK, 0.3, { emissive: NEON_PINK, emissiveIntensity: 1.8 }), side * w * 0.32, h * 0.3, 0);
    collar.rotation.x = Math.PI / 2;
  }
  const cross = mesh(root, new T.CylinderGeometry(0.2, 0.2, w * 0.64, 20), mat(DARK, 0.6), 0, h * 0.35, 0);
  cross.rotation.z = Math.PI / 2;
  mesh(root, new T.BoxGeometry(w + 0.6, h * 0.62, 0.5), mat(DARK, 0.55), 0, h * 0.45 + h * 0.31, 0);
  const frameTop = mesh(root, new T.TorusGeometry(w / 2, 0.12, 10, 64),
    mat(NEON_CYAN, 0.3, { emissive: NEON_CYAN, emissiveIntensity: 1.8 }), 0, h * 0.45 + h * 0.62, 0);
  frameTop.rotation.z = 0;
  const screenY = h * 0.45 + h * 0.31;
  for (let row = 0; row < 5; row++)
    for (let col = 0; col < 10; col++) {
      const color = [NEON_PINK, NEON_CYAN, NEON_AMBER, 0x7a5fff][(row + col) % 4];
      mesh(root, new T.SphereGeometry(0.22, 18, 12),
        mat(color, 0.3, { emissive: color, emissiveIntensity: 1.8 }),
        -w / 2 + 0.7 + col * ((w - 1.4) / 9), screenY - h * 0.24 + row * ((h * 0.48) / 4), 0.3);
    }
  for (const side of [-1, 1])
    mesh(root, new T.BoxGeometry(0.25, h * 0.62, 0.2),
      mat(NEON_CYAN, 0.3, { emissive: NEON_CYAN, emissiveIntensity: 2 }), side * (w / 2 + 0.15), screenY, 0);
  mesh(root, new T.BoxGeometry(w + 1, 0.3, 0.7),
    mat(NEON_PINK, 0.3, { emissive: NEON_PINK, emissiveIntensity: 1.8 }), 0, screenY + h * 0.33, 0);
  // Rooftop antenna with a blinking dish.
  mesh(root, new T.CylinderGeometry(0.08, 0.1, 2.2, 16), mat(DARK, 0.6), w / 2 - 0.5, screenY + h * 0.33 + 1.2, 0);
  mesh(root, new T.SphereGeometry(0.55, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2),
    mat(0x8a8fa0, 0.4, { metalness: 0.7 }), w / 2 - 0.5, screenY + h * 0.33 + 2.2, 0);
  mesh(root, new T.SphereGeometry(0.14, 20, 14),
    mat(0xff3b3b, 0.3, { emissive: 0xff2020, emissiveIntensity: 2.4 }), w / 2 - 0.5, screenY + h * 0.33 + 2.6, 0);
  return [];
}

/** Rooftop vent farm: ducts, fans and blinking beacons. */
function buildVent(root: T.Group): T.Group[] {
  const { w, h } = NEON_VENT;
  mesh(root, new T.BoxGeometry(w + 1, 0.6, w + 1), mat(0x2b2f36, 0.7), 0, 0.3, 0);
  const r = rand(1211);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    const px = dx * w * 0.22, pz = dz * w * 0.22;
    mesh(root, new T.CylinderGeometry(0.7, 0.8, h, 40), mat(0x8a8fa0, 0.45, { metalness: 0.7 }), px, 0.6 + h / 2, pz);
    const rim = mesh(root, new T.TorusGeometry(0.7, 0.09, 10, 48), mat(DARK, 0.6), px, 0.6 + h, pz);
    rim.rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) {
      const blade = mesh(root, new T.BoxGeometry(1.1, 0.06, 0.3), mat(DARK, 0.6), px, 0.6 + h - 0.2, pz);
      blade.rotation.y = (i / 3) * Math.PI + r();
    }
    mesh(root, new T.SphereGeometry(0.16, 20, 14),
      mat(0xff3b3b, 0.3, { emissive: 0xff2020, emissiveIntensity: 2 }), px, 0.6 + h + 0.4, pz);
  }
  const duct = mesh(root, new T.CylinderGeometry(0.4, 0.4, w, 28), mat(0x8a8fa0, 0.45, { metalness: 0.7 }), 0, 1.2, 0);
  duct.rotation.z = Math.PI / 2;
  for (const dx of [-w / 4, w / 4]) {
    const band = mesh(root, new T.TorusGeometry(0.42, 0.06, 8, 36), mat(DARK, 0.6), dx, 1.2, 0);
    band.rotation.y = Math.PI / 2;
  }
  return [];
}

/** Sky bridge: neon underlit span between holo pylons. */
function buildSkyBridge(root: T.Group): T.Group[] {
  const { postH, postX } = NEON_BRIDGE;
  for (const side of [-1, 1]) {
    const px = side * postX;
    mesh(root, new T.BoxGeometry(2.2, postH, 2.2), mat(DARK, 0.6), px, postH / 2, 0);
    for (const y of [3, 6, 9]) {
      const strip = mesh(root, new T.BoxGeometry(2.35, 0.25, 2.35),
        mat(NEON_CYAN, 0.3, { emissive: NEON_CYAN, emissiveIntensity: 2 }), px, y, 0);
      void strip;
    }
    mesh(root, new T.SphereGeometry(0.5, 28, 20),
      mat(NEON_PINK, 0.25, { emissive: NEON_PINK, emissiveIntensity: 2.2 }), px, postH + 0.6, 0);
  }
  mesh(root, new T.BoxGeometry(postX * 2 + 3, 1.2, 3), mat(DARK, 0.6), 0, postH + 0.6, 0);
  mesh(root, new T.BoxGeometry(postX * 2 + 3, 0.2, 3.2),
    mat(NEON_PINK, 0.3, { emissive: NEON_PINK, emissiveIntensity: 2 }), 0, postH - 0.1, 0);
  for (let i = 0; i < 9; i++)
    mesh(root, new T.BoxGeometry(0.4, 0.5, 3.1),
      mat(NEON_CYAN, 0.3, { emissive: NEON_CYAN, emissiveIntensity: 1.6 }),
      -postX + ((i + 0.5) / 9) * postX * 2, postH + 0.6, 0);
  // Under-span truss with glowing node spheres.
  for (let i = 0; i < 8; i++) {
    const strut = mesh(root, new T.CylinderGeometry(0.09, 0.09, 2.6, 12), mat(DARK, 0.6),
      -postX + ((i + 0.5) / 8) * postX * 2, postH - 1.4, 0);
    strut.rotation.z = (i % 2 ? -1 : 1) * 0.6;
    mesh(root, new T.SphereGeometry(0.16, 20, 14),
      mat(NEON_PINK, 0.3, { emissive: NEON_PINK, emissiveIntensity: 2 }),
      -postX + ((i + 0.5) / 8) * postX * 2, postH - 0.3, 0);
  }
  for (const side of [-1, 1])
    mesh(root, new T.SphereGeometry(0.4, 28, 20),
      mat(NEON_CYAN, 0.3, { emissive: NEON_CYAN, emissiveIntensity: 2 }),
      side * (postX + 0.5), postH + 1.8, 0);
  return [];
}

/** Traffic signal: mast with stacked red/amber/green lenses. */
function buildSignal(root: T.Group): T.Group[] {
  const { h } = NEON_SIGNAL;
  mesh(root, new T.CylinderGeometry(0.5, 0.65, 0.7, 36), mat(DARK, 0.6), 0, 0.35, 0);
  mesh(root, new T.CylinderGeometry(0.14, 0.2, h - 1, 28), mat(DARK, 0.6), 0, (h - 1) / 2 + 0.7, 0);
  mesh(root, new T.BoxGeometry(1.1, 3.4, 0.7), mat(DARK, 0.55), 0, h - 1.2, 0);
  const lenses: Array<[number, number]> = [[0xff3b3b, h - 0.3], [0xffb03a, h - 1.3], [0x2fd35f, h - 2.3]];
  for (const [color, y] of lenses) {
    const ring = mesh(root, new T.TorusGeometry(0.34, 0.07, 10, 36), mat(0x0a0c10, 0.5), 0, y, 0.36);
    ring.rotation.x = 0;
    mesh(root, new T.SphereGeometry(0.28, 28, 20),
      mat(color, 0.25, { emissive: color, emissiveIntensity: 2.2 }), 0, y, 0.42);
    mesh(root, new T.SphereGeometry(0.28, 28, 20),
      mat(color, 0.25, { emissive: color, emissiveIntensity: 2.2 }), 0, y, -0.42);
  }
  mesh(root, new T.BoxGeometry(1.3, 0.2, 0.9),
    mat(NEON_CYAN, 0.3, { emissive: NEON_CYAN, emissiveIntensity: 1.6 }), 0, h + 0.6, 0);
  return [];
}

/** Synthwave sun: giant striped disc glowing over the skyline. */
function buildSun(root: T.Group): T.Group[] {
  const { w, h } = NEON_SUN;
  const disc = mat(0xff7a3c, 0.4, { emissive: 0xcc3a1a, emissiveIntensity: 1.1 });
  mesh(root, new T.CylinderGeometry(w / 2, w / 2, 0.6, 128), disc, 0, h / 2 + 1, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 7; i++)
    mesh(root, new T.BoxGeometry(w + 0.4, 0.32, 0.8), mat(DARK, 0.7), 0, 1.2 + i * 0.85, 0);
  const halo = mesh(root, new T.TorusGeometry(w / 2 + 0.3, 0.18, 16, 128),
    mat(NEON_PINK, 0.3, { emissive: NEON_PINK, emissiveIntensity: 1.8 }), 0, h / 2 + 1, 0);
  halo.rotation.z = 0;
  const halo2 = mesh(root, new T.TorusGeometry(w / 2 + 1.1, 0.1, 12, 128),
    mat(NEON_CYAN, 0.3, { emissive: NEON_CYAN, emissiveIntensity: 1.6 }), 0, h / 2 + 1, 0);
  halo2.rotation.z = 0;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const ray = mesh(root, new T.ConeGeometry(0.22, 1.6, 20),
      mat(NEON_AMBER, 0.3, { emissive: NEON_AMBER, emissiveIntensity: 1.8 }),
      Math.cos(a) * (w / 2 + 1.9), h / 2 + 1 + Math.sin(a) * (w / 2 + 1.9), 0);
    ray.rotation.z = a - Math.PI / 2;
  }
  for (const sx of [-w / 2 + 1, w / 2 - 1]) {
    mesh(root, new T.BoxGeometry(0.8, h / 2, 0.8), mat(DARK, 0.6), sx, h / 4, 0);
    mesh(root, new T.SphereGeometry(0.35, 24, 18),
      mat(NEON_CYAN, 0.3, { emissive: NEON_CYAN, emissiveIntensity: 2 }), sx, h / 2 + 0.4, 0);
  }
  mesh(root, new T.BoxGeometry(w + 1, 0.4, 1.6),
    mat(NEON_PINK, 0.3, { emissive: NEON_PINK, emissiveIntensity: 1.6 }), 0, 0.2, 0);
  return [];
}

export function buildNeonDecor(root: T.Group, kind: NeonKind): T.Group[] {
  if (kind === "neon-pylon") return buildPylon(root);
  if (kind === "holo-billboard") return buildBillboard(root);
  if (kind === "rooftop-vent") return buildVent(root);
  if (kind === "sky-bridge") return buildSkyBridge(root);
  if (kind === "traffic-signal") return buildSignal(root);
  return buildSun(root);
}

/** Neon decor hums against the night; grid motion lives in the laser pose. */
export function poseNeonDecor(_kind: NeonKind, _pivots: T.Group[], _time: number) {
  // Static: pylons, billboards, vents, bridges, signals and suns hold their pose.
}

/**
 * Security laser grid: emitter posts with a hidden beam lattice. Returns
 * the beam pivot; the dungeon view flashes it visible while the grid burns.
 */
export function buildLaserGrid(root: T.Group): T.Group[] {
  for (const side of [-1, 1]) {
    const px = side * LASER_GRID.postX;
    mesh(root, new T.BoxGeometry(LASER_GRID.postW, LASER_GRID.postH, LASER_GRID.postD), mat(DARK, 0.6), px, LASER_GRID.postH / 2, 0);
    mesh(root, new T.BoxGeometry(LASER_GRID.postW + 0.5, 0.6, LASER_GRID.postD + 0.5), mat(DARK, 0.6), px, LASER_GRID.postH + 0.3, 0);
    mesh(root, new T.CylinderGeometry(0.5, 0.6, 0.5, 32), mat(DARK, 0.6), px, LASER_GRID.postH + 0.8, 0);
    for (let i = 0; i < 5; i++) {
      mesh(root, new T.SphereGeometry(0.16, 24, 18),
        mat(0xff3b3b, 0.3, { emissive: 0xff2020, emissiveIntensity: 2.4 }),
        px - side * (LASER_GRID.postW / 2 + 0.05), 1.5 + i * 1.7, 0);
      const housing = mesh(root, new T.CylinderGeometry(0.24, 0.24, 0.3, 24), mat(DARK, 0.55),
        px - side * (LASER_GRID.postW / 2 - 0.05), 1.5 + i * 1.7, 0);
      housing.rotation.z = Math.PI / 2;
    }
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const)
      mesh(root, new T.CylinderGeometry(0.06, 0.06, LASER_GRID.postH, 12),
        mat(0xff3b3b, 0.3, { emissive: 0xff2020, emissiveIntensity: 1.6 }),
        px + sx * LASER_GRID.postW * 0.45, LASER_GRID.postH / 2, sz * LASER_GRID.postD * 0.45);
  }
  // Warning gantry high above the opening with hanging sensor pods.
  mesh(root, new T.BoxGeometry(LASER_GRID.postX * 2 + 2, 0.8, 1.2), mat(DARK, 0.6), 0, LASER_GRID.postH + 1.2, 0);
  for (let i = 0; i < 3; i++) {
    mesh(root, new T.CylinderGeometry(0.06, 0.06, 1.2, 10), mat(DARK, 0.6), -5 + i * 5, LASER_GRID.postH + 0.4, 0);
    mesh(root, new T.SphereGeometry(0.3, 28, 20),
      mat(0xffb03a, 0.3, { emissive: 0xff7a1a, emissiveIntensity: 2 }), -5 + i * 5, LASER_GRID.postH - 0.4, 0);
  }
  // Beam lattice: 5 horizontal + 3 vertical searing bars across the opening.
  const beams = new T.Group();
  const beamMat = mat(0xff4a6a, 0.2, { emissive: 0xff2040, emissiveIntensity: 3 });
  for (let i = 0; i < 5; i++) {
    const bar = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, LASER_GRID.postX * 2, 12), beamMat);
    bar.position.set(0, 1.5 + i * 1.7, 0);
    bar.rotation.z = Math.PI / 2;
    bar.castShadow = true;
    beams.add(bar);
  }
  for (let i = 0; i < 3; i++) {
    const bar = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 8.2, 12), beamMat);
    bar.position.set(-6 + i * 6, 4.9, 0);
    bar.castShadow = true;
    beams.add(bar);
  }
  beams.visible = false;
  root.add(beams);
  return [beams];
}

export function buildNeonHazard(root: T.Group, kind: NeonHazardKind): T.Group[] {
  if (kind === "laser-grid") return buildLaserGrid(root);
  return [];
}
