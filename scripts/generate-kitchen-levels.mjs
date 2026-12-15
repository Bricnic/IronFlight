// Generator for the 6 Kitchen Catastrophe race levels (dream excluded).
// Usage: node scripts/generate-kitchen-levels.mjs [--seed N] [--out DIR]
// Writes levels/official/kitchen-catastrophe/*.json and prints ideal-line stats.
// Seed 0 (default) reproduces the shipped layout byte-identically; other seeds
// apply a seeded mirror/jitter variety pass.
//
// Layout rules (per collection brief): every level has at least one turn
// (no straight-line levels), at least one ramp-gap jump, a gold star offset
// from the main path (Toaster Takeoff's star hangs over its jump gap), 5+
// destructibles (1+ collection-unique), and a lethal count ramping 1..6
// with at least half blocking the drive line. Even levels are mirrored in X
// for variety; the mirror post-pass preserves driveability exactly.
// Shapes vary per level: L-turn, S-curve with shelf tunnel, hairpin with
// oil twins, chicane with shelf climb, two-jump zigzag, spiral finale.
import { writeFileSync, mkdirSync } from "node:fs";

const argv = process.argv.slice(2);
const flag = (name, def) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && i + 1 < argv.length ? argv[i + 1] : def;
};
let seedArg = flag("seed", "0");
if (seedArg === "random") seedArg = String((Date.now() ^ (Math.random() * 1e9)) >>> 0);
const SEED = Number.parseInt(seedArg, 10);
if (!Number.isInteger(SEED) || SEED < 0) {
  console.error("Usage: --seed N with N a non-negative integer (or 'random')");
  process.exit(2);
}
const DIR = flag("out", "levels/official/kitchen-catastrophe");
mkdirSync(DIR, { recursive: true });
/** Seed 0 keeps the base layout exactly; other seeds vary it deterministically. */
const VARY = SEED !== 0;
if (VARY) console.log(`seed ${SEED}: applying variety pass`);
function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED);

const round2 = (n) => Math.round(n * 100) / 100;
const round4 = (n) => Math.round(n * 10000) / 10000;

const GROUND = "marble_01";
const GROUND_TINT = 0xd8cfc0;
const ROAD_TEX = "toy_table_wood";
const ROAD_TINT = 0xb98a5a;
const OIL = 0x2a2a2e;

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
      backgroundTemplate: "kitchen-catastrophe",
    },
    prefabSeq: 0,
  };
}

/** Mirror a built level in X (negates x, yaw; preserves footprint winding). */
function mirrorX(ctx) {
  const level = ctx.level;
  level.spawn.x = round2(-level.spawn.x);
  if (level.spawn.yaw !== undefined) level.spawn.yaw = round4(-level.spawn.yaw);
  for (const c of level.checkpoints) {
    c.x = round2(-c.x);
    if (c.yaw !== undefined) c.yaw = round4(-c.yaw);
  }
  for (const s of level.solids) {
    s.x = round2(-s.x);
    if (s.yaw !== undefined) s.yaw = round4(-s.yaw);
    if (s.footprint) s.footprint = s.footprint.map((p) => ({ x: round2(-p.x), z: p.z })).reverse();
  }
  for (const p of level.prefabs) {
    p.x = round2(-p.x);
    if (p.yaw !== undefined) p.yaw = round4(-p.yaw);
  }
}

/** Levels mirrored in the base layout (seed 0); other seeds flip a coin each. */
const MIRRORED_LEVELS = new Set([2, 4, 6]);
const LETHAL_KINDS = new Set(["rolling-pin", "mixer-blade", "toaster-launcher"]);
function maybeMirror(ctx, n) {
  if (VARY ? rand() < 0.5 : MIRRORED_LEVELS.has(n)) mirrorX(ctx);
}
/** Road-safe seeded jitter: z shifts keep every lateral clearance intact. */
function jitterPrefabs(ctx) {
  if (!VARY) return;
  for (const p of ctx.level.prefabs) {
    if (p.kind === "gold-star") continue;
    const range = LETHAL_KINDS.has(p.kind) ? 2 : 6;
    p.z = round2(p.z + Math.round((rand() * 2 - 1) * range));
    if (p.delay !== undefined)
      p.delay = Math.max(0, round2(p.delay + (rand() * 4 - 2)));
  }
}

function checkpoint(ctx, x, z, yaw) {
  ctx.level.checkpoints.push(yaw === undefined ? { x, z } : { x, z, yaw: round4(yaw) });
}

function checkpointY(ctx, x, y, z) {
  ctx.level.checkpoints.push({ x, y, z });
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

/** Straight cutting-board road: butt-jointed chunks, optional deck height. */
function straight(ctx, id, x0, z0, x1, z1, w = 16, yTop = 0.05) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(len / 16));
  const yaw = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i < n; i++) {
    const ax = round2(x0 + ((x1 - x0) * i) / n), az = round2(z0 + ((z1 - z0) * i) / n);
    const bx = round2(x0 + ((x1 - x0) * (i + 1)) / n), bz = round2(z0 + ((z1 - z0) * (i + 1)) / n);
    solid(ctx, "road", `${id}-${i}`, (ax + bx) / 2, yTop, (az + bz) / 2, w,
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
  // Farm-tuned lip size: short d=8 lips tip the truck at full speed, so the
  // lip runs 12 long with its takeoff edge kept exactly at zGap.
  solid(ctx, "ramp", `${id}-lip`, x, 1.3, zGap - 6, 14, 12, {
    h: 0.5, color: ROAD_TINT, texture: ROAD_TEX, angle: -0.45,
  });
  straight(ctx, `${id}-land`, x, zGap + gap, x, zGap + gap + landLen);
}

/**
 * Shelf climb on a +Z straight: a gentle ramp rises from the road deck to
 * a raised plateau at yTop, which runs to zTop + runLen. The plateau
 * finish gates need checkpointY; the truck stays up top.
 */
function climb(ctx, id, x, zBase, rise = 5, run = 52, runLen = 60) {
  const angle = -Math.atan2(rise, run);
  solid(ctx, "ramp", `${id}-up`, x, rise / 2, zBase + run / 2, 14, run, {
    h: 0.5, color: ROAD_TINT, texture: ROAD_TEX, angle,
  });
  straight(ctx, `${id}-deck`, x, zBase + run, x, zBase + run + runLen, 16, rise);
  // Support piers under the deck (visual, off the drive line below).
  // Tops meet the deck underside (0.06 below deck top) to avoid coplanar faces.
  solid(ctx, "support", `${id}-pier1`, x - 5, rise - 0.06, zBase + run + 15, 3, 3, {
    h: rise - 0.06, color: 0x8a7a66, texture: ROAD_TEX,
  });
  solid(ctx, "support", `${id}-pier2`, x + 5, rise - 0.06, zBase + run + 45, 3, 3, {
    h: rise - 0.06, color: 0x8a7a66, texture: ROAD_TEX,
  });
}

/** Five-smashable spread: 2 cookie crumbs, 1 sugar cube, 1 sign, 1 barrel. */
function smashables(ctx, at, prefix) {
  const [crumbSpots, cube, sign, barrel] = at;
  crumbSpots.forEach(([x, z], i) => prefab(ctx, "cookie-crumb", x, z, { id: `${prefix}-crumb-${i + 1}` }));
  prefab(ctx, "sugar-cube", cube[0], cube[1], { id: `${prefix}-cube` });
  prefab(ctx, "sign", sign[0], sign[1], { id: `${prefix}-sign` });
  prefab(ctx, "barrel", barrel[0], barrel[1], { id: `${prefix}-barrel` });
}

/** Meatball scatter with varied scale (1 / 1.25 / 1.5 rotation). */
function meatballs(ctx, spots) {
  const scales = [1, 1.25, 1.5, 1.25];
  spots.forEach(([x, z], i) => {
    const s = scales[i % scales.length];
    prefab(ctx, "meatball", x, z, s === 1 ? {} : { scale: s });
  });
}

// --- Level 1: Countertop Chaos (L-turn intro, 1 lethal) ---
{
  const ctx = makeLevel("Countertop Chaos");
  solid(ctx, "ground", "g1a", 0, 0, 30, 170, 120, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g1b", 0, 0, 147, 170, 86, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g2", 167.5, 0, 190, 165, 120, { texture: GROUND, color: GROUND_TINT });
  straight(ctx, "r-s1", 0, -30, 0, 90);
  jumpGap(ctx, "j1", 0, 90, 14, 46);
  arc(ctx, "r-turn", 40, 150, 40, Math.PI, Math.PI / 2, 16, 10);
  straight(ctx, "r-leg", 40, 190, 200, 190);
  for (const [x, z] of [[0, 40], [0, 80], [0, 120], [0, 150], [19, 184], [40, 190], [100, 190], [160, 190]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, 195, 190);
  prefab(ctx, "gold-star", 8, 130, { id: "gold-star-1", y: 2 });
  // 1 lethal: rolling pin on the opening straight (blocking, timed).
  prefab(ctx, "rolling-pin", 0, 60, { id: "pin-1" });
  prefab(ctx, "boiling-pot", -40, 60);
  prefab(ctx, "waffle-iron", 30, 120);
  prefab(ctx, "cereal-box", 100, 207, { id: "cereal-1" });
  prefab(ctx, "soup-spoon", 19, 40, { id: "spoon-1" });
  prefab(ctx, "soup-spoon", -19, 140, { id: "spoon-2" });
  prefab(ctx, "waffle-iron", -30, 140, { scale: 1.25 });
  meatballs(ctx, [[-18, 30], [22, 55], [-18, 125], [18, 165], [70, 210], [130, 170], [180, 208]]);
  smashables(ctx, [[[1, 45], [-1, 105]], [60, 190], [120, 190], [170, 190]], "chaos");
  maybeMirror(ctx, 1);
  jitterPrefabs(ctx);
  finishLevel(ctx, "Countertop Chaos.json");
}

// --- Level 2: Blender Bend (S-curve east + shelf tunnel, 2 lethals, mirrored) ---
{
  const ctx = makeLevel("Blender Bend");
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
  // Shelf tunnel over the middle straight: slab on north-side bracket posts
  // (the pin gate's own posts carry the south edge), 8 stack clearance.
  solid(ctx, "barrier", "shelf", 90, 9.5, 160, 100, 16, {
    h: 1.5, color: 0x8a7a66, texture: ROAD_TEX,
  });
  for (const [px, pz] of [[42, 170], [80, 170], [115, 170]])
    solid(ctx, "support", `shelf-post-${px}-${pz}`, px, 8, pz, 2, 2, {
      h: 8, color: 0x8a7a66, texture: ROAD_TEX,
    });
  for (const [x, z] of [[0, 40], [0, 100], [20, 150], [60, 160], [120, 160], [120, 184], [180, 210], [180, 240], [180, 300]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, 180, 345);
  prefab(ctx, "gold-star", 192, 300, { id: "gold-star-1", y: 2 });
  // 2 lethals: flanked toaster on the opening straight, pin on the cross leg.
  prefab(ctx, "toaster-launcher", 14, 60, { id: "toaster-1", yaw: 0 });
  prefab(ctx, "rolling-pin", 100, 160, { id: "pin-1", yaw: Math.PI / 2 });
  prefab(ctx, "boiling-pot", -40, 60);
  prefab(ctx, "waffle-iron", -30, 200);
  prefab(ctx, "cereal-box", 60, 143, { id: "cereal-1" });
  prefab(ctx, "soup-spoon", 19, 60, { id: "spoon-1" });
  prefab(ctx, "waffle-iron", -30, 140, { scale: 1.25 });
  meatballs(ctx, [[-14, 40], [14, 90], [60, 144], [160, 150], [150, 224], [196, 240], [164, 320]]);
  smashables(ctx, [[[1, 45], [181, 230]], [190, 296], [60, 160], [140, 160]], "bend");
  maybeMirror(ctx, 2);
  jitterPrefabs(ctx);
  finishLevel(ctx, "Blender Bend.json");
}

// --- Level 3: Sink or Swim (hairpin west + oil twins, 3 lethals) ---
{
  const ctx = makeLevel("Sink or Swim");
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
  // 3 lethals: road-edge mixer on the opening straight, flanked toaster, pin on the final leg.
  prefab(ctx, "mixer-blade", 8, 70, { id: "mixer-1" });
  prefab(ctx, "toaster-launcher", -14, 60, { id: "toaster-1", yaw: 0 });
  prefab(ctx, "rolling-pin", -100, 230, { id: "pin-1" });
  // Oil twins: slick pools flanking a 6-wide thread line.
  solid(ctx, "slime", "oil-1", -7, 0.12, 105, 8, 8, { h: 0.3, color: OIL });
  solid(ctx, "slime", "oil-2", 9, 0.12, 125, 8, 8, { h: 0.3, color: OIL });
  prefab(ctx, "boiling-pot", 40, 60);
  prefab(ctx, "waffle-iron", 30, 200);
  prefab(ctx, "cereal-box", -60, 143, { id: "cereal-1" });
  prefab(ctx, "soup-spoon", -19, 60, { id: "spoon-1" });
  prefab(ctx, "waffle-iron", 30, 140, { scale: 1.25 });
  meatballs(ctx, [[14, 40], [-14, 90], [-60, 176], [-120, 144], [-84, 220], [-116, 260], [-84, 340]]);
  smashables(ctx, [[[1, 45], [-99, 215]], [-110, 310], [-60, 160], [-130, 160]], "sink");
  maybeMirror(ctx, 3);
  jitterPrefabs(ctx);
  finishLevel(ctx, "Sink or Swim.json");
}

// --- Level 4: Toaster Takeoff (chicane + shelf climb, jump-hover star, 4 lethals, mirrored) ---
{
  const ctx = makeLevel("Toaster Takeoff");
  solid(ctx, "ground", "g1a", 0, 0, 70, 170, 200, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g1b", -15, 0, 207, 170, 46, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g3", 0, 0, 300, 170, 160, { texture: GROUND, color: GROUND_TINT });
  straight(ctx, "r-s1", 0, -30, 0, 100);
  arc(ctx, "r-t1", -30, 100, 30, 0, Math.PI / 2, 16, 10);
  straight(ctx, "r-s2a", -30, 130, -30, 170);
  jumpGap(ctx, "j1", -30, 170, 14, 16);
  arc(ctx, "r-t2", 0, 200, 30, Math.PI, Math.PI / 2, 16, 10);
  straight(ctx, "r-s3", 0, 230, 0, 260);
  climb(ctx, "c1", 0, 260, 5, 52, 60);
  for (const [x, z] of [[0, 40], [0, 90], [-20, 120], [-30, 155], [-30, 192], [-20, 195], [0, 220], [0, 250]])
    checkpoint(ctx, x, z);
  checkpointY(ctx, 0, 5.5, 290);
  checkpointY(ctx, 0, 5.5, 330);
  checkpointY(ctx, 0, 5.5, 365);
  // Star hovers over the jump gap: only collectible mid-flight.
  prefab(ctx, "gold-star", -30, 177, { id: "gold-star-1", y: 6.5 });
  // 4 lethals: two blocking pins plus two road-edge mixers.
  prefab(ctx, "rolling-pin", 0, 60, { id: "pin-1" });
  prefab(ctx, "mixer-blade", -38, 150, { id: "mixer-1" });
  prefab(ctx, "rolling-pin", -30, 140, { id: "pin-2" });
  prefab(ctx, "mixer-blade", 8, 240, { id: "mixer-2" });
  prefab(ctx, "boiling-pot", 40, 150);
  prefab(ctx, "waffle-iron", 30, 90);
  prefab(ctx, "cereal-box", 14, 250, { id: "cereal-1" });
  prefab(ctx, "soup-spoon", 19, 120, { id: "spoon-1" });
  prefab(ctx, "waffle-iron", -55, 220, { scale: 1.5 });
  meatballs(ctx, [[-14, 40], [14, 80], [-44, 155], [-16, 200], [-14, 330], [12, 330], [16, 362]]);
  smashables(ctx, [[[1, 60], [-29, 160]], [6, 350], [0, 250], [-31, 200]], "takeoff");
  maybeMirror(ctx, 4);
  jitterPrefabs(ctx);
  finishLevel(ctx, "Toaster Takeoff.json");
}

// --- Level 5: Stovetop Sprint (zigzag, TWO jumps, 5 lethals) ---
{
  const ctx = makeLevel("Stovetop Sprint");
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
  // 5 lethals: three blocking pins and two road-edge mixers.
  // Mixer-1 sits 8 off the drive line: outside the beater reach, still blocking.
  prefab(ctx, "rolling-pin", 0, 110, { id: "pin-1" });
  prefab(ctx, "mixer-blade", -38, 148, { id: "mixer-1" });
  prefab(ctx, "rolling-pin", -30, 200, { id: "pin-2" });
  prefab(ctx, "rolling-pin", -60, 250, { id: "pin-3" });
  prefab(ctx, "mixer-blade", -54, 348, { id: "mixer-2" });
  prefab(ctx, "cereal-box", -46, 285, { id: "cereal-1" });
  prefab(ctx, "boiling-pot", -100, 200);
  prefab(ctx, "waffle-iron", 30, 100);
  prefab(ctx, "soup-spoon", -19, 160, { id: "spoon-1" });
  prefab(ctx, "waffle-iron", -100, 290, { scale: 1.25 });
  meatballs(ctx, [[-14, 20], [14, 85], [-44, 160], [-16, 200], [-74, 250], [-46, 320], [-82, 362]]);
  smashables(ctx, [[[1, 40], [-61, 285]], [-68, 324], [-30, 180], [-45, 230]], "stovetop");
  maybeMirror(ctx, 5);
  jitterPrefabs(ctx);
  finishLevel(ctx, "Stovetop Sprint.json");
}

// --- Level 6: The Final Course (spiral finale, 6 lethals, mirrored) ---
{
  const ctx = makeLevel("The Final Course");
  solid(ctx, "ground", "g1a", 10, 0, 5, 300, 70, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g1b", 10, 0, 122, 300, 136, { texture: GROUND, color: GROUND_TINT });
  straight(ctx, "r-s1", 0, -30, 0, 40);
  jumpGap(ctx, "j1", 0, 40, 14, 46);
  arc(ctx, "r-t1", 30, 100, 30, Math.PI, Math.PI / 2, 16, 10);
  straight(ctx, "r-e", 30, 130, 90, 130);
  arc(ctx, "r-t2", 90, 100, 30, 0, Math.PI / 2, 16, 10);
  straight(ctx, "r-n", 120, 100, 120, -10);
  for (const [x, z] of [[0, 30], [0, 70], [0, 95], [15, 118], [45, 130], [90, 130], [111, 121], [120, 100], [120, 60], [120, 20]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, 120, -10);
  prefab(ctx, "gold-star", 127, 10, { id: "gold-star-1", y: 2 });
  // 6 lethals: three blocking pins, two road-edge mixers, one flanked toaster.
  prefab(ctx, "rolling-pin", 0, 90, { id: "pin-1" });
  prefab(ctx, "toaster-launcher", 16, 20, { id: "toaster-1", yaw: 0 });
  prefab(ctx, "rolling-pin", 60, 130, { id: "pin-2", yaw: Math.PI / 2 });
  prefab(ctx, "mixer-blade", 100, 137, { id: "mixer-1" });
  prefab(ctx, "rolling-pin", 120, 60, { id: "pin-3" });
  prefab(ctx, "mixer-blade", 112, 20, { id: "mixer-2" });
  prefab(ctx, "cereal-box", 60, 105, { id: "cereal-1" });
  prefab(ctx, "boiling-pot", -30, 80);
  prefab(ctx, "waffle-iron", 150, 60);
  prefab(ctx, "soup-spoon", 90, 160, { id: "spoon-1" });
  prefab(ctx, "waffle-iron", 150, 160, { scale: 1.5 });
  meatballs(ctx, [[-14, 30], [14, 70], [60, 148], [105, 150], [140, 100], [104, 40], [136, -12]]);
  smashables(ctx, [[[1, 30], [121, 80]], [128, 0], [45, 130], [90, 130]], "course");
  maybeMirror(ctx, 6);
  jitterPrefabs(ctx);
  finishLevel(ctx, "The Final Course.json");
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
