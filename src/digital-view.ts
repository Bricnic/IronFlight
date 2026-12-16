import * as T from "three";
import type { DigitalHazardKind, DigitalKind } from "./custom-level";
import {
  ANTIVIRUS,
  DG_CAPACITOR,
  DG_COIL,
  DG_OBELISK,
  DG_PYLON,
  DG_RACK,
  FIREWALL_GATE,
  GLITCH_BASE,
  GLITCH_LAUNCHER,
} from "./dungeon-hazards";

const mat = (color: number, roughness = 0.5, extra: T.MeshStandardMaterialParameters = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness: 0.15, ...extra });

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

const CHASSIS = 0x14161c;
const CHASSIS_LIGHT = 0x2a3138;
const STEEL = 0x9aa2b0;
const PCB = 0x0a5a2a;
const PCB_DARK = 0x063a1c;
const COPPER = 0xc87828;
const GOLD = 0xd8a428;
const CYAN = 0x22d8ff;
const MAGENTA = 0xff2ad8;
const GREEN = 0x39f26a;
const AMBER = 0xffb03a;
const RED = 0xe8342a;
const SILICON = 0x1c222c;
const CERAMIC = 0xd8dce5;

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
 * Server rack: a standing cabinet with six drive bays, sled handles,
 * blinking status LEDs, cable bundles and twin cooling fans.
 * The fan pivot spins as pivot 0.
 */
function buildRack(root: T.Group): T.Group[] {
  const { w, h, d } = DG_RACK;
  const chassis = mat(CHASSIS, 0.5, { metalness: 0.6 });
  const face = mat(CHASSIS_LIGHT, 0.45, { metalness: 0.65 });
  // Cabinet shell with vented side panels.
  mesh(root, new T.BoxGeometry(w, h, d), chassis, 0, h / 2, 0);
  for (const side of [-1, 1]) {
    mesh(root, new T.BoxGeometry(0.15, h - 1.4, d - 1), face, side * (w / 2 + 0.05), h / 2, 0);
    for (let i = 0; i < 9; i++)
      mesh(root, new T.BoxGeometry(0.2, 0.18, d - 1.6),
        mat(SILICON, 0.6), side * (w / 2 + 0.06), 1.4 + i * 0.9, 0);
  }
  mesh(root, new T.BoxGeometry(w + 0.8, 0.6, d + 0.8), face, 0, 0.3, 0);
  mesh(root, new T.BoxGeometry(w + 0.4, 0.4, d + 0.4), mat(COPPER, 0.4, { metalness: 0.7 }), 0, h + 0.2, 0);
  // Six drive bays with sleds, handles and LEDs.
  const ledColors = [GREEN, CYAN, AMBER, RED];
  for (let bay = 0; bay < 6; bay++) {
    const by = 1.5 + bay * 1.35;
    mesh(root, new T.BoxGeometry(w - 1, 1.1, 0.3), face, 0, by, d / 2 + 0.1);
    for (let s = 0; s < 4; s++) {
      const sx = -2.7 + s * 1.8;
      mesh(root, new T.BoxGeometry(1.5, 0.85, 0.5), chassis, sx, by, d / 2 + 0.25);
      mesh(root, new T.BoxGeometry(1.1, 0.12, 0.12),
        mat(STEEL, 0.3, { metalness: 0.85 }), sx, by + 0.2, d / 2 + 0.55);
      const led = mat(ledColors[(bay + s) % 4], 0.3,
        { emissive: ledColors[(bay + s) % 4], emissiveIntensity: 1.8 });
      mesh(root, new T.SphereGeometry(0.11, 16, 12), led, sx - 0.5, by - 0.25, d / 2 + 0.55);
      mesh(root, new T.SphereGeometry(0.08, 16, 12), led, sx + 0.5, by - 0.25, d / 2 + 0.55);
    }
  }
  // Cable bundles looping out of the top.
  const cableCols = [0xd82a6a, 0x2a6ae8, 0xe8a23a, 0x39f26a];
  for (let i = 0; i < 4; i++) {
    const loop = mesh(root, new T.TorusGeometry(1.1 + i * 0.35, 0.14, 12, 40),
      mat(cableCols[i], 0.6), -2.4 + i * 1.6, h + 1.1, -0.5);
    loop.rotation.y = Math.PI / 2;
    loop.rotation.x = 0.3;
  }
  // Twin cooling fans with spinning blades (pivot 0).
  const fans = new T.Group();
  for (const fx of [-w / 4, w / 4]) {
    const ring = new T.Mesh(new T.TorusGeometry(0.9, 0.14, 12, 36), face);
    ring.position.set(fx, h - 0.8, d / 2 + 0.15);
    ring.castShadow = true;
    fans.add(ring);
    for (let b = 0; b < 5; b++) {
      const blade = new T.Mesh(new T.BoxGeometry(0.28, 0.8, 0.08),
        mat(STEEL, 0.35, { metalness: 0.8 }));
      const a = (b / 5) * Math.PI * 2;
      blade.position.set(fx + Math.cos(a) * 0.45, h - 0.8 + Math.sin(a) * 0.45, d / 2 + 0.15);
      blade.rotation.z = a + 0.5;
      fans.add(blade);
    }
    const hubcap = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 0.2, 20), chassis);
    hubcap.rotation.x = Math.PI / 2;
    hubcap.position.set(fx, h - 0.8, d / 2 + 0.15);
    fans.add(hubcap);
  }
  root.add(fans);
  // Status beacon mast.
  mesh(root, new T.CylinderGeometry(0.12, 0.12, 1.6, 14), face, w / 2 - 0.6, h + 1, -d / 2 + 0.6);
  mesh(root, new T.SphereGeometry(0.3, 24, 16),
    mat(RED, 0.3, { emissive: RED, emissiveIntensity: 1.6 }), w / 2 - 0.6, h + 1.9, -d / 2 + 0.6);
  return [fans];
}

/**
 * Capacitor bank: five giant electrolytic capacitors on a copper bus
 * platform with charge bands, terminal bolts and a crackling arc ring.
 * The arc ring spins as pivot 0.
 */
function buildCapacitor(root: T.Group): T.Group[] {
  const { w, h, d } = DG_CAPACITOR;
  const chassis = mat(CHASSIS, 0.5, { metalness: 0.6 });
  const copper = mat(COPPER, 0.35, { metalness: 0.8 });
  // Bus platform with copper rails and ceramic feet.
  mesh(root, new T.BoxGeometry(w, 0.8, d), chassis, 0, 0.4, 0);
  for (const rz of [-d / 2 + 0.8, 0, d / 2 - 0.8])
    mesh(root, new T.BoxGeometry(w - 0.6, 0.25, 0.5), copper, 0, 0.9, rz);
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    mesh(root, new T.CylinderGeometry(0.4, 0.5, 0.8, 20), mat(CERAMIC, 0.5),
      sx * (w / 2 - 0.8), 0.4, sz * (d / 2 - 0.8));
  // Five capacitor cans with scored tops, bands and terminals.
  const canCols = [0x1c4ae8, 0x101418, 0x1c4ae8, 0x8a1c2a, 0x101418];
  const spots: [number, number, number][] = [[-2.6, 0, -1.8], [0, 0, -1.8], [2.6, 0, -1.8], [-1.3, 0, 1.6], [1.3, 0, 1.6]];
  const r = rand(41);
  spots.forEach(([cx, , cz], i) => {
    const canH = h - 2.6 - (i % 2) * 0.7;
    const can = mat(canCols[i], 0.4, { metalness: 0.5 });
    mesh(root, new T.CylinderGeometry(1.05, 1.05, canH, 40), can, cx, 0.8 + canH / 2, cz);
    mesh(root, new T.CylinderGeometry(1.06, 1.06, 0.3, 40),
      mat(STEEL, 0.25, { metalness: 0.9 }), cx, 0.8 + canH - 0.15, cz);
    // Scored safety vent cross on the cap.
    mesh(root, new T.BoxGeometry(1.6, 0.08, 0.18), mat(SILICON, 0.6), cx, 0.8 + canH + 0.02, cz);
    mesh(root, new T.BoxGeometry(0.18, 0.08, 1.6), mat(SILICON, 0.6), cx, 0.8 + canH + 0.02, cz);
    // Charge band and polarity stripe.
    mesh(root, new T.CylinderGeometry(1.08, 1.08, 0.5, 40),
      mat(CYAN, 0.3, { emissive: CYAN, emissiveIntensity: 1.1 }), cx, 0.8 + canH * 0.72, cz);
    mesh(root, new T.BoxGeometry(0.25, canH * 0.6, 0.1), mat(CERAMIC, 0.5), cx - 0.95, 0.8 + canH * 0.4, cz + 0.42);
    // Terminal bolts and rivets.
    for (const [bx, bz] of [[-0.5, 0], [0.5, 0]] as const)
      mesh(root, new T.CylinderGeometry(0.14, 0.14, 0.5, 12), copper, cx + bx, 0.8 + canH + 0.2, cz + bz);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      mesh(root, new T.SphereGeometry(0.09, 12, 8), copper,
        cx + Math.cos(a) * 1.06, 1.4 + (k % 3), cz + Math.sin(a) * 1.06);
    }
    void r;
  });
  // Bus bars linking the cans.
  for (const bz of [-1.8, 1.6])
    mesh(root, new T.BoxGeometry(w - 1.2, 0.18, 0.4), copper, 0, h - 1.4, bz);
  // Crackling arc ring overhead (pivot 0).
  const arcs = new T.Group();
  arcs.position.set(0, h + 0.6, 0);
  const arcMat = mat(CYAN, 0.2, { emissive: CYAN, emissiveIntensity: 2.2 });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const bolt = new T.Mesh(new T.SphereGeometry(0.16, 16, 12), arcMat);
    bolt.position.set(Math.cos(a) * 2.6, Math.sin(i * 2.4) * 0.5, Math.sin(a) * 2.6);
    arcs.add(bolt);
    const link = new T.Mesh(new T.BoxGeometry(1.5, 0.1, 0.1), arcMat);
    link.position.set(Math.cos(a + 0.31) * 2.6, Math.cos(i * 1.7) * 0.5, Math.sin(a + 0.31) * 2.6);
    link.rotation.y = -(a + 0.31);
    arcs.add(link);
  }
  root.add(arcs);
  return [arcs];
}

/**
 * Chip pylon: a tall tapered tower of stacked chip packages with gold
 * pin rows, heatsink fins and a floating hologram die overhead.
 * The hologram spinner is pivot 0.
 */
function buildPylon(root: T.Group): T.Group[] {
  const { w, h, d } = DG_PYLON;
  const silicon = mat(SILICON, 0.5, { metalness: 0.4 });
  const gold = mat(GOLD, 0.3, { metalness: 0.85 });
  const pcb = mat(PCB, 0.55);
  // Tapered tower core with PCB panels.
  mesh(root, new T.CylinderGeometry(w / 2 - 0.6, w / 2 + 0.6, h, 4), silicon, 0, h / 2, 0).rotation.y = Math.PI / 4;
  for (const side of [0, 1, 2, 3]) {
    const a = (side / 4) * Math.PI * 2 + Math.PI / 4;
    mesh(root, new T.BoxGeometry(0.2, h - 2, w - 1.4), pcb,
      Math.cos(a) * (w / 2 - 0.2), h / 2, Math.sin(a) * (w / 2 - 0.2)).rotation.y = -a + Math.PI / 2;
  }
  mesh(root, new T.BoxGeometry(w + 1.6, 0.7, d + 1.6), mat(CHASSIS, 0.5, { metalness: 0.6 }), 0, 0.35, 0);
  // Stacked chip packages with pin rows up the front face.
  for (let i = 0; i < 5; i++) {
    const cy = 2.2 + i * 2.1;
    mesh(root, new T.BoxGeometry(3.4, 1.5, 0.7), mat(0x101418, 0.4, { metalness: 0.5 }), 0, cy, d / 2 - 0.2);
    mesh(root, new T.BoxGeometry(1.6, 0.9, 0.15),
      mat(STEEL, 0.25, { metalness: 0.9 }), 0, cy, d / 2 + 0.2);
    mesh(root, new T.BoxGeometry(1.7, 0.2, 0.18),
      mat(i % 2 ? MAGENTA : CYAN, 0.3, { emissive: i % 2 ? MAGENTA : CYAN, emissiveIntensity: 1.4 }),
      0, cy - 0.5, d / 2 + 0.2);
    for (let p = 0; p < 7; p++) {
      mesh(root, new T.CylinderGeometry(0.09, 0.09, 0.6, 12), gold, -1.5 + p * 0.5, cy - 1, d / 2 - 0.2);
      mesh(root, new T.CylinderGeometry(0.09, 0.09, 0.6, 12), gold, -1.5 + p * 0.5, cy + 1, d / 2 - 0.2);
      mesh(root, new T.SphereGeometry(0.1, 12, 8), gold, -1.5 + p * 0.5, cy - 1.3, d / 2 - 0.2);
      mesh(root, new T.SphereGeometry(0.1, 12, 8), gold, -1.5 + p * 0.5, cy + 1.3, d / 2 - 0.2);
    }
  }
  // Vent studs studding the tower core.
  for (const side of [0, 1, 2, 3]) {
    const a = (side / 4) * Math.PI * 2 + Math.PI / 4;
    for (let i = 0; i < 6; i++)
      mesh(root, new T.SphereGeometry(0.16, 16, 12), gold,
        Math.cos(a) * (w / 2 + 0.1), 1.6 + i * 2, Math.sin(a) * (w / 2 + 0.1));
  }
  // Heatsink fins on both flanks.
  for (const side of [-1, 1])
    for (let i = 0; i < 8; i++)
      mesh(root, new T.BoxGeometry(1.4, 0.12, d - 1.6), mat(STEEL, 0.3, { metalness: 0.85 }),
        side * (w / 2 + 0.5), 2 + i * 1.4, 0);
  // Copper trace inlays spiraling the tower.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    mesh(root, new T.BoxGeometry(0.3, 0.3, 1.2), mat(COPPER, 0.4, { metalness: 0.75 }),
      Math.cos(a) * (w / 2 + 0.15), 1.5 + i * 0.95, Math.sin(a) * (w / 2 + 0.15)).rotation.y = -a;
  }
  // Floating hologram die overhead (pivot 0).
  const holo = new T.Group();
  holo.position.set(0, h + 1.6, 0);
  const die = new T.Mesh(new T.BoxGeometry(1.8, 0.25, 1.8),
    mat(CYAN, 0.2, { emissive: CYAN, emissiveIntensity: 1.8, transparent: true, opacity: 0.9 }));
  holo.add(die);
  const cone = new T.Mesh(new T.ConeGeometry(1.6, 2.4, 32, 1, true),
    mat(CYAN, 0.4, { emissive: CYAN, emissiveIntensity: 0.7, transparent: true, opacity: 0.3, side: T.DoubleSide }));
  cone.position.y = -1.4;
  holo.add(cone);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bit = new T.Mesh(new T.BoxGeometry(0.3, 0.3, 0.3),
      mat(MAGENTA, 0.3, { emissive: MAGENTA, emissiveIntensity: 1.6 }));
    bit.position.set(Math.cos(a) * 1.6, 0, Math.sin(a) * 1.6);
    holo.add(bit);
  }
  const emitter = new T.Mesh(new T.CylinderGeometry(0.5, 0.7, 0.5, 24), mat(CHASSIS, 0.5, { metalness: 0.6 }));
  emitter.position.y = -2.8;
  holo.add(emitter);
  root.add(holo);
  return [holo];
}

/**
 * Fiber coil: a giant cable spool wound with glowing fiber loops, a
 * junction box with patch cords and a light-pulse ring overhead.
 * The pulse ring spins as pivot 0.
 */
function buildCoil(root: T.Group): T.Group[] {
  const { w, h, d } = DG_COIL;
  const chassis = mat(CHASSIS, 0.5, { metalness: 0.6 });
  const flange = mat(CHASSIS_LIGHT, 0.45, { metalness: 0.65 });
  // Spool: axle, twin flanges and wound fiber.
  mesh(root, new T.CylinderGeometry(1.1, 1.1, w - 1.4, 32), chassis, 0, h / 2 + 0.4, 0).rotation.z = Math.PI / 2;
  for (const side of [-1, 1]) {
    mesh(root, new T.CylinderGeometry(h / 2 + 0.8, h / 2 + 0.8, 0.5, 48), flange,
      side * (w / 2 - 0.6), h / 2 + 0.4, 0).rotation.z = Math.PI / 2;
    mesh(root, new T.TorusGeometry(h / 2 + 0.8, 0.16, 12, 48),
      mat(COPPER, 0.4, { metalness: 0.75 }), side * (w / 2 - 0.6), h / 2 + 0.4, 0).rotation.y = Math.PI / 2;
    // A-frame legs with cross braces.
    for (const lz of [-1.6, 1.6]) {
      const leg = mesh(root, new T.BoxGeometry(0.6, h / 2 + 2.4, 0.6), chassis,
        side * (w / 2 - 0.6), (h / 2 + 2.4) / 2 - 0.6, lz);
      leg.rotation.x = lz > 0 ? 0.35 : -0.35;
    }
    mesh(root, new T.BoxGeometry(0.5, 0.5, 3.8), chassis, side * (w / 2 - 0.6), 1, 0);
  }
  const fiberCols = [CYAN, MAGENTA, GREEN, AMBER];
  for (let i = 0; i < 12; i++) {
    const wind = mesh(root, new T.TorusGeometry(1.5 + (i % 4) * 0.45, 0.13, 10, 44),
      mat(fiberCols[i % 4], 0.3, { emissive: fiberCols[i % 4], emissiveIntensity: 1.5 }),
      -w / 2 + 1.6 + i * ((w - 3.2) / 11), h / 2 + 0.4, 0);
    wind.rotation.y = Math.PI / 2;
  }
  // Junction box with patch cords and port LEDs.
  mesh(root, new T.BoxGeometry(3, 2.2, 1.6), chassis, 0, 1.1, d / 2 + 1.2);
  for (let i = 0; i < 6; i++) {
    const px = -1.1 + (i % 3) * 1.1, py = 0.8 + Math.floor(i / 3) * 0.8;
    mesh(root, new T.BoxGeometry(0.5, 0.4, 0.3), mat(SILICON, 0.6), px, py, d / 2 + 2.05);
    mesh(root, new T.SphereGeometry(0.09, 12, 8),
      mat(fiberCols[i % 4], 0.3, { emissive: fiberCols[i % 4], emissiveIntensity: 1.8 }),
      px + 0.35, py + 0.25, d / 2 + 2.05);
    const cord = mesh(root, new T.TorusGeometry(0.5 + (i % 3) * 0.2, 0.07, 8, 24),
      mat(fiberCols[(i + 1) % 4], 0.5), px, py - 0.6, d / 2 + 2.3);
    cord.rotation.x = 0.5;
  }
  // Light-pulse ring overhead (pivot 0).
  const pulse = new T.Group();
  pulse.position.set(0, h + 1.8, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const mote = new T.Mesh(new T.SphereGeometry(0.2, 16, 12),
      mat(fiberCols[i % 4], 0.25, { emissive: fiberCols[i % 4], emissiveIntensity: 2 }));
    mote.position.set(Math.cos(a) * 2.2, Math.sin(i * 1.9) * 0.4, Math.sin(a) * 2.2);
    pulse.add(mote);
  }
  const halo = new T.Mesh(new T.TorusGeometry(2.2, 0.08, 8, 48),
    mat(CYAN, 0.3, { emissive: CYAN, emissiveIntensity: 1.2, transparent: true, opacity: 0.7 }));
  halo.rotation.x = Math.PI / 2;
  pulse.add(halo);
  root.add(pulse);
  return [pulse];
}

/**
 * Pixel obelisk: a stepped voxel monolith with glowing pixel inlays,
 * a data core and orbiting pixel cubes. The orbit group is pivot 0.
 */
function buildObelisk(root: T.Group): T.Group[] {
  const { w, h, d } = DG_OBELISK;
  const silicon = mat(SILICON, 0.5, { metalness: 0.4 });
  // Stepped voxel shaft with glowing pixel inlays.
  const steps = 7;
  for (let i = 0; i < steps; i++) {
    const f = 1 - (i / steps) * 0.55;
    const sy = 0.8 + (i + 0.5) * ((h - 2.4) / steps);
    mesh(root, new T.BoxGeometry(w * f, (h - 2.4) / steps + 0.06, d * f), silicon, 0, sy, 0);
    const glow = mat(i % 2 ? CYAN : MAGENTA, 0.3,
      { emissive: i % 2 ? CYAN : MAGENTA, emissiveIntensity: 1.3 });
    for (const [px, pz, ry] of [[0, d * f / 2 + 0.06, 0], [0, -d * f / 2 - 0.06, 0],
        [w * f / 2 + 0.06, 0, Math.PI / 2], [-w * f / 2 - 0.06, 0, Math.PI / 2]] as const) {
      const tile = mesh(root, new T.BoxGeometry(0.55, 0.55, 0.12), glow, px, sy, pz);
      tile.rotation.y = ry;
    }
    // Copper band and corner node spheres per step.
    const band = mesh(root, new T.TorusGeometry(Math.max(w, d) * f / 2 + 0.12, 0.07, 8, 40),
      mat(COPPER, 0.4, { metalness: 0.75 }), 0, sy - (h - 2.4) / steps / 2, 0);
    band.rotation.x = Math.PI / 2;
    band.scale.z = 1;
    for (const [nx, nz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const)
      mesh(root, new T.SphereGeometry(0.14, 16, 12), glow,
        nx * w * f / 2, sy + (h - 2.4) / steps / 2, nz * d * f / 2);
  }
  mesh(root, new T.BoxGeometry(w + 1.4, 0.8, d + 1.4), mat(CHASSIS, 0.5, { metalness: 0.6 }), 0, 0.4, 0);
  // Pyramid cap with a data core.
  mesh(root, new T.ConeGeometry(w * 0.42, 1.6, 4), mat(COPPER, 0.35, { metalness: 0.8 }), 0, h - 0.8 + 0.8, 0).rotation.y = Math.PI / 4;
  mesh(root, new T.OctahedronGeometry(0.7),
    mat(GREEN, 0.25, { emissive: GREEN, emissiveIntensity: 1.8 }), 0, h + 0.4, 0);
  // Base circuit traces with via dots.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    mesh(root, new T.BoxGeometry(2.2, 0.1, 0.3), mat(COPPER, 0.4, { metalness: 0.75 }),
      Math.cos(a) * (w / 2 + 1.4), 0.85, Math.sin(a) * (d / 2 + 1.4)).rotation.y = -a;
    mesh(root, new T.CylinderGeometry(0.16, 0.16, 0.16, 16), mat(GOLD, 0.3, { metalness: 0.85 }),
      Math.cos(a) * (w / 2 + 2.4), 0.88, Math.sin(a) * (d / 2 + 2.4));
  }
  // Orbiting pixel cubes (pivot 0).
  const orbit = new T.Group();
  orbit.position.set(0, h / 2 + 1, 0);
  const r = rand(97);
  const pixCols = [CYAN, MAGENTA, GREEN, AMBER, CERAMIC];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const s = 0.35 + r() * 0.35;
    const cube = new T.Mesh(new T.BoxGeometry(s, s, s),
      mat(pixCols[i % 5], 0.35, { emissive: pixCols[i % 5], emissiveIntensity: 0.9 }));
    cube.position.set(Math.cos(a) * 4.6, (r() - 0.5) * 6, Math.sin(a) * 4.6);
    cube.rotation.set(r() * 3, r() * 3, 0);
    cube.castShadow = true;
    orbit.add(cube);
  }
  root.add(orbit);
  return [orbit];
}

/**
 * Firewall gate: two server-tower posts with a crossbeam of warning
 * lights, hanging a sweeping wall of firewall flame between them.
 * The wall pivot rolls aside while the trap is open and sweeps the
 * drive gap to strike.
 */
function buildFirewall(root: T.Group): T.Group[] {
  const { w, h, d, x } = FIREWALL_GATE;
  const chassis = mat(CHASSIS, 0.5, { metalness: 0.6 });
  const face = mat(CHASSIS_LIGHT, 0.45, { metalness: 0.65 });
  const copper = mat(COPPER, 0.35, { metalness: 0.8 });
  for (const side of [-1, 1]) {
    mesh(root, new T.BoxGeometry(w, h, d), chassis, side * x, h / 2, 0);
    mesh(root, new T.BoxGeometry(w + 0.8, 0.7, d + 0.8), face, side * x, 0.35, 0);
    // Server blades with LEDs up the road faces.
    for (let i = 0; i < 6; i++) {
      mesh(root, new T.BoxGeometry(0.5, 0.7, d - 0.8), face, side * (x - w / 2 - 0.2), 1.8 + i * 1.6, 0);
      mesh(root, new T.SphereGeometry(0.12, 16, 12),
        mat(i % 2 ? RED : AMBER, 0.3, { emissive: i % 2 ? RED : AMBER, emissiveIntensity: 1.8 }),
        side * (x - w / 2 - 0.5), 1.8 + i * 1.6, d / 2 - 0.7);
    }
    // Vents and bolts on the outer faces.
    for (let i = 0; i < 5; i++)
      mesh(root, new T.BoxGeometry(0.15, 0.2, d - 1.2), mat(SILICON, 0.6),
        side * (x + w / 2 + 0.05), 2 + i * 2, 0);
    mesh(root, new T.SphereGeometry(0.55, 28, 18),
      mat(RED, 0.35, { emissive: RED, emissiveIntensity: 1.4 }), side * x, h + 0.5, 0);
    mesh(root, new T.CylinderGeometry(0.18, 0.18, 1, 14), copper, side * x, h - 0.2, 0);
  }
  // Crossbeam trunk with warning beacons and cable trays.
  mesh(root, new T.BoxGeometry(x * 2 + w, 1, d + 1), chassis, 0, h + 0.9, 0);
  for (let i = 0; i < 5; i++) {
    const bx = -x + 1 + i * ((x * 2 - 2) / 4);
    mesh(root, new T.CylinderGeometry(0.35, 0.45, 0.5, 20), face, bx, h + 1.6, 0);
    mesh(root, new T.SphereGeometry(0.3, 20, 14),
      mat(i % 2 ? AMBER : RED, 0.3, { emissive: i % 2 ? AMBER : RED, emissiveIntensity: 1.6 }),
      bx, h + 2, 0);
  }
  for (const tz of [-1.2, 1.2])
    mesh(root, new T.BoxGeometry(x * 2 + w, 0.3, 0.5), copper, 0, h + 0.3, tz);
  mesh(root, new T.BoxGeometry(x * 2 + w, 0.35, d * 0.6), face, 0, h + 2.5, 0);
  // The sweeping firewall: pivot hangs from the beam, translucent flame wall.
  const swing = new T.Group();
  swing.position.set(0, h + 0.4, 0);
  const drop = h - 3.4;
  for (const side of [-1, 1]) {
    const strap = new T.Mesh(new T.BoxGeometry(0.4, drop, 0.4), face);
    strap.position.set(side * 5.4, -drop / 2, 0);
    strap.castShadow = true;
    swing.add(strap);
  }
  const flameMat = mat(0xe8342a, 0.3,
    { emissive: 0xe8342a, emissiveIntensity: 1.3, transparent: true, opacity: 0.85 });
  const wall = new T.Mesh(new T.BoxGeometry(11.6, drop - 1, 0.5), flameMat);
  wall.position.y = -drop / 2 - 0.5;
  wall.castShadow = true;
  swing.add(wall);
  // Flame pickets along the wall's lower edge.
  for (let i = 0; i < 9; i++) {
    const picket = new T.Mesh(new T.ConeGeometry(0.55, 1.8, 16),
      mat(AMBER, 0.3, { emissive: AMBER, emissiveIntensity: 1.5 }));
    picket.position.set(-5 + i * 1.25, -drop + 0.4, 0);
    picket.rotation.x = Math.PI;
    swing.add(picket);
  }
  // Heat shimmer bars across the wall.
  for (let i = 0; i < 4; i++) {
    const bar = new T.Mesh(new T.BoxGeometry(10.5 - i, 0.25, 0.6),
      mat(0xff7a2a, 0.3, { emissive: 0xff7a2a, emissiveIntensity: 1.2, transparent: true, opacity: 0.7 }));
    bar.position.set(0, -drop + 2 + i * 1.8, 0);
    swing.add(bar);
  }
  root.add(swing);
  return [swing];
}

/**
 * Antivirus sweeper: a scanner tower with a two-arm sensor rotor facing
 * local +Z. Arm 0 points straight down at rest; the dungeon view spins
 * the rotor pivot (rotation.z) to match the physics arm angle.
 */
function buildAntivirus(root: T.Group): T.Group[] {
  const chassis = mat(CHASSIS, 0.5, { metalness: 0.6 });
  const face = mat(CHASSIS_LIGHT, 0.45, { metalness: 0.65 });
  const steel = mat(STEEL, 0.3, { metalness: 0.85 });
  const { towerW, towerH } = ANTIVIRUS;
  mesh(root, new T.BoxGeometry(towerW + 2.4, 1, towerW + 2.4), chassis, 0, 0.5, 0);
  // Scanner column with scanline slots.
  mesh(root, new T.BoxGeometry(towerW, towerH, towerW), face, 0, towerH / 2, -1.2);
  for (let i = 0; i < 6; i++)
    mesh(root, new T.BoxGeometry(towerW + 0.1, 0.24, 0.5),
      mat(CYAN, 0.3, { emissive: CYAN, emissiveIntensity: 1.4 }), 0, 2 + i * 1.6, -1.2);
  mesh(root, new T.SphereGeometry(0.5, 24, 16),
    mat(GREEN, 0.3, { emissive: GREEN, emissiveIntensity: 1.4 }), 0, towerH - 1, 0.35);
  // Scanner head jutting over the road with a pivot housing.
  mesh(root, new T.BoxGeometry(3, 2.6, 4.6), chassis, 0, ANTIVIRUS.hubY + 1.4, 0.6);
  const hinge = mesh(root, new T.CylinderGeometry(0.5, 0.5, 3.4, 24), steel, 0, ANTIVIRUS.hubY + 1.2, -1.4);
  hinge.rotation.z = Math.PI / 2;
  mesh(root, new T.CylinderGeometry(0.9, 1.1, 1.2, 32), steel, 0, ANTIVIRUS.hubY + 0.2, 1.5);
  // Spare sensor dish parked beside the tower, clear of the gap.
  mesh(root, new T.SphereGeometry(1.7, 40, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    steel, towerW + 1.6, 2.2, 2.2);
  mesh(root, new T.CylinderGeometry(1.5, 1.5, 0.2, 36),
    mat(CYAN, 0.3, { emissive: CYAN, emissiveIntensity: 1.1 }), towerW + 1.6, 2.15, 2.2);
  // The rotor: twin sensor arms, arm 0 reaching near the ground.
  const rotor = new T.Group();
  rotor.position.set(0, ANTIVIRUS.hubY, 1.5);
  const armMat = mat(STEEL, 0.25, { metalness: 0.9 });
  for (let k = 0; k < ANTIVIRUS.blades; k++) {
    const arm = new T.Group();
    arm.rotation.z = (k * Math.PI * 2) / ANTIVIRUS.blades;
    const len = k === 0 ? ANTIVIRUS.reach - 1 : ANTIVIRUS.reach - 4.5;
    const shaft = new T.Mesh(new T.BoxGeometry(0.5, len, 0.5), armMat);
    shaft.position.y = -len / 2 - 0.6;
    shaft.castShadow = true;
    arm.add(shaft);
    // Sensor pods along the shaft.
    for (let pod = 0; pod < 4; pod++) {
      const node = new T.Mesh(new T.BoxGeometry(0.9, 0.5, 0.9), chassis);
      node.position.y = -len + 1 + pod * ((len - 1) / 3.2);
      arm.add(node);
      const eye = new T.Mesh(new T.SphereGeometry(0.2, 20, 14),
        mat(RED, 0.25, { emissive: RED, emissiveIntensity: 1.8 }));
      eye.position.set(0, -len + 1 + pod * ((len - 1) / 3.2), 0.5);
      arm.add(eye);
    }
    const shield = new T.Mesh(new T.CylinderGeometry(0.9, 0.9, 0.25, 32), face);
    shield.rotation.x = Math.PI / 2;
    shield.position.y = -len - 0.9;
    shield.castShadow = true;
    arm.add(shield);
    const tip = new T.Mesh(new T.SphereGeometry(0.42, 24, 16),
      mat(MAGENTA, 0.25, { emissive: MAGENTA, emissiveIntensity: 1.8 }));
    tip.position.y = -len - 0.9;
    tip.position.z = 0.3;
    arm.add(tip);
    const collar = new T.Mesh(new T.TorusGeometry(0.5, 0.12, 10, 24), chassis);
    collar.position.y = -0.6;
    arm.add(collar);
    rotor.add(arm);
  }
  const hub = new T.Mesh(new T.SphereGeometry(0.9, 32, 20), face);
  hub.castShadow = true;
  rotor.add(hub);
  const lens = new T.Mesh(new T.SphereGeometry(0.4, 24, 16),
    mat(CYAN, 0.2, { emissive: CYAN, emissiveIntensity: 1.8 }));
  lens.position.z = 0.7;
  rotor.add(lens);
  root.add(rotor);
  return [rotor];
}

/**
 * Glitch mortar: a compiler vent that launches glitch packets onto a
 * fixed target ring. Returns [packet, flash]: the packet flies while
 * airborne, the flash blooms at the target on landing.
 */
function buildMortar(root: T.Group): T.Group[] {
  const { w, h, d } = GLITCH_BASE;
  const chassis = mat(CHASSIS, 0.5, { metalness: 0.6 });
  const face = mat(CHASSIS_LIGHT, 0.45, { metalness: 0.65 });
  const copper = mat(COPPER, 0.35, { metalness: 0.8 });
  mesh(root, new T.BoxGeometry(w + 1.6, 0.6, d + 1.6), chassis, 0, 0.3, 0);
  mesh(root, new T.BoxGeometry(w + 2.4, h + 0.6, d + 1.2), face, 0, 0.6 + (h + 0.6) / 2, 0);
  mesh(root, new T.BoxGeometry(w + 2.6, 0.5, d + 1.4), copper, 0, 0.85, 0);
  // Vent slots with charge glow and a half-compiled packet at rest.
  for (const sx of [-0.9, 0.9]) {
    mesh(root, new T.BoxGeometry(0.9, 0.2, d - 0.2),
      mat(0x0a0a12, 0.8), sx, 0.6 + h + 0.6, 0);
    mesh(root, new T.BoxGeometry(1.1, 0.12, d), chassis, sx, 0.6 + h + 0.55, 0);
  }
  const coil = mat(MAGENTA, 0.35, { emissive: MAGENTA, emissiveIntensity: 1.6 });
  for (let i = 0; i < 6; i++)
    mesh(root, new T.BoxGeometry(0.12, 1.6, d - 0.4), coil, -w / 2 - 0.9 + i * 0.75, 0.6 + h / 2 + 0.3, 0);
  // Crank, dial and heatsink tray.
  mesh(root, new T.BoxGeometry(0.3, 0.3, 1.4), chassis, w / 2 + 1.35, 1.6, 0);
  mesh(root, new T.SphereGeometry(0.42, 24, 16),
    mat(RED, 0.35, { emissive: RED, emissiveIntensity: 1.2 }), w / 2 + 1.6, 1.6, 0);
  mesh(root, new T.CylinderGeometry(0.5, 0.5, 0.25, 28), mat(CERAMIC, 0.4),
    0, 1.5, d / 2 + 0.7).rotation.x = Math.PI / 2;
  mesh(root, new T.TorusGeometry(0.5, 0.09, 10, 28), chassis, 0, 1.5, d / 2 + 0.7);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    mesh(root, new T.SphereGeometry(0.09, 12, 8), chassis,
      Math.cos(a) * 0.8, 1.5 + Math.sin(a) * 0.8, d / 2 + 0.82);
  }
  mesh(root, new T.SphereGeometry(0.28, 24, 16),
    mat(RED, 0.3, { emissive: RED, emissiveIntensity: 1.4 }),
    -w / 2 - 0.6, 0.6 + h + 0.4, d / 2 - 0.2);
  // Fiber tail curling away.
  const tailCols = [CYAN, MAGENTA, GREEN];
  for (let i = 0; i < 8; i++) {
    const a = i * 0.8;
    mesh(root, new T.SphereGeometry(0.12, 12, 8), mat(tailCols[i % 3], 0.4),
      -w / 2 - 1.2 - i * 0.5, 0.5, Math.sin(a) * 0.8 - 1);
  }
  // Target ring where packets land.
  const range = GLITCH_LAUNCHER.range;
  mesh(root, new T.TorusGeometry(GLITCH_LAUNCHER.radius, 0.3, 12, 56),
    mat(MAGENTA, 0.4, { emissive: 0x7a1060, emissiveIntensity: 0.8 }), 0, 0.35, range).rotation.x = Math.PI / 2;
  mesh(root, new T.CylinderGeometry(GLITCH_LAUNCHER.radius - 0.3, GLITCH_LAUNCHER.radius - 0.3, 0.1, 48),
    mat(MAGENTA, 0.6, { transparent: true, opacity: 0.25 }), 0, 0.15, range);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    mesh(root, new T.SphereGeometry(0.22, 16, 12),
      mat(CYAN, 0.3, { emissive: CYAN, emissiveIntensity: 1.2 }),
      Math.cos(a) * GLITCH_LAUNCHER.radius, 0.5, range + Math.sin(a) * GLITCH_LAUNCHER.radius);
  }
  // Flying packet: a corrupted voxel cluster, hidden until airborne.
  const packet = new T.Group();
  const core = new T.Mesh(new T.BoxGeometry(1.4, 1.4, 1.4),
    mat(MAGENTA, 0.35, { emissive: MAGENTA, emissiveIntensity: 1.2 }));
  core.castShadow = true;
  packet.add(core);
  const shell = new T.Mesh(new T.BoxGeometry(1.8, 0.5, 1.8),
    mat(CYAN, 0.35, { emissive: CYAN, emissiveIntensity: 1.2 }));
  shell.rotation.y = 0.5;
  packet.add(shell);
  for (const [bx, by, bz] of [[-0.9, 0.4, 0.3], [0.8, -0.3, -0.6], [0.2, 0.9, 0.7], [-0.3, -0.8, -0.2]] as const) {
    const voxel = new T.Mesh(new T.BoxGeometry(0.5, 0.5, 0.5),
      mat(GREEN, 0.35, { emissive: GREEN, emissiveIntensity: 1.2 }));
    voxel.position.set(bx, by, bz);
    voxel.rotation.set(bx, by, bz);
    packet.add(voxel);
  }
  packet.visible = false;
  root.add(packet);
  // Landing flash: blooms at the target on impact.
  const flash = new T.Group();
  flash.position.set(0, 1.5, range);
  const bloom = new T.Mesh(new T.SphereGeometry(GLITCH_LAUNCHER.radius * 0.8, 36, 24),
    mat(MAGENTA, 0.3, { emissive: 0xc81dc8, emissiveIntensity: 1.6, transparent: true, opacity: 0.85 }));
  bloom.castShadow = false;
  flash.add(bloom);
  const ring = new T.Mesh(new T.TorusGeometry(GLITCH_LAUNCHER.radius * 0.6, 0.4, 12, 48),
    mat(CYAN, 0.3, { emissive: CYAN, emissiveIntensity: 1.4, transparent: true, opacity: 0.8 }));
  ring.rotation.x = Math.PI / 2;
  flash.add(ring);
  flash.visible = false;
  root.add(flash);
  return [packet, flash];
}

export function buildDigitalDecor(root: T.Group, kind: DigitalKind): T.Group[] {
  if (kind === "server-rack") return buildRack(root);
  if (kind === "capacitor-bank") return buildCapacitor(root);
  if (kind === "chip-pylon") return buildPylon(root);
  if (kind === "fiber-coil") return buildCoil(root);
  return buildObelisk(root);
}

/** Digital decor idles: fans spin, arcs crackle, holograms hover, pixels orbit. */
export function poseDigitalDecor(kind: DigitalKind, pivots: T.Group[], time: number) {
  if (kind === "server-rack") {
    if (pivots[0]) pivots[0].rotation.z = time * 6;
  } else if (kind === "capacitor-bank") {
    if (pivots[0]) pivots[0].rotation.y = time * 1.7;
  } else if (kind === "chip-pylon") {
    if (pivots[0]) {
      pivots[0].rotation.y = time * 0.9;
      pivots[0].position.y = DG_PYLON.h + 1.6 + Math.sin(time * 1.6) * 0.35;
    }
  } else if (kind === "fiber-coil") {
    if (pivots[0]) pivots[0].rotation.y = -time * 1.3;
  } else if (kind === "pixel-obelisk") {
    if (pivots[0]) pivots[0].rotation.y = time * 0.5;
  }
}

export function buildDigitalHazard(root: T.Group, kind: DigitalHazardKind): T.Group[] {
  if (kind === "firewall-gate") return buildFirewall(root);
  if (kind === "antivirus-sweeper") return buildAntivirus(root);
  return buildMortar(root);
}
