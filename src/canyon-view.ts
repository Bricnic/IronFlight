import * as T from "three";
import {
  BEAM_RADIUS,
  LIVE_GLOW_RADIUS,
  CONE_SCALE,
  DEFAULT_SPLASHES,
  STORM_PAIRS,
  slimeFrame,
  stormFrame,
  stormMote,
} from "./canyon-hazards";
import type { DungeonHazard } from "./dungeon-hazards";
import { VOLCANO_RIM } from "./gauntlet-timing";
import { volcanoCone } from "./gauntlet-view";

const up = new T.Vector3(0, 1, 0);

export function buildLaserStorm(root: T.Group, h: DungeonHazard) {
  const core = new T.MeshBasicMaterial({ color: 0xc9fbff });
  const halo = new T.MeshBasicMaterial({
    color: 0x063dff,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const orb = new T.IcosahedronGeometry(1, 2);
  const count = h.beamWidth ? 2 : STORM_PAIRS * 2;
  if (h.beamWidth) core.color.setHex(0x149dff);
  const motes = new T.InstancedMesh(orb, core, count);
  const auras = new T.InstancedMesh(orb, halo, count);
  for (const mesh of [motes, auras]) {
    mesh.userData.animate = true;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.boundingSphere = new T.Sphere(new T.Vector3(), h.beamWidth ? h.beamWidth / 2 + 4 : 84);
    root.add(mesh);
  }
  const shaft = new T.CylinderGeometry(1, 1, 1, 10);
  const ray = new T.Mesh(
    shaft,
    new T.MeshBasicMaterial({ color: 0x0053ff, transparent: true, depthWrite: false }),
  );
  const glow = new T.Mesh(shaft, halo.clone());
  const filament = new T.Mesh(shaft, core);
  for (const mesh of [ray, glow, filament]) {
    mesh.userData.animate = true;
    root.add(mesh);
  }
  const transform = new T.Matrix4();
  const animate = (time: number) => {
    const { live, pair, next, charge } = stormFrame(h, time);
    const selected = live ? pair : next;
    for (let i = 0; i < count; i++) {
      const p = stormMote(i, time, h.beamWidth);
      const pulse = i >> 1 === selected ? (live ? 1.4 : charge) : 0;
      const r = (h.beamWidth ? 0.67 : 0.27) + 0.1 * Math.sin(i + time * 3) + pulse * 0.58;
      motes.setMatrixAt(i, transform.makeScale(r, r, r).setPosition(p));
      auras.setMatrixAt(i, transform.makeScale(2 * r, 2 * r, 2 * r).setPosition(p));
    }
    motes.instanceMatrix.needsUpdate = auras.instanceMatrix.needsUpdate = true;
    ray.visible = glow.visible = live || charge > 0;
    filament.visible = live;
    if (!ray.visible) return;
    const a = stormMote(selected * 2, time, h.beamWidth),
      b = stormMote(selected * 2 + 1, time, h.beamWidth);
    const length = a.distanceTo(b);
    const rotation = new T.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize());
    for (const mesh of [ray, glow, filament]) {
      mesh.position.lerpVectors(a, b, 0.5);
      mesh.quaternion.copy(rotation);
    }
    const r = live ? BEAM_RADIUS : 0.013 + 0.035 * charge;
    ray.scale.set(r, length, r);
    const glowRadius = live ? LIVE_GLOW_RADIUS : 4 * r;
    glow.scale.set(glowRadius, length, glowRadius);
    glow.material.opacity = live ? 0.48 : charge * 0.32;
    filament.scale.set(r * 0.58, length, r * 0.58);
    // A bright core nested inside a translucent blue strike.
    ray.material.opacity = live ? 0.68 : 0.5 * charge;
  };
  animate(0);
  return animate;
}

export function buildSlimeVolcano(root: T.Group, h: DungeonHazard) {
  const mountain = new T.Group();
  mountain.scale.setScalar(CONE_SCALE);
  const pool = volcanoCone(mountain, true);
  root.add(mountain);
  const rim = VOLCANO_RIM * CONE_SCALE;
  const goo = new T.MeshStandardMaterial({
    color: 0x5ab600,
    emissive: 0x1b6500,
    roughness: 0.18,
    metalness: 0.09,
  });
  const sphere = new T.SphereGeometry(1, 20, 12);
  // The dripping lips follow the mountain profile, with loose bubbles
  // above the crater between volleys.
  const bubbles = Array.from({ length: 18 }, (_, i) => {
    const a = i * 2.4;
    const drip = new T.Mesh(sphere, goo);
    drip.position.set(Math.sin(a) * 2.83, 6.85, Math.cos(a) * 2.83);
    drip.scale.set(0.52, 0.43 + (i % 4) * 0.29, 0.52);
    mountain.add(drip);
    const bubble = new T.Mesh(sphere, goo);
    bubble.userData.animate = true;
    root.add(bubble);
    return bubble;
  });
  const targets = h.splashes ?? (h.spots ?? DEFAULT_SPLASHES).map((p) => ({ ...p, y: 0 }));
  const shots = targets.map((p) => {
    const glob = new T.Group();
    for (let j = 0; j < 8; j++) {
      const bit = new T.Mesh(sphere, goo);
      bit.position.set(Math.cos(j * 2.4) * j * 0.19, -j * 0.85, Math.sin(j * 2.4) * j * 0.19);
      bit.scale.setScalar(2.15 / (1 + j * 0.32));
      glob.add(bit);
    }
    const slick = new T.Group();
    const film = goo.clone();
    film.transparent = true;
    film.depthWrite = false;
    for (let j = 0; j < 12; j++) {
      const bit = new T.Mesh(sphere, film);
      const a = j * 2.4,
        size = j === 0 ? 0.88 : 0.16 + (j % 4) * 0.049;
      if (j) bit.position.set(0.8 * Math.sin(a), 0, 0.8 * Math.cos(a));
      bit.scale.set(size, j ? 0.55 : 1, size);
      slick.add(bit);
    }
    if (Number.isFinite(p.y)) slick.position.set(p.x, p.y + 0.025, p.z);
    root.add(glob, slick);
    return { p, glob, slick, film };
  });
  const animate = (time: number) => {
    pool.emissiveIntensity = 1.15 + 0.4 * Math.sin(time * 5);
    bubbles.forEach((bubble, i) => {
      const f = (time * 0.72 + i * 0.34) % 1;
      bubble.position.set(Math.sin(i * 2.4) * 4, rim - 2 + 12 * f * (1 - f), Math.cos(i * 2.4) * 4);
      bubble.scale.setScalar(0.2 + (1 - f) * 0.94);
    });
    shots.forEach(({ p, glob, slick, film }, i) => {
      const { flight: t, remaining, radius } = slimeFrame(time, h.phase, i);
      const lands = Number.isFinite(p.y);
      glob.visible = t >= 0;
      slick.visible = lands && remaining > 0;
      if (glob.visible) {
        const end = lands ? p.y : -25;
        const vy = end - rim + 124 * (1 - 2 * t);
        glob.position.set(p.x * t, rim + (end - rim) * t + 124 * t * (1 - t), p.z * t);
        glob.quaternion.setFromUnitVectors(up, new T.Vector3(p.x, vy, p.z).normalize());
      }
      if (slick.visible) {
        film.opacity = Math.sqrt(remaining);
        slick.scale.set(radius, remaining * 0.32, radius);
      }
    });
  };
  animate(0);
  return animate;
}
