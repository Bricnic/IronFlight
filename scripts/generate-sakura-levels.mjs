// Deterministic generator for the 6 Sakura Springs race levels (dream excluded).
// Usage: node scripts/generate-sakura-levels.mjs
// Writes levels/official/sakura-springs/*.json and prints ideal-line stats.
//
// Layout rules (per collection brief): every level has at least one turn
// (no straight-line levels), at least one ramp-gap jump, a gold star offset
// from the main line, 5+ destructibles (1+ collection-unique), and a lethal
// count ramping 1..6 with at least half blocking the drive line.
import { writeFileSync, mkdirSync } from "node:fs";

const DIR = "levels/official/sakura-springs";
mkdirSync(DIR, { recursive: true });

const round2 = (n) => Math.round(n * 100) / 100;
const round4 = (n) => Math.round(n * 10000) / 10000;

const GROUND = "grass_ground";
const GROUND_TINT = 0x8fbf6a;
const ROAD_TEX = "monastery_stone_floor";
const ROAD_TINT = 0xe8d8c8;
const POND_TINT = 0x2b7de2;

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
      backgroundTemplate: "sakura-springs",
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

/** Straight stone road: butt-jointed chunks. */
function straight(ctx, id, x0, z0, x1, z1, w = 16) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(len / 16));
  const yaw = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i < n; i++) {
    const ax = round2(x0 + ((x1 - x0) * i) / n), az = round2(z0 + ((z1 - z0) * i) / n);
    const bx = round2(x0 + ((x1 - x0) * (i + 1)) / n), bz = round2(z0 + ((z1 - z0) * (i + 1)) / n);
    solid(ctx, "road", `${id}-${i}`, (ax + bx) / 2, 0.05, (az + bz) / 2, w,
      round2(Math.hypot(bx - ax, bz - az) - 0.04), {
        h: 0.06, color: ROAD_TINT, texture: ROAD_TEX,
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
      h: 0.06, color: ROAD_TINT, texture: ROAD_TEX,
      footprint: [
        { x: round2(ix0 - cx0), z: round2(iz0 - cz0) },
        { x: round2(ox0 - cx0), z: round2(oz0 - cz0) },
        { x: round2(ox1 - cx0), z: round2(oz1 - cz0) },
        { x: round2(ix1 - cx0), z: round2(iz1 - cz0) },
      ],
    });
  }
}

/**
 * Jump gap on a +Z straight: road ends at zGap, a ramp lip launches the
 * truck over `gap` units of void, landing road resumes past it. There is
 * no ground under the gap (ground slabs must leave it open).
 */
function jumpGap(ctx, id, x, zGap, gap = 14, landLen = 60) {
  solid(ctx, "ramp", `${id}-lip`, x, 0.45, zGap - 4, 14, 8, {
    h: 0.5, color: ROAD_TINT, texture: ROAD_TEX, angle: -0.45,
  });
  straight(ctx, `${id}-land`, x, zGap + gap, x, zGap + gap + landLen);
}

/** Five-smashable spread: 2 paper lanterns, 1 koi-nobori, 1 sign, 1 barrel. */
function smashables(ctx, at, prefix) {
  const [lanternSpots, nobori, sign, barrel] = at;
  lanternSpots.forEach(([x, z], i) => prefab(ctx, "paper-lantern", x, z, { id: `${prefix}-lantern-${i + 1}` }));
  prefab(ctx, "koi-nobori", nobori[0], nobori[1], { id: `${prefix}-nobori` });
  prefab(ctx, "sign", sign[0], sign[1], { id: `${prefix}-sign` });
  prefab(ctx, "barrel", barrel[0], barrel[1], { id: `${prefix}-barrel` });
}

/** Blossom-tree avenue with varied scale (1 / 1.25 / 1.5 rotation). */
function avenue(ctx, spots) {
  const scales = [1, 1.25, 1.5, 1.25];
  spots.forEach(([x, z], i) => {
    const s = scales[i % scales.length];
    prefab(ctx, "sakura-tree", x, z, s === 1 ? {} : { scale: s });
  });
}

// --- Level 1: Blossom Boulevard (L-turn intro, 1 lethal) ---
{
  const ctx = makeLevel("Blossom Boulevard");
  solid(ctx, "ground", "g1a", 0, 0, 30, 170, 120, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g1b", 0, 0, 147, 170, 86, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g2", -167.5, 0, 190, 165, 120, { texture: GROUND, color: GROUND_TINT });
  straight(ctx, "r-s1", 0, -30, 0, 90);
  jumpGap(ctx, "j1", 0, 90, 14, 46);
  arc(ctx, "r-turn", -40, 150, 40, 0, Math.PI / 2, 16, 10);
  straight(ctx, "r-leg", -40, 190, -200, 190);
  for (const [x, z] of [[0, 40], [0, 80], [0, 120], [0, 150], [-19, 184], [-40, 190], [-100, 190], [-160, 190]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, -195, 190);
  prefab(ctx, "gold-star", -8, 130, { id: "gold-star-1", y: 2 });
  // 1 lethal: koi arcs across the opening straight (blocking, timed).
  prefab(ctx, "leaping-koi", 0, 60, { id: "koi-1" });
  prefab(ctx, "petal-gust", 0, 120, { id: "gust-1", yaw: Math.PI / 2 });
  prefab(ctx, "torii-gate", 0, 20);
  avenue(ctx, [[-14, 30], [14, 55], [-14, 125], [14, 165], [-70, 206], [-130, 174], [-180, 206]]);
  for (const [x, z] of [[-12, 70], [12, 140], [-90, 206]])
    prefab(ctx, "stone-lantern", x, z);
  prefab(ctx, "koi-pond", 30, 120);
  prefab(ctx, "bamboo-cluster", -30, 60);
  prefab(ctx, "bamboo-cluster", -120, 210, { scale: 1.25 });
  smashables(ctx, [[[1, 45], [-1, 105]], [-60, 190], [-120, 190], [-170, 190]], "blossom");
  finishLevel(ctx, "Blossom Boulevard.json");
}

// --- Level 2: Torii Turnpike (S-curve east, 2 lethals) ---
{
  const ctx = makeLevel("Torii Turnpike");
  solid(ctx, "ground", "g1", 0, 0, 80, 170, 220, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g2", 155, 0, 160, 140, 80, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g3a", 180, 0, 225, 170, 50, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g3b", 180, 0, 312, 170, 96, { texture: GROUND, color: GROUND_TINT });
  straight(ctx, "r-s1", 0, -30, 0, 120);
  arc(ctx, "r-t1", 40, 120, 40, Math.PI, Math.PI / 2, 16, 10);
  straight(ctx, "r-s2", 40, 160, 140, 160);
  arc(ctx, "r-t2", 140, 200, 40, -Math.PI / 2, 0, 16, 10);
  straight(ctx, "r-s3", 180, 200, 180, 250);
  jumpGap(ctx, "j1", 180, 250, 14, 90);
  for (const [x, z] of [[0, 40], [0, 100], [20, 150], [60, 160], [120, 160], [168, 172], [180, 210], [180, 240], [180, 300]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, 180, 345);
  prefab(ctx, "gold-star", 192, 300, { id: "gold-star-1", y: 2 });
  // 2 lethals: slammer on the opening straight, mortar landing on the S.
  prefab(ctx, "torii-slammer", 0, 60, { id: "slam-1" });
  prefab(ctx, "hanabi-mortar", 72, 174, { id: "mortar-1", yaw: Math.PI });
  prefab(ctx, "petal-gust", 100, 160, { id: "gust-1", yaw: Math.PI });
  prefab(ctx, "torii-gate", 0, 20);
  prefab(ctx, "torii-gate", 100, 160, { yaw: Math.PI / 2 });
  avenue(ctx, [[-14, 40], [14, 80], [60, 144], [120, 176], [164, 210], [215, 250], [164, 320]]);
  for (const [x, z] of [[-12, 100], [80, 176], [196, 200]])
    prefab(ctx, "stone-lantern", x, z);
  prefab(ctx, "koi-pond", -30, 120);
  prefab(ctx, "bamboo-cluster", 40, 190, { scale: 1.5 });
  prefab(ctx, "bamboo-cluster", 210, 280);
  smashables(ctx, [[[1, 45], [181, 230]], [190, 296], [100, 160], [140, 160]], "turnpike");
  finishLevel(ctx, "Torii Turnpike.json");
}

// --- Level 3: Koi Pond Crossing (S-curve west, 3 lethals) ---
{
  const ctx = makeLevel("Koi Pond Crossing");
  solid(ctx, "ground", "g1", 0, 0, 80, 170, 220, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g2", -155, 0, 160, 140, 80, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g3a", -100, 0, 235, 170, 70, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g3b", -100, 0, 322, 170, 76, { texture: GROUND, color: GROUND_TINT });
  straight(ctx, "r-s1", 0, -30, 0, 120);
  arc(ctx, "r-t1", -40, 120, 40, 0, Math.PI / 2, 16, 10);
  straight(ctx, "r-s2", -40, 160, -140, 160);
  arc(ctx, "r-t2", -140, 200, 40, -Math.PI / 2, 0, 16, 10);
  straight(ctx, "r-s3", -100, 200, -100, 270);
  jumpGap(ctx, "j1", -100, 270, 14, 76);
  for (const [x, z] of [[0, 40], [0, 100], [-20, 150], [-60, 160], [-120, 160], [-120, 184], [-100, 210], [-100, 260], [-100, 320]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, -100, 355);
  prefab(ctx, "gold-star", -112, 320, { id: "gold-star-1", y: 2 });
  // 3 lethals: koi + slammer blocking, mortar flanking the final leg.
  prefab(ctx, "leaping-koi", 0, 60, { id: "koi-1" });
  prefab(ctx, "torii-slammer", -84, 230, { id: "slam-1" });
  prefab(ctx, "hanabi-mortar", -86, 330, { id: "mortar-1", yaw: -Math.PI / 2 });
  prefab(ctx, "petal-gust", -80, 160, { id: "gust-1", yaw: 0 });
  prefab(ctx, "torii-gate", 0, 20);
  prefab(ctx, "torii-gate", -70, 145, { yaw: Math.PI / 2 });
  avenue(ctx, [[-14, 40], [14, 80], [-60, 144], [-120, 176], [-84, 220], [-116, 260], [-84, 340]]);
  for (const [x, z] of [[12, 100], [-60, 176], [-116, 210]])
    prefab(ctx, "stone-lantern", x, z);
  prefab(ctx, "koi-pond", 30, 120);
  prefab(ctx, "koi-pond", -140, 250, { scale: 1.25 });
  prefab(ctx, "bamboo-cluster", -40, 195, { scale: 1.5 });
  smashables(ctx, [[[1, 45], [-99, 215]], [-110, 310], [-80, 160], [-130, 160]], "koi");
  finishLevel(ctx, "Koi Pond Crossing.json");
}

// --- Level 4: Lantern Alley (chicane, 4 lethals) ---
{
  const ctx = makeLevel("Lantern Alley");
  solid(ctx, "ground", "g1", 0, 0, 80, 170, 220, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g2", 0, 0, 230, 170, 80, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g3", 0, 0, 322, 170, 76, { texture: GROUND, color: GROUND_TINT });
  straight(ctx, "r-s1", 0, -30, 0, 100);
  arc(ctx, "r-t1", -30, 100, 30, 0, Math.PI / 2, 16, 10);
  straight(ctx, "r-s2", -30, 130, -30, 200);
  arc(ctx, "r-t2", 0, 200, 30, Math.PI, Math.PI / 2, 16, 10);
  straight(ctx, "r-s3", 0, 230, 0, 270);
  jumpGap(ctx, "j1", 0, 270, 14, 76);
  for (const [x, z] of [[0, 40], [0, 90], [-20, 120], [-30, 160], [-20, 195], [0, 220], [0, 260], [0, 300], [0, 330]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, 0, 345);
  prefab(ctx, "gold-star", 10, 310, { id: "gold-star-1", y: 2 });
  // 4 lethals: slammer + koi + mortar + slammer, all on the line.
  prefab(ctx, "torii-slammer", 0, 60, { id: "slam-1" });
  prefab(ctx, "leaping-koi", -30, 165, { id: "koi-1" });
  prefab(ctx, "hanabi-mortar", 14, 250, { id: "mortar-1", yaw: -Math.PI / 2 });
  prefab(ctx, "torii-slammer", 0, 320, { id: "slam-2" });
  prefab(ctx, "petal-gust", -30, 190, { id: "gust-1", yaw: Math.PI / 2 });
  prefab(ctx, "torii-gate", 0, 20);
  prefab(ctx, "torii-gate", -30, 145);
  avenue(ctx, [[-14, 40], [14, 80], [-44, 150], [-16, 180], [14, 240], [-14, 300], [14, 335]]);
  for (const [x, z] of [[-12, 60], [-44, 175], [12, 280]])
    prefab(ctx, "stone-lantern", x, z);
  prefab(ctx, "koi-pond", 30, 150);
  prefab(ctx, "bamboo-cluster", 25, 90, { scale: 1.25 });
  prefab(ctx, "bamboo-cluster", -55, 220, { scale: 1.5 });
  smashables(ctx, [[[1, 60], [-29, 165]], [6, 310], [0, 250], [-31, 200]], "lantern");
  finishLevel(ctx, "Lantern Alley.json");
}

// --- Level 5: Petal Storm Pass (U-route, 5 lethals, TWO jumps) ---
{
  const ctx = makeLevel("Petal Storm Pass");
  solid(ctx, "ground", "g1a", 0, 0, 15, 170, 90, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g1b", 0, 0, 102, 170, 56, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g2", -60, 0, 195, 170, 130, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g3a", -60, 0, 280, 170, 40, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g3b", -60, 0, 342, 170, 56, { texture: GROUND, color: GROUND_TINT });
  straight(ctx, "r-s1", 0, -30, 0, 60);
  jumpGap(ctx, "j1", 0, 60, 14, 26);
  arc(ctx, "r-t1", -30, 100, 30, 0, Math.PI / 2, 16, 10);
  straight(ctx, "r-s2", -30, 130, -30, 230);
  arc(ctx, "r-t2", -60, 230, 30, 0, Math.PI / 2, 16, 10);
  straight(ctx, "r-s3", -60, 260, -60, 300);
  jumpGap(ctx, "j2", -60, 300, 14, 56);
  for (const [x, z] of [[0, 30], [0, 55], [0, 90], [-15, 125], [-30, 160], [-30, 210], [-45, 245], [-60, 280], [-60, 330]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, -60, 355);
  prefab(ctx, "gold-star", -70, 330, { id: "gold-star-1", y: 2 });
  // 5 lethals, all blocking: koi, slammer, mortar, koi, slammer.
  prefab(ctx, "leaping-koi", 0, 40, { id: "koi-1" });
  prefab(ctx, "torii-slammer", -30, 180, { id: "slam-1" });
  prefab(ctx, "hanabi-mortar", -46, 295, { id: "mortar-1", yaw: -Math.PI / 2 });
  prefab(ctx, "leaping-koi", -60, 340, { id: "koi-2" });
  prefab(ctx, "torii-slammer", 0, 110, { id: "slam-2" });
  prefab(ctx, "petal-gust", -30, 200, { id: "gust-1", yaw: Math.PI / 2 });
  prefab(ctx, "petal-gust", -60, 280, { id: "gust-2", yaw: Math.PI / 2 });
  prefab(ctx, "torii-gate", -30, 145);
  avenue(ctx, [[-14, 20], [14, 85], [-44, 160], [-16, 200], [-74, 250], [-46, 320], [-82, 362]]);
  for (const [x, z] of [[12, 50], [-44, 190], [-74, 300]])
    prefab(ctx, "stone-lantern", x, z);
  prefab(ctx, "koi-pond", 30, 100);
  prefab(ctx, "bamboo-cluster", -100, 200, { scale: 1.5 });
  smashables(ctx, [[[1, 40], [-61, 285]], [-68, 324], [-30, 180], [-45, 230]], "petal");
  finishLevel(ctx, "Petal Storm Pass.json");
}

// --- Level 6: Summit Shrine Run (finale S, 6 lethals) ---
{
  const ctx = makeLevel("Summit Shrine Run");
  solid(ctx, "ground", "g1", 0, 0, 55, 170, 170, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g2", 60, 0, 195, 170, 130, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g3a", 60, 0, 280, 170, 40, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g3b", 60, 0, 342, 170, 76, { texture: GROUND, color: GROUND_TINT });
  straight(ctx, "r-s1", 0, -30, 0, 100);
  arc(ctx, "r-t1", 30, 100, 30, Math.PI, Math.PI / 2, 16, 10);
  straight(ctx, "r-s2", 30, 130, 30, 230);
  arc(ctx, "r-t2", 60, 230, 30, Math.PI, Math.PI / 2, 16, 10);
  straight(ctx, "r-s3", 60, 260, 60, 300);
  jumpGap(ctx, "j1", 60, 300, 14, 56);
  for (const [x, z] of [[0, 40], [0, 90], [15, 125], [30, 160], [30, 210], [45, 245], [60, 280], [60, 330]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, 60, 355);
  prefab(ctx, "gold-star", 70, 345, { id: "gold-star-1", y: 2 });
  // 6 lethals: koi, slammer, mortar, slammer, koi, mortar.
  prefab(ctx, "leaping-koi", 0, 50, { id: "koi-1" });
  prefab(ctx, "torii-slammer", 30, 180, { id: "slam-1" });
  prefab(ctx, "hanabi-mortar", 30, 264, { id: "mortar-1", yaw: Math.PI });
  prefab(ctx, "torii-slammer", 60, 330, { id: "slam-2" });
  prefab(ctx, "leaping-koi", 60, 280, { id: "koi-2" });
  prefab(ctx, "hanabi-mortar", 14, 146, { id: "mortar-2", yaw: Math.PI });
  prefab(ctx, "petal-gust", 30, 200, { id: "gust-1", yaw: Math.PI / 2 });
  prefab(ctx, "petal-gust", 60, 345, { id: "gust-2", yaw: Math.PI / 2 });
  prefab(ctx, "torii-gate", 30, 145);
  avenue(ctx, [[-14, 30], [14, 70], [16, 150], [44, 190], [20, 255], [74, 300], [46, 355]]);
  for (const [x, z] of [[-12, 60], [44, 215], [74, 320]])
    prefab(ctx, "stone-lantern", x, z);
  prefab(ctx, "koi-pond", -25, 120);
  prefab(ctx, "bamboo-cluster", 90, 220, { scale: 1.5 });
  smashables(ctx, [[[1, 50], [61, 285]], [66, 345], [30, 180], [45, 230]], "summit");
  finishLevel(ctx, "Summit Shrine Run.json");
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
