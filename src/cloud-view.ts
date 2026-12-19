import * as T from "three";
import type { CloudHazardKind, CloudKind } from "./custom-level";
import {
  CLOUD_FLAG,
  CLOUD_KEEL,
  CLOUD_LANTERN,
  CLOUD_PUFF,
  CLOUD_RAINBOW,
  CLOUD_ROCK,
} from "./dungeon-hazards";

const mat = (color: number, roughness = 0.7, extra: T.MeshStandardMaterialParameters = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness: 0.02, ...extra });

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

const RAINBOW = [0xff3b5c, 0xff8a1e, 0xf2c200, 0x2fd35f, 0x2b7de2, 0x9a5fe0];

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

/** Billowing cloud bank: layered high-segment puffs on a glowing base. */
function buildCloudPuff(root: T.Group): T.Group[] {
  const { w, h } = CLOUD_PUFF;
  const r = rand(1001);
  const puff = mat(0xf4f8ff, 0.95);
  const shade = mat(0xd8e4f5, 0.95);
  mesh(root, new T.CylinderGeometry(w * 0.45, w * 0.55, 1.2, 48), shade, 0, 0.6, 0);
  for (let i = 0; i < 14; i++) {
    const a = r() * Math.PI * 2;
    const rr = r() * w * 0.32;
    const s = 1.1 + r() * 1.4;
    mesh(root, new T.SphereGeometry(s, 40, 28), i % 3 ? puff : shade,
      Math.cos(a) * rr, 1 + r() * (h - 2), Math.sin(a) * rr);
  }
  mesh(root, new T.SphereGeometry(1.6, 48, 32), puff, 0, h - 0.8, 0);
  return [];
}

/** Rainbow gate: seven glowing arcs between cloud pylons. */
function buildRainbowArch(root: T.Group): T.Group[] {
  const { postH, postX } = CLOUD_RAINBOW;
  for (const side of [-1, 1]) {
    mesh(root, new T.CylinderGeometry(1.4, 1.8, 2, 40), mat(0xf4f8ff, 0.95), side * postX, 1, 0);
    const r = rand(side * 77 + 1010);
    for (let i = 0; i < 5; i++)
      mesh(root, new T.SphereGeometry(0.9 + r() * 0.7, 32, 22), mat(0xf4f8ff, 0.95),
        side * postX + (r() - 0.5) * 2.5, 2.2 + r() * (postH - 2.5), (r() - 0.5) * 2.5);
  }
  for (let i = 0; i < 7; i++) {
    const color = RAINBOW[i % RAINBOW.length];
    const band = mesh(root, new T.TorusGeometry(postX - 0.5 - i * 0.55, 0.28, 14, 96),
      mat(color, 0.35, { emissive: color, emissiveIntensity: 0.55 }), 0, postH - 1.6, 0, );
    band.rotation.z = 0;
    // Lower half sinks into the pylons: full torus reads as an arch.
    band.position.y = postH - 1.6;
  }
  const star = mesh(root, new T.IcosahedronGeometry(0.8, 1),
    mat(0xfff2b0, 0.25, { emissive: 0xa88a00, emissiveIntensity: 1.2 }), 0, postH + postX - 1.2, 0);
  star.rotation.z = 0.4;
  return [];
}

/** Floating boulder: mossy rock with a grass cap and dangling roots. */
function buildFloatingRock(root: T.Group): T.Group[] {
  const { w, h } = CLOUD_ROCK;
  const r = rand(1021);
  const geo = new T.SphereGeometry(1, 56, 40);
  const pos = geo.attributes.position as T.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const n = 0.8 + r() * 0.4;
    pos.setXYZ(i, pos.getX(i) * w * 0.5 * n, pos.getY(i) * h * 0.5 * n, pos.getZ(i) * w * 0.5 * n);
  }
  geo.computeVertexNormals();
  mesh(root, geo, mat(0x7a7f8a, 0.9), 0, h * 0.45, 0);
  mesh(root, new T.CylinderGeometry(w * 0.42, w * 0.48, 0.8, 48), mat(0x55a03c, 0.9), 0, h * 0.82, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    mesh(root, new T.ConeGeometry(0.16, 2.5 + r() * 2, 12), mat(0x3a6b2a, 0.9),
      Math.cos(a) * w * 0.3, h * 0.1 - 1, Math.sin(a) * w * 0.3);
  }
  for (let i = 0; i < 6; i++)
    mesh(root, new T.IcosahedronGeometry(0.4 + r() * 0.35, 1), mat(0x55a03c, 0.9),
      (r() - 0.5) * w * 0.6, h * 0.95 + r() * 0.5, (r() - 0.5) * w * 0.6);
  return [];
}

/** Island keel: the tapered rock root anchoring a floating island. */
function buildKeel(root: T.Group): T.Group[] {
  const { w, h } = CLOUD_KEEL;
  const r = rand(1031);
  const bands = 5;
  for (let i = 0; i < bands; i++) {
    const t0 = i / bands, t1 = (i + 1) / bands;
    mesh(root, new T.CylinderGeometry((w / 2) * (1 - t1 * 0.85), (w / 2) * (1 - t0 * 0.85), (h / bands) * 1.05, 56),
      mat(i % 2 ? 0x6a6f75 : 0x7a7f8a, 0.9), 0, -t0 * h - (h / bands) / 2 + 1, 0);
  }
  mesh(root, new T.ConeGeometry(0.5, 2, 32), mat(0x6a6f75, 0.9), 0, -h - 0.5, 0).rotation.x = Math.PI;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    mesh(root, new T.ConeGeometry(0.2 + r() * 0.2, 2 + r() * 2.5, 14), mat(0x7a7f8a, 0.9),
      Math.cos(a) * w * 0.3, -h * 0.3 - r() * h * 0.4, Math.sin(a) * w * 0.3);
  }
  for (let i = 0; i < 6; i++)
    mesh(root, new T.SphereGeometry(0.7 + r() * 0.5, 28, 20), mat(0xf4f8ff, 0.95),
      (r() - 0.5) * w, -h * 0.15 - r() * 2, (r() - 0.5) * w);
  return [];
}

/** Sky lantern: slender pole with a glowing paper lantern. */
function buildLantern(root: T.Group): T.Group[] {
  const { h } = CLOUD_LANTERN;
  mesh(root, new T.CylinderGeometry(0.5, 0.65, 0.6, 32), mat(0xe8ecf5, 0.8), 0, 0.3, 0);
  mesh(root, new T.CylinderGeometry(0.16, 0.22, h - 1.5, 28), mat(0x8a8fa0, 0.5, { metalness: 0.6 }), 0, (h - 1.5) / 2 + 0.6, 0);
  for (const y of [1.8, 3.4, 5.0]) {
    const collar = mesh(root, new T.TorusGeometry(0.24, 0.06, 8, 32), mat(0xd8a833, 0.35, { metalness: 0.8 }), 0, y, 0);
    collar.rotation.x = Math.PI / 2;
  }
  const glowMat = mat(0xffe9a8, 0.3, { emissive: 0xa8822a, emissiveIntensity: 1.6 });
  mesh(root, new T.SphereGeometry(0.85, 40, 28), glowMat, 0, h - 0.6, 0);
  mesh(root, new T.CylinderGeometry(0.3, 0.3, 0.25, 24), mat(0x8a8fa0, 0.5, { metalness: 0.6 }), 0, h + 0.35, 0);
  mesh(root, new T.ConeGeometry(0.65, 0.5, 32), mat(0xd8a833, 0.4, { metalness: 0.7 }), 0, h + 0.7, 0);
  const halo = mesh(root, new T.TorusGeometry(1.15, 0.07, 10, 56), glowMat, 0, h - 0.6, 0);
  halo.rotation.x = Math.PI / 2;
  return [];
}

/** Zephyr flag: tall mast with three rippling segmented pennants. */
function buildFlag(root: T.Group): T.Group[] {
  const { h } = CLOUD_FLAG;
  mesh(root, new T.CylinderGeometry(0.45, 0.6, 0.8, 40), mat(0xe8ecf5, 0.8), 0, 0.4, 0);
  const baseRing = mesh(root, new T.TorusGeometry(0.58, 0.07, 10, 48), mat(0xd8a833, 0.35, { metalness: 0.8 }), 0, 0.75, 0);
  baseRing.rotation.x = Math.PI / 2;
  mesh(root, new T.CylinderGeometry(0.14, 0.2, h - 1, 36), mat(0xf4f8ff, 0.7), 0, (h - 1) / 2 + 0.8, 0);
  for (const y of [2.5, 5, 7.5]) {
    const collar = mesh(root, new T.TorusGeometry(0.2, 0.05, 8, 36), mat(0xd8a833, 0.35, { metalness: 0.8 }), 0, y, 0);
    collar.rotation.x = Math.PI / 2;
  }
  mesh(root, new T.SphereGeometry(0.35, 36, 24), mat(0xd8a833, 0.3, { metalness: 0.8 }), 0, h + 0.1, 0);
  for (let i = 0; i < 3; i++) {
    const y = h - 0.7 - i * 0.85;
    const color = RAINBOW[(i * 2 + 1) % RAINBOW.length];
    const cloth = mat(color, 0.5, { emissive: color, emissiveIntensity: 0.3 });
    for (let s = 0; s < 5; s++) {
      const wave = Math.sin(s * 1.1 + i) * 0.16;
      mesh(root, new T.BoxGeometry(0.62, 0.55, 0.08), cloth, 0.55 + s * 0.6, y + wave, wave * 0.6);
      mesh(root, new T.SphereGeometry(0.11, 20, 14), mat(0xd8a833, 0.35, { metalness: 0.8 }),
        0.55 + s * 0.6, y - 0.36 + wave, wave * 0.6);
    }
    mesh(root, new T.CylinderGeometry(0.3, 0.3, 0.12, 28), mat(0xf4f8ff, 0.7), 0, y, 0).rotation.x = Math.PI / 2;
  }
  return [];
}

export function buildCloudDecor(root: T.Group, kind: CloudKind): T.Group[] {
  if (kind === "cloud-puff") return buildCloudPuff(root);
  if (kind === "rainbow-arch") return buildRainbowArch(root);
  if (kind === "floating-rock") return buildFloatingRock(root);
  if (kind === "island-keel") return buildKeel(root);
  if (kind === "sky-lantern") return buildLantern(root);
  return buildFlag(root);
}

/** Cloud decor drifts with the sky; hazard motion lives in the storm pose. */
export function poseCloudDecor(_kind: CloudKind, _pivots: T.Group[], _time: number) {
  // Static: puffs, arches, rocks, keels, lanterns and flags hold their pose.
}

/**
 * Storm cell: a brooding thunderhead with a hidden bolt. Returns the bolt
 * pivot; the dungeon view flashes it visible for a beat after each strike.
 */
export function buildStorm(root: T.Group): T.Group[] {
  const cloud = new T.Group();
  root.add(cloud);
  const r = rand(1041);
  for (let i = 0; i < 12; i++) {
    const a = r() * Math.PI * 2;
    const rr = r() * 3;
    mesh(cloud, new T.SphereGeometry(1.4 + r() * 1.3, 40, 28), mat(i % 3 ? 0x3a4256 : 0x2b3245, 0.95),
      Math.cos(a) * rr, 13 + r() * 3, Math.sin(a) * rr);
  }
  mesh(cloud, new T.CylinderGeometry(3.2, 3.8, 1.5, 48), mat(0x2b3245, 0.95), 0, 11.5, 0);
  cloud.scale.set(2.28,1.26,2.28);
  const shadow=mesh(root,new T.CircleGeometry(8,72),mat(0x0e1329,1,{transparent:true,opacity:0.6,depthWrite:false}),0,0.17,0);
  shadow.rotation.x=-Math.PI/2;
  // Scorch ring marking the strike zone.
  const ring = mesh(root, new T.TorusGeometry(8, 0.35, 12, 72), mat(0x14161a, 0.9), 0, 0.15, 0);
  ring.rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    mesh(root, new T.ConeGeometry(0.3, 0.8, 12), mat(0x1d2126, 0.9), Math.cos(a) * 8, 0.4, Math.sin(a) * 8);
  }
  // Jagged bolt, hidden until a strike lands.
  const bolt = new T.Group();
  const boltMat = mat(0xcfe8ff, 0.2, { emissive: 0x9ac8ff, emissiveIntensity: 3 });
  let bx = 0, bz = 0;
  for (let i = 0; i < 6; i++) {
    const ny = 11 - i * 1.9;
    const nx = i===5?0:bx + (r() - 0.5) * 2.4, nz = i===5?0:bz + (r() - 0.5) * 2.4;
    const segLen = Math.hypot(nx - bx, 1.9, nz - bz);
    const seg = new T.Mesh(new T.CylinderGeometry(0.22, 0.3, segLen, 12), boltMat);
    seg.castShadow = true;
    seg.position.set((bx + nx) / 2, ny + 0.95, (bz + nz) / 2);
    seg.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      new T.Vector3(nx - bx, -1.9, nz - bz).normalize(),
    );
    bolt.add(seg);
    bx = nx;
    bz = nz;
  }
  bolt.visible = false;
  cloud.add(bolt);
  return [bolt,cloud];
}

export function buildCloudHazard(root: T.Group, kind: CloudHazardKind): T.Group[] {
  if (kind === "storm-cloud") return buildStorm(root);
  return [];
}
