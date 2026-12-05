// Deterministic generator for the 4 Wild West Frontier race levels (dream excluded).
// Usage: node scripts/generate-west-levels.mjs
// Writes levels/official/wild-west/*.json and prints ideal-line stats.
// NOTE: Train Crossing.json carries post-generation hand-tuning (train yaws).
// Do NOT regen blindly: it would wipe those edits.
import { writeFileSync, mkdirSync } from "node:fs";

const DIR = "levels/official/wild-west";
mkdirSync(DIR, { recursive: true });

const round2 = (n) => Math.round(n * 100) / 100;
const round4 = (n) => Math.round(n * 10000) / 10000;

const SAND = "canyon_sand_01";
const DIRT_ROAD = "coast_sand_rocks_02";
const ROAD_TINT = 0xd9b380;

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
      backgroundTemplate: "wild-west",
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
  });
}

/** Straight dirt road: butt-jointed chunks. */
function straight(ctx, id, x0, z0, x1, z1, w = 16) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(len / 16));
  const yaw = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i < n; i++) {
    const ax = round2(x0 + ((x1 - x0) * i) / n), az = round2(z0 + ((z1 - z0) * i) / n);
    const bx = round2(x0 + ((x1 - x0) * (i + 1)) / n), bz = round2(z0 + ((z1 - z0) * (i + 1)) / n);
    solid(ctx, "road", `${id}-${i}`, (ax + bx) / 2, 0.05, (az + bz) / 2, w,
      round2(Math.hypot(bx - ax, bz - az) - 0.04), {
        h: 0.06, color: ROAD_TINT, texture: DIRT_ROAD,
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
      h: 0.06, color: ROAD_TINT, texture: DIRT_ROAD,
      footprint: [
        { x: round2(ix0 - cx0), z: round2(iz0 - cz0) },
        { x: round2(ox0 - cx0), z: round2(oz0 - cz0) },
        { x: round2(ox1 - cx0), z: round2(oz1 - cz0) },
        { x: round2(ix1 - cx0), z: round2(iz1 - cz0) },
      ],
    });
  }
}

/** Rolling rockfall pair flanking a straight: they roll parallel to the road. */
function boulderPair(ctx, x, z, dir) {
  prefab(ctx, "boulder", x - 12, z, { yaw: dir > 0 ? 0 : Math.PI });
  prefab(ctx, "boulder", x + 12, z, { yaw: dir > 0 ? 0 : Math.PI });
}

/** Rail bed visuals for a train crossing at (x, z): the track runs along X. */
function rails(ctx, id, x, z) {
  solid(ctx, "tile", `${id}-bed`, x, 0.04, z, 150, 5, { h: 0.05, color: 0x6b5a48 });
  for (const dz of [-1.5, 1.5])
    solid(ctx, "tile", `${id}-rail-${dz}`, x, 0.08, z + dz, 150, 0.3, { h: 0.05, color: 0xb9bec6 });
}

// --- Level 1: Canyon Dust Run (canyon-arch gates intro) ---
{
  const ctx = makeLevel("Canyon Dust Run");
  solid(ctx, "ground", "g1", 0, 0, 60, 170, 260, { texture: SAND });
  solid(ctx, "ground", "g2", -140, 0, 190, 220, 120, { texture: SAND });
  straight(ctx, "r-straight", 0, -30, 0, 150);
  arc(ctx, "r-turn", -40, 150, 40, 0, Math.PI / 2, 16, 10);
  straight(ctx, "r-leg", -40, 190, -200, 190);
  for (const [x, z] of [[0, 40], [0, 100], [0, 150], [-19, 184], [-40, 190], [-100, 190], [-160, 190]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, -195, 190);
  prefab(ctx, "gold-star", 6, 100, { id: "gold-star-1", y: 2 });
  prefab(ctx, "canyon-arch", 0, -8);
  prefab(ctx, "canyon-arch", 0, 60);
  prefab(ctx, "canyon-arch", 0, 120);
  prefab(ctx, "canyon-arch", -100, 190, { yaw: Math.PI / 2 });
  prefab(ctx, "canyon-arch", -160, 190, { yaw: Math.PI / 2 });
  for (const [x, z] of [[-20, 40], [20, 80], [-20, 130], [-70, 204], [-130, 176]])
    prefab(ctx, "mine-shaft", x, z, { yaw: 0.3 });
  for (const [x, z] of [[22, 50], [-22, 110], [20, 160]])
    prefab(ctx, "water-tower", x, z);
  for (const [x, z] of [[-16, 90], [16, 140], [-120, 204]])
    prefab(ctx, "gold-cart", x, z, { yaw: 0.5 });
  prefab(ctx, "windmill-pump", 24, 190);
  prefab(ctx, "saloon-facade", -200, 168, { yaw: Math.PI });
  finishLevel(ctx, "Canyon Dust Run.json");
}

// --- Level 2: Gold Mine Gauntlet (S-curves, mine row, rockfalls) ---
{
  const ctx = makeLevel("Gold Mine Gauntlet");
  solid(ctx, "ground", "g1", 40, 0, 100, 280, 300, { texture: SAND });
  solid(ctx, "ground", "g2", 140, 0, 280, 280, 240, { texture: SAND });
  straight(ctx, "r-s1", 0, -30, 0, 120);
  arc(ctx, "r-t1", 40, 120, 40, Math.PI, Math.PI / 2, 16, 10);
  straight(ctx, "r-s2", 40, 160, 140, 160);
  arc(ctx, "r-t2", 140, 200, 40, -Math.PI / 2, 0, 16, 10);
  straight(ctx, "r-s3", 180, 200, 180, 350);
  for (const [x, z] of [[0, 40], [0, 110], [20, 150], [60, 160], [120, 160], [168, 172], [180, 250], [180, 320]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, 180, 345);
  prefab(ctx, "gold-star", -4, 110, { id: "gold-star-1", y: 2 });
  prefab(ctx, "canyon-arch", 0, 10);
  prefab(ctx, "canyon-arch", 100, 160, { yaw: Math.PI / 2 });
  for (const [x, z] of [[-20, 60], [20, 100], [60, 140], [120, 180], [160, 230], [200, 290]])
    prefab(ctx, "mine-shaft", x, z, { yaw: 0.4 });
  for (const [x, z] of [[18, 40], [-18, 130], [80, 144], [200, 250], [160, 310]])
    prefab(ctx, "gold-cart", x, z, { yaw: 0.2 });
  for (const [x, z] of [[-24, 90], [140, 140], [206, 320]])
    prefab(ctx, "water-tower", x, z);
  prefab(ctx, "windmill-pump", 40, 186);
  prefab(ctx, "saloon-facade", 206, 200, { yaw: -Math.PI / 2 });
  boulderPair(ctx, 0, 70, 1);
  for (const [x, z] of [[90, 146], [90, 174]]) prefab(ctx, "boulder", x, z, { yaw: Math.PI / 2 });
  for (const [x, z] of [[166, 280], [194, 310]]) prefab(ctx, "boulder", x, z, { yaw: 0 });
  finishLevel(ctx, "Gold Mine Gauntlet.json");
}

// --- Level 3: Train Crossing (two iron-horse crossings on the long straight) ---
{
  const ctx = makeLevel("Train Crossing");
  solid(ctx, "ground", "g1", 0, 0, 175, 190, 450, { texture: SAND });
  straight(ctx, "r-main", 0, -30, 0, 380);
  for (const z of [30, 90, 150, 210, 270, 330]) checkpoint(ctx, 0, z);
  checkpoint(ctx, 0, 375);
  prefab(ctx, "gold-star", 4, 220, { id: "gold-star-1", y: 2 });
  prefab(ctx, "canyon-arch", 0, 8);
  rails(ctx, "track-a", 0, 150);
  rails(ctx, "track-b", 0, 300);
  prefab(ctx, "train", 0, 150, { id: "train-a" });
  prefab(ctx, "train", 0, 300, { id: "train-b" });
  for (const z of [60, 110, 190, 250, 340]) prefab(ctx, "canyon-arch", 0, z);
  for (const [x, z] of [[-22, 60], [22, 120], [-22, 210], [22, 260], [-22, 350]])
    prefab(ctx, "mine-shaft", x, z, { yaw: 0.3 });
  for (const [x, z] of [[24, 90], [-24, 180], [24, 330]])
    prefab(ctx, "water-tower", x, z);
  for (const [x, z] of [[-24, 130], [24, 240], [-24, 320]])
    prefab(ctx, "saloon-facade", x, z, { yaw: x > 0 ? -Math.PI / 2 : Math.PI / 2 });
  for (const [x, z] of [[18, 40], [-18, 270], [18, 360]])
    prefab(ctx, "gold-cart", x, z);
  prefab(ctx, "windmill-pump", -20, 395);
  prefab(ctx, "windmill-pump", 20, 395);
  finishLevel(ctx, "Train Crossing.json");
}

// --- Level 4: Desperado Ridge (walled ridge run with a final crossing) ---
{
  const ctx = makeLevel("Desperado Ridge");
  solid(ctx, "ground", "g1", 0, 0, 185, 200, 470, { texture: SAND });
  straight(ctx, "r-main", 0, -30, 0, 400);
  for (const z of [30, 90, 150, 210, 270, 330]) checkpoint(ctx, 0, z);
  checkpoint(ctx, 0, 395);
  prefab(ctx, "gold-star", -4, 120, { id: "gold-star-1", y: 2 });
  prefab(ctx, "canyon-arch", 0, 8);
  // Ridge walls pinch the road into chicanes.
  for (const [x, z, w] of [[-30, 70, 44], [30, 130, 44], [-30, 190, 44], [30, 250, 44]]) {
    solid(ctx, "barrier", `ridge-${x}-${z}`, x, 6, z, w, 8, { h: 12, color: 0xa5522e });
  }
  rails(ctx, "track-c", 0, 210);
  prefab(ctx, "train", 0, 210, { id: "train-c" });
  for (const z of [50, 110, 170, 290, 350]) prefab(ctx, "canyon-arch", 0, z);
  for (const [x, z] of [[-20, 40], [20, 100], [-20, 160], [20, 230], [-20, 300], [20, 360]])
    prefab(ctx, "windmill-pump", x, z);
  for (const [x, z] of [[24, 70], [-24, 140], [24, 260], [-24, 330]])
    prefab(ctx, "mine-shaft", x, z);
  prefab(ctx, "saloon-facade", -22, 395, { yaw: 0.4 });
  prefab(ctx, "water-tower", 22, 395);
  boulderPair(ctx, 0, 280, 1);
  finishLevel(ctx, "Desperado Ridge.json");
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
