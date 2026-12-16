import * as T from "three";
import type { EgyptHazardKind, EgyptKind } from "./custom-level";
import {
  ANUBIS,
  EG_COLUMN,
  EG_OBELISK,
  EG_PALM,
  EG_SARCOPHAGUS,
  EG_STATUE,
  SANDSTONE_CRUSHER,
  SCARAB_BASE,
  SCARAB_LAUNCHER,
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

const SANDSTONE = 0xd8b878;
const SANDSTONE_DARK = 0xa8824e;
const SANDSTONE_LIGHT = 0xe8cf9a;
const GOLD = 0xd8a428;
const LAPIS = 0x1c4ae8;
const BRONZE = 0x8a5a2a;
const BASALT = 0x2a2a30;
const GRANITE = 0x8a3a2a;
const LINEN = 0xe8dcc0;
const PALM_GREEN = 0x2a7a3a;
const TRUNK = 0x6a4a2a;
const SCARAB_GREEN = 0x1a8a5a;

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
 * Sandstone column: a stepped plinth, fluted shaft with hieroglyph
 * bands, a papyrus-bud capital and a gilded abacus. Pivot 0 is the
 * rotating offering ring hung under the capital.
 */
function buildColumn(root: T.Group): T.Group[] {
  const { w, h, d } = EG_COLUMN;
  const stone = mat(SANDSTONE, 0.7);
  const dark = mat(SANDSTONE_DARK, 0.75);
  const light = mat(SANDSTONE_LIGHT, 0.65);
  const gold = mat(GOLD, 0.35, { metalness: 0.8 });
  // Stepped plinth with corner scarabs.
  mesh(root, new T.BoxGeometry(w + 2.4, 1, d + 2.4), dark, 0, 0.5, 0);
  mesh(root, new T.BoxGeometry(w + 1.2, 0.8, d + 1.2), stone, 0, 1.4, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    mesh(root, new T.SphereGeometry(0.5, 20, 14),
      mat(SCARAB_GREEN, 0.4, { metalness: 0.5 }),
      sx * (w / 2 + 0.7), 1.15, sz * (d / 2 + 0.7));
  }
  // Fluted shaft: stacked drums with reed grooves and gold collars.
  const shaftBase = 1.8, shaftH = h - 5.4;
  mesh(root, new T.CylinderGeometry(w / 2 + 0.4, w / 2 + 0.7, 0.6, 28), dark, 0, shaftBase + 0.3, 0);
  const drums = 8;
  for (let i = 0; i < drums; i++) {
    const dy = shaftBase + 0.6 + (i + 0.5) * (shaftH / drums);
    mesh(root, new T.CylinderGeometry(w / 2, w / 2 + 0.15, shaftH / drums + 0.05, 28), stone, 0, dy, 0);
    for (let f = 0; f < 12; f++) {
      const a = (f / 12) * Math.PI * 2;
      mesh(root, new T.BoxGeometry(0.18, shaftH / drums, 0.18), dark,
        Math.cos(a) * (w / 2 - 0.05), dy, Math.sin(a) * (w / 2 - 0.05));
    }
    const band = mesh(root, new T.TorusGeometry(w / 2 + 0.2, 0.12, 10, 36), gold,
      0, shaftBase + 0.6 + (i + 1) * (shaftH / drums), 0);
    band.rotation.x = Math.PI / 2;
  }
  // Hieroglyph cartouches around the mid drum.
  const glyphCols = [LAPIS, GRANITE, SCARAB_GREEN, GOLD];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    mesh(root, new T.BoxGeometry(0.7, 1.4, 0.15),
      mat(glyphCols[i % 4], 0.5, { emissive: glyphCols[i % 4], emissiveIntensity: 0.35 }),
      Math.cos(a) * (w / 2 + 0.1), shaftBase + shaftH / 2, Math.sin(a) * (w / 2 + 0.1)).rotation.y = -a + Math.PI / 2;
  }
  // Papyrus-bud capital: flaring bell with painted sepals.
  const capY = shaftBase + shaftH + 0.6;
  mesh(root, new T.CylinderGeometry(w / 2 + 1.6, w / 2 + 0.2, 2.2, 28), light, 0, capY + 1.1, 0);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const sepal = mesh(root, new T.ConeGeometry(0.5, 1.8, 12),
      i % 2 ? mat(PALM_GREEN, 0.6) : gold,
      Math.cos(a) * (w / 2 + 0.9), capY + 1, Math.sin(a) * (w / 2 + 0.9));
    sepal.rotation.x = Math.cos(a) * 0.35;
    sepal.rotation.z = -Math.sin(a) * 0.35;
  }
  mesh(root, new T.BoxGeometry(w + 1.6, 0.7, d + 1.6), dark, 0, capY + 2.5, 0);
  mesh(root, new T.BoxGeometry(w + 0.8, 0.5, d + 0.8), gold, 0, capY + 3.1, 0);
  // Rotating offering ring (pivot 0): gold torches circling the capital.
  const ring = new T.Group();
  ring.position.set(0, capY + 0.6, 0);
  const halo = new T.Mesh(new T.TorusGeometry(w / 2 + 2.2, 0.16, 12, 48), gold);
  halo.rotation.x = Math.PI / 2;
  halo.castShadow = true;
  ring.add(halo);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const torch = new T.Mesh(new T.CylinderGeometry(0.18, 0.24, 1.2, 16), dark);
    torch.position.set(Math.cos(a) * (w / 2 + 2.2), 0.6, Math.sin(a) * (w / 2 + 2.2));
    torch.castShadow = true;
    ring.add(torch);
    const flame = new T.Mesh(new T.ConeGeometry(0.3, 0.9, 16),
      mat(0xff9a2a, 0.3, { emissive: 0xff9a2a, emissiveIntensity: 1.6 }));
    flame.position.set(Math.cos(a) * (w / 2 + 2.2), 1.6, Math.sin(a) * (w / 2 + 2.2));
    ring.add(flame);
  }
  root.add(ring);
  return [ring];
}

/**
 * Sun obelisk: a stepped monolith with sun-disc inlays, a gilded
 * pyramidion and a base of offering bowls. Pivot 0 orbits scarab charms.
 */
function buildSunObelisk(root: T.Group): T.Group[] {
  const { w, h, d } = EG_OBELISK;
  const stone = mat(SANDSTONE, 0.7);
  const dark = mat(SANDSTONE_DARK, 0.75);
  const gold = mat(GOLD, 0.3, { metalness: 0.85 });
  // Stepped base with offering bowls.
  mesh(root, new T.BoxGeometry(w + 2.6, 1, d + 2.6), dark, 0, 0.5, 0);
  mesh(root, new T.BoxGeometry(w + 1.4, 0.8, d + 1.4), stone, 0, 1.4, 0);
  for (const [bx, bz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    mesh(root, new T.CylinderGeometry(0.7, 0.45, 0.6, 20), mat(GRANITE, 0.6),
      bx * (w / 2 + 0.9), 2.1, bz * (d / 2 + 0.9));
    mesh(root, new T.SphereGeometry(0.45, 20, 14), gold,
      bx * (w / 2 + 0.9), 2.5, bz * (d / 2 + 0.9));
  }
  // Tapering shaft in stacked courses with glyph inlays.
  const shaftH = h - 4.2;
  const courses = 8;
  for (let i = 0; i < courses; i++) {
    const f = 1 - (i / courses) * 0.45;
    const sy = 1.8 + (i + 0.5) * (shaftH / courses);
    mesh(root, new T.BoxGeometry(w * f, shaftH / courses + 0.06, d * f), stone, 0, sy, 0);
    const glow = mat(i % 2 ? LAPIS : GRANITE, 0.4,
      { emissive: i % 2 ? LAPIS : GRANITE, emissiveIntensity: 0.5 });
    for (const [px, pz, ry] of [[0, d * f / 2 + 0.06, 0], [0, -d * f / 2 - 0.06, 0],
        [w * f / 2 + 0.06, 0, Math.PI / 2], [-w * f / 2 - 0.06, 0, Math.PI / 2]] as const) {
      const tile = mesh(root, new T.BoxGeometry(0.6, 1, 0.12), glow, px, sy, pz);
      tile.rotation.y = ry;
    }
    const band = mesh(root, new T.TorusGeometry(Math.max(w, d) * f / 2 + 0.14, 0.09, 8, 40),
      gold, 0, sy - shaftH / courses / 2, 0);
    band.rotation.x = Math.PI / 2;
  }
  // Gilded pyramidion with a sun disc.
  const capY = 1.8 + shaftH;
  mesh(root, new T.ConeGeometry(w * 0.36, 1.8, 4), gold, 0, capY + 0.9, 0).rotation.y = Math.PI / 4;
  mesh(root, new T.SphereGeometry(0.8, 28, 20),
    mat(GOLD, 0.25, { emissive: 0xffc83a, emissiveIntensity: 1.8 }), 0, capY + 2.2, 0);
  const disc = mesh(root, new T.TorusGeometry(1.2, 0.14, 12, 44), gold, 0, capY + 2.2, 0);
  disc.rotation.y = Math.PI / 2;
  // Orbiting scarab charms (pivot 0).
  const orbit = new T.Group();
  orbit.position.set(0, 1.8 + shaftH / 2, 0);
  const r = rand(53);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const s = 0.5 + r() * 0.3;
    const charm = new T.Mesh(new T.SphereGeometry(s, 20, 14),
      mat(SCARAB_GREEN, 0.35, { metalness: 0.6, emissive: SCARAB_GREEN, emissiveIntensity: 0.4 }));
    charm.position.set(Math.cos(a) * 4.8, (r() - 0.5) * 7, Math.sin(a) * 4.8);
    charm.castShadow = true;
    orbit.add(charm);
    const wing = new T.Mesh(new T.BoxGeometry(s * 2.4, s * 0.25, s * 1.2), gold);
    wing.position.copy(charm.position);
    wing.rotation.y = -a;
    orbit.add(wing);
  }
  root.add(orbit);
  return [orbit];
}

/**
 * Pharaoh statue: a seated colossus on a hieroglyph throne with nemes
 * headdress, false beard, crook and flail. Pivot 0 is the hovering
 * sun disc that spins above the crown.
 */
function buildStatue(root: T.Group): T.Group[] {
  const { w, h, d } = EG_STATUE;
  const stone = mat(SANDSTONE, 0.7);
  const dark = mat(SANDSTONE_DARK, 0.75);
  const gold = mat(GOLD, 0.3, { metalness: 0.85 });
  const skin = mat(0xb07848, 0.6);
  // Throne dais with hieroglyph front panel.
  mesh(root, new T.BoxGeometry(w + 1.6, 1.2, d + 1.6), dark, 0, 0.6, 0);
  mesh(root, new T.BoxGeometry(w - 0.6, 2.6, d - 1.2), stone, 0, 2.4, -0.8);
  mesh(root, new T.BoxGeometry(w - 1.6, 2, 0.4), dark, 0, 2.4, d / 2 - 1.4);
  const glyphCols = [LAPIS, GRANITE, SCARAB_GREEN, GOLD];
  for (let i = 0; i < 6; i++)
    mesh(root, new T.BoxGeometry(0.6, 1.2, 0.2),
      mat(glyphCols[i % 4], 0.5, { emissive: glyphCols[i % 4], emissiveIntensity: 0.4 }),
      -2.2 + (i % 3) * 2.2, 2.1 + Math.floor(i / 3) * 1.1, d / 2 - 1.1);
  // High throne back with a winged sun crest.
  mesh(root, new T.BoxGeometry(w - 1, h - 3, 1), stone, 0, (h - 3) / 2 + 1.2, -d / 2 + 0.4);
  mesh(root, new T.SphereGeometry(0.9, 24, 16),
    mat(GOLD, 0.3, { emissive: 0xffc83a, emissiveIntensity: 1.2 }), 0, h - 1.6, -d / 2 + 1);
  for (const side of [-1, 1])
    mesh(root, new T.BoxGeometry(2.6, 0.5, 0.2), gold, side * 2.1, h - 1.6, -d / 2 + 1);
  // Seated body: kilt, torso, arms resting on the knees.
  const seatY = 3.7;
  mesh(root, new T.BoxGeometry(3.4, 1.6, 2.4), mat(LINEN, 0.7), 0, seatY + 0.4, 0.6);
  mesh(root, new T.BoxGeometry(2.8, 3.4, 2), skin, 0, seatY + 2.9, 0.2);
  mesh(root, new T.BoxGeometry(2.2, 1, 0.5), gold, 0, seatY + 3.4, 1.35);
  for (const side of [-1, 1]) {
    mesh(root, new T.CylinderGeometry(0.55, 0.65, 2.8, 20), skin, side * 1.9, seatY + 2.4, 0.5);
    mesh(root, new T.BoxGeometry(1, 0.7, 2.6), skin, side * 1.9, seatY + 0.9, 1.4);
    mesh(root, new T.SphereGeometry(0.62, 20, 14), skin, side * 1.9, seatY + 0.9, 2.8);
    mesh(root, new T.BoxGeometry(1, 2.6, 1), skin, side * 1.1, seatY - 0.6, 2.4);
    mesh(root, new T.BoxGeometry(1.1, 0.6, 2.2), mat(BRONZE, 0.6), side * 1.1, 1.5, 2.6);
  }
  // Head with nemes stripes, beard, crook and flail.
  const headY = seatY + 5.6;
  mesh(root, new T.SphereGeometry(1.15, 28, 20), skin, 0, headY, 0.2);
  mesh(root, new T.BoxGeometry(2.9, 1.6, 1.2), mat(LAPIS, 0.5), 0, headY + 0.8, -0.3);
  for (let i = 0; i < 5; i++)
    mesh(root, new T.BoxGeometry(3, 0.22, 1.3), i % 2 ? gold : mat(LAPIS, 0.5),
      0, headY + 0.25 + i * 0.32, -0.3);
  for (const side of [-1, 1]) {
    mesh(root, new T.BoxGeometry(0.8, 2.2, 1), mat(LAPIS, 0.5), side * 1.5, headY - 0.2, 0);
    mesh(root, new T.SphereGeometry(0.24, 16, 12), mat(BASALT, 0.4), side * 0.45, headY + 0.15, 1.25);
  }
  mesh(root, new T.CylinderGeometry(0.22, 0.3, 1.4, 16), mat(LAPIS, 0.5), 0, headY - 1.5, 1.1);
  mesh(root, new T.CylinderGeometry(0.5, 0.5, 3.2, 16), gold, -2.9, seatY + 2.2, 1.2).rotation.x = 0.25;
  mesh(root, new T.TorusGeometry(0.7, 0.22, 12, 28), gold, -2.9, seatY + 4, 1.6);
  mesh(root, new T.CylinderGeometry(0.3, 0.3, 3, 16), gold, 2.9, seatY + 2.2, 1.2).rotation.x = -0.25;
  for (let i = 0; i < 3; i++)
    mesh(root, new T.BoxGeometry(0.5, 1.2, 0.2), gold, 2.55 + i * 0.35, seatY + 4, 0.9);
  // Hovering sun disc (pivot 0).
  const disc = new T.Group();
  disc.position.set(0, h + 1.8, 0);
  const orb = new T.Mesh(new T.SphereGeometry(1, 28, 20),
    mat(GOLD, 0.25, { emissive: 0xffc83a, emissiveIntensity: 1.8 }));
  orb.castShadow = true;
  disc.add(orb);
  const halo = new T.Mesh(new T.TorusGeometry(1.6, 0.16, 12, 48), gold);
  halo.rotation.x = Math.PI / 2;
  disc.add(halo);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ray = new T.Mesh(new T.ConeGeometry(0.22, 1.1, 12), gold);
    ray.position.set(Math.cos(a) * 1.6, 0, Math.sin(a) * 1.6);
    ray.rotation.z = -Math.PI / 2 - a;
    disc.add(ray);
  }
  root.add(disc);
  return [disc];
}

/**
 * Desert palm: a ring-segmented leaning trunk with a crown of arching
 * fronds and hanging date clusters. Pivot 0 is the swaying crown.
 */
function buildPalm(root: T.Group): T.Group[] {
  const { h } = EG_PALM;
  const trunkMat = mat(TRUNK, 0.8);
  const dark = mat(0x4a2e1a, 0.85);
  const leaf = mat(PALM_GREEN, 0.6);
  const leafDark = mat(0x1a5a2a, 0.65);
  // Sand mound and leaning segmented trunk.
  mesh(root, new T.CylinderGeometry(3.2, 4, 1.2, 24), mat(SANDSTONE_DARK, 0.8), 0, 0.6, 0);
  const segs = 9;
  const lean = 1.8;
  for (let i = 0; i < segs; i++) {
    const f = i / (segs - 1);
    mesh(root, new T.CylinderGeometry(0.75 - f * 0.2, 0.85 - f * 0.2, 1.25, 20),
      i % 2 ? trunkMat : dark, f * lean, 1.6 + i * 1.15, 0);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + i * 0.4;
      mesh(root, new T.BoxGeometry(0.3, 0.5, 0.3), dark,
        f * lean + Math.cos(a) * 0.8, 1.6 + i * 1.15, Math.sin(a) * 0.8);
    }
  }
  const crownY = 1.6 + (segs - 1) * 1.15 + 0.8;
  const crownX = lean;
  // Frond crown (pivot 0): arching fronds with leaflet barbs.
  const crown = new T.Group();
  crown.position.set(crownX, crownY, 0);
  crown.userData.baseY = crownY;
  mesh(crown, new T.SphereGeometry(1, 24, 16), trunkMat, 0, 0, 0);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const frond = new T.Group();
    frond.rotation.y = -a;
    const droop = 0.35 + (i % 3) * 0.22;
    const rib = new T.Mesh(new T.CylinderGeometry(0.09, 0.14, 6.5, 10), dark);
    rib.rotation.z = Math.PI / 2 - droop;
    rib.position.set(Math.cos(droop) * 3.1, Math.sin(droop) * 3.1 + 0.2, 0);
    rib.castShadow = true;
    frond.add(rib);
    for (let b = 0; b < 9; b++) {
      const t = 0.8 + b * 0.62;
      const bx = Math.cos(droop) * t, by = Math.sin(droop) * t + 0.2;
      for (const side of [-1, 1]) {
        const barb = new T.Mesh(new T.ConeGeometry(0.16, 1.7 - b * 0.12, 8),
          b % 2 ? leaf : leafDark);
        barb.position.set(bx, by, side * 0.5);
        barb.rotation.x = side * 1.1;
        barb.rotation.z = -0.5;
        barb.castShadow = true;
        frond.add(barb);
      }
    }
    const tip = new T.Mesh(new T.ConeGeometry(0.14, 1.2, 8), leafDark);
    tip.position.set(Math.cos(droop) * 6.6, Math.sin(droop) * 6.6 + 0.1, 0);
    tip.rotation.z = -droop - 0.9;
    frond.add(tip);
    crown.add(frond);
  }
  // Hanging date clusters.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const cx = Math.cos(a) * 1.1, cz = Math.sin(a) * 1.1;
    for (let j = 0; j < 6; j++)
      mesh(crown, new T.SphereGeometry(0.24, 16, 12), mat(0x7a2a1a, 0.5),
        cx + ((j % 2) - 0.5) * 0.5, -0.9 - Math.floor(j / 2) * 0.45, cz + ((j % 3) - 1) * 0.3);
  }
  void h;
  root.add(crown);
  return [crown];
}

/**
 * Sarcophagus: a plinth, a mummiform coffin with a gilded face,
 * painted collar bands and corner guardian obelisks. Pivot 0 is the
 * lid group, hovering a breath above the trough.
 */
function buildSarcophagus(root: T.Group): T.Group[] {
  const { w, h, d } = EG_SARCOPHAGUS;
  const stone = mat(GRANITE, 0.6);
  const dark = mat(0x5a2418, 0.65);
  const gold = mat(GOLD, 0.3, { metalness: 0.85 });
  // Plinth and trough.
  mesh(root, new T.BoxGeometry(w + 1.6, 0.9, d + 1.6), dark, 0, 0.45, 0);
  mesh(root, new T.BoxGeometry(w, 1.6, d), stone, 0, 1.7, 0);
  mesh(root, new T.BoxGeometry(w - 1, 0.4, d - 1), dark, 0, 2.6, 0);
  for (let i = 0; i < 7; i++)
    mesh(root, new T.BoxGeometry(w + 0.15, 0.28, 0.5),
      i % 2 ? gold : mat(LAPIS, 0.5), 0, 1.2 + i * 0.28, d / 2 + 0.05);
  // Corner guardian obelisks with gold caps.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const px = sx * (w / 2 + 0.5), pz = sz * (d / 2 + 0.5);
    mesh(root, new T.BoxGeometry(0.9, 0.6, 0.9), dark, px, 1.2, pz);
    mesh(root, new T.CylinderGeometry(0.28, 0.42, 3.4, 4), stone, px, 3.2, pz).rotation.y = Math.PI / 4;
    mesh(root, new T.ConeGeometry(0.4, 0.7, 4), gold, px, 5.2, pz).rotation.y = Math.PI / 4;
    mesh(root, new T.SphereGeometry(0.22, 16, 12), gold, px, 5.75, pz);
  }
  // Mummiform lid (pivot 0): body case, crossed arms, gilded face.
  const lid = new T.Group();
  lid.position.set(0, 2.8, 0);
  mesh(lid, new T.BoxGeometry(w - 1.2, 1.1, d - 2), mat(LAPIS, 0.5), 0, 0.55, 1);
  mesh(lid, new T.BoxGeometry(w - 2, 0.9, d - 4.5), mat(SCARAB_GREEN, 0.5), 0, 0.45, 1.6);
  for (let i = 0; i < 5; i++)
    mesh(lid, new T.BoxGeometry(w - 1.1, 0.22, 0.6),
      [GOLD, LAPIS, GRANITE, SCARAB_GREEN, GOLD][i] === GOLD ? gold : mat([LAPIS, GRANITE, SCARAB_GREEN][i % 3], 0.5),
      0, 1.15, -2 + i * 1.4);
  for (const side of [-1, 1]) {
    const arm = mesh(lid, new T.CylinderGeometry(0.35, 0.4, 2.6, 16), gold, side * 0.8, 1.2, -1.2);
    arm.rotation.x = Math.PI / 2 - 0.25;
    arm.rotation.z = side * 0.5;
  }
  const collar = mesh(lid, new T.TorusGeometry(1.2, 0.3, 12, 32), gold, 0, 1.1, -3.4);
  collar.rotation.x = Math.PI / 2 - 0.3;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    mesh(lid, new T.SphereGeometry(0.2, 14, 10),
      mat(i % 2 ? LAPIS : GRANITE, 0.4, { emissive: i % 2 ? LAPIS : GRANITE, emissiveIntensity: 0.5 }),
      Math.cos(a) * 1.2, 1.15, -3.4 + Math.sin(a) * 1.2);
  }
  mesh(lid, new T.SphereGeometry(0.85, 28, 20), gold, 0, 1.5, -4.4);
  mesh(lid, new T.BoxGeometry(2, 1, 0.8), mat(LAPIS, 0.5), 0, 2.1, -4.5);
  for (const side of [-1, 1])
    mesh(lid, new T.SphereGeometry(0.16, 14, 10), mat(BASALT, 0.4), side * 0.32, 1.65, -3.62);
  mesh(lid, new T.CylinderGeometry(0.12, 0.16, 0.9, 12), mat(LAPIS, 0.5), 0, 0.7, -3.7);
  void h;
  root.add(lid);
  return [lid];
}

/**
 * Sandstone crusher: two pylon jambs with a carved lintel, hanging a
 * spiked crushing slab between them. The slab pivot rises while the
 * trap is open and slams the drive gap to strike.
 */
function buildCrusher(root: T.Group): T.Group[] {
  const { w, h, d, x } = SANDSTONE_CRUSHER;
  const stone = mat(SANDSTONE, 0.7);
  const dark = mat(SANDSTONE_DARK, 0.75);
  const gold = mat(GOLD, 0.35, { metalness: 0.8 });
  for (const side of [-1, 1]) {
    mesh(root, new T.BoxGeometry(w, h, d), stone, side * x, h / 2, 0);
    mesh(root, new T.BoxGeometry(w + 0.8, 0.7, d + 0.8), dark, side * x, 0.35, 0);
    // Hieroglyph cartouches up the road faces.
    for (let i = 0; i < 6; i++) {
      mesh(root, new T.BoxGeometry(0.5, 0.9, d - 0.8), dark, side * (x - w / 2 - 0.2), 1.8 + i * 1.6, 0);
      mesh(root, new T.SphereGeometry(0.16, 16, 12),
        mat(i % 2 ? LAPIS : GRANITE, 0.4, { emissive: i % 2 ? LAPIS : GRANITE, emissiveIntensity: 0.7 }),
        side * (x - w / 2 - 0.5), 1.8 + i * 1.6, d / 2 - 0.7);
    }
    // Reed grooves on the outer faces.
    for (let i = 0; i < 5; i++)
      mesh(root, new T.BoxGeometry(0.15, 0.3, d - 1.2), dark,
        side * (x + w / 2 + 0.05), 2 + i * 2, 0);
    mesh(root, new T.SphereGeometry(0.55, 28, 18),
      mat(GOLD, 0.3, { emissive: 0xffc83a, emissiveIntensity: 1.2 }), side * x, h + 0.5, 0);
    mesh(root, new T.CylinderGeometry(0.18, 0.24, 1, 14), gold, side * x, h - 0.2, 0);
  }
  // Carved lintel with a winged sun crest and gold caps.
  mesh(root, new T.BoxGeometry(x * 2 + w, 1.2, d + 1), stone, 0, h + 0.9, 0);
  for (let i = 0; i < 5; i++) {
    const bx = -x + 1 + i * ((x * 2 - 2) / 4);
    mesh(root, new T.CylinderGeometry(0.35, 0.45, 0.5, 20), dark, bx, h + 1.7, 0);
    mesh(root, new T.SphereGeometry(0.3, 20, 14),
      mat(GOLD, 0.3, { emissive: 0xffc83a, emissiveIntensity: 1.4 }), bx, h + 2.1, 0);
  }
  mesh(root, new T.SphereGeometry(0.7, 24, 16),
    mat(GOLD, 0.3, { emissive: 0xffc83a, emissiveIntensity: 1.2 }), 0, h + 0.9, (d + 1) / 2 + 0.15);
  for (const side of [-1, 1])
    mesh(root, new T.BoxGeometry(3.4, 0.4, 0.2), gold, side * 2.6, h + 0.9, (d + 1) / 2 + 0.15);
  // The crushing slab: pivot hangs from the lintel, spiked sandstone block.
  const swing = new T.Group();
  swing.position.set(0, h + 0.3, 0);
  const drop = h - 3.4;
  for (const side of [-1, 1]) {
    const strap = new T.Mesh(new T.BoxGeometry(0.5, drop, 0.5), dark);
    strap.position.set(side * 5.4, -drop / 2, 0);
    strap.castShadow = true;
    swing.add(strap);
  }
  const slab = new T.Mesh(new T.BoxGeometry(11.6, drop - 1, 1.6), stone);
  slab.position.y = -drop / 2 - 0.5;
  slab.castShadow = true;
  swing.add(slab);
  const slabBand = new T.Mesh(new T.BoxGeometry(11.7, 0.5, 1.7), gold);
  slabBand.position.y = -drop / 2 - 0.2;
  swing.add(slabBand);
  // Bronze spikes along the slab's lower edge.
  const spikeMat = mat(BRONZE, 0.35, { metalness: 0.8 });
  for (let i = 0; i < 9; i++) {
    const spike = new T.Mesh(new T.ConeGeometry(0.5, 1.8, 16), spikeMat);
    spike.position.set(-5 + i * 1.25, -drop + 0.4, 0);
    spike.rotation.x = Math.PI;
    spike.castShadow = true;
    swing.add(spike);
  }
  // Hieroglyph seals across the slab face.
  for (let i = 0; i < 4; i++) {
    const seal = new T.Mesh(new T.BoxGeometry(1.2, 1.2, 0.2),
      mat(i % 2 ? LAPIS : GRANITE, 0.4, { emissive: i % 2 ? LAPIS : GRANITE, emissiveIntensity: 0.5 }));
    seal.position.set(-4.2 + i * 2.8, -drop + 2.6, 0.9);
    swing.add(seal);
  }
  root.add(swing);
  return [swing];
}

/**
 * Anubis sweeper: a jackal statue on a plinth with a twin-khopesh
 * rotor facing local +Z. Blade 0 points straight down at rest; the
 * dungeon view spins the rotor pivot (rotation.z) to match physics.
 */
function buildAnubis(root: T.Group): T.Group[] {
  const stone = mat(BASALT, 0.55, { metalness: 0.3 });
  const dark = mat(0x1a1a22, 0.6, { metalness: 0.35 });
  const gold = mat(GOLD, 0.3, { metalness: 0.85 });
  const { towerW, towerH } = ANUBIS;
  mesh(root, new T.BoxGeometry(towerW + 2.4, 1, towerW + 2.4), mat(SANDSTONE_DARK, 0.75), 0, 0.5, 0);
  // Jackal body: haunches, chest and forelegs behind the rotor plane.
  mesh(root, new T.BoxGeometry(towerW, towerH, towerW), stone, 0, towerH / 2, -1.2);
  mesh(root, new T.SphereGeometry(1.6, 28, 20), stone, 0, 3.2, -1.6);
  for (const side of [-1, 1]) {
    mesh(root, new T.CylinderGeometry(0.5, 0.6, 4.5, 18), stone, side * 1.1, 3.2, 0.1);
    mesh(root, new T.BoxGeometry(0.9, 0.7, 2.2), stone, side * 1.1, 1.3, 0.6);
  }
  // Jackal head with tall ears, gold collar and painted eyes.
  mesh(root, new T.BoxGeometry(1.8, 2.2, 2.4), stone, 0, towerH + 0.6, -1.2);
  mesh(root, new T.BoxGeometry(1, 1.2, 1.6), stone, 0, towerH + 0.2, 0.6);
  mesh(root, new T.SphereGeometry(0.35, 16, 12), dark, 0, towerH + 0.4, 1.5);
  for (const side of [-1, 1]) {
    const ear = mesh(root, new T.ConeGeometry(0.5, 2.2, 12), stone, side * 0.8, towerH + 2.6, -1.4);
    ear.rotation.z = side * -0.12;
    mesh(root, new T.SphereGeometry(0.24, 16, 12),
      mat(GOLD, 0.3, { emissive: 0xffc83a, emissiveIntensity: 1.4 }),
      side * 0.95, towerH + 1, 0.05);
  }
  const collar = mesh(root, new T.TorusGeometry(1.3, 0.28, 12, 32), gold, 0, towerH - 1.2, -1.2);
  collar.rotation.x = Math.PI / 2 - 0.2;
  // Rotor hub jutting over the road with a pivot housing.
  mesh(root, new T.BoxGeometry(3, 2.6, 4.6), dark, 0, ANUBIS.hubY + 1.4, 0.6);
  const hinge = mesh(root, new T.CylinderGeometry(0.5, 0.5, 3.4, 24), gold, 0, ANUBIS.hubY + 1.2, -1.4);
  hinge.rotation.z = Math.PI / 2;
  mesh(root, new T.CylinderGeometry(0.9, 1.1, 1.2, 32), gold, 0, ANUBIS.hubY + 0.2, 1.5);
  // A spare canopic jar parked beside the plinth, clear of the gap.
  mesh(root, new T.CylinderGeometry(0.9, 0.7, 2, 24), mat(SANDSTONE, 0.7), towerW + 1.8, 2, 2.2);
  mesh(root, new T.SphereGeometry(0.75, 24, 16), mat(LINEN, 0.6), towerW + 1.8, 3.4, 2.2);
  // The rotor: twin khopesh blades, blade 0 reaching near the ground.
  const rotor = new T.Group();
  rotor.position.set(0, ANUBIS.hubY, 1.5);
  const bladeMat = mat(BRONZE, 0.3, { metalness: 0.85 });
  for (let k = 0; k < ANUBIS.blades; k++) {
    const arm = new T.Group();
    arm.rotation.z = (k * Math.PI * 2) / ANUBIS.blades;
    const len = k === 0 ? ANUBIS.reach - 1 : ANUBIS.reach - 4.5;
    const shaft = new T.Mesh(new T.BoxGeometry(0.5, len, 0.5), bladeMat);
    shaft.position.y = -len / 2 - 0.6;
    shaft.castShadow = true;
    arm.add(shaft);
    // Khopesh sickle head at the shaft tip.
    const hook = new T.Mesh(new T.TorusGeometry(1.5, 0.32, 12, 32, Math.PI * 1.4), bladeMat);
    hook.position.y = -len - 0.6;
    hook.rotation.z = Math.PI * 0.8;
    hook.castShadow = true;
    arm.add(hook);
    const edge = new T.Mesh(new T.BoxGeometry(0.34, 2.6, 0.56), gold);
    edge.position.y = -len + 0.8;
    arm.add(edge);
    for (let p = 0; p < 4; p++) {
      const orb = new T.Mesh(new T.SphereGeometry(0.24, 16, 12),
        mat(LAPIS, 0.35, { emissive: LAPIS, emissiveIntensity: 0.9 }));
      orb.position.set(0.42, -1.6 - p * ((len - 2) / 4), 0);
      arm.add(orb);
    }
    const pommel = new T.Mesh(new T.SphereGeometry(0.5, 20, 14), gold);
    pommel.position.y = -0.4;
    arm.add(pommel);
    rotor.add(arm);
  }
  const hubcap = new T.Mesh(new T.CylinderGeometry(0.8, 0.8, 1.4, 28), gold);
  hubcap.rotation.x = Math.PI / 2;
  rotor.add(hubcap);
  const eye = new T.Mesh(new T.SphereGeometry(0.45, 20, 14),
    mat(GRANITE, 0.3, { emissive: 0xe8342a, emissiveIntensity: 1.6 }));
  eye.position.z = 0.8;
  rotor.add(eye);
  root.add(rotor);
  return [rotor];
}

/**
 * Scarab mortar: a scarab statue on a launch pedestal with a gold
 * target ring where swarms land. Pivot 0 is the flying swarm,
 * pivot 1 the landing flash; both hide at rest.
 */
function buildMortar(root: T.Group): T.Group[] {
  const { w, h, d } = SCARAB_BASE;
  const stone = mat(SANDSTONE, 0.7);
  const dark = mat(SANDSTONE_DARK, 0.75);
  const gold = mat(GOLD, 0.3, { metalness: 0.85 });
  // Launch pedestal with glyph seals and oil pots.
  mesh(root, new T.BoxGeometry(w + 1.4, 0.8, d + 1.4), dark, 0, 0.4, 0);
  mesh(root, new T.BoxGeometry(w, h, d), stone, 0, 0.8 + h / 2, 0);
  for (let i = 0; i < 3; i++)
    mesh(root, new T.BoxGeometry(w + 0.1, 0.4, 0.3),
      mat(i % 2 ? LAPIS : GRANITE, 0.4), 0, 1.4 + i * 0.8, d / 2 + 0.05);
  for (const side of [-1, 1]) {
    mesh(root, new T.CylinderGeometry(0.4, 0.3, 0.9, 16), mat(GRANITE, 0.6),
      side * (w / 2 + 0.7), 1.25, 0);
    mesh(root, new T.SphereGeometry(0.3, 16, 12), gold, side * (w / 2 + 0.7), 1.8, 0);
  }
  // Giant scarab statue crouched on the pedestal.
  const shellMat = mat(SCARAB_GREEN, 0.35, { metalness: 0.6 });
  mesh(root, new T.SphereGeometry(1.3, 32, 20), shellMat, 0, 0.8 + h + 0.9, 0).scale.set(1, 0.7, 1.25);
  mesh(root, new T.SphereGeometry(0.6, 24, 16), shellMat, 0, 0.8 + h + 0.7, 1.7);
  for (const side of [-1, 1]) {
    const wing = mesh(root, new T.BoxGeometry(0.18, 0.9, 2.2), gold, side * 1.25, 0.8 + h + 1, 0);
    wing.rotation.z = side * 0.5;
    for (let l = 0; l < 3; l++) {
      const leg = mesh(root, new T.CylinderGeometry(0.12, 0.16, 1.6, 10), dark,
        side * 1.5, 0.8 + h + 0.3, -0.8 + l * 0.8);
      leg.rotation.z = side * 0.9;
    }
    mesh(root, new T.SphereGeometry(0.2, 14, 10), mat(BASALT, 0.4), side * 0.3, 0.8 + h + 0.9, 2.2);
  }
  mesh(root, new T.SphereGeometry(0.45, 20, 14),
    mat(GOLD, 0.3, { emissive: 0xffc83a, emissiveIntensity: 1.2 }), 0, 0.8 + h + 1.9, -0.4);
  // Target ring where swarms land.
  const range = SCARAB_LAUNCHER.range;
  mesh(root, new T.TorusGeometry(SCARAB_LAUNCHER.radius, 0.3, 12, 56),
    mat(GOLD, 0.4, { emissive: 0x7a5a10, emissiveIntensity: 0.8 }), 0, 0.35, range).rotation.x = Math.PI / 2;
  mesh(root, new T.CylinderGeometry(SCARAB_LAUNCHER.radius - 0.3, SCARAB_LAUNCHER.radius - 0.3, 0.1, 48),
    mat(GOLD, 0.6, { transparent: true, opacity: 0.25 }), 0, 0.15, range);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    mesh(root, new T.SphereGeometry(0.22, 16, 12),
      mat(SCARAB_GREEN, 0.3, { emissive: SCARAB_GREEN, emissiveIntensity: 1.2 }),
      Math.cos(a) * SCARAB_LAUNCHER.radius, 0.5, range + Math.sin(a) * SCARAB_LAUNCHER.radius);
  }
  // Flying swarm: a buzzing scarab cluster, hidden until airborne.
  const swarm = new T.Group();
  const core = new T.Mesh(new T.SphereGeometry(1, 24, 16),
    mat(SCARAB_GREEN, 0.35, { emissive: SCARAB_GREEN, emissiveIntensity: 0.9 }));
  core.castShadow = true;
  swarm.add(core);
  const r = rand(77);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const beetle = new T.Mesh(new T.SphereGeometry(0.42, 18, 12), shellMat);
    beetle.position.set(Math.cos(a) * 1.6, (r() - 0.5) * 1.6, Math.sin(a) * 1.6);
    beetle.scale.set(1, 0.7, 1.3);
    swarm.add(beetle);
    const glint = new T.Mesh(new T.BoxGeometry(0.9, 0.12, 0.5), gold);
    glint.position.copy(beetle.position);
    glint.rotation.y = -a;
    swarm.add(glint);
  }
  swarm.visible = false;
  root.add(swarm);
  // Landing flash: blooms at the target on impact.
  const flash = new T.Group();
  flash.position.set(0, 1.5, range);
  const bloom = new T.Mesh(new T.SphereGeometry(SCARAB_LAUNCHER.radius * 0.8, 36, 24),
    mat(GOLD, 0.3, { emissive: 0xc88a1d, emissiveIntensity: 1.6, transparent: true, opacity: 0.85 }));
  bloom.castShadow = false;
  flash.add(bloom);
  const ring = new T.Mesh(new T.TorusGeometry(SCARAB_LAUNCHER.radius * 0.6, 0.4, 12, 48),
    mat(SCARAB_GREEN, 0.3, { emissive: SCARAB_GREEN, emissiveIntensity: 1.4, transparent: true, opacity: 0.8 }));
  ring.rotation.x = Math.PI / 2;
  flash.add(ring);
  flash.visible = false;
  root.add(flash);
  return [swarm, flash];
}

export function buildEgyptDecor(root: T.Group, kind: EgyptKind): T.Group[] {
  if (kind === "sandstone-column") return buildColumn(root);
  if (kind === "sun-obelisk") return buildSunObelisk(root);
  if (kind === "pharaoh-statue") return buildStatue(root);
  if (kind === "desert-palm") return buildPalm(root);
  return buildSarcophagus(root);
}

/** Egyptian decor idles: rings orbit, charms circle, discs hover, lids breathe. */
export function poseEgyptDecor(kind: EgyptKind, pivots: T.Group[], time: number) {
  if (kind === "sandstone-column") {
    if (pivots[0]) pivots[0].rotation.y = time * 0.8;
  } else if (kind === "sun-obelisk") {
    if (pivots[0]) pivots[0].rotation.y = time * 0.5;
  } else if (kind === "pharaoh-statue") {
    if (pivots[0]) {
      pivots[0].rotation.y = time * 0.7;
      pivots[0].position.y = EG_STATUE.h + 1.8 + Math.sin(time * 1.6) * 0.35;
    }
  } else if (kind === "desert-palm") {
    if (pivots[0]) {
      pivots[0].rotation.y = Math.sin(time * 0.9) * 0.12;
      pivots[0].position.y = (pivots[0].userData.baseY as number) + Math.sin(time * 1.7) * 0.15;
    }
  } else if (kind === "sarcophagus") {
    if (pivots[0]) {
      pivots[0].position.y = 2.8 + Math.sin(time * 1.2) * 0.12;
    }
  }
}

export function buildEgyptHazard(root: T.Group, kind: EgyptHazardKind): T.Group[] {
  if (kind === "sandstone-crusher") return buildCrusher(root);
  if (kind === "anubis-sweeper") return buildAnubis(root);
  return buildMortar(root);
}
