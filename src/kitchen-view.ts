import * as T from "three";
import type { KitchenHazardKind, KitchenKind } from "./custom-level";
import {
  KT_CEREAL,
  KT_IRON,
  KT_MEATBALL,
  KT_POT,
  KT_SPOON,
  MIXER,
  ROLLING_BED,
  TOASTER_BASE,
  TOASTER_LAUNCHER,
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

const STEEL = 0xb8bec8;
const STEEL_DARK = 0x6a7078;
const IRON = 0x3a3f45;
const COPPER = 0xb86a3c;
const WOOD = 0xb98a5a;
const WOOD_DARK = 0x7a5a36;
const CREAM = 0xf2ede0;
const ENAMEL_RED = 0xc23a2a;
const ENAMEL_BLUE = 0x2a6ac2;
const STEAM = 0xe8f0f2;
const MEAT = 0x7a3a22;
const MEAT_DARK = 0x5a2818;
const HERB = 0x3f8a2a;
const CHEESE = 0xe8a23a;
const TOAST = 0xc98a4a;
const CRUST = 0x8a5a2a;
const GLOW = 0xffd24a;
const CERAMIC = 0xe8e0d0;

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
 * Boiling pot: a giant stockpot on a burner ring with a bubbling soup
 * surface, lid ajar, side handles, rivets and a swirling steam column.
 * The steam pivot spins as pivot 0.
 */
function buildPot(root: T.Group): T.Group[] {
  const { w, h, d } = KT_POT;
  const steel = mat(STEEL, 0.3, { metalness: 0.85 });
  const dark = mat(STEEL_DARK, 0.5, { metalness: 0.7 });
  const iron = mat(IRON, 0.6, { metalness: 0.6 });
  // Burner grate and gas ring.
  mesh(root, new T.CylinderGeometry(w * 0.62, w * 0.7, 0.8, 48), iron, 0, 0.4, 0);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    mesh(root, new T.BoxGeometry(0.5, 0.5, 2.4), iron,
      Math.cos(a) * w * 0.55, 1, Math.sin(a) * w * 0.55).rotation.y = -a;
  }
  const flame = mat(0x2a6ae8, 0.3, { emissive: 0x2a6ae8, emissiveIntensity: 1.6 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const jet = mesh(root, new T.ConeGeometry(0.22, 0.9, 16), flame,
      Math.cos(a) * w * 0.42, 1.2, Math.sin(a) * w * 0.42);
    jet.rotation.x = Math.PI;
  }
  // Pot body with rolled rim and copper base band.
  mesh(root, new T.CylinderGeometry(w / 2, w / 2 - 0.4, h - 1.6, 56), steel, 0, 1.2 + (h - 1.6) / 2, 0);
  mesh(root, new T.TorusGeometry(w / 2, 0.3, 16, 56), steel, 0, h - 0.2, 0).rotation.x = Math.PI / 2;
  mesh(root, new T.CylinderGeometry(w / 2 - 0.2, w / 2 - 0.2, 0.9, 56),
    mat(COPPER, 0.4, { metalness: 0.75 }), 0, 1.8, 0);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    mesh(root, new T.SphereGeometry(0.12, 12, 8), dark,
      Math.cos(a) * (w / 2 + 0.02), 2.6 + (i % 4) * 1.2, Math.sin(a) * (w / 2 + 0.02));
  }
  // Side handles with mounts.
  for (const side of [-1, 1]) {
    const handle = mesh(root, new T.TorusGeometry(1.1, 0.22, 12, 32), dark, side * (w / 2 + 0.9), h - 2, 0);
    handle.rotation.y = Math.PI / 2;
    for (const dy of [-0.8, 0.8])
      mesh(root, new T.SphereGeometry(0.28, 16, 12), dark, side * (w / 2 + 0.1), h - 2 + dy, 0);
  }
  // Bubbling soup surface with floating veg chunks.
  const soup = mesh(root, new T.CylinderGeometry(w / 2 - 0.6, w / 2 - 0.6, 0.5, 48),
    mat(0xd86a2a, 0.35, { emissive: 0x7a2a10, emissiveIntensity: 0.5 }), 0, h - 1.1, 0);
  void soup;
  const r = rand(77);
  for (let i = 0; i < 18; i++) {
    const a = r() * Math.PI * 2, rr = r() * (w / 2 - 1.4);
    mesh(root, new T.SphereGeometry(0.28 + r() * 0.3, 20, 14),
      mat(i % 3 ? 0xe8a23a : 0x3f8a2a, 0.5),
      Math.cos(a) * rr, h - 0.8 + r() * 0.2, Math.sin(a) * rr);
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    mesh(root, new T.SphereGeometry(0.35, 20, 14),
      mat(STEAM, 0.2, { transparent: true, opacity: 0.7 }),
      Math.cos(a) * (w / 4), h - 0.6, Math.sin(a) * (w / 4));
  }
  // Lid leaning ajar against the rim.
  const lid = mesh(root, new T.CylinderGeometry(w / 2 + 0.2, w / 2 + 0.2, 0.4, 48),
    steel, w / 2 + 1.6, h + 0.6, 0.8);
  lid.rotation.z = -1.1;
  mesh(root, new T.SphereGeometry(0.45, 24, 16), dark, w / 2 + 2.6, h + 2.4, 0.8);
  void d;
  // Steam column: stacked translucent puffs that swirl as pivot 0.
  const steam = new T.Group();
  steam.position.set(0, h, 0);
  const puff = mat(STEAM, 0.9, { transparent: true, opacity: 0.55, metalness: 0 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const puffM = new T.Mesh(new T.SphereGeometry(1.1 - i * 0.05, 28, 20), puff);
    puffM.position.set(Math.cos(a) * (1.6 - i * 0.08), i * 0.85, Math.sin(a) * (1.6 - i * 0.08));
    puffM.castShadow = false;
    steam.add(puffM);
  }
  root.add(steam);
  return [steam];
}

/**
 * Waffle iron: a stovetop press with a grid-pattern lower plate, a hinged
 * lid that opens and closes as pivot 0, a golden waffle inside, heat dial,
 * and a ready lamp.
 */
function buildIron(root: T.Group): T.Group[] {
  const { w, h, d } = KT_IRON;
  const iron = mat(IRON, 0.55, { metalness: 0.65 });
  const dark = mat(0x23262c, 0.7, { metalness: 0.5 });
  const chrome = mat(STEEL, 0.3, { metalness: 0.85 });
  // Feet and lower body.
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const)
    mesh(root, new T.CylinderGeometry(0.4, 0.5, 1, 20), dark, sx * (w / 2 - 0.8), 0.5, sz * (d / 2 - 0.8));
  mesh(root, new T.BoxGeometry(w, 1.6, d), iron, 0, 1.8, 0);
  // Lower grid plate with waffle pockets.
  mesh(root, new T.BoxGeometry(w - 1, 0.7, d - 1), dark, 0, 2.9, 0);
  for (let ix = 0; ix < 7; ix++)
    for (let iz = 0; iz < 5; iz++)
      mesh(root, new T.BoxGeometry(0.85, 0.35, 0.85), mat(0x101216, 0.8),
        -3.6 + ix * 1.2, 3.2, -2.4 + iz * 1.2);
  // The golden waffle resting in the grid.
  const waffle = mat(0xd89a4a, 0.6, { emissive: 0x5a2a10, emissiveIntensity: 0.3 });
  mesh(root, new T.BoxGeometry(w - 2.4, 0.5, d - 2.4), waffle, 0, 3.5, 0);
  for (let ix = 0; ix < 6; ix++)
    for (let iz = 0; iz < 4; iz++)
      mesh(root, new T.BoxGeometry(0.7, 0.3, 0.7), waffle, -3 + ix * 1.2, 3.8, -1.8 + iz * 1.2);
  mesh(root, new T.SphereGeometry(0.7, 24, 16), mat(CREAM, 0.5), -1.5, 4.1, 0.6);
  mesh(root, new T.SphereGeometry(0.5, 20, 14), mat(0xa22a3a, 0.4), 1.8, 4, -0.8);
  // Hinge barrels at the back.
  for (const hx of [-w / 4, w / 4]) {
    const hinge = mesh(root, new T.CylinderGeometry(0.45, 0.45, 1.6, 24), chrome, hx, 3.4, -d / 2 + 0.4);
    hinge.rotation.z = Math.PI / 2;
  }
  // Lid pivot: opens around the back hinge line.
  const lid = new T.Group();
  lid.position.set(0, 3.4, -d / 2 + 0.4);
  const shell = new T.Mesh(new T.BoxGeometry(w, 1.4, d), iron);
  shell.position.set(0, 0.7, d / 2 - 0.4);
  shell.castShadow = shell.receiveShadow = true;
  lid.add(shell);
  const dome = new T.Mesh(new T.SphereGeometry(w / 3, 40, 24), iron);
  dome.position.set(0, 1.4, d / 2 - 0.4);
  dome.scale.y = 0.5;
  dome.castShadow = true;
  lid.add(dome);
  for (let ix = 0; ix < 7; ix++)
    for (let iz = 0; iz < 5; iz++) {
      const pocket = new T.Mesh(new T.BoxGeometry(0.85, 0.35, 0.85), dark);
      pocket.position.set(-3.6 + ix * 1.2, 0.1, d / 2 - 0.4 - 2.4 + iz * 1.2);
      lid.add(pocket);
    }
  const grip = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 3.4, 20), mat(WOOD_DARK, 0.6));
  grip.rotation.z = Math.PI / 2;
  grip.position.set(0, 0.9, d - 0.4);
  grip.castShadow = true;
  lid.add(grip);
  for (const side of [-1, 1]) {
    const arm = new T.Mesh(new T.BoxGeometry(0.3, 0.3, 1.6), chrome);
    arm.position.set(side * 1.5, 0.7, d - 1);
    lid.add(arm);
    const knob = new T.Mesh(new T.SphereGeometry(0.42, 20, 14), mat(WOOD_DARK, 0.6));
    knob.position.set(side * 1.5, 0.9, d - 0.2);
    lid.add(knob);
  }
  const lampM = new T.Mesh(new T.SphereGeometry(0.4, 24, 16),
    mat(0x2ae85a, 0.3, { emissive: 0x2ae85a, emissiveIntensity: 1.4 }));
  lampM.position.set(w / 2 - 1, 1.6, d / 2);
  lid.add(lampM);
  root.add(lid);
  // Heat dial and cord on the body front.
  mesh(root, new T.CylinderGeometry(0.8, 0.8, 0.4, 32), mat(CREAM, 0.4), -w / 2 + 1.4, 1.8, d / 2 + 0.2).rotation.x = Math.PI / 2;
  mesh(root, new T.TorusGeometry(0.8, 0.14, 12, 32), chrome, -w / 2 + 1.4, 1.8, d / 2 + 0.2);
  const dial = mesh(root, new T.BoxGeometry(0.12, 0.6, 0.1), mat(0xd82a2a, 0.4), -w / 2 + 1.4, 1.95, d / 2 + 0.42);
  dial.rotation.z = 0.7;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    mesh(root, new T.SphereGeometry(0.14, 12, 8), dark,
      w / 2 - 1.4 + Math.cos(a) * 1.1, 1.8, d / 2 + 0.25 + Math.sin(a) * 0.01);
  }
  void h;
  return [lid];
}

/**
 * Meatball: a giant herbed meatball on a trattoria platter with sauce
 * drizzle, parmesan snow, basil leaves and a serving fork. The ball
 * bounces as pivot 0.
 */
function buildMeatball(root: T.Group): T.Group[] {
  const { w } = KT_MEATBALL;
  const ceramic = mat(CERAMIC, 0.35, { metalness: 0.05 });
  const gold = mat(0xc9a24a, 0.35, { metalness: 0.8 });
  mesh(root, new T.CylinderGeometry(w * 0.85, w * 0.7, 0.6, 56), ceramic, 0, 0.3, 0);
  mesh(root, new T.TorusGeometry(w * 0.85, 0.22, 14, 56), gold, 0, 0.6, 0).rotation.x = Math.PI / 2;
  const sauce = mat(0xa22a1a, 0.3, { emissive: 0x4a0e08, emissiveIntensity: 0.4 });
  mesh(root, new T.CylinderGeometry(w * 0.7, w * 0.7, 0.25, 48), sauce, 0, 0.7, 0);
  // The bouncing ball with herbs and cheese.
  const ball = new T.Group();
  const r = rand(913);
  const meat = mat(MEAT, 0.55);
  const globe = new T.Mesh(new T.SphereGeometry(2.6, 56, 40), meat);
  globe.position.y = 3.4;
  globe.castShadow = globe.receiveShadow = true;
  ball.add(globe);
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2, b = r() * Math.PI;
    const herb = new T.Mesh(new T.BoxGeometry(0.3, 0.08, 0.5), mat(HERB, 0.6));
    herb.position.set(
      Math.cos(a) * Math.sin(b) * 2.62, 3.4 + Math.cos(b) * 2.62, Math.sin(a) * Math.sin(b) * 2.62);
    herb.rotation.set(r() * 3, r() * 3, r() * 3);
    ball.add(herb);
  }
  for (let i = 0; i < 20; i++) {
    const a = r() * Math.PI * 2, b = r() * Math.PI * 0.5;
    const flake = new T.Mesh(new T.BoxGeometry(0.22, 0.06, 0.22), mat(CREAM, 0.5));
    flake.position.set(
      Math.cos(a) * Math.sin(b) * 2.66, 3.4 + Math.cos(b) * 2.66, Math.sin(a) * Math.sin(b) * 2.66);
    ball.add(flake);
  }
  // Sauce drizzle arcs over the crown.
  for (let i = 0; i < 4; i++) {
    const arc = new T.Mesh(new T.TorusGeometry(1.6 - i * 0.2, 0.14, 10, 40, Math.PI * 1.2), sauce);
    arc.position.y = 4.6 + i * 0.35;
    arc.rotation.set(Math.PI / 2.4, 0, i * 0.8);
    ball.add(arc);
  }
  // Basil crown.
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leaf = new T.Mesh(new T.SphereGeometry(0.5, 20, 14), mat(0x2a6a1a, 0.5));
    leaf.scale.set(1, 0.3, 0.6);
    leaf.position.set(Math.cos(a) * 0.8, 6.2, Math.sin(a) * 0.8);
    leaf.rotation.y = -a;
    ball.add(leaf);
  }
  root.add(ball);
  // Serving fork stabbed into the platter beside the ball.
  const steel = mat(STEEL, 0.3, { metalness: 0.85 });
  mesh(root, new T.CylinderGeometry(0.16, 0.2, 5.5, 20), steel, w * 0.62, 3.2, 1.2).rotation.z = -0.35;
  for (let i = 0; i < 4; i++)
    mesh(root, new T.BoxGeometry(0.16, 1.4, 0.16), steel, w * 0.62 - 1.15 + i * 0.34, 6.2, 1.2).rotation.z = -0.35;
  mesh(root, new T.BoxGeometry(1.5, 0.3, 0.3), steel, w * 0.62 - 0.64, 5.5, 1.2).rotation.z = -0.35;
  // Scattered crumbs and a basil side salad.
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    mesh(root, new T.SphereGeometry(0.2, 14, 10), mat(MEAT_DARK, 0.6),
      Math.cos(a) * w * 0.72, 0.8, Math.sin(a) * w * 0.72);
  }
  return [ball];
}

/**
 * Cereal box: a towering breakfast box with a mascot sun, bowl of hoops,
 * spoon, scattered cereal rings and a nutrition panel. The mascot sun
 * spins slowly as pivot 0.
 */
function buildCereal(root: T.Group): T.Group[] {
  const { w, h, d } = KT_CEREAL;
  const boxMat = mat(ENAMEL_BLUE, 0.45, { metalness: 0.05 });
  const red = mat(ENAMEL_RED, 0.45, { metalness: 0.05 });
  mesh(root, new T.BoxGeometry(w, h, d), boxMat, 0, h / 2, 0);
  mesh(root, new T.BoxGeometry(w + 0.3, 1.2, d + 0.3), red, 0, h - 0.6, 0);
  mesh(root, new T.BoxGeometry(w + 0.3, 1.2, d + 0.3), red, 0, 0.6, 0);
  // Front bowl of cereal hoops.
  const bowlZ = d / 2 + 0.3;
  mesh(root, new T.SphereGeometry(1.9, 40, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    mat(CERAMIC, 0.35), 0, 5.4, bowlZ);
  mesh(root, new T.TorusGeometry(1.9, 0.18, 12, 40), mat(CERAMIC, 0.35), 0, 5.4, bowlZ);
  mesh(root, new T.CylinderGeometry(1.7, 1.7, 0.3, 40), mat(CREAM, 0.4), 0, 5.35, bowlZ);
  const hoop = mat(TOAST, 0.55);
  const r = rand(4242);
  for (let i = 0; i < 22; i++) {
    const a = r() * Math.PI * 2, rr = r() * 1.3;
    const ring = mesh(root, new T.TorusGeometry(0.22, 0.09, 10, 24), hoop,
      Math.cos(a) * rr, 5.5 + r() * 0.3, bowlZ + Math.sin(a) * rr * 0.4);
    ring.rotation.set(r() * 3, r() * 3, r() * 3);
  }
  // Spoon leaning out of the bowl.
  const steel = mat(STEEL, 0.3, { metalness: 0.85 });
  const spoonTilt = mesh(root, new T.CylinderGeometry(0.09, 0.11, 3.4, 16), steel, 1.6, 6.6, bowlZ + 0.2);
  spoonTilt.rotation.z = -0.5;
  const scoop = mesh(root, new T.SphereGeometry(0.42, 24, 16), steel, 2.4, 8, bowlZ + 0.2);
  scoop.scale.set(1, 1.3, 0.45);
  // Mascot sun pivot with rays.
  const sun = new T.Group();
  sun.position.set(0, h - 2.6, d / 2 + 0.25);
  const face = new T.Mesh(new T.SphereGeometry(1.1, 36, 24), mat(GLOW, 0.4, { emissive: GLOW, emissiveIntensity: 0.4 }));
  face.castShadow = true;
  sun.add(face);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const ray = new T.Mesh(new T.ConeGeometry(0.22, 1, 12), mat(0xe87a1d, 0.4));
    ray.position.set(Math.cos(a) * 1.6, Math.sin(a) * 1.6, 0);
    ray.rotation.z = a - Math.PI / 2;
    sun.add(ray);
  }
  for (const side of [-1, 1]) {
    const eye = new T.Mesh(new T.SphereGeometry(0.16, 16, 12), mat(IRON, 0.4));
    eye.position.set(side * 0.4, 0.25, 0.95);
    sun.add(eye);
  }
  const smile = new T.Mesh(new T.TorusGeometry(0.5, 0.09, 8, 24, Math.PI), mat(IRON, 0.4));
  smile.position.set(0, -0.1, 0.95);
  smile.rotation.z = Math.PI;
  sun.add(smile);
  root.add(sun);
  // Scattered hoops at the base and a nutrition panel.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    mesh(root, new T.TorusGeometry(0.3, 0.12, 10, 24), hoop,
      Math.cos(a) * (w / 2 + 1.2), 0.25, Math.sin(a) * (d / 2 + 1.6)).rotation.x = Math.PI / 2;
  }
  mesh(root, new T.BoxGeometry(0.15, 5, 2.6), mat(CREAM, 0.5), w / 2 + 0.08, h / 2, 0);
  for (let i = 0; i < 8; i++)
    mesh(root, new T.BoxGeometry(0.06, 0.18, 2.2 - (i % 3) * 0.4), mat(IRON, 0.5),
      w / 2 + 0.16, h / 2 + 1.8 - i * 0.5, 0);
  return [sun];
}

/**
 * Soup spoon: a giant serving spoon planted bowl-up, with a tomato soup
 * pool, swirl, crouton fleet, cream drizzle and a hanging ladle hook.
 * The soup swirl spins as pivot 0.
 */
function buildSpoon(root: T.Group): T.Group[] {
  const { w, h, d } = KT_SPOON;
  const steel = mat(STEEL, 0.25, { metalness: 0.9 });
  const dark = mat(STEEL_DARK, 0.5, { metalness: 0.7 });
  // Handle planted in a crouton mound.
  mesh(root, new T.SphereGeometry(w * 0.9, 36, 24), mat(TOAST, 0.6), 0, 0.6, 0);
  const handle = mesh(root, new T.CylinderGeometry(0.35, 0.5, h - 3, 28), steel, 0, (h - 3) / 2 + 0.6, 0);
  void handle;
  mesh(root, new T.TorusGeometry(0.5, 0.12, 10, 28), dark, 0, 1.6, 0).rotation.x = Math.PI / 2;
  mesh(root, new T.TorusGeometry(0.45, 0.12, 10, 28), dark, 0, 3.2, 0).rotation.x = Math.PI / 2;
  // Bowl of the spoon with tomato soup.
  const bowlY = h - 1.6;
  const bowl = mesh(root, new T.SphereGeometry(2.6, 48, 28, 0, Math.PI * 2, Math.PI / 2.4, Math.PI / 2.2),
    steel, 0, bowlY + 0.8, 0);
  void bowl;
  mesh(root, new T.TorusGeometry(2.5, 0.2, 12, 48), dark, 0, bowlY + 0.8, 0).rotation.x = Math.PI / 2;
  const soupMat = mat(0xc23a1a, 0.3, { emissive: 0x5a1008, emissiveIntensity: 0.4 });
  mesh(root, new T.CylinderGeometry(2.2, 2.2, 0.4, 48), soupMat, 0, bowlY + 0.5, 0);
  // Spinning swirl pivot: cream spiral and croutons.
  const swirl = new T.Group();
  swirl.position.set(0, bowlY + 0.75, 0);
  const cream = mat(CREAM, 0.4);
  for (let i = 0; i < 5; i++) {
    const arc = new T.Mesh(new T.TorusGeometry(1.8 - i * 0.32, 0.09, 8, 40, Math.PI * 1.5), cream);
    arc.rotation.x = Math.PI / 2;
    arc.rotation.z = i * 0.5;
    swirl.add(arc);
  }
  const r = rand(31337);
  for (let i = 0; i < 14; i++) {
    const a = r() * Math.PI * 2, rr = 0.4 + r() * 1.6;
    const cube = new T.Mesh(new T.BoxGeometry(0.34, 0.3, 0.34), mat(CRUST, 0.6));
    cube.position.set(Math.cos(a) * rr, 0.1, Math.sin(a) * rr);
    cube.rotation.set(r() * 3, r() * 3, 0);
    swirl.add(cube);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const drop = new T.Mesh(new T.SphereGeometry(0.14, 16, 12), cream);
    drop.position.set(Math.cos(a) * 1.9, 0.12, Math.sin(a) * 1.9);
    swirl.add(drop);
  }
  root.add(swirl);
  // Hanging hook and steam wisps.
  mesh(root, new T.TorusGeometry(0.6, 0.12, 10, 24, Math.PI * 1.4), dark, 0, h + 0.4, 0).rotation.z = 0.6;
  const puff = mat(STEAM, 0.9, { transparent: true, opacity: 0.5, metalness: 0 });
  for (let i = 0; i < 6; i++)
    mesh(root, new T.SphereGeometry(0.5 - i * 0.04, 20, 14), puff,
      Math.sin(i * 1.2) * 0.8, bowlY + 1.6 + i * 0.7, Math.cos(i) * 0.6);
  void d;
  return [swirl];
}

/**
 * Rolling pin: a gate of two butcher-block counter posts with a giant
 * maple pin swinging between them. The pin pivot rolls aside while the
 * trap is open and sweeps the drive gap to strike.
 */
function buildRoller(root: T.Group): T.Group[] {
  const { w, h, d, x } = ROLLING_BED;
  const wood = mat(WOOD, 0.55);
  const dark = mat(WOOD_DARK, 0.6);
  const steel = mat(STEEL, 0.3, { metalness: 0.85 });
  for (const side of [-1, 1]) {
    mesh(root, new T.BoxGeometry(w, h, d), wood, side * x, h / 2, 0);
    mesh(root, new T.BoxGeometry(w + 0.8, 0.7, d + 0.8), dark, side * x, 0.35, 0);
    mesh(root, new T.SphereGeometry(0.6, 28, 18), mat(ENAMEL_RED, 0.4), side * x, h + 0.5, 0);
    mesh(root, new T.CylinderGeometry(0.2, 0.2, 1, 14), dark, side * x, h - 0.2, 0);
    // Flour dusting and checker bands on the road faces.
    for (let i = 0; i < 4; i++)
      mesh(root, new T.BoxGeometry(0.1, 0.5, 1.2),
        mat(i % 2 ? ENAMEL_RED : CREAM, 0.5), side * (x - w / 2 - 0.02), 2 + i * 1.4, 0);
    for (let i = 0; i < 6; i++)
      mesh(root, new T.SphereGeometry(0.1, 12, 8), mat(CREAM, 0.7),
        side * (x - w / 2 - 0.02), 1.2 + i * 1.8, d / 2 - 0.3);
    // Utensil hooks with hanging whisks on the outer faces.
    for (let i = 0; i < 2; i++) {
      mesh(root, new T.TorusGeometry(0.3, 0.07, 8, 20), steel,
        side * (x + w / 2 + 0.15), 4 + i * 2.4, 0).rotation.y = Math.PI / 2;
      mesh(root, new T.CylinderGeometry(0.08, 0.08, 1, 12), steel,
        side * (x + w / 2 + 0.35), 3.3 + i * 2.4, 0);
      mesh(root, new T.SphereGeometry(0.3, 20, 14), steel,
        side * (x + w / 2 + 0.35), 2.6 + i * 2.4, 0);
    }
  }
  // Crossbeam shelf with jars and plates.
  mesh(root, new T.BoxGeometry(x * 2 + w, 1, d + 1), dark, 0, h + 0.9, 0);
  const jarGlass = mat(0xbfe0ea, 0.1, { transparent: true, opacity: 0.5, metalness: 0.2 });
  for (let i = 0; i < 5; i++) {
    const jx = -x + 1 + i * ((x * 2 - 2) / 4);
    mesh(root, new T.CylinderGeometry(0.5, 0.55, 1.4, 24), jarGlass, jx, h + 2.1, 0);
    mesh(root, new T.CylinderGeometry(0.55, 0.55, 0.25, 24), mat(ENAMEL_RED, 0.4), jx, h + 2.9, 0);
    mesh(root, new T.CylinderGeometry(0.42, 0.45, 0.7, 20),
      mat([0xd89a4a, 0xe8e0d0, 0x8a5a2a, 0x3f8a2a, 0xc23a2a][i], 0.6), jx, h + 1.75, 0);
  }
  mesh(root, new T.BoxGeometry(x * 2 + w, 0.4, d * 0.6), dark, 0, h + 3.2, 0);
  // The sweeping pin: pivot hangs from the beam, handles and maple roller.
  const swing = new T.Group();
  swing.position.set(0, h + 0.4, 0);
  const drop = h - 3.4;
  for (const side of [-1, 1]) {
    const strap = new T.Mesh(new T.BoxGeometry(0.4, drop, 0.4), steel);
    strap.position.set(side * 5.4, -drop / 2, 0);
    strap.castShadow = true;
    swing.add(strap);
  }
  const roller = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, 11.6, 48), wood);
  roller.rotation.z = Math.PI / 2;
  roller.position.y = -drop;
  roller.castShadow = roller.receiveShadow = true;
  swing.add(roller);
  for (const side of [-1, 1]) {
    const handle = new T.Mesh(new T.CylinderGeometry(0.45, 0.5, 1.8, 24), dark);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(side * 6.7, -drop, 0);
    handle.castShadow = true;
    swing.add(handle);
    const knob = new T.Mesh(new T.SphereGeometry(0.62, 28, 18), dark);
    knob.position.set(side * 7.7, -drop, 0);
    knob.castShadow = true;
    swing.add(knob);
    const collar = new T.Mesh(new T.TorusGeometry(0.55, 0.12, 10, 24), steel);
    collar.position.set(side * 5.8, -drop, 0);
    collar.rotation.y = Math.PI / 2;
    swing.add(collar);
  }
  // Flour bands and dough blobs stuck to the roller.
  for (let i = 0; i < 6; i++) {
    const band = new T.Mesh(new T.TorusGeometry(1.52, 0.09, 8, 40), mat(CREAM, 0.7));
    band.position.y = -drop;
    band.position.x = -4.5 + i * 1.8;
    band.rotation.y = Math.PI / 2;
    swing.add(band);
  }
  for (let i = 0; i < 5; i++) {
    const blob = new T.Mesh(new T.SphereGeometry(0.4, 20, 14), mat(0xe8d0a0, 0.6));
    blob.position.set(-3.5 + i * 1.7, -drop + 1.3, 0.6);
    blob.scale.y = 0.6;
    swing.add(blob);
  }
  root.add(swing);
  return [swing];
}

/**
 * Mixer blade: a stand mixer tower with a two-beater rotor facing local
 * +Z. Beater 0 points straight down at rest; the dungeon view spins
 * the rotor pivot (rotation.z) to match the physics blade angle.
 */
function buildMixer(root: T.Group): T.Group[] {
  const chrome = mat(ENAMEL_RED, 0.35, { metalness: 0.3 });
  const steel = mat(STEEL, 0.3, { metalness: 0.85 });
  const dark = mat(STEEL_DARK, 0.5, { metalness: 0.7 });
  const { towerW, towerH } = MIXER;
  mesh(root, new T.BoxGeometry(towerW + 2.4, 1, towerW + 2.4), dark, 0, 0.5, 0);
  // Mixer column with speed slots.
  mesh(root, new T.BoxGeometry(towerW, towerH, towerW), chrome, 0, towerH / 2, -1.2);
  for (let i = 0; i < 6; i++)
    mesh(root, new T.BoxGeometry(towerW + 0.1, 0.24, 0.5), dark, 0, 2 + i * 1.6, -1.2);
  mesh(root, new T.SphereGeometry(0.5, 24, 16),
    mat(GLOW, 0.3, { emissive: GLOW, emissiveIntensity: 1.2 }), 0, towerH - 1, 0.35);
  // Mixer head jutting over the road with a tilt hinge.
  mesh(root, new T.BoxGeometry(3, 2.6, 4.6), chrome, 0, MIXER.hubY + 1.4, 0.6);
  const hinge = mesh(root, new T.CylinderGeometry(0.5, 0.5, 3.4, 24), dark, 0, MIXER.hubY + 1.2, -1.4);
  hinge.rotation.z = Math.PI / 2;
  mesh(root, new T.CylinderGeometry(0.9, 1.1, 1.2, 32), steel, 0, MIXER.hubY + 0.2, 1.5);
  // Batter bowl parked under the beaters (off to the side, clear of the gap).
  mesh(root, new T.SphereGeometry(1.7, 40, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    steel, towerW + 1.6, 2.2, 2.2);
  mesh(root, new T.CylinderGeometry(1.5, 1.5, 0.3, 36), mat(0xe8d0a0, 0.5), towerW + 1.6, 2.15, 2.2);
  // The rotor: twin wire beaters, beater 0 reaching near the ground.
  const rotor = new T.Group();
  rotor.position.set(0, MIXER.hubY, 1.5);
  const wire = mat(STEEL, 0.25, { metalness: 0.9 });
  for (let k = 0; k < MIXER.blades; k++) {
    const beater = new T.Group();
    beater.rotation.z = (k * Math.PI * 2) / MIXER.blades;
    const len = k === 0 ? MIXER.reach - 1 : MIXER.reach - 4.5;
    const shaft = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, len, 16), wire);
    shaft.position.y = -len / 2 - 0.6;
    shaft.castShadow = true;
    beater.add(shaft);
    // Wire cage loops around the shaft.
    for (let loop = 0; loop < 4; loop++) {
      const cage = new T.Mesh(new T.TorusGeometry(0.75, 0.07, 8, 32), wire);
      cage.position.y = -len + 1 + loop * 0.9;
      cage.rotation.y = (loop / 4) * Math.PI;
      cage.scale.set(1, 2.2, 1);
      beater.add(cage);
    }
    const tipM = new T.Mesh(new T.SphereGeometry(0.4, 24, 16), wire);
    tipM.position.y = -len - 0.9;
    tipM.castShadow = true;
    beater.add(tipM);
    const blob = new T.Mesh(new T.SphereGeometry(0.55, 20, 14), mat(0xe8d0a0, 0.6));
    blob.position.y = -len - 0.5;
    blob.scale.set(1, 1.4, 1);
    beater.add(blob);
    const collar = new T.Mesh(new T.TorusGeometry(0.5, 0.12, 10, 24), dark);
    collar.position.y = -0.6;
    beater.add(collar);
    rotor.add(beater);
  }
  const hub = new T.Mesh(new T.SphereGeometry(0.9, 32, 20), chrome);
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
 * Toaster launcher: a chrome pop-up toaster that launches toast slices
 * onto a fixed target ring. Returns [toast, flash]: the toast flies
 * while airborne, the flash blooms at the target on landing.
 */
function buildToaster(root: T.Group): T.Group[] {
  const { w, h, d } = TOASTER_BASE;
  const chrome = mat(STEEL, 0.25, { metalness: 0.9 });
  const dark = mat(STEEL_DARK, 0.5, { metalness: 0.7 });
  const red = mat(ENAMEL_RED, 0.4, { metalness: 0.2 });
  mesh(root, new T.BoxGeometry(w + 1.6, 0.6, d + 1.6), dark, 0, 0.3, 0);
  mesh(root, new T.BoxGeometry(w + 2.4, h + 0.6, d + 1.2), chrome, 0, 0.6 + (h + 0.6) / 2, 0);
  mesh(root, new T.BoxGeometry(w + 2.6, 0.5, d + 1.4), red, 0, 0.85, 0);
  // Slots with heating glow and a half-popped slice at rest.
  for (const sx of [-0.9, 0.9]) {
    mesh(root, new T.BoxGeometry(0.9, 0.2, d - 0.2),
      mat(0x1a1a1e, 0.8), sx, 0.6 + h + 0.6, 0);
    mesh(root, new T.BoxGeometry(1.1, 0.12, d), dark, sx, 0.6 + h + 0.55, 0);
  }
  const coil = mat(0xe8641d, 0.4, { emissive: 0xe8641d, emissiveIntensity: 1.6 });
  for (let i = 0; i < 6; i++)
    mesh(root, new T.BoxGeometry(0.12, 1.6, d - 0.4), coil, -w / 2 - 0.9 + i * 0.75, 0.6 + h / 2 + 0.3, 0);
  // Lever, dial and crumb tray.
  mesh(root, new T.BoxGeometry(0.3, 0.3, 1.4), dark, w / 2 + 1.35, 1.6, 0);
  mesh(root, new T.SphereGeometry(0.42, 24, 16), red, w / 2 + 1.6, 1.6, 0);
  mesh(root, new T.CylinderGeometry(0.5, 0.5, 0.25, 28), mat(CREAM, 0.4),
    0, 1.5, d / 2 + 0.7).rotation.x = Math.PI / 2;
  mesh(root, new T.TorusGeometry(0.5, 0.09, 10, 28), dark, 0, 1.5, d / 2 + 0.7);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    mesh(root, new T.SphereGeometry(0.09, 12, 8), dark,
      Math.cos(a) * 0.8, 1.5 + Math.sin(a) * 0.8, d / 2 + 0.82);
  }
  mesh(root, new T.SphereGeometry(0.28, 24, 16),
    mat(0xd82a2a, 0.3, { emissive: 0xd82a2a, emissiveIntensity: 1.2 }),
    -w / 2 - 0.6, 0.6 + h + 0.4, d / 2 - 0.2);
  // Power cord curling away.
  for (let i = 0; i < 8; i++) {
    const a = i * 0.8;
    mesh(root, new T.SphereGeometry(0.12, 12, 8), dark,
      -w / 2 - 1.2 - i * 0.5, 0.5, Math.sin(a) * 0.8 - 1);
  }
  // Target ring where toasts land.
  const range = TOASTER_LAUNCHER.range;
  mesh(root, new T.TorusGeometry(TOASTER_LAUNCHER.radius, 0.3, 12, 56),
    mat(0xd82a2a, 0.5, { emissive: 0x7a1010, emissiveIntensity: 0.8 }), 0, 0.35, range).rotation.x = Math.PI / 2;
  mesh(root, new T.CylinderGeometry(TOASTER_LAUNCHER.radius - 0.3, TOASTER_LAUNCHER.radius - 0.3, 0.1, 48),
    mat(0xd82a2a, 0.6, { transparent: true, opacity: 0.25 }), 0, 0.15, range);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    mesh(root, new T.SphereGeometry(0.22, 16, 12),
      mat(TOAST, 0.3, { emissive: CHEESE, emissiveIntensity: 1.2 }),
      Math.cos(a) * TOASTER_LAUNCHER.radius, 0.5, range + Math.sin(a) * TOASTER_LAUNCHER.radius);
  }
  // Flying toast: a browned slice with butter, hidden until airborne.
  const toast = new T.Group();
  const slice = new T.Mesh(new T.BoxGeometry(1.6, 2, 0.5), mat(TOAST, 0.6));
  slice.castShadow = true;
  toast.add(slice);
  const top = new T.Mesh(new T.CylinderGeometry(0.8, 0.8, 0.5, 32, 1, false, 0, Math.PI), mat(TOAST, 0.6));
  top.rotation.x = Math.PI / 2;
  top.rotation.z = Math.PI / 2;
  top.position.y = 1;
  toast.add(top);
  const butter = new T.Mesh(new T.BoxGeometry(0.7, 0.7, 0.12), mat(GLOW, 0.4));
  butter.position.z = 0.28;
  butter.rotation.z = 0.4;
  toast.add(butter);
  for (const [bx, by] of [[-0.4, -0.4], [0.45, 0.2], [-0.1, 0.6]] as const) {
    const spot = new T.Mesh(new T.SphereGeometry(0.18, 16, 12), mat(CRUST, 0.6));
    spot.position.set(bx, by, 0.26);
    spot.scale.z = 0.4;
    toast.add(spot);
  }
  toast.visible = false;
  root.add(toast);
  // Landing flash: blooms at the target on impact.
  const flash = new T.Group();
  flash.position.set(0, 1.5, range);
  const bloom = new T.Mesh(new T.SphereGeometry(TOASTER_LAUNCHER.radius * 0.8, 36, 24),
    mat(0xffb03a, 0.3, { emissive: 0xe87a1d, emissiveIntensity: 1.6, transparent: true, opacity: 0.85 }));
  bloom.castShadow = false;
  flash.add(bloom);
  const ring = new T.Mesh(new T.TorusGeometry(TOASTER_LAUNCHER.radius * 0.6, 0.4, 12, 48),
    mat(CHEESE, 0.3, { emissive: CHEESE, emissiveIntensity: 1.4, transparent: true, opacity: 0.8 }));
  ring.rotation.x = Math.PI / 2;
  flash.add(ring);
  flash.visible = false;
  root.add(flash);
  return [toast, flash];
}

export function buildKitchenDecor(root: T.Group, kind: KitchenKind): T.Group[] {
  if (kind === "boiling-pot") return buildPot(root);
  if (kind === "waffle-iron") return buildIron(root);
  if (kind === "meatball") return buildMeatball(root);
  if (kind === "cereal-box") return buildCereal(root);
  return buildSpoon(root);
}

/** Kitchen decor idles: steam swirls, irons breathe, meatballs bounce. */
export function poseKitchenDecor(kind: KitchenKind, pivots: T.Group[], time: number) {
  if (kind === "boiling-pot") {
    if (pivots[0]) pivots[0].rotation.y = time * 1.1;
  } else if (kind === "waffle-iron") {
    if (pivots[0]) pivots[0].rotation.x = -0.15 - (Math.sin(time * 1.4) * 0.5 + 0.5) * 0.9;
  } else if (kind === "meatball") {
    if (pivots[0]) pivots[0].position.y = Math.abs(Math.sin(time * 2.4)) * 1.6;
  } else if (kind === "cereal-box") {
    if (pivots[0]) pivots[0].rotation.z = time * 0.4;
  } else if (kind === "soup-spoon") {
    if (pivots[0]) pivots[0].rotation.y = -time * 0.9;
  }
}

export function buildKitchenHazard(root: T.Group, kind: KitchenHazardKind): T.Group[] {
  if (kind === "rolling-pin") return buildRoller(root);
  if (kind === "mixer-blade") return buildMixer(root);
  return buildToaster(root);
}
