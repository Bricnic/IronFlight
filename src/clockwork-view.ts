import * as T from "three";
import type { ClockworkHazardKind, ClockworkKind } from "./custom-level";
import {
  CLOCKHAND,
  CW_FACE,
  CW_FRAME,
  CW_GEAR,
  CW_PIPE,
  CW_PISTON,
  LAUNCHER_BASE,
  PENDULUM_BED,
  SPRING_LAUNCHER,
} from "./dungeon-hazards";

const mat = (color: number, roughness = 0.5, extra: T.MeshStandardMaterialParameters = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness: 0.55, ...extra });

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

const BRASS = 0xc9a24a;
const BRASS_DARK = 0x8a6a2a;
const COPPER = 0xb86a3c;
const COPPER_DARK = 0x7a4426;
const STEEL = 0x8a8fa0;
const IRON = 0x3a3f45;
const IRON_DARK = 0x23262c;
const DIAL = 0xf2ede0;
const GLOW = 0xffd24a;
const GLASS = 0xbfe0ea;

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

/**
 * Toothed gear wheel facing local +Z: rim, teeth, spokes, hub and bolts.
 * Returns the group so callers can spin it as a pivot.
 */
function gear(
  parent: T.Object3D,
  r: number,
  thick: number,
  teeth: number,
  material: T.Material,
  hubMat: T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const g = new T.Group();
  g.position.set(x, y, z);
  const rim = new T.Mesh(new T.CylinderGeometry(r, r, thick, 48), material);
  rim.rotation.x = Math.PI / 2;
  rim.castShadow = rim.receiveShadow = true;
  g.add(rim);
  const ring = new T.Mesh(new T.TorusGeometry(r * 0.72, thick * 0.32, 12, 48), material);
  ring.castShadow = true;
  g.add(ring);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const tooth = new T.Mesh(
      new T.BoxGeometry(r * 0.16, r * 0.22, thick * 0.92),
      material,
    );
    tooth.position.set(Math.cos(a) * (r + r * 0.08), Math.sin(a) * (r + r * 0.08), 0);
    tooth.rotation.z = a;
    tooth.castShadow = true;
    g.add(tooth);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spoke = new T.Mesh(new T.BoxGeometry(r * 1.3, r * 0.12, thick * 0.5), material);
    spoke.rotation.z = a;
    spoke.castShadow = true;
    g.add(spoke);
  }
  const hub = new T.Mesh(new T.CylinderGeometry(r * 0.2, r * 0.2, thick * 1.6, 24), hubMat);
  hub.rotation.x = Math.PI / 2;
  hub.castShadow = true;
  g.add(hub);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bolt = new T.Mesh(new T.BoxGeometry(0.14, 0.14, thick * 1.7), hubMat);
    bolt.position.set(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, 0);
    g.add(bolt);
  }
  parent.add(g);
  return g;
}

/**
 * Brass gear tower: a pedestal engine block driving three interlocking
 * gears, with chains, gauges and an oil can. The main wheel spins.
 */
function buildGear(root: T.Group): T.Group[] {
  const { w } = CW_GEAR;
  const brass = mat(BRASS, 0.35, { metalness: 0.8 });
  const dark = mat(BRASS_DARK, 0.5, { metalness: 0.7 });
  const iron = mat(IRON, 0.6, { metalness: 0.6 });
  mesh(root, new T.BoxGeometry(w, 1.6, w), iron, 0, 0.8, 0);
  mesh(root, new T.BoxGeometry(w + 0.8, 0.5, w + 0.8), mat(IRON_DARK, 0.7), 0, 0.25, 0);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const)
    mesh(root, new T.CylinderGeometry(0.35, 0.45, 1.8, 20), dark,
      sx * (w / 2 - 0.5), 0.9, sz * (w / 2 - 0.5));
  // A-frame cheeks holding the axles.
  for (const side of [-1, 1])
    mesh(root, new T.BoxGeometry(0.5, 9, 5.4), iron, side * 2.6, 5.6, 0);
  for (const y of [3, 6, 9]) {
    const bar = mesh(root, new T.CylinderGeometry(0.16, 0.16, 5.2, 16), dark, 0, y, 0);
    bar.rotation.x = Math.PI / 2;
  }
  // Three meshing gears; the big driver spins as pivot 0.
  const driver = gear(root, 2.6, 0.7, 18, brass, iron, 0, 6.4, 0);
  const g2 = gear(root, 1.5, 0.6, 12, brass, iron, 3.4, 8.2, 0);
  g2.rotation.z = 0.26;
  const g3 = gear(root, 1.1, 0.55, 10, mat(COPPER, 0.4, { metalness: 0.75 }), iron, -3, 8.6, 0);
  g3.rotation.z = 0.31;
  for (const [gx, gy] of [[0, 6.4], [3.4, 8.2], [-3, 8.6]] as const) {
    const axle = mesh(root, new T.CylinderGeometry(0.22, 0.22, 6.4, 20), iron, gx, gy, 0);
    axle.rotation.x = Math.PI / 2;
  }
  // Drive chain looping the driver and a floor sprocket.
  const chainMat = mat(STEEL, 0.35, { metalness: 0.85 });
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const link = mesh(root, new T.TorusGeometry(0.22, 0.07, 8, 16), chainMat,
      Math.cos(a) * 3.1, 4.4 + Math.sin(a) * 2.6, 0.9);
    link.rotation.y = Math.PI / 2 + a * 0.2;
  }
  gear(root, 0.7, 0.4, 8, chainMat, iron, 0, 1.9, 0.9);
  // Pressure gauges with glowing needles.
  for (const side of [-1, 1]) {
    mesh(root, new T.CylinderGeometry(0.7, 0.7, 0.3, 32),
      mat(DIAL, 0.4, { metalness: 0.1 }), side * 2.6, 3.4, 2.85).rotation.x = Math.PI / 2;
    mesh(root, new T.TorusGeometry(0.7, 0.12, 12, 32), brass, side * 2.6, 3.4, 2.85);
    const needle = mesh(root, new T.BoxGeometry(0.08, 0.55, 0.05),
      mat(0xd82a2a, 0.4), side * 2.6, 3.55, 3.02);
    needle.rotation.z = side * 0.7;
    mesh(root, new T.SphereGeometry(0.1, 16, 12), iron, side * 2.6, 3.4, 3.02);
  }
  // Oil can, rivets and floor bolts.
  mesh(root, new T.CylinderGeometry(0.35, 0.45, 1, 20), dark, w / 2 + 0.8, 0.5, 1.4);
  const spout = mesh(root, new T.CylinderGeometry(0.06, 0.1, 1.2, 12), dark, w / 2 + 1.1, 1.3, 1.4);
  spout.rotation.z = -0.5;
  const r = rand(511);
  for (let i = 0; i < 16; i++)
    mesh(root, new T.SphereGeometry(0.12, 12, 8), dark,
      -w / 2 + r() * w, 1.65, -w / 2 + r() * w);
  for (let i = 0; i < 8; i++)
    mesh(root, new T.SphereGeometry(0.5, 24, 16),
      mat(GLOW, 0.3, { emissive: GLOW, emissiveIntensity: 0.9 }),
      -w / 2 + 0.6 + (i % 4) * ((w - 1.2) / 3), 0.5, i < 4 ? w / 2 + 0.1 : -w / 2 - 0.1);
  return [driver];
}

/**
 * Pendulum frame: a glass-cased regulator tower with a swinging pendulum,
 * brass weights, chains and a crown dial. The pendulum swings as pivot 0.
 */
function buildFrame(root: T.Group): T.Group[] {
  const { w, h } = CW_FRAME;
  const brass = mat(BRASS, 0.35, { metalness: 0.8 });
  const wood = mat(0x5a4028, 0.8, { metalness: 0.05 });
  const woodDark = mat(0x3a2818, 0.85, { metalness: 0 });
  const iron = mat(IRON, 0.6, { metalness: 0.6 });
  mesh(root, new T.BoxGeometry(w + 1, 1, w + 1), woodDark, 0, 0.5, 0);
  // Four corner posts with caps and feet.
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    mesh(root, new T.BoxGeometry(0.5, h, 0.5), wood, sx * (w / 2 - 0.2), h / 2, sz * (w / 2 - 0.2));
    mesh(root, new T.SphereGeometry(0.42, 24, 16), brass,
      sx * (w / 2 - 0.2), h + 0.3, sz * (w / 2 - 0.2));
    mesh(root, new T.BoxGeometry(0.8, 0.5, 0.8), woodDark,
      sx * (w / 2 - 0.2), 1.1, sz * (w / 2 - 0.2));
  }
  mesh(root, new T.BoxGeometry(w + 0.4, 0.6, w + 0.4), wood, 0, h - 0.3, 0);
  mesh(root, new T.BoxGeometry(w + 0.4, 1.4, w + 0.4), woodDark, 0, 1.7, 0);
  // Glass case on all four faces.
  const glassMat = mat(GLASS, 0.1, { metalness: 0.3, transparent: true, opacity: 0.35 });
  for (const [rx, rz, ry] of [[0, w / 2 - 0.2, 0], [0, -(w / 2 - 0.2), 0], [w / 2 - 0.2, 0, 1], [-(w / 2 - 0.2), 0, 1]] as const) {
    const pane = mesh(root, new T.PlaneGeometry(w - 0.6, h - 3.4, 4, 8), glassMat, rx, h / 2 + 0.8, rz);
    if (ry) pane.rotation.y = Math.PI / 2;
  }
  // The swinging pendulum: rod, brass bob and rating nut.
  const swing = new T.Group();
  swing.position.set(0, h - 1, 0);
  const rod = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, h - 4.4, 16), brass);
  rod.position.y = -(h - 4.4) / 2;
  rod.castShadow = true;
  swing.add(rod);
  const bob = new T.Mesh(new T.SphereGeometry(1.1, 40, 28), brass);
  bob.position.y = -(h - 4.4);
  bob.scale.set(1, 1.15, 0.55);
  bob.castShadow = bob.receiveShadow = true;
  swing.add(bob);
  const crest = new T.Mesh(new T.TorusGeometry(0.8, 0.12, 12, 40), mat(IRON_DARK, 0.6));
  crest.position.y = -(h - 4.4);
  crest.castShadow = true;
  swing.add(crest);
  const nut = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.3, 6), iron);
  nut.position.y = -(h - 4.4) - 1.4;
  swing.add(nut);
  root.add(swing);
  // Hanging brass weights on chains.
  for (const side of [-1, 1]) {
    mesh(root, new T.CylinderGeometry(0.35, 0.35, 3.2, 24), brass, side * 1.1, 4.4, -1.1);
    mesh(root, new T.SphereGeometry(0.35, 24, 16), brass, side * 1.1, 2.8, -1.1);
    mesh(root, new T.ConeGeometry(0.35, 0.7, 24), brass, side * 1.1, 6.3, -1.1);
    for (let i = 0; i < 8; i++)
      mesh(root, new T.TorusGeometry(0.12, 0.035, 8, 14), iron,
        side * 1.1, 7 + i * 0.42, -1.1).rotation.y = (i % 2) * Math.PI / 2;
  }
  // Crown dial with numerals and hands.
  mesh(root, new T.CylinderGeometry(1.5, 1.5, 0.35, 48), mat(DIAL, 0.4, { metalness: 0.1 }),
    0, h + 1.6, 0).rotation.x = Math.PI / 2;
  mesh(root, new T.TorusGeometry(1.5, 0.16, 12, 48), brass, 0, h + 1.6, 0);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    mesh(root, new T.BoxGeometry(0.14, 0.32, 0.08), mat(IRON_DARK, 0.6),
      Math.cos(a) * 1.2, h + 1.6 + Math.sin(a) * 1.2, 0.2);
  }
  const hourH = mesh(root, new T.BoxGeometry(0.14, 0.7, 0.06), mat(IRON_DARK, 0.6), 0, h + 1.85, 0.22);
  hourH.rotation.z = -0.9;
  const minH = mesh(root, new T.BoxGeometry(0.1, 1.05, 0.06), mat(IRON_DARK, 0.6), 0.2, h + 1.75, 0.22);
  minH.rotation.z = -1.9;
  mesh(root, new T.SphereGeometry(0.14, 20, 14), brass, 0, h + 1.6, 0.24);
  mesh(root, new T.BoxGeometry(0.5, 1.4, 0.5), wood, 0, h + 0.4, -0.6);
  gear(root, 0.8, 0.35, 10, brass, iron, 0, 2.4, w / 2 + 0.1);
  return [swing];
}

/**
 * Piston bank: a long engine block with six pumping pistons, a flywheel,
 * exhaust stacks and copper plumbing. The piston row pumps as pivot 0.
 */
function buildPiston(root: T.Group): T.Group[] {
  const { w, h, d } = CW_PISTON;
  const iron = mat(IRON, 0.55, { metalness: 0.65 });
  const steel = mat(STEEL, 0.35, { metalness: 0.85 });
  const brass = mat(BRASS, 0.35, { metalness: 0.8 });
  const copper = mat(COPPER, 0.4, { metalness: 0.75 });
  mesh(root, new T.BoxGeometry(w, 1.2, d + 1.6), mat(IRON_DARK, 0.7), 0, 0.6, 0);
  mesh(root, new T.BoxGeometry(w, h - 2.4, d), iron, 0, 1.2 + (h - 2.4) / 2, 0);
  // Cooling fins along the block faces.
  for (let i = 0; i < 9; i++) {
    const fx = -w / 2 + 1 + i * ((w - 2) / 8);
    mesh(root, new T.BoxGeometry(0.3, h - 2.8, d + 0.5), mat(IRON_DARK, 0.7), fx, 1.2 + (h - 2.4) / 2, 0);
  }
  // Six pumping pistons riding in brass sleeves.
  const row = new T.Group();
  for (let i = 0; i < 6; i++) {
    const px = -w / 2 + 1.6 + i * ((w - 3.2) / 5);
    const sleeve = new T.Mesh(new T.CylinderGeometry(0.62, 0.7, 1.6, 28), brass);
    sleeve.position.set(px, h - 1.4, 0);
    sleeve.castShadow = sleeve.receiveShadow = true;
    root.add(sleeve);
    const shaft = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 2.6, 24), steel);
    shaft.position.set(px, h + 0.4, 0);
    shaft.castShadow = true;
    row.add(shaft);
    const cap = new T.Mesh(new T.SphereGeometry(0.5, 28, 18), steel);
    cap.position.set(px, h + 1.7, 0);
    cap.castShadow = true;
    row.add(cap);
    const collar = new T.Mesh(new T.TorusGeometry(0.42, 0.1, 10, 28), copper);
    collar.position.set(px, h - 0.2, 0);
    collar.rotation.x = Math.PI / 2;
    row.add(collar);
  }
  root.add(row);
  // Flywheel with spokes on the east end.
  const wheel = gear(root, 2.4, 0.6, 16, iron, brass, w / 2 + 0.6, 3.4, 0);
  wheel.rotation.y = Math.PI / 2;
  mesh(root, new T.CylinderGeometry(0.3, 0.3, 2.4, 20), steel, w / 2 - 0.4, 3.4, 0).rotation.z = Math.PI / 2;
  // Exhaust stacks with rain caps.
  for (const ex of [-w / 2 + 2.4, w / 2 - 4.4]) {
    mesh(root, new T.CylinderGeometry(0.42, 0.5, 3.4, 24), mat(IRON_DARK, 0.7), ex, h + 1, -0.6);
    mesh(root, new T.ConeGeometry(0.7, 0.5, 24), iron, ex, h + 2.9, -0.6);
    mesh(root, new T.TorusGeometry(0.46, 0.08, 10, 24), copper, ex, h + 0.2, -0.6).rotation.x = Math.PI / 2;
  }
  // Copper plumbing run with valves and a sight glass.
  mesh(root, new T.CylinderGeometry(0.3, 0.3, w - 2, 20), copper, 0, 1.9, d / 2 + 0.7).rotation.z = Math.PI / 2;
  for (let i = 0; i < 5; i++) {
    const vx = -w / 2 + 2 + i * ((w - 4) / 4);
    mesh(root, new T.SphereGeometry(0.42, 24, 16), copper, vx, 1.9, d / 2 + 0.7);
    const valve = mesh(root, new T.TorusGeometry(0.34, 0.08, 10, 24), brass, vx, 2.7, d / 2 + 0.7);
    valve.rotation.x = Math.PI / 2;
    mesh(root, new T.CylinderGeometry(0.08, 0.08, 0.6, 12), brass, vx, 2.4, d / 2 + 0.7);
  }
  mesh(root, new T.SphereGeometry(0.55, 32, 20),
    mat(GLOW, 0.25, { emissive: 0xe87a1d, emissiveIntensity: 1.2 }), 0, 3.2, d / 2 + 0.4);
  mesh(root, new T.TorusGeometry(0.55, 0.1, 10, 32), brass, 0, 3.2, d / 2 + 0.4);
  // Rivet rows and a maker's plate.
  const r = rand(727);
  for (let i = 0; i < 20; i++)
    mesh(root, new T.SphereGeometry(0.11, 12, 8), brass,
      -w / 2 + 0.8 + r() * (w - 1.6), 1.35, d / 2 + 0.05);
  mesh(root, new T.BoxGeometry(2.4, 1, 0.12), brass, -w / 2 + 2.6, 3.4, d / 2 + 0.06);
  for (let i = 0; i < 3; i++)
    mesh(root, new T.BoxGeometry(1.8 - i * 0.4, 0.12, 0.04), mat(IRON_DARK, 0.6),
      -w / 2 + 2.6, 3.6 - i * 0.28, d / 2 + 0.13);
  return [row];
}

/**
 * Clock-face arch: twin pillar towers carrying a giant dial over the
 * roadway, with turning hands, bells and gear trains. Hands are pivots.
 */
function buildFace(root: T.Group): T.Group[] {
  const { postH, postD, postX } = CW_FACE;
  const brass = mat(BRASS, 0.35, { metalness: 0.8 });
  const iron = mat(IRON, 0.6, { metalness: 0.6 });
  const copper = mat(COPPER, 0.4, { metalness: 0.75 });
  // Pillar towers where the solid posts stand.
  for (const side of [-1, 1]) {
    mesh(root, new T.BoxGeometry(3.4, postH, postD), iron, side * postX, postH / 2, 0);
    mesh(root, new T.BoxGeometry(4.2, 0.8, postD + 0.8), mat(IRON_DARK, 0.7), side * postX, 0.4, 0);
    mesh(root, new T.BoxGeometry(4.2, 0.8, postD + 0.8), brass, side * postX, postH - 0.4, 0);
    for (let i = 0; i < 4; i++) {
      const z = -postD / 2 + 2 + i * ((postD - 4) / 3);
      mesh(root, new T.CylinderGeometry(0.3, 0.36, postH - 2, 20), brass, side * postX, postH / 2, z);
      mesh(root, new T.SphereGeometry(0.42, 24, 16), copper, side * postX, postH - 1.4, z);
    }
    // Gear train climbing the outer face.
    gear(root, 1.3, 0.45, 12, brass, iron, side * (postX + 1.9), 3.4, -3);
    gear(root, 0.9, 0.4, 10, copper, iron, side * (postX + 1.9), 5.9, -1.2);
    gear(root, 1.1, 0.45, 12, brass, iron, side * (postX + 1.9), 8.2, -2.6);
    // Lanterns glowing on the road faces.
    for (const z of [-postD / 4, postD / 4]) {
      mesh(root, new T.BoxGeometry(0.5, 0.9, 0.5), iron, side * (postX - 1.9), 6.4, z);
      mesh(root, new T.SphereGeometry(0.3, 24, 16),
        mat(GLOW, 0.25, { emissive: GLOW, emissiveIntensity: 1.4 }),
        side * (postX - 1.9), 6.4, z);
    }
  }
  // The dial: a giant face spanning the road.
  const dialY = postH + 3.2;
  mesh(root, new T.CylinderGeometry(6.4, 6.4, 0.9, 64),
    mat(DIAL, 0.4, { metalness: 0.1 }), 0, dialY, 0).rotation.x = Math.PI / 2;
  mesh(root, new T.TorusGeometry(6.4, 0.5, 16, 72), brass, 0, dialY, 0);
  mesh(root, new T.TorusGeometry(5.2, 0.14, 10, 64), mat(IRON_DARK, 0.6), 0, dialY, 0.48);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const num = mesh(root, new T.BoxGeometry(0.4, i % 3 === 0 ? 1.1 : 0.7, 0.14),
      mat(IRON_DARK, 0.6), Math.cos(a) * 5.6, dialY + Math.sin(a) * 5.6, 0.5);
    num.rotation.z = a - Math.PI / 2;
    const stud = mesh(root, new T.SphereGeometry(0.16, 16, 12), brass,
      Math.cos(a) * 4.7, dialY + Math.sin(a) * 4.7, 0.5);
    void stud;
  }
  mesh(root, new T.CylinderGeometry(1.6, 1.6, 1.1, 40), brass, 0, dialY, 0).rotation.x = Math.PI / 2;
  // Turning hands as pivots: minute sweeps, hour crawls.
  const minute = new T.Group();
  minute.position.set(0, dialY, 0.75);
  const minBlade = new T.Mesh(new T.BoxGeometry(0.5, 5, 0.12), mat(IRON_DARK, 0.55));
  minBlade.position.y = 2.2;
  minBlade.castShadow = true;
  minute.add(minBlade);
  const minTip = new T.Mesh(new T.ConeGeometry(0.42, 1.1, 4), mat(IRON_DARK, 0.55));
  minTip.position.y = 5.1;
  minute.add(minTip);
  const minTail = new T.Mesh(new T.SphereGeometry(0.5, 24, 16), brass);
  minTail.position.y = -0.7;
  minute.add(minTail);
  root.add(minute);
  const hour = new T.Group();
  hour.position.set(0, dialY, 0.95);
  const hourBlade = new T.Mesh(new T.BoxGeometry(0.66, 3.4, 0.12), mat(IRON_DARK, 0.55));
  hourBlade.position.y = 1.4;
  hourBlade.castShadow = true;
  hour.add(hourBlade);
  const hourTip = new T.Mesh(new T.ConeGeometry(0.55, 1, 4), mat(IRON_DARK, 0.55));
  hourTip.position.y = 3.6;
  hour.add(hourTip);
  root.add(hour);
  mesh(root, new T.SphereGeometry(0.4, 28, 20), brass, 0, dialY, 1.1);
  // Crown bells and finials above the dial.
  for (const side of [-1, 0, 1]) {
    mesh(root, new T.CylinderGeometry(0.16, 0.16, 1.6, 12), iron, side * 3.4, dialY + 7, 0);
    const bell = mesh(root, new T.SphereGeometry(0.9 - Math.abs(side) * 0.15, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      brass, side * 3.4, dialY + 6.2, 0);
    bell.rotation.x = Math.PI;
    mesh(root, new T.SphereGeometry(0.25, 18, 12), mat(IRON_DARK, 0.6), side * 3.4, dialY + 5.9, 0);
  }
  mesh(root, new T.BoxGeometry(9.5, 0.5, 1.2), iron, 0, dialY + 7.8, 0);
  for (const side of [-1, 1])
    mesh(root, new T.SphereGeometry(0.55, 24, 16), copper, side * 5.2, dialY + 8.3, 0);
  return [minute, hour];
}

/**
 * Copper pipe stack: risers, elbow bends, valve wheels and gauges on a
 * riveted platform. The master valve wheel spins as pivot 0.
 */
function buildPipe(root: T.Group): T.Group[] {
  const { w, h } = CW_PIPE;
  const copper = mat(COPPER, 0.4, { metalness: 0.75 });
  const copperDark = mat(COPPER_DARK, 0.5, { metalness: 0.7 });
  const brass = mat(BRASS, 0.35, { metalness: 0.8 });
  const iron = mat(IRON, 0.6, { metalness: 0.6 });
  mesh(root, new T.BoxGeometry(w + 1.6, 0.8, w + 1.6), iron, 0, 0.4, 0);
  const r = rand(911);
  for (let i = 0; i < 12; i++)
    mesh(root, new T.SphereGeometry(0.13, 12, 8), brass,
      -w / 2 + r() * w, 0.85, (r() < 0.5 ? -1 : 1) * (w / 2 + 0.5));
  // Three risers of different bores with flanged joints.
  const bores: [number, number][] = [[-1.2, 0.55], [0, 0.8], [1.2, 0.45]];
  for (const [px, bore] of bores) {
    mesh(root, new T.CylinderGeometry(bore, bore * 1.1, h - 1, 32), copper, px, (h - 1) / 2 + 0.8, 0);
    for (const fy of [2.6, 5.6, 8.6, 11.2]) {
      mesh(root, new T.TorusGeometry(bore + 0.06, 0.12, 10, 32), copperDark, px, fy, 0).rotation.x = Math.PI / 2;
      for (let b = 0; b < 6; b++) {
        const a = (b / 6) * Math.PI * 2;
        mesh(root, new T.SphereGeometry(0.08, 10, 8), brass,
          px + Math.cos(a) * (bore + 0.06), fy + 0.12, Math.sin(a) * (bore + 0.06));
      }
    }
    mesh(root, new T.SphereGeometry(bore + 0.1, 28, 18), copperDark, px, h + 0.2, 0);
  }
  // Elbow bends looping between the risers.
  for (const [ey, flip] of [[4.2, 1], [7.4, -1], [10, 1]] as const) {
    const elbow = mesh(root, new T.TorusGeometry(1.1, 0.4, 16, 40, Math.PI), copper, flip * 0.6, ey, 0);
    elbow.rotation.z = flip > 0 ? 0 : Math.PI;
  }
  // Valve wheels on stalks; the master wheel spins.
  const master = new T.Group();
  master.position.set(0, 3.2, w / 2 + 0.6);
  const rimM = new T.Mesh(new T.TorusGeometry(0.8, 0.12, 12, 40), brass);
  rimM.castShadow = true;
  master.add(rimM);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI;
    const spoke = new T.Mesh(new T.BoxGeometry(1.5, 0.1, 0.1), brass);
    spoke.rotation.z = a;
    master.add(spoke);
  }
  const stemM = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 1, 14), iron);
  stemM.rotation.x = Math.PI / 2;
  stemM.position.z = -0.5;
  master.add(stemM);
  root.add(master);
  for (const [vx, vy] of [[-1.2, 6.4], [1.2, 9.2]] as const) {
    mesh(root, new T.TorusGeometry(0.55, 0.1, 10, 32), brass, vx, vy, w / 2 + 0.4);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI;
      const spoke = mesh(root, new T.BoxGeometry(1, 0.09, 0.09), brass, vx, vy, w / 2 + 0.4);
      spoke.rotation.z = a;
    }
    mesh(root, new T.CylinderGeometry(0.1, 0.1, 0.9, 12), iron, vx, vy, w / 2).rotation.x = Math.PI / 2;
  }
  // Pressure gauges and a dripping drain cock.
  for (const [gx, gy] of [[-1.2, 12.2], [1.2, 12.2]] as const) {
    mesh(root, new T.CylinderGeometry(0.55, 0.55, 0.25, 28),
      mat(DIAL, 0.4, { metalness: 0.1 }), gx, gy, 0.9).rotation.x = Math.PI / 2;
    mesh(root, new T.TorusGeometry(0.55, 0.1, 10, 28), brass, gx, gy, 0.9);
    const needle = mesh(root, new T.BoxGeometry(0.07, 0.42, 0.04), mat(0xd82a2a, 0.4), gx, gy + 0.1, 1.04);
    needle.rotation.z = gx > 0 ? -0.8 : 0.6;
  }
  mesh(root, new T.CylinderGeometry(0.14, 0.2, 0.8, 14), copperDark, 0, 1.2, w / 2 + 0.9).rotation.x = 0.4;
  mesh(root, new T.SphereGeometry(0.16, 18, 12),
    mat(GLASS, 0.15, { transparent: true, opacity: 0.8 }), 0, 0.7, w / 2 + 1.05);
  // Ladder rungs up the back.
  for (let i = 0; i < 6; i++)
    mesh(root, new T.CylinderGeometry(0.06, 0.06, 1.4, 10), iron, 0, 1.8 + i * 1.9, -w / 2 - 0.3).rotation.z = Math.PI / 2;
  for (const side of [-1, 1])
    mesh(root, new T.CylinderGeometry(0.07, 0.07, 11.5, 10), iron, side * 0.7, 6.5, -w / 2 - 0.3);
  gear(root, 0.9, 0.4, 10, brass, iron, 0, 1.6, -w / 2 - 0.2);
  return [master];
}

/**
 * Pendulum swinger: an iron gate with a spiked bob sweeping overhead.
 * The dungeon view swings the bob aside while open and centers it to
 * strike; the posts stay solid.
 */
function buildSwinger(root: T.Group): T.Group[] {
  const { w, h, d, x } = PENDULUM_BED;
  const iron = mat(IRON, 0.55, { metalness: 0.65 });
  const steel = mat(STEEL, 0.35, { metalness: 0.85 });
  const brass = mat(BRASS, 0.35, { metalness: 0.8 });
  for (const side of [-1, 1]) {
    mesh(root, new T.BoxGeometry(w, h, d), iron, side * x, h / 2, 0);
    mesh(root, new T.BoxGeometry(w + 0.8, 0.7, d + 0.8), mat(IRON_DARK, 0.7), side * x, 0.35, 0);
    mesh(root, new T.SphereGeometry(0.6, 28, 18), brass, side * x, h + 0.5, 0);
    mesh(root, new T.CylinderGeometry(0.2, 0.2, 1, 14), brass, side * x, h - 0.2, 0);
    // Warning chevrons and rivets on the road faces.
    for (let i = 0; i < 4; i++)
      mesh(root, new T.BoxGeometry(0.1, 0.5, 1.2),
        mat(i % 2 ? 0xd82a2a : DIAL, 0.5), side * (x - w / 2 - 0.02), 2 + i * 1.4, 0);
    for (let i = 0; i < 6; i++)
      mesh(root, new T.SphereGeometry(0.1, 12, 8), steel,
        side * (x - w / 2 - 0.02), 1.2 + i * 1.8, d / 2 - 0.3);
    gear(root, 0.9, 0.4, 10, brass, iron, side * (x + w / 2 + 0.2), 4.4, 0);
  }
  // Crossbeam truss with hangers and chains.
  mesh(root, new T.BoxGeometry(x * 2 + w, 1, d), iron, 0, h + 0.9, 0);
  for (let i = 0; i < 7; i++) {
    const tx = -x + (i / 6) * x * 2;
    const brace = mesh(root, new T.BoxGeometry(0.24, 1.7, 0.24), mat(IRON_DARK, 0.7), tx, h + 2.1, 0);
    brace.rotation.z = (i % 2 ? -1 : 1) * 0.6;
  }
  mesh(root, new T.BoxGeometry(x * 2 + w, 0.4, d * 0.6), mat(IRON_DARK, 0.7), 0, h + 3, 0);
  for (const side of [-1, 1])
    for (let i = 0; i < 5; i++)
      mesh(root, new T.TorusGeometry(0.14, 0.045, 8, 14), steel,
        side * 3.2, h - 0.4 - i * 0.45, 1).rotation.y = (i % 2) * Math.PI / 2;
  // The sweeping bob: pivot hangs from the beam, rod and spiked ball.
  const swing = new T.Group();
  swing.position.set(0, h + 0.4, 0);
  const rod = new T.Mesh(new T.CylinderGeometry(0.16, 0.2, h - 3.4, 20), steel);
  rod.position.y = -(h - 3.4) / 2;
  rod.castShadow = true;
  swing.add(rod);
  const ball = new T.Mesh(new T.SphereGeometry(1.9, 44, 30), iron);
  ball.position.y = -(h - 3.4);
  ball.castShadow = ball.receiveShadow = true;
  swing.add(ball);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const spike = new T.Mesh(new T.ConeGeometry(0.3, 1.3, 14), steel);
    spike.position.set(
      Math.cos(a) * 1.9, -(h - 3.4) + Math.sin(a) * 0.9, Math.sin(a) * 1.1);
    spike.rotation.z = a - Math.PI / 2;
    spike.castShadow = true;
    swing.add(spike);
  }
  const band = new T.Mesh(new T.TorusGeometry(1.9, 0.16, 12, 44), brass);
  band.position.y = -(h - 3.4);
  band.rotation.x = Math.PI / 2;
  swing.add(band);
  const tip = new T.Mesh(new T.ConeGeometry(0.5, 1.6, 16), brass);
  tip.position.y = -(h - 3.4) - 2.4;
  tip.rotation.x = Math.PI;
  swing.add(tip);
  root.add(swing);
  return [swing];
}

/**
 * Clockhand sweeper: a clock tower with a two-hand rotor facing local +Z.
 * Hand 0 (minute) points straight down at rest; the dungeon view spins
 * the rotor pivot (rotation.z) to match the physics hand angle.
 */
function buildSweeper(root: T.Group): T.Group[] {
  const brass = mat(BRASS, 0.35, { metalness: 0.8 });
  const iron = mat(IRON, 0.55, { metalness: 0.65 });
  const steel = mat(STEEL, 0.35, { metalness: 0.85 });
  const { towerW, towerH } = CLOCKHAND;
  mesh(root, new T.BoxGeometry(towerW + 2.4, 1, towerW + 2.4), mat(IRON_DARK, 0.7), 0, 0.5, 0);
  // Lattice tower legs with cross braces.
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    const leg = mesh(root, new T.CylinderGeometry(0.22, 0.32, towerH, 20),
      iron, sx * towerW * 0.7, towerH / 2, sz * towerW * 0.7);
    leg.rotation.z = -sx * 0.09;
    leg.rotation.x = sz * 0.09;
    mesh(root, new T.CylinderGeometry(0.5, 0.62, 0.6, 20), mat(IRON_DARK, 0.7),
      sx * towerW * 0.7, 0.3, sz * towerW * 0.7);
  }
  for (const y of [3.5, 7, 10.5]) {
    const ringM = mesh(root, new T.TorusGeometry(towerW * 0.62, 0.09, 10, 48), steel, 0, y, 0);
    ringM.rotation.x = Math.PI / 2;
  }
  // Clock housing with a dial ring and numeral studs.
  mesh(root, new T.BoxGeometry(3.2, 3.2, 2.6), iron, 0, CLOCKHAND.hubY, 0);
  mesh(root, new T.CylinderGeometry(2.2, 2.2, 0.4, 48),
    mat(DIAL, 0.4, { metalness: 0.1 }), 0, CLOCKHAND.hubY, 1.15).rotation.x = Math.PI / 2;
  mesh(root, new T.TorusGeometry(2.2, 0.2, 12, 48), brass, 0, CLOCKHAND.hubY, 1.15);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    mesh(root, new T.SphereGeometry(0.13, 14, 10), mat(IRON_DARK, 0.6),
      Math.cos(a) * 1.8, CLOCKHAND.hubY + Math.sin(a) * 1.8, 1.35);
  }
  gear(root, 1, 0.4, 10, brass, iron, 0, 5.4, towerW * 0.7 + 0.3);
  // Counterweight and winding drum on the tower.
  mesh(root, new T.BoxGeometry(1.2, 1.8, 1.2), mat(IRON_DARK, 0.7), 0, 2.4, -towerW * 0.7);
  mesh(root, new T.CylinderGeometry(0.5, 0.5, 1.6, 24), brass, 0, 8.6, -towerW * 0.7 - 0.4).rotation.x = Math.PI / 2;
  // The rotor: minute hand down, hour hand up, ornate counterweights.
  const rotor = new T.Group();
  rotor.position.set(0, CLOCKHAND.hubY, 1.5);
  const handMat = mat(IRON_DARK, 0.5, { metalness: 0.4 });
  for (let k = 0; k < CLOCKHAND.blades; k++) {
    const hand = new T.Group();
    hand.rotation.z = (k * Math.PI * 2) / CLOCKHAND.blades;
    const len = k === 0 ? CLOCKHAND.reach - 1 : CLOCKHAND.reach - 4.5;
    const blade = new T.Mesh(new T.BoxGeometry(k === 0 ? 0.55 : 0.8, len, 0.28), handMat);
    blade.position.y = -len / 2 - 0.6;
    blade.castShadow = true;
    hand.add(blade);
    const tipM = new T.Mesh(new T.ConeGeometry(k === 0 ? 0.5 : 0.65, 1.4, 4), brass);
    tipM.position.y = -len - 1.2;
    tipM.rotation.x = Math.PI;
    tipM.rotation.y = Math.PI / 4;
    tipM.castShadow = true;
    hand.add(tipM);
    const weight = new T.Mesh(new T.SphereGeometry(0.7, 28, 18), brass);
    weight.position.y = 1.6;
    weight.castShadow = true;
    hand.add(weight);
    const collar = new T.Mesh(new T.TorusGeometry(0.5, 0.12, 10, 24), brass);
    collar.position.y = -0.6;
    hand.add(collar);
    rotor.add(hand);
  }
  const hub = new T.Mesh(new T.SphereGeometry(0.9, 32, 20), brass);
  hub.castShadow = true;
  rotor.add(hub);
  const capPin = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.8, 16), steel);
  capPin.rotation.x = Math.PI / 2;
  capPin.position.z = 0.6;
  rotor.add(capPin);
  root.add(rotor);
  return [rotor];
}

/**
 * Spring launcher: a wind-up housing that lobs cog shells onto a fixed
 * target ring. Returns [shell, flash]: the shell flies while airborne,
 * the flash blooms at the target on landing.
 */
function buildLauncher(root: T.Group): T.Group[] {
  const { w, h, d } = LAUNCHER_BASE;
  const brass = mat(BRASS, 0.35, { metalness: 0.8 });
  const copper = mat(COPPER, 0.4, { metalness: 0.75 });
  const iron = mat(IRON, 0.55, { metalness: 0.65 });
  const steel = mat(STEEL, 0.35, { metalness: 0.85 });
  mesh(root, new T.BoxGeometry(w + 1.6, 0.6, d + 1.6), mat(IRON_DARK, 0.7), 0, 0.3, 0);
  mesh(root, new T.BoxGeometry(w, h, d), iron, 0, 0.6 + h / 2, 0);
  mesh(root, new T.BoxGeometry(w + 0.4, 0.4, d + 0.4), brass, 0, 0.6 + h - 0.2, 0);
  // Launch tube tilted toward the target.
  const tube = mesh(root, new T.CylinderGeometry(0.7, 0.85, 3.4, 28), copper, 0, 0.6 + h + 1.2, 0.8);
  tube.rotation.x = 0.5;
  mesh(root, new T.TorusGeometry(0.72, 0.12, 12, 28), brass, 0, 0.6 + h + 2.7, 1.6).rotation.x = 0.5;
  for (let i = 0; i < 3; i++)
    mesh(root, new T.TorusGeometry(0.8 - i * 0.04, 0.08, 10, 28), brass,
      0, 0.6 + h + 0.6 + i * 0.8, 0.55 + i * 0.38).rotation.x = 0.5;
  // Wind-up key and spring drum on the housing.
  const keyM = mesh(root, new T.TorusGeometry(0.7, 0.14, 12, 32), steel, 0, 0.6 + h / 2, -d / 2 - 0.5);
  void keyM;
  mesh(root, new T.BoxGeometry(0.16, 1.2, 0.16), steel, 0, 0.6 + h / 2, -d / 2 - 0.5);
  mesh(root, new T.CylinderGeometry(0.16, 0.16, 0.9, 14), steel, 0, 0.6 + h / 2, -d / 2 - 0.1).rotation.x = Math.PI / 2;
  mesh(root, new T.CylinderGeometry(0.9, 0.9, 0.5, 32), copper, w / 2 + 0.2, 0.6 + h / 2, 0).rotation.z = Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    mesh(root, new T.SphereGeometry(0.12, 14, 10), brass,
      w / 2 + 0.48, 0.6 + h / 2 + Math.sin(a) * 0.6, Math.cos(a) * 0.6);
  }
  gear(root, 0.8, 0.35, 10, brass, iron, -w / 2 - 0.2, 1.4, 0).rotation.y = Math.PI / 2;
  // Pressure dial and warning lamp.
  mesh(root, new T.CylinderGeometry(0.5, 0.5, 0.22, 28),
    mat(DIAL, 0.4, { metalness: 0.1 }), 0, 0.6 + h / 2 + 0.4, d / 2 + 0.12).rotation.x = Math.PI / 2;
  mesh(root, new T.TorusGeometry(0.5, 0.09, 10, 28), brass, 0, 0.6 + h / 2 + 0.4, d / 2 + 0.12);
  mesh(root, new T.SphereGeometry(0.28, 24, 16),
    mat(0xd82a2a, 0.3, { emissive: 0xd82a2a, emissiveIntensity: 1.2 }),
    0, 0.6 + h + 0.1, -d / 2 + 0.3);
  // Target ring where shells land.
  const range = SPRING_LAUNCHER.range;
  mesh(root, new T.TorusGeometry(SPRING_LAUNCHER.radius, 0.3, 12, 56),
    mat(0xd82a2a, 0.5, { emissive: 0x7a1010, emissiveIntensity: 0.8 }), 0, 0.35, range).rotation.x = Math.PI / 2;
  mesh(root, new T.CylinderGeometry(SPRING_LAUNCHER.radius - 0.3, SPRING_LAUNCHER.radius - 0.3, 0.1, 48),
    mat(0xd82a2a, 0.6, { transparent: true, opacity: 0.25 }), 0, 0.15, range);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    mesh(root, new T.SphereGeometry(0.22, 16, 12),
      mat(GLOW, 0.3, { emissive: GLOW, emissiveIntensity: 1.2 }),
      Math.cos(a) * SPRING_LAUNCHER.radius, 0.5, range + Math.sin(a) * SPRING_LAUNCHER.radius);
  }
  // Flying shell: a heavy cog, hidden until a launch is airborne.
  const shell = new T.Group();
  const cog = gear(shell, 0.8, 0.35, 10, steel, iron, 0, 0, 0);
  void cog;
  shell.visible = false;
  root.add(shell);
  // Landing flash: blooms at the target on impact.
  const flash = new T.Group();
  flash.position.set(0, 1.5, range);
  const bloom = new T.Mesh(new T.SphereGeometry(SPRING_LAUNCHER.radius * 0.8, 36, 24),
    mat(0xffb03a, 0.3, { emissive: 0xe87a1d, emissiveIntensity: 1.6, transparent: true, opacity: 0.85 }));
  bloom.castShadow = false;
  flash.add(bloom);
  const ring = new T.Mesh(new T.TorusGeometry(SPRING_LAUNCHER.radius * 0.6, 0.4, 12, 48),
    mat(0xffd24a, 0.3, { emissive: 0xffd24a, emissiveIntensity: 1.4, transparent: true, opacity: 0.8 }));
  ring.rotation.x = Math.PI / 2;
  flash.add(ring);
  flash.visible = false;
  root.add(flash);
  return [shell, flash];
}

export function buildClockworkDecor(root: T.Group, kind: ClockworkKind): T.Group[] {
  if (kind === "brass-gear") return buildGear(root);
  if (kind === "pendulum-frame") return buildFrame(root);
  if (kind === "piston-bank") return buildPiston(root);
  if (kind === "clock-face") return buildFace(root);
  return buildPipe(root);
}

/** Clockwork decor idles: gears turn, pendulums swing, pistons pump. */
export function poseClockworkDecor(kind: ClockworkKind, pivots: T.Group[], time: number) {
  if (kind === "brass-gear") {
    if (pivots[0]) pivots[0].rotation.z = time * 0.8;
  } else if (kind === "pendulum-frame") {
    if (pivots[0]) pivots[0].rotation.z = Math.sin(time * 2.2) * 0.5;
  } else if (kind === "piston-bank") {
    if (pivots[0]) pivots[0].position.y = Math.sin(time * 4) * 0.5;
  } else if (kind === "clock-face") {
    if (pivots[0]) pivots[0].rotation.z = -time * 0.5;
    if (pivots[1]) pivots[1].rotation.z = -time * 0.05;
  } else if (kind === "copper-pipe") {
    if (pivots[0]) pivots[0].rotation.z = time * 1.2;
  }
}

export function buildClockworkHazard(root: T.Group, kind: ClockworkHazardKind): T.Group[] {
  if (kind === "pendulum-swinger") return buildSwinger(root);
  if (kind === "clockhand-sweeper") return buildSweeper(root);
  return buildLauncher(root);
}

