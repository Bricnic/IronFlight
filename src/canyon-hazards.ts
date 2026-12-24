import { Vector3 } from "three";
import type { CustomPrefab, CustomSolid } from "./custom-level";
import type { DungeonHazard } from "./dungeon-hazards";
import { slab } from "./road-surface";

// Each cell spans about 110 x 100 m. Interleave low sweeps with aerial
// strikes, leaving time to see the charging pair and brake before it fires.
export const STORM_PAIRS = 12;
// Strike visibility and the time needed to burn through a healthy car are independent.
export const LASER_SECONDS = 2;
export const LASER_BURN_SECONDS = 1.5;
export const STRIKE_INTERVAL = LASER_SECONDS + 1.5;
export const BEAM_RADIUS = 0.18;
export const LIVE_GLOW_RADIUS = 4 * BEAM_RADIUS;
export function stormFrame(h: DungeonHazard, time: number) {
  const t = time + (h.delay === undefined ? h.phase : -h.delay);
  const step = Math.floor(t / STRIKE_INTERVAL);
  const age = t - step * STRIKE_INTERVAL;
  return {
    pair: h.beamWidth ? 0 : (((step * 5) % STORM_PAIRS) + STORM_PAIRS) % STORM_PAIRS,
    next: h.beamWidth ? 0 : ((((step + 1) * 5) % STORM_PAIRS) + STORM_PAIRS) % STORM_PAIRS,
    live: (h.delay === undefined || t >= 0) && age < LASER_SECONDS - 1e-9,
    charge: h.delay === undefined || step >= -1 ? Math.max(0, 1 - (STRIKE_INTERVAL - age) / 0.85) : 0,
  };
}

export function stormMote(i: number, time: number, beamWidth?: number) {
  if (beamWidth) return new Vector3(((i % 2 ? 1 : -1) * beamWidth) / 2, 1.4, 0);
  const pair = i >> 1,
    side = i % 2 ? 1 : -1;
  const phase = i * 3.71 + time * 0.72;
  const low = pair % 2 === 0;
  return new Vector3(
    side * (43 + 10 * Math.sin(phase * 0.6)),
    low ? 1.1 + 0.43 * Math.sin(phase) : 13 + 10 * Math.sin(phase),
    (((pair * 7) % STORM_PAIRS) - 5.5) * 6.6 +
      side * Math.cos(pair * 1.7) * 12 +
      5 * Math.sin(phase * 0.8),
  );
}

export function canyonWorldPoint(h: DungeonHazard, local: Vector3) {
  return local.applyAxisAngle(new Vector3(0, 1, 0), h.yaw ?? 0).add(new Vector3(h.x, h.y ?? 0, h.z));
}

export const CONE_SCALE = 2.8;
export const SLIME_FLIGHT = 2.5;
export const SLIME_DRAIN = 5;
export const SLIME_PERIOD = 8.2;
export const DEFAULT_SPLASHES = [
  { x: -12, z: 29 },
  { x: 1, z: 37 },
  { x: 14, z: 31 },
];

// Resolve each impact against the actual deck once at load, including
// clipped footprints. Globs which miss the course disappear into the void.
export function splashTargets(p: CustomPrefab, solids: CustomSolid[]) {
  const tops = solids.filter((s) => s.enableHitbox !== false && s.kind !== "trigger").map(slab);
  return (p.spots ?? DEFAULT_SPLASHES).map(({ x, z }) => {
    const sin = Math.sin(p.yaw ?? 0),
      cos = Math.cos(p.yaw ?? 0);
    const scale = p.resizeScale ?? 1;
    const wx = p.x + scale * (cos * x + sin * z),
      wz = p.z + scale * (cos * z - sin * x);
    let y = -Infinity;
    for (const top of tops) y = Math.max(y, top(wx, wz));
    return { x, z, y: (y - (p.y ?? 0)) / scale };
  });
}

export function slimeFrame(time: number, phase: number, i: number) {
  const t = time - (phase % 2) - i * 0.28;
  const age = t < 0 ? -1 : t % SLIME_PERIOD;
  const wet = age - SLIME_FLIGHT;
  const remaining = wet < 0 ? 0 : Math.max(0, 1 - wet / SLIME_DRAIN);
  const spread = Math.min(1, 0.24 + wet * 4);
  return {
    flight: age >= 0 && wet < 0 ? age / SLIME_FLIGHT : -1,
    remaining,
    radius: remaining ? 5.8 * spread * Math.sqrt(remaining) : 0,
  };
}
