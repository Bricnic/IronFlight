// Deterministic generator for the 4 Neon City race levels (dream excluded).
// Usage: node scripts/generate-neon-levels.mjs
// Writes levels/official/neon-city/*.json and prints ideal-line stats.
import { writeFileSync, mkdirSync } from "node:fs";

const DIR = "levels/official/neon-city";
mkdirSync(DIR, { recursive: true });

const round2 = (n) => Math.round(n * 100) / 100;
const round4 = (n) => Math.round(n * 10000) / 10000;

const STREET = "asphalt_02";
const STREET_TINT = 0x4a4d60;
const NEON_ROAD = "neon_asphalt_01";
const ROAD_TINT = 0xd8c8ff;

function makeLevel(name) {
  return {
    level: {
      name,
      mode: "race",
      spawn: { x: 0, y: 2, z: -20, yaw: 0 },
      checkpoints: [],
      solids: [],
      prefabs: [],
      medals: { gold: 100, silver: 150, bronze: 220 },
      limit: 240,
      backgroundTemplate: "neon-city",
      forceNight: true,
    },
    prefabSeq: 0,
  };
}

function checkpoint(ctx, x, z, yaw) {
  ctx.level.checkpoints.push(yaw === undefined ? { x, z } : { x, z, yaw: round4(yaw) });
}

function solid(ctx, kind, id, x, yTop, z, w, d, o = {}) {
  const h = o.h ?? 1.2;
  ctx.level.solids.push({
    id, kind,
    x: round2(x), y: round2(yTop - h / 2), z: round2(z),
    w: round2(w), h, d: round2(d),
    ...(o.yaw === undefined ? {} : { yaw: round4(o.yaw) }),
    ...(o.angle === undefined ? {} : { angle: round4(o.angle) }),
    color: o.color ?? 0xffffff,
    ...(o.texture === undefined ? {} : { texture: o.texture }),
    ...(o.lightLumens === undefined ? {} : { lightLumens: o.lightLumens }),
    ...(o.lightColor === undefined ? {} : { lightColor: o.lightColor }),
    ...(o.footprint === undefined ? {} : { footprint: o.footprint }),
  });
}

function prefab(ctx, kind, x, z, o = {}) {
  ctx.prefabSeq += 1;
  ctx.level.prefabs.push({
    id: o.id ?? `${kind}-${ctx.prefabSeq}`,
    kind, x: round2(x), z: round2(z),
    ...(o.y === undefined ? {} : { y: round2(o.y) }),
    ...(o.yaw === undefined ? {} : { yaw: round4(o.yaw) }),
    ...(o.scale === undefined ? {} : { scale: o.scale }),
    ...(o.delay === undefined ? {} : { delay: o.delay }),
  });
}

/** Straight glowing boulevard: butt-jointed lit chunks. */
function straight(ctx, id, x0, z0, x1, z1, w = 16) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(len / 16));
  const yaw = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i < n; i++) {
    const ax = round2(x0 + ((x1 - x0) * i) / n), az = round2(z0 + ((z1 - z0) * i) / n);
    const bx = round2(x0 + ((x1 - x0) * (i + 1)) / n), bz = round2(z0 + ((z1 - z0) * (i + 1)) / n);
    solid(ctx, "road", `${id}-${i}`, (ax + bx) / 2, 0.05, (az + bz) / 2, w,
      round2(Math.hypot(bx - ax, bz - az) - 0.04), {
        h: 0.06, color: ROAD_TINT, texture: NEON_ROAD,
        lightLumens: 120, lightColor: 0x9a5fe0,
        ...(yaw === 0 ? {} : { yaw }),
      });
  }
}

/**
 * Smooth arc road: chained convex trapezoid footprint solids sharing exact
 * miter edges (no gaps, no overlaps, no z-fighting).
 * Angles in radians, point(t) = center + r*(cos t, sin t) in x/z.
 */
function arc(ctx, id, cx, cz, r, a0, a1, w = 16, pieces = 10) {
  if (a1 < a0) [a0, a1] = [a1, a0];
  const pt = (a, rr) => [cx + rr * Math.cos(a), cz + rr * Math.sin(a)];
  for (let i = 0; i < pieces; i++) {
    const t0 = a0 + ((a1 - a0) * i) / pieces;
    const t1 = a0 + ((a1 - a0) * (i + 1)) / pieces;
    const pad = ((a1 - a0) / pieces) * 0.004;
    const s0 = t0 + pad, s1 = t1 - pad;
    const [ix0, iz0] = pt(s0, r - w / 2), [ox0, oz0] = pt(s0, r + w / 2);
    const [ix1, iz1] = pt(s1, r - w / 2), [ox1, oz1] = pt(s1, r + w / 2);
    const cx0 = (ix0 + ox0 + ix1 + ox1) / 4, cz0 = (iz0 + oz0 + iz1 + oz1) / 4;
    const span = Math.hypot(ix1 - ix0, iz1 - iz0);
    solid(ctx, "road", `${id}-${i}`, cx0, 0.05, cz0, w + 1, span + 1, {
      h: 0.06, color: ROAD_TINT, texture: NEON_ROAD,
      lightLumens: 120, lightColor: 0x9a5fe0,
      footprint: [
        { x: round2(ix0 - cx0), z: round2(iz0 - cz0) },
        { x: round2(ox0 - cx0), z: round2(oz0 - cz0) },
        { x: round2(ox1 - cx0), z: round2(oz1 - cz0) },
        { x: round2(ix1 - cx0), z: round2(iz1 - cz0) },
      ],
    });
  }
}

// --- Level 1: Synthwave Strip (neon boulevard intro) ---
{
  const ctx = makeLevel("Synthwave Strip");
  solid(ctx, "ground", "g1", 0, 0, 60, 170, 260, { texture: STREET, color: STREET_TINT });
  solid(ctx, "ground", "g2", -140, 0, 190, 220, 120, { texture: STREET, color: STREET_TINT });
  straight(ctx, "r-straight", 0, -30, 0, 150);
  arc(ctx, "r-turn", -40, 150, 40, 0, Math.PI / 2, 16, 10);
  straight(ctx, "r-leg", -40, 190, -200, 190);
  for (const [x, z] of [[0, 40], [0, 100], [0, 150], [-19, 184], [-40, 190], [-100, 190], [-160, 190]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, -195, 190);
  prefab(ctx, "gold-star", 6, 100, { id: "gold-star-1", y: 2 });
  prefab(ctx, "sky-bridge", 0, -8);
  prefab(ctx, "sky-bridge", 0, 60);
  prefab(ctx, "sky-bridge", -100, 190, { yaw: Math.PI / 2 });
  for (const [x, z] of [[-18, 40], [18, 90], [-18, 130], [-70, 206], [-130, 174]])
    prefab(ctx, "neon-pylon", x, z);
  for (const [x, z] of [[22, 60], [-22, 120]])
    prefab(ctx, "holo-billboard", x, z, { yaw: 0.3 });
  for (const [x, z] of [[-16, 70], [16, 140], [-120, 206]])
    prefab(ctx, "traffic-signal", x, z);
  prefab(ctx, "synth-sun", -200, 150, { yaw: Math.PI / 2 });
  prefab(ctx, "rooftop-vent", 20, 190);
  finishLevel(ctx, "Synthwave Strip.json");
}

// --- Level 2: Laser Grid Lockdown (cycling grids strafe the straight) ---
{
  const ctx = makeLevel("Laser Grid Lockdown");
  solid(ctx, "ground", "g1", 0, 0, 175, 190, 450, { texture: STREET, color: STREET_TINT });
  straight(ctx, "r-main", 0, -30, 0, 380);
  for (const z of [30, 90, 150, 210, 270, 330]) checkpoint(ctx, 0, z);
  checkpoint(ctx, 0, 375);
  prefab(ctx, "gold-star", -4, 150, { id: "gold-star-1", y: 2 });
  // Grids with tuned dark windows; the test line crosses each while dark.
  prefab(ctx, "laser-grid", 0, 90, { id: "grid-a", delay: 1 });
  prefab(ctx, "laser-grid", 0, 210, { id: "grid-b", delay: 1 });
  prefab(ctx, "laser-grid", 0, 330, { id: "grid-c", delay: 4 });
  for (const z of [45, 130, 250, 290]) prefab(ctx, "sky-bridge", 0, z);
  for (const [x, z] of [[-20, 60], [20, 120], [-20, 180], [20, 240], [-20, 300], [20, 360]])
    prefab(ctx, "neon-pylon", x, z);
  for (const [x, z] of [[24, 100], [-24, 230], [24, 350]])
    prefab(ctx, "holo-billboard", x, z, { yaw: -0.3 });
  for (const [x, z] of [[-18, 160], [18, 300]])
    prefab(ctx, "traffic-signal", x, z);
  prefab(ctx, "rooftop-vent", -22, 30);
  prefab(ctx, "synth-sun", 30, 395, { yaw: Math.PI });
  finishLevel(ctx, "Laser Grid Lockdown.json");
}

// --- Level 3: Rooftop Run (vent farms and billboards above the city) ---
{
  const ctx = makeLevel("Rooftop Run");
  solid(ctx, "ground", "g1", 40, 0, 100, 280, 300, { texture: STREET, color: STREET_TINT });
  solid(ctx, "ground", "g2", 140, 0, 280, 280, 240, { texture: STREET, color: STREET_TINT });
  straight(ctx, "r-s1", 0, -30, 0, 120);
  arc(ctx, "r-t1", 40, 120, 40, Math.PI, Math.PI / 2, 16, 10);
  straight(ctx, "r-s2", 40, 160, 140, 160);
  arc(ctx, "r-t2", 140, 200, 40, -Math.PI / 2, 0, 16, 10);
  straight(ctx, "r-s3", 180, 200, 180, 350);
  for (const [x, z] of [[0, 40], [0, 110], [20, 150], [60, 160], [120, 160], [168, 172], [180, 250], [180, 320]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, 180, 345);
  prefab(ctx, "gold-star", 174, 250, { id: "gold-star-1", y: 2 });
  prefab(ctx, "sky-bridge", 0, 10);
  prefab(ctx, "sky-bridge", 100, 160, { yaw: Math.PI / 2 });
  prefab(ctx, "laser-grid", 100, 160, { id: "grid-roof", yaw: Math.PI / 2, delay: 2 });
  for (const [x, z] of [[-20, 60], [20, 100], [60, 140], [120, 180], [160, 230], [200, 290]])
    prefab(ctx, "rooftop-vent", x, z);
  for (const [x, z] of [[-24, 90], [140, 140], [206, 250]])
    prefab(ctx, "holo-billboard", x, z, { yaw: 0.4 });
  for (const [x, z] of [[18, 130], [90, 178], [200, 320]])
    prefab(ctx, "neon-pylon", x, z);
  prefab(ctx, "traffic-signal", 164, 300);
  prefab(ctx, "synth-sun", 60, 230, { yaw: 0.6 });
  finishLevel(ctx, "Rooftop Run.json");
}

// --- Level 4: Midnight Overdrive (final grid gauntlet under the sun) ---
{
  const ctx = makeLevel("Midnight Overdrive");
  solid(ctx, "ground", "g1", 0, 0, 175, 200, 450, { texture: STREET, color: STREET_TINT });
  straight(ctx, "r-main", 0, -30, 0, 380);
  for (const z of [30, 90, 150, 210, 270, 330]) checkpoint(ctx, 0, z);
  checkpoint(ctx, 0, 375);
  prefab(ctx, "gold-star", 4, 240, { id: "gold-star-1", y: 2 });
  prefab(ctx, "laser-grid", 0, 120, { id: "grid-d", delay: 1 });
  prefab(ctx, "laser-grid", 0, 240, { id: "grid-e", delay: 1 });
  prefab(ctx, "laser-grid", 0, 330, { id: "grid-f", delay: 2 });
  for (const z of [60, 180, 290, 355]) prefab(ctx, "sky-bridge", 0, z);
  prefab(ctx, "synth-sun", 0, 410);
  for (const [x, z] of [[-22, 50], [22, 100], [-22, 160], [22, 210], [-22, 280], [22, 340]])
    prefab(ctx, "neon-pylon", x, z);
  for (const [x, z] of [[24, 80], [-24, 200], [24, 310]])
    prefab(ctx, "holo-billboard", x, z);
  for (const [x, z] of [[-20, 140], [20, 260]])
    prefab(ctx, "rooftop-vent", x, z);
  prefab(ctx, "traffic-signal", 18, 30);
  finishLevel(ctx, "Midnight Overdrive.json");
}

function finishLevel(ctx, file) {
  const level = ctx.level;
  const pts = [{ x: level.spawn.x, z: level.spawn.z }, ...level.checkpoints];
  let poly = 0;
  for (let i = 1; i < pts.length; i++)
    poly += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
  const ideal = poly / 12.7;
  level.medals = {
    gold: Math.round(ideal * 2),
    silver: Math.round(ideal * 2.8),
    bronze: Math.round(ideal * 3.8),
  };
  level.limit = Math.round(ideal * 5);
  writeFileSync(`${DIR}/${file}`, JSON.stringify(level, null, 2) + "\n");
  console.log(`${level.name}: ideal ${ideal.toFixed(1)}s over ${poly.toFixed(0)}u, ${level.solids.length} solids, ${level.prefabs.length} prefabs, medals ${level.medals.gold}/${level.medals.silver}/${level.medals.bronze}`);
}
