// Deterministic generator for the 4 Medieval Kingdom race levels (dream excluded).
// Usage: node scripts/generate-medieval-levels.mjs
// Writes levels/official/medieval-kingdom/*.json and prints ideal-line stats.
import { writeFileSync, mkdirSync } from "node:fs";

const DIR = "levels/official/medieval-kingdom";
mkdirSync(DIR, { recursive: true });

const round2 = (n) => Math.round(n * 100) / 100;
const round4 = (n) => Math.round(n * 10000) / 10000;

const FIELDS = "grass_ground";
const COBBLE = "castle_stone_01";
const ROAD_TINT = 0xb8b2a4;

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
      backgroundTemplate: "medieval-kingdom",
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

/** Straight cobbled road: butt-jointed chunks. */
function straight(ctx, id, x0, z0, x1, z1, w = 16) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(len / 16));
  const yaw = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i < n; i++) {
    const ax = round2(x0 + ((x1 - x0) * i) / n), az = round2(z0 + ((z1 - z0) * i) / n);
    const bx = round2(x0 + ((x1 - x0) * (i + 1)) / n), bz = round2(z0 + ((z1 - z0) * (i + 1)) / n);
    solid(ctx, "road", `${id}-${i}`, (ax + bx) / 2, 0.05, (az + bz) / 2, w,
      round2(Math.hypot(bx - ax, bz - az) - 0.04), {
        h: 0.06, color: ROAD_TINT, texture: COBBLE,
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
      h: 0.06, color: ROAD_TINT, texture: COBBLE,
      footprint: [
        { x: round2(ix0 - cx0), z: round2(iz0 - cz0) },
        { x: round2(ox0 - cx0), z: round2(oz0 - cz0) },
        { x: round2(ox1 - cx0), z: round2(oz1 - cz0) },
        { x: round2(ix1 - cx0), z: round2(iz1 - cz0) },
      ],
    });
  }
}

// --- Level 1: Castle Gate Sprint (gate arches and curtain walls intro) ---
{
  const ctx = makeLevel("Castle Gate Sprint");
  solid(ctx, "ground", "g1", 0, 0, 60, 170, 260, { texture: FIELDS, color: 0x86b06a });
  solid(ctx, "ground", "g2", -140, 0, 190, 220, 120, { texture: FIELDS, color: 0x86b06a });
  straight(ctx, "r-straight", 0, -30, 0, 150);
  arc(ctx, "r-turn", -40, 150, 40, 0, Math.PI / 2, 16, 10);
  straight(ctx, "r-leg", -40, 190, -200, 190);
  for (const [x, z] of [[0, 40], [0, 100], [0, 150], [-19, 184], [-40, 190], [-100, 190], [-160, 190]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, -195, 190);
  prefab(ctx, "gold-star", 6, 100, { id: "gold-star-1", y: 2 });
  prefab(ctx, "castle-gate", 0, -8);
  prefab(ctx, "castle-gate", 0, 60);
  prefab(ctx, "castle-gate", -100, 190, { yaw: Math.PI / 2 });
  for (const [x, z, yaw] of [[-24, 50, 0.2], [24, 110, -0.2], [-70, 208, 1.57], [-150, 172, 1.57]])
    prefab(ctx, "castle-wall", x, z, { yaw });
  for (const [x, z] of [[20, 40], [-20, 90], [20, 140]])
    prefab(ctx, "guard-tower", x, z);
  for (const [x, z] of [[-16, 70], [16, 130], [-120, 206]])
    prefab(ctx, "banner-pole", x, z);
  prefab(ctx, "village-hut", 26, 175, { yaw: 0.4 });
  prefab(ctx, "drawbridge", -185, 190, { yaw: Math.PI / 2 });
  finishLevel(ctx, "Castle Gate Sprint.json");
}

// --- Level 2: Catapult Field (siege engines lob stones at the straight) ---
{
  const ctx = makeLevel("Catapult Field");
  solid(ctx, "ground", "g1", 0, 0, 175, 200, 450, { texture: FIELDS, color: 0x86b06a });
  straight(ctx, "r-main", 0, -30, 0, 380);
  for (const z of [30, 90, 150, 210, 270, 330]) checkpoint(ctx, 0, z);
  checkpoint(ctx, 0, 375);
  prefab(ctx, "gold-star", -4, 150, { id: "gold-star-1", y: 2 });
  // Bombardment pair with tuned first releases; the test line threads the gaps.
  prefab(ctx, "catapult", 36, 150, { id: "siege-east", yaw: -Math.PI / 2, delay: 4 });
  prefab(ctx, "catapult", -36, 260, { id: "siege-west", yaw: Math.PI / 2, delay: 4 });
  for (const z of [60, 120, 200, 300, 350]) prefab(ctx, "castle-gate", 0, z);
  for (const [x, z] of [[-22, 70], [22, 130], [-22, 220], [22, 290]])
    prefab(ctx, "castle-wall", x, z);
  for (const [x, z] of [[24, 100], [-24, 180], [24, 330]])
    prefab(ctx, "guard-tower", x, z);
  for (const [x, z] of [[-20, 40], [20, 250], [-20, 360]])
    prefab(ctx, "banner-pole", x, z);
  prefab(ctx, "village-hut", 26, 30, { yaw: -0.3 });
  prefab(ctx, "village-hut", -26, 340, { yaw: 0.5 });
  finishLevel(ctx, "Catapult Field.json");
}

// --- Level 3: Dragon Pass (flame jets strafe the mountain road) ---
{
  const ctx = makeLevel("Dragon Pass");
  solid(ctx, "ground", "g1", 0, 0, 185, 200, 470, { texture: FIELDS, color: 0x86b06a });
  straight(ctx, "r-main", 0, -30, 0, 400);
  for (const z of [30, 90, 150, 210, 270, 330]) checkpoint(ctx, 0, z);
  checkpoint(ctx, 0, 395);
  prefab(ctx, "gold-star", 4, 220, { id: "gold-star-1", y: 2 });
  // Dragons breathe on the global 8s cycle; passes land in the safe phase.
  prefab(ctx, "dragon", 10, 150, { id: "dragon-east", yaw: 0 });
  prefab(ctx, "dragon", -10, 260, { id: "dragon-west", yaw: Math.PI });
  for (const z of [50, 110, 200, 290, 350]) prefab(ctx, "castle-gate", 0, z);
  for (const [x, z] of [[-24, 60], [24, 120], [-24, 190], [24, 300], [-24, 360]])
    prefab(ctx, "guard-tower", x, z);
  for (const [x, z] of [[22, 80], [-22, 170], [22, 240], [-22, 320], [22, 370]])
    prefab(ctx, "castle-wall", x, z, { yaw: 0.15 });
  for (const [x, z] of [[-18, 100], [18, 230], [-18, 350]])
    prefab(ctx, "banner-pole", x, z);
  prefab(ctx, "village-hut", -26, 30, { yaw: 0.3 });
  finishLevel(ctx, "Dragon Pass.json");
}

// --- Level 4: Drawbridge Keep (moat causeways to the inner keep) ---
{
  const ctx = makeLevel("Drawbridge Keep");
  solid(ctx, "ground", "g-south", 0, 0, 55, 190, 170, { texture: FIELDS, color: 0x86b06a });
  solid(ctx, "ground", "g-north", 0, 0, 300, 190, 200, { texture: FIELDS, color: 0x86b06a });
  // Moat water fills the ground gap; the causeway bridges over it.
  solid(ctx, "slime", "moat-lake", 0, -2, 170, 120, 60, { h: 1, color: 0x2b7de2 });
  straight(ctx, "r-south", 0, -30, 0, 140);
  straight(ctx, "r-causeway", 0, 140, 0, 200);
  straight(ctx, "r-north", 0, 200, 0, 400);
  for (const z of [30, 90, 140, 170, 200, 260, 320, 370]) checkpoint(ctx, 0, z);
  checkpoint(ctx, 0, 395);
  prefab(ctx, "gold-star", 6, 260, { id: "gold-star-1", y: 2 });
  prefab(ctx, "drawbridge", 0, 140);
  prefab(ctx, "drawbridge", 0, 200);
  prefab(ctx, "castle-gate", 0, 320);
  prefab(ctx, "catapult", 36, 280, { id: "keep-gun", yaw: -Math.PI / 2, delay: 6 });
  for (const z of [50, 110, 240, 360]) prefab(ctx, "castle-gate", 0, z);
  for (const [x, z] of [[-22, 60], [22, 100], [-22, 250], [22, 300], [-22, 350]])
    prefab(ctx, "guard-tower", x, z);
  for (const [x, z] of [[26, 80], [-26, 120], [26, 270], [-26, 330]])
    prefab(ctx, "castle-wall", x, z);
  prefab(ctx, "banner-pole", -14, 395);
  prefab(ctx, "banner-pole", 14, 395);
  prefab(ctx, "village-hut", -26, 200, { yaw: 0.5 });
  finishLevel(ctx, "Drawbridge Keep.json");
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

