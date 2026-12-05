import * as T from "three";
import type { FarmHazardKind, FarmKind } from "./custom-level";
import {
  FARM_BARN,
  FARM_CORN,
  FARM_FENCE,
  FARM_SCARE,
  FARM_TOWER,
  FORK_POST,
  HARVESTER,
  TRACTOR,
  WINDMILL,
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

const BARN_RED = 0xa32e1f;
const TRIM_WHITE = 0xf2ede0;
const ROOF_GRAY = 0x5a5e63;
const CORN_GREEN = 0x3f7a2a;
const CORN_DRY = 0xc9a84a;
const WOOD = 0x6b4a26;
const WOOD_DARK = 0x4a3018;
const STEEL = 0x8a8fa0;
const TRACTOR_GREEN = 0x2e7a1f;
const TRACTOR_YELLOW = 0xe8c53a;
const HARVEST_RED = 0xb03020;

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

/** Red barn: gambrel roof, trim X doors, hayloft window and silo. */
function buildBarn(root: T.Group): T.Group[] {
  const red = mat(BARN_RED, 0.75);
  const trim = mat(TRIM_WHITE, 0.6);
  const { w, h, d } = FARM_BARN;
  mesh(root, new T.BoxGeometry(w, h * 0.62, d), red, 0, (h * 0.62) / 2, 0);
  // Gambrel roof: two sloped slabs per side plus gable caps.
  for (const side of [-1, 1]) {
    const low = mesh(root, new T.BoxGeometry(w * 0.34, 0.3, d + 0.8), mat(ROOF_GRAY, 0.6),
      side * w * 0.36, h * 0.62 + h * 0.1, 0);
    low.rotation.z = -side * 0.5;
    const high = mesh(root, new T.BoxGeometry(w * 0.3, 0.3, d + 0.8), mat(ROOF_GRAY, 0.6),
      side * w * 0.13, h * 0.62 + h * 0.3, 0);
    high.rotation.z = -side * 0.18;
  }
  for (const end of [-1, 1]) {
    const gable = mesh(root, new T.CylinderGeometry(0.01, w * 0.42, h * 0.36, 4, 1), red,
      0, h * 0.62 + h * 0.18, end * (d / 2));
    gable.rotation.y = Math.PI / 4;
    gable.scale.z = 0.25;
  }
  // Door X brace + frame + hayloft window on the front face.
  const fz = d / 2 + 0.06;
  mesh(root, new T.BoxGeometry(4.4, 5.4, 0.15), mat(WOOD_DARK, 0.85), 0, 2.7, fz);
  for (const s of [-1, 1]) {
    const bar = mesh(root, new T.BoxGeometry(0.35, 6.4, 0.12), trim, 0, 2.7, fz + 0.05);
    bar.rotation.z = s * 0.6;
  }
  mesh(root, new T.BoxGeometry(1.4, 1.4, 0.15), trim, 0, h * 0.62 + 1.2, fz);
  mesh(root, new T.BoxGeometry(1, 1, 0.18), mat(0x2b2f34, 0.4), 0, h * 0.62 + 1.2, fz);
  // Side silo: cylinder + cone cap + bands.
  const sx = w / 2 + 2.4;
  mesh(root, new T.CylinderGeometry(1.8, 1.8, 9, 48), mat(STEEL, 0.45, { metalness: 0.6 }), sx, 4.5, -2);
  mesh(root, new T.ConeGeometry(2, 1.4, 48), mat(ROOF_GRAY, 0.6), sx, 9.7, -2);
  for (const y of [2.5, 5, 7.5]) {
    const band = mesh(root, new T.TorusGeometry(1.82, 0.06, 10, 64), mat(ROOF_GRAY, 0.5), sx, y, -2);
    band.rotation.x = Math.PI / 2;
  }
  // Side windows with crossbars, corner boards and a weathervane.
  for (const side of [-1, 1]) {
    const wx = side * (w / 2 + 0.06);
    for (const wz of [-3.5, 3.5]) {
      mesh(root, new T.BoxGeometry(0.15, 1.6, 1.6), trim, wx, 3.4, wz);
      mesh(root, new T.BoxGeometry(0.18, 1.2, 1.2), mat(0x2b2f34, 0.4), wx, 3.4, wz);
      mesh(root, new T.BoxGeometry(0.2, 0.12, 1.2), trim, wx, 3.4, wz);
      mesh(root, new T.BoxGeometry(0.2, 1.2, 0.12), trim, wx, 3.4, wz);
    }
    for (const ez of [-1, 1])
      mesh(root, new T.BoxGeometry(0.4, h * 0.62, 0.4), trim, side * (w / 2 - 0.1), (h * 0.62) / 2, ez * (d / 2 - 0.1));
  }
  const vaneTop = h * 0.62 + h * 0.3 + 1.6;
  mesh(root, new T.CylinderGeometry(0.06, 0.06, 1.6, 12), mat(STEEL, 0.4, { metalness: 0.7 }), 0, vaneTop - 0.4, 0);
  mesh(root, new T.BoxGeometry(1.6, 0.08, 0.08), mat(STEEL, 0.4, { metalness: 0.7 }), 0, vaneTop + 0.2, 0);
  mesh(root, new T.ConeGeometry(0.16, 0.5, 16), mat(BARN_RED, 0.6), 0.95, vaneTop + 0.2, 0).rotation.z = -Math.PI / 2;
  mesh(root, new T.SphereGeometry(0.22, 20, 14), mat(BARN_RED, 0.6), -0.7, vaneTop + 0.35, 0);
  return [];
}

/** Corn row: tilled bed with two ranks of tall corn stalks. */
function buildCornRow(root: T.Group): T.Group[] {
  const { w, d } = FARM_CORN;
  mesh(root, new T.BoxGeometry(w, 0.5, d), mat(0x4a3018, 0.95), 0, 0.25, 0);
  const r = rand(41);
  const leafMat = mat(CORN_GREEN, 0.8, { side: T.DoubleSide });
  for (let ix = 0; ix < 7; ix++) {
    for (let iz = 0; iz < 2; iz++) {
      const x = -w / 2 + 1 + ix * ((w - 2) / 6) + (r() - 0.5) * 0.5;
      const z = -d / 4 + iz * (d / 2) + (r() - 0.5) * 0.5;
      const h = 3.4 + r() * 1.2;
      mesh(root, new T.CylinderGeometry(0.09, 0.13, h, 10), leafMat, x, 0.5 + h / 2, z);
      for (let j = 0; j < 3; j++) {
        const leaf = mesh(root, new T.PlaneGeometry(0.4, 1.5), leafMat,
          x + (r() - 0.5) * 0.8, 1.4 + r() * (h - 1.4), z + (r() - 0.5) * 0.8);
        leaf.rotation.set(r() * 1.2 - 0.6, r() * Math.PI * 2, r() * 1.2 - 0.6);
      }
      mesh(root, new T.CapsuleGeometry(0.16, 0.5, 6, 12), mat(CORN_DRY, 0.7), x + 0.25, 0.5 + h * 0.62, z);
      const tassel = mesh(root, new T.ConeGeometry(0.22, 0.7, 10), mat(CORN_DRY, 0.8), x, 0.5 + h + 0.2, z);
      tassel.rotation.x = Math.PI;
    }
  }
  return [];
}

/** Ranch fence: ball-capped posts, pickets and three rails along local X. */
function buildFence(root: T.Group): T.Group[] {
  const wood = mat(WOOD, 0.9);
  const dark = mat(WOOD_DARK, 0.9);
  const { w } = FARM_FENCE;
  for (let i = 0; i <= 8; i++) {
    const x = -w / 2 + (i * w) / 8;
    mesh(root, new T.CylinderGeometry(0.16, 0.2, 1.7, 16), wood, x, 0.85, 0);
    mesh(root, new T.SphereGeometry(0.17, 16, 12), dark, x, 1.82, 0);
  }
  for (let i = 0; i < 8; i++) {
    for (let j = 1; j <= 3; j++) {
      const x = -w / 2 + ((i + j / 4) * w) / 8;
      mesh(root, new T.BoxGeometry(0.28, 1.1, 0.1), wood, x, 0.55, 0);
      mesh(root, new T.ConeGeometry(0.2, 0.25, 8), dark, x, 1.22, 0);
    }
  }
  for (const y of [0.45, 0.95, 1.45])
    mesh(root, new T.BoxGeometry(w, 0.2, 0.12), wood, 0, y, 0);
  return [];
}

/** Water tower: legged tank with cone roof and ladder. */
function buildTower(root: T.Group): T.Group[] {
  const steel = mat(STEEL, 0.45, { metalness: 0.6 });
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    const leg = mesh(root, new T.CylinderGeometry(0.18, 0.24, 9.5, 14), steel, sx * 1.7, 4.75, sz * 1.7);
    leg.rotation.z = -sx * 0.06;
    leg.rotation.x = sz * 0.06;
  }
  for (const y of [2.5, 5.5]) {
    const ring = mesh(root, new T.TorusGeometry(1.9, 0.07, 8, 40), steel, 0, y, 0);
    ring.rotation.x = Math.PI / 2;
  }
  mesh(root, new T.CylinderGeometry(2.6, 2.6, 3.4, 48), mat(BARN_RED, 0.6), 0, 11.2, 0);
  mesh(root, new T.ConeGeometry(2.9, 1.6, 48), mat(TRIM_WHITE, 0.6), 0, 13.7, 0);
  for (let i = 0; i < 8; i++)
    mesh(root, new T.BoxGeometry(0.5, 0.08, 0.08), mat(WOOD_DARK, 0.9), 2.75, 1.5 + i * 1.1, 0);
  mesh(root, new T.BoxGeometry(0.08, 9, 0.08), mat(WOOD_DARK, 0.9), 2.55, 5.5, 0);
  mesh(root, new T.BoxGeometry(0.08, 9, 0.08), mat(WOOD_DARK, 0.9), 2.95, 5.5, 0);
  return [];
}

/** Scarecrow: post, straw body, pumpkin head and flapping arms. */
function buildScarecrow(root: T.Group): T.Group[] {
  const straw = mat(0xc9a84a, 0.9);
  mesh(root, new T.CylinderGeometry(0.12, 0.15, 3.4, 12), mat(WOOD, 0.9), 0, 1.7, 0);
  mesh(root, new T.BoxGeometry(2.4, 0.18, 0.18), mat(WOOD, 0.9), 0, 2.9, 0);
  const torso = mesh(root, new T.CylinderGeometry(0.55, 0.7, 1.4, 32), mat(0x3d5a99, 0.85), 0, 2.4, 0);
  torso.castShadow = true;
  for (const side of [-1, 1]) {
    const sleeve = mesh(root, new T.CylinderGeometry(0.2, 0.24, 1.1, 20), mat(0x3d5a99, 0.85), side * 0.85, 2.9, 0);
    sleeve.rotation.z = Math.PI / 2;
    mesh(root, new T.SphereGeometry(0.22, 20, 16), straw, side * 1.45, 2.9, 0);
  }
  mesh(root, new T.SphereGeometry(0.5, 36, 28), mat(0xe8821d, 0.75), 0, 3.5, 0);
  mesh(root, new T.CylinderGeometry(0.12, 0.16, 0.3, 12), mat(0x2e5a1f, 0.8), 0, 4.05, 0);
  mesh(root, new T.ConeGeometry(0.75, 0.6, 36), mat(0x8a6a3a, 0.9), 0, 4.15, 0);
  for (const y of [2.1, 2.4, 2.7])
    mesh(root, new T.SphereGeometry(0.09, 12, 10), mat(0xe8d44a, 0.6), 0, y, 0.62);
  const collar = mesh(root, new T.TorusGeometry(0.5, 0.12, 10, 24), straw, 0, 3.05, 0);
  collar.rotation.x = Math.PI / 2;
  for (const [x, z] of [[-0.18, 0.42], [0.18, 0.42]] as const)
    mesh(root, new T.SphereGeometry(0.07, 10, 8), mat(0x1a1a1a, 0.5), x, 3.6, z);
  return [];
}

/**
 * Windmill sweeper: lattice tower with a 4-blade rotor facing local +Z.
 * Blade 0 points straight down at rest; the dungeon view spins the rotor
 * pivot (rotation.z) to match the physics blade angle. Returns [rotor].
 */
function buildSweeper(root: T.Group): T.Group[] {
  const steel = mat(STEEL, 0.45, { metalness: 0.6 });
  const { towerW, towerH } = WINDMILL;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    const leg = mesh(root, new T.CylinderGeometry(0.22, 0.3, towerH, 20),
      steel, sx * towerW * 0.7, towerH / 2, sz * towerW * 0.7);
    leg.rotation.z = -sx * 0.09;
    leg.rotation.x = sz * 0.09;
    mesh(root, new T.CylinderGeometry(0.5, 0.6, 0.5, 20), mat(ROOF_GRAY, 0.7),
      sx * towerW * 0.7, 0.25, sz * towerW * 0.7);
  }
  for (const y of [3.5, 7, 10.5]) {
    const ring = mesh(root, new T.TorusGeometry(towerW * 0.62, 0.08, 10, 48), steel, 0, y, 0);
    ring.rotation.x = Math.PI / 2;
  }
  mesh(root, new T.BoxGeometry(2.4, 2, 2.4), mat(ROOF_GRAY, 0.6), 0, WINDMILL.hubY, 0);
  const rotor = new T.Group();
  rotor.position.set(0, WINDMILL.hubY, 1.4);
  const bladeMat = mat(TRIM_WHITE, 0.55);
  const sparMat = mat(WOOD_DARK, 0.8);
  for (let k = 0; k < WINDMILL.blades; k++) {
    const blade = new T.Group();
    blade.rotation.z = (k * Math.PI * 2) / WINDMILL.blades;
    const spar = new T.Mesh(new T.BoxGeometry(0.3, WINDMILL.reach - 1, 0.3), sparMat);
    spar.position.y = -(WINDMILL.reach - 1) / 2 - 0.5;
    spar.castShadow = true;
    blade.add(spar);
    const sail = new T.Mesh(new T.PlaneGeometry(2.6, WINDMILL.reach - 2.5, 6, 16), bladeMat);
    (sail.material as T.Material).side = T.DoubleSide;
    sail.position.set(1.3, -(WINDMILL.reach - 2.5) / 2 - 1.4, 0);
    sail.castShadow = true;
    blade.add(sail);
    rotor.add(blade);
  }
  const hub = new T.Mesh(new T.SphereGeometry(0.8, 24, 18), mat(BARN_RED, 0.6));
  hub.castShadow = true;
  rotor.add(hub);
  root.add(rotor);
  return [rotor];
}

/**
 * Combine harvester: green body, glass cab, wide toothed header facing
 * local +X with big wheels. Returns the rig pivot; the dungeon view slides
 * it along the lane and flips it to face travel.
 */
function buildHarvester(root: T.Group): T.Group[] {
  const rig = new T.Group();
  const green = mat(0x2e7a1f, 0.55);
  const yellow = mat(TRACTOR_YELLOW, 0.5);
  const body = new T.Mesh(new T.BoxGeometry(4.6, 2.2, 2.6), green);
  body.position.y = 2.2;
  body.castShadow = true;
  body.receiveShadow = true;
  rig.add(body);
  const cab = new T.Mesh(new T.BoxGeometry(1.8, 1.6, 2.2),
    mat(0x9fd4e8, 0.2, { metalness: 0.4 }));
  cab.position.set(0.6, 4, 0);
  cab.castShadow = true;
  rig.add(cab);
  const tank = new T.Mesh(new T.CylinderGeometry(0.9, 0.9, 2.4, 40), yellow);
  tank.rotation.z = Math.PI / 2;
  tank.position.set(-1.2, 3.8, 0);
  tank.castShadow = true;
  rig.add(tank);
  const pipe = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 3, 20), yellow);
  pipe.rotation.z = Math.PI / 2 - 0.5;
  pipe.position.set(-0.4, 4.6, 0);
  rig.add(pipe);
  // Header: wide comb across the front (+X face).
  const bar = new T.Mesh(new T.BoxGeometry(0.5, 0.7, 5.6), mat(HARVEST_RED, 0.6));
  bar.position.set(2.8, 1, 0);
  bar.castShadow = true;
  rig.add(bar);
  for (let i = 0; i < 15; i++) {
    const tooth = new T.Mesh(new T.ConeGeometry(0.14, 1.1, 16), mat(STEEL, 0.4, { metalness: 0.7 }));
    tooth.rotation.z = -Math.PI / 2;
    tooth.position.set(3.5, 0.9, -2.4 + i * (4.8 / 14));
    tooth.castShadow = true;
    rig.add(tooth);
  }
  const reel = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 5.2, 32), mat(WOOD_DARK, 0.8));
  reel.rotation.x = Math.PI / 2;
  reel.position.set(2.8, 2.1, 0);
  rig.add(reel);
  for (const [x, z, r] of [[1.4, 1.5, 1.1], [1.4, -1.5, 1.1], [-1.5, 1.4, 0.8], [-1.5, -1.4, 0.8]] as const) {
    const wheel = new T.Mesh(new T.CylinderGeometry(r, r, 0.7, 64), mat(0x1c1c1c, 0.9));
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(x, r, z);
    wheel.castShadow = true;
    rig.add(wheel);
    const hubcap = new T.Mesh(new T.CylinderGeometry(r * 0.45, r * 0.45, 0.74, 32), yellow);
    hubcap.rotation.x = Math.PI / 2;
    hubcap.position.set(x, r, z);
    rig.add(hubcap);
  }
  // Cab dressing: ladder, stack, beacon, mirrors, work lights, steering wheel.
  const railMat = mat(STEEL, 0.4, { metalness: 0.7 });
  for (const dz of [-0.25, 0.25]) {
    const rail = new T.Mesh(new T.BoxGeometry(0.08, 2.6, 0.08), railMat);
    rail.position.set(-2.35, 1.6, 1.35 + dz);
    rig.add(rail);
  }
  for (let i = 0; i < 5; i++) {
    const rung = new T.Mesh(new T.BoxGeometry(0.08, 0.08, 0.58), railMat);
    rung.position.set(-2.35, 0.6 + i * 0.55, 1.35);
    rig.add(rung);
  }
  const stack = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 1.6, 20), mat(0x2b2f34, 0.6));
  stack.position.set(-1.9, 4.2, -0.8);
  rig.add(stack);
  const beacon = new T.Mesh(new T.SphereGeometry(0.2, 24, 18),
    mat(0xffb03a, 0.3, { emissive: 0xff9a1a, emissiveIntensity: 1.6 }));
  beacon.position.set(0.6, 5, 0);
  rig.add(beacon);
  for (const side of [-1, 1]) {
    const arm = new T.Mesh(new T.BoxGeometry(0.06, 0.06, 0.5), railMat);
    arm.position.set(1.4, 4.4, side * 1.25);
    rig.add(arm);
    const mirror = new T.Mesh(new T.BoxGeometry(0.08, 0.35, 0.25), mat(0x2b2f34, 0.4));
    mirror.position.set(1.4, 4.4, side * 1.5);
    rig.add(mirror);
    const lamp = new T.Mesh(new T.SphereGeometry(0.16, 16, 12),
      mat(0xfff2c8, 0.3, { emissive: 0xffe9a8, emissiveIntensity: 1.2 }));
    lamp.position.set(2.35, 2.9, side * 0.9);
    rig.add(lamp);
  }
  const wheelRim = new T.Mesh(new T.TorusGeometry(0.3, 0.05, 10, 28), mat(0x2b2f34, 0.5));
  wheelRim.position.set(1.1, 3.9, 0);
  wheelRim.rotation.x = -0.5;
  rig.add(wheelRim);
  root.add(rig);
  return [rig];
}

/**
 * Pitchfork slammer: post frame with a giant fork pivot. The dungeon view
 * drops the fork on the snap cycle; the posts stay solid.
 */
function buildForkSlammer(root: T.Group): T.Group[] {
  const wood = mat(WOOD, 0.85);
  const steel = mat(STEEL, 0.35, { metalness: 0.8 });
  const { w, h, d, x } = FORK_POST;
  for (const side of [-1, 1]) {
    mesh(root, new T.CylinderGeometry(w / 2, w * 0.62, h, 48), wood, side * x, h / 2, 0);
    mesh(root, new T.CylinderGeometry(w * 0.75, w * 0.85, 0.6, 48), mat(WOOD_DARK, 0.9), side * x, 0.3, 0);
    mesh(root, new T.SphereGeometry(0.55, 20, 14), mat(WOOD_DARK, 0.9), side * x, h + 0.9, 0);
    for (const py of [3, 6]) {
      const strap = mesh(root, new T.TorusGeometry(w * 0.62, 0.07, 8, 32), steel, side * x, py, 0);
      strap.rotation.x = Math.PI / 2;
    }
    for (const pz of [-1, 1])
      mesh(root, new T.BoxGeometry(0.5, 2.2, 0.5), wood, side * (x + 1.6), 1.1, pz * 1.6);
  }
  mesh(root, new T.BoxGeometry(x * 2 + 3.4, 1, d + 0.5), wood, 0, h + 0.3, 0);
  const fork = new T.Group();
  const handle = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, x * 2 - 1, 32), wood);
  handle.rotation.z = Math.PI / 2;
  handle.castShadow = true;
  fork.add(handle);
  for (let i = 0; i < 6; i++) {
    const tx = -x + 1.5 + (i * (x * 2 - 3)) / 5;
    const tine = new T.Mesh(new T.ConeGeometry(0.22, 3.2, 24), steel);
    tine.rotation.x = Math.PI;
    tine.position.set(tx, -2.4, 0);
    tine.castShadow = true;
    fork.add(tine);
    const collar = new T.Mesh(new T.TorusGeometry(0.3, 0.08, 10, 28), steel);
    collar.position.set(tx, -0.9, 0);
    fork.add(collar);
  }
  for (const cx of [-x / 2, x / 2]) {
    const link = new T.Mesh(new T.TorusGeometry(0.35, 0.09, 8, 20), steel);
    link.position.set(cx, 1.2, 0);
    fork.add(link);
  }
  fork.position.y = h - 0.8;
  root.add(fork);
  return [fork];
}

/**
 * Farm tractor: green row-cropper facing local +X with a slipstream ribbon
 * trailing behind (local -X). Returns the rig pivot; the dungeon view
 * slides it along the lane and flips it to face travel.
 */
function buildTractor(root: T.Group): T.Group[] {
  const rig = new T.Group();
  const green = mat(TRACTOR_GREEN, 0.5);
  const yellow = mat(TRACTOR_YELLOW, 0.5);
  const hood = new T.Mesh(new T.BoxGeometry(2.2, 1.1, 1.4), green);
  hood.position.set(1, 1.35, 0);
  hood.castShadow = true;
  rig.add(hood);
  const grill = new T.Mesh(new T.BoxGeometry(0.25, 0.9, 1.2), mat(0x2b2f34, 0.5));
  grill.position.set(2.15, 1.3, 0);
  rig.add(grill);
  for (let i = 0; i < 5; i++) {
    const slat = new T.Mesh(new T.BoxGeometry(0.28, 0.08, 1.1), mat(STEEL, 0.4, { metalness: 0.6 }));
    slat.position.set(2.15, 0.95 + i * 0.18, 0);
    rig.add(slat);
  }
  for (let i = 0; i < 3; i++) {
    const weight = new T.Mesh(new T.BoxGeometry(0.3, 0.5, 0.9), mat(0x2b2f34, 0.6));
    weight.position.set(2.45, 0.55 + i * 0.52, 0);
    rig.add(weight);
  }
  for (const side of [-1, 1]) {
    const lamp = new T.Mesh(new T.SphereGeometry(0.16, 16, 12),
      mat(0xfff2c8, 0.3, { emissive: 0xffe9a8, emissiveIntensity: 1.4 }));
    lamp.position.set(2.2, 1.7, side * 0.45);
    rig.add(lamp);
  }
  const cab = new T.Mesh(new T.BoxGeometry(1.6, 1.5, 1.8),
    mat(0x9fd4e8, 0.2, { metalness: 0.4 }));
  cab.position.set(-0.7, 2.2, 0);
  cab.castShadow = true;
  rig.add(cab);
  const cabTop = new T.Mesh(new T.BoxGeometry(1.8, 0.25, 2), green);
  cabTop.position.set(-0.7, 3.05, 0);
  cabTop.castShadow = true;
  rig.add(cabTop);
  const stack = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 1.2, 14), mat(0x2b2f34, 0.6));
  stack.position.set(0.9, 2.4, 0.5);
  rig.add(stack);
  const wheel = (x: number, z: number, r: number, w: number) => {
    const tire = new T.Mesh(new T.CylinderGeometry(r, r, w, 72), mat(0x1c1c1c, 0.9));
    tire.rotation.x = Math.PI / 2;
    tire.position.set(x, r, z);
    tire.castShadow = true;
    rig.add(tire);
    const hub = new T.Mesh(new T.CylinderGeometry(r * 0.45, r * 0.45, w + 0.04, 40), yellow);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(x, r, z);
    rig.add(hub);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const lug = new T.Mesh(new T.SphereGeometry(0.07, 10, 8), mat(0x2b2f34, 0.5));
      lug.position.set(x, r + Math.sin(a) * r * 0.28, z + Math.cos(a) * r * 0.28);
      rig.add(lug);
    }
  };
  wheel(1.5, 0.95, 0.75, 0.55);
  wheel(1.5, -0.95, 0.75, 0.55);
  wheel(-1.1, 1.05, 1.25, 0.8);
  wheel(-1.1, -1.05, 1.25, 0.8);
  // Fenders, seat, steering column + wheel, tank, steps and mirrors.
  for (const side of [-1, 1]) {
    const fender = new T.Mesh(
      new T.CylinderGeometry(1.55, 1.55, 0.9, 24, 1, false, 0, Math.PI), green);
    fender.rotation.x = Math.PI / 2;
    fender.rotation.y = Math.PI / 2;
    fender.position.set(-1.1, 1.25, side * 1.05);
    fender.castShadow = true;
    rig.add(fender);
    const step = new T.Mesh(new T.BoxGeometry(0.7, 0.1, 0.4), mat(0x2b2f34, 0.6));
    step.position.set(0.1, 0.75, side * 1.15);
    rig.add(step);
    const mirrorArm = new T.Mesh(new T.BoxGeometry(0.06, 0.06, 0.4), mat(0x2b2f34, 0.5));
    mirrorArm.position.set(0.05, 2.9, side * 1.0);
    rig.add(mirrorArm);
    const mirror = new T.Mesh(new T.BoxGeometry(0.08, 0.3, 0.2), mat(0x2b2f34, 0.4));
    mirror.position.set(0.05, 2.9, side * 1.2);
    rig.add(mirror);
  }
  const seatBase = new T.Mesh(new T.BoxGeometry(0.7, 0.25, 0.7), mat(0x2b2f34, 0.7));
  seatBase.position.set(-0.9, 1.75, 0);
  rig.add(seatBase);
  const seatBack = new T.Mesh(new T.BoxGeometry(0.25, 0.7, 0.7), mat(0x2b2f34, 0.7));
  seatBack.position.set(-1.2, 2.1, 0);
  rig.add(seatBack);
  const column = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.9, 12), mat(0x2b2f34, 0.5));
  column.rotation.z = -0.5;
  column.position.set(0.35, 2.0, 0);
  rig.add(column);
  const steerWheel = new T.Mesh(new T.TorusGeometry(0.28, 0.05, 10, 36), mat(0x2b2f34, 0.5));
  steerWheel.position.set(0.15, 2.35, 0);
  steerWheel.rotation.y = Math.PI / 2 - 0.5;
  rig.add(steerWheel);
  const fuelTank = new T.Mesh(new T.CylinderGeometry(0.35, 0.35, 1.1, 24), green);
  fuelTank.rotation.z = Math.PI / 2;
  fuelTank.position.set(0.1, 1.6, -0.75);
  rig.add(fuelTank);
  // Slipstream ribbon trailing behind the nose.
  const draft = new T.Mesh(
    new T.PlaneGeometry(TRACTOR.draftW, TRACTOR.draftL),
    mat(0xd8f0c8, 0.9, { transparent: true, opacity: 0.3, side: T.DoubleSide }),
  );
  draft.rotation.x = -Math.PI / 2;
  draft.rotation.z = Math.PI / 2;
  draft.position.set(-(TRACTOR.bodyR + TRACTOR.draftL / 2), 0.35, 0);
  draft.receiveShadow = true;
  rig.add(draft);
  for (let i = 0; i < 3; i++) {
    const chev = new T.Mesh(new T.ConeGeometry(0.7, 1.4, 4),
      mat(0x9fd48a, 0.7, { transparent: true, opacity: 0.5 }));
    chev.rotation.x = -Math.PI / 2;
    chev.rotation.z = Math.PI / 4;
    chev.position.set(-(TRACTOR.bodyR + 3 + i * 4), 0.4, 0);
    rig.add(chev);
  }
  root.add(rig);
  return [rig];
}

export function buildFarmDecor(root: T.Group, kind: FarmKind): T.Group[] {
  if (kind === "red-barn") return buildBarn(root);
  if (kind === "corn-row") return buildCornRow(root);
  if (kind === "farm-fence") return buildFence(root);
  if (kind === "water-tower") return buildTower(root);
  return buildScarecrow(root);
}

/** Farm decor rests; hazard motion lives in the dungeon-view poses. */
export function poseFarmDecor(_kind: FarmKind, _pivots: T.Group[], _time: number) {
  // Static: barns, corn, fences, towers and scarecrows hold their pose.
}

export function buildFarmHazard(root: T.Group, kind: FarmHazardKind): T.Group[] {
  if (kind === "windmill-sweeper") return buildSweeper(root);
  if (kind === "combine-harvester") return buildHarvester(root);
  if (kind === "pitchfork-slammer") return buildForkSlammer(root);
  return buildTractor(root);
}
