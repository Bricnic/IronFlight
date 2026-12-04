// Deterministic generator for the 4 Buccaneer Bay race levels (dream excluded).
// Usage: node scripts/generate-bay-levels.mjs
// Writes levels/official/buccaneer-bay/*.json and prints ideal-line stats.
import { writeFileSync, mkdirSync } from "node:fs";

const DIR = "levels/official/buccaneer-bay";
mkdirSync(DIR, { recursive: true });

const round2 = (n) => Math.round(n * 100) / 100;
const round4 = (n) => Math.round(n * 10000) / 10000;

const BEACH = "coast_sand_rocks_02";
const PLANKS = "dock_planks_01";
const ROAD_TINT = 0xc9a06a;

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
      backgroundTemplate: "buccaneer-bay",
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

/** Straight plank road: butt-jointed chunks. */
function straight(ctx, id, x0, z0, x1, z1, w = 16) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(len / 16));
  const yaw = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i < n; i++) {
    const ax = round2(x0 + ((x1 - x0) * i) / n), az = round2(z0 + ((z1 - z0) * i) / n);
    const bx = round2(x0 + ((x1 - x0) * (i + 1)) / n), bz = round2(z0 + ((z1 - z0) * (i + 1)) / n);
    solid(ctx, "road", `${id}-${i}`, (ax + bx) / 2, 0.05, (az + bz) / 2, w,
      round2(Math.hypot(bx - ax, bz - az) - 0.04), {
        h: 0.06, color: ROAD_TINT, texture: PLANKS,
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
      h: 0.06, color: ROAD_TINT, texture: PLANKS,
      footprint: [
        { x: round2(ix0 - cx0), z: round2(iz0 - cz0) },
        { x: round2(ox0 - cx0), z: round2(oz0 - cz0) },
        { x: round2(ox1 - cx0), z: round2(oz1 - cz0) },
        { x: round2(ix1 - cx0), z: round2(iz1 - cz0) },
      ],
    });
  }
}

// --- Level 1: Palm Shore Sprint (beach intro under the masts) ---
{
  const ctx = makeLevel("Palm Shore Sprint");
  solid(ctx, "ground", "g1", 0, 0, 60, 170, 260, { texture: BEACH });
  solid(ctx, "ground", "g2", -140, 0, 190, 220, 120, { texture: BEACH });
  straight(ctx, "r-straight", 0, -30, 0, 150);
  arc(ctx, "r-turn", -40, 150, 40, 0, Math.PI / 2, 16, 10);
  straight(ctx, "r-leg", -40, 190, -200, 190);
  for (const [x, z] of [[0, 40], [0, 100], [0, 150], [-19, 184], [-40, 190], [-100, 190], [-160, 190]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, -195, 190);
  prefab(ctx, "gold-star", 6, 100, { id: "gold-star-1", y: 2 });
  for (const [x, z] of [[-14, 30], [14, 70], [-14, 110], [14, 145], [-70, 204], [-130, 176]])
    prefab(ctx, "palm-tree", x, z);
  for (const [x, z] of [[-22, 60], [22, 120], [-100, 176]])
    prefab(ctx, "pirate-mast", x, z);
  for (const [x, z] of [[16, 45], [-16, 130], [-160, 204]])
    prefab(ctx, "treasure-chest", x, z, { yaw: 0.4 });
  prefab(ctx, "ship-hull", 40, 60, { yaw: 0.2 });
  prefab(ctx, "skull-rock", -200, 168);
  prefab(ctx, "dock-crane", 20, 190);
  finishLevel(ctx, "Palm Shore Sprint.json");
}

// --- Level 2: Cannon Cove (broadside batteries along the straight) ---
{
  const ctx = makeLevel("Cannon Cove");
  solid(ctx, "ground", "g1", 0, 0, 175, 200, 450, { texture: BEACH });
  straight(ctx, "r-main", 0, -30, 0, 380);
  for (const z of [30, 90, 150, 210, 270, 330]) checkpoint(ctx, 0, z);
  checkpoint(ctx, 0, 375);
  prefab(ctx, "gold-star", 4, 225, { id: "gold-star-1", y: 2 });
  // Across-road guns with tuned first-shot delays; the test line threads the gaps.
  prefab(ctx, "cannon", 25, 140, { id: "cannon-port", yaw: -Math.PI / 2, delay: 2 });
  prefab(ctx, "cannon", -25, 260, { id: "cannon-starboard", yaw: Math.PI / 2, delay: 2 });
  // Flanking batteries fire parallel to the road.
  for (const [x, z, yaw] of [[-14, 60, 0], [14, 110, Math.PI], [-14, 200, 0], [14, 320, Math.PI]])
    prefab(ctx, "cannon", x, z, { yaw });
  for (const [x, z] of [[-20, 40], [20, 90], [-20, 170], [20, 240], [-20, 300], [20, 355]])
    prefab(ctx, "palm-tree", x, z);
  for (const [x, z] of [[24, 70], [-24, 180], [24, 290]])
    prefab(ctx, "pirate-mast", x, z);
  for (const [x, z] of [[-22, 120], [22, 250], [-22, 345]])
    prefab(ctx, "treasure-chest", x, z);
  prefab(ctx, "ship-hull", -40, 60, { yaw: -0.2 });
  prefab(ctx, "ship-hull", 40, 330, { yaw: 0.25 });
  prefab(ctx, "skull-rock", 0, 398);
  finishLevel(ctx, "Cannon Cove.json");
}

// --- Level 3: Kraken Wharf (dock run between the tentacle nests) ---
{
  const ctx = makeLevel("Kraken Wharf");
  solid(ctx, "ground", "g1", 0, 0, 185, 190, 470, { texture: BEACH });
  straight(ctx, "r-main", 0, -30, 0, 400);
  for (const z of [30, 90, 150, 210, 270, 330]) checkpoint(ctx, 0, z);
  checkpoint(ctx, 0, 395);
  prefab(ctx, "gold-star", -4, 150, { id: "gold-star-1", y: 2 });
  // Nests flank the drive line just outside the strike radius.
  for (const [x, z] of [[-10, 70], [10, 130], [-10, 190], [10, 250], [-10, 310], [10, 360]])
    prefab(ctx, "kraken-tentacle", x, z);
  prefab(ctx, "ship-hull", -35, 120, { yaw: 0.15 });
  prefab(ctx, "ship-hull", 35, 230, { yaw: -0.15 });
  for (const [x, z] of [[-22, 60], [22, 160], [-22, 260], [22, 340]])
    prefab(ctx, "dock-crane", x, z, { yaw: 0.5 });
  for (const [x, z] of [[18, 40], [-18, 110], [18, 220], [-18, 290], [18, 370]])
    prefab(ctx, "palm-tree", x, z);
  for (const [x, z] of [[-20, 170], [20, 280], [-20, 350]])
    prefab(ctx, "treasure-chest", x, z);
  prefab(ctx, "pirate-mast", 0, 418);
  finishLevel(ctx, "Kraken Wharf.json");
}

// --- Level 4: Dead Mans Cay (island S-curves with guns and a kraken) ---
{
  const ctx = makeLevel("Dead Mans Cay");
  solid(ctx, "ground", "g1", 40, 0, 100, 280, 300, { texture: BEACH });
  solid(ctx, "ground", "g2", 140, 0, 280, 280, 240, { texture: BEACH });
  straight(ctx, "r-s1", 0, -30, 0, 120);
  arc(ctx, "r-t1", 40, 120, 40, Math.PI, Math.PI / 2, 16, 10);
  straight(ctx, "r-s2", 40, 160, 140, 160);
  arc(ctx, "r-t2", 140, 200, 40, -Math.PI / 2, 0, 16, 10);
  straight(ctx, "r-s3", 180, 200, 180, 350);
  for (const [x, z] of [[0, 40], [0, 110], [20, 150], [60, 160], [120, 160], [168, 172], [180, 250], [180, 320]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, 180, 345);
  prefab(ctx, "gold-star", 186, 250, { id: "gold-star-1", y: 2 });
  prefab(ctx, "skull-rock", 90, 210);
  prefab(ctx, "cannon", 24, 70, { id: "cay-gun", yaw: 0, delay: 1 });
  for (const [x, z] of [[70, 146], [110, 174]])
    prefab(ctx, "kraken-tentacle", x, z);
  for (const [x, z] of [[-18, 50], [18, 100], [50, 144], [130, 176], [162, 240], [198, 300]])
    prefab(ctx, "palm-tree", x, z);
  for (const [x, z] of [[-22, 90], [140, 140], [206, 260]])
    prefab(ctx, "pirate-mast", x, z);
  for (const [x, z] of [[20, 130], [100, 144], [200, 320]])
    prefab(ctx, "treasure-chest", x, z, { yaw: 0.3 });
  prefab(ctx, "ship-hull", 40, 220, { yaw: 0.4 });
  prefab(ctx, "dock-crane", 160, 320);
  finishLevel(ctx, "Dead Mans Cay.json");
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
