// Generator for the 6 Egyptian Empire race levels (dream excluded).
// Usage: node scripts/generate-EGYPT-levels.mjs [--seed N] [--out DIR]
// Writes levels/official/egyptian-empire/*.json and prints ideal-line stats.
// Seed 0 (default) reproduces the shipped layout byte-identically; other seeds
// apply a seeded mirror/jitter variety pass.
//
// Layout rules (per collection brief): every level has at least one turn
// (no straight-line levels), at least one ramp-gap jump, a gold star offset
// from the main path (Curse of Anubis's star hangs over its jump gap), 5+
// destructibles (1+ collection-unique), and a lethal count ramping 1..6
// with at least half blocking the drive line. Even levels are mirrored in X
// for variety; the mirror post-pass preserves driveability exactly.
// Shapes vary per level: L-turn, S-curve with tomb tunnel, hairpin with
// quicksand twins, chicane with pyramid climb, two-jump zigzag, spiral finale.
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
const DIR = flag("out", "levels/official/egyptian-empire");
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

const GROUND = "canyon_sand_01";
const GROUND_TINT = 0xc89858;
const ROAD_TEX = "temple_stone_01";
const ROAD_TINT = 0x9a7a4a;
const QUICK = 0x8a6a3a;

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
      backgroundTemplate: "egyptian-empire",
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
const LETHAL_KINDS = new Set(["sandstone-crusher", "anubis-sweeper", "scarab-mortar"]);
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

/** Straight temple-stone road: butt-jointed chunks, optional deck height. */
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
 * Pyramid climb on a +Z straight: a gentle ramp rises from the road deck to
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
    h: rise - 0.06, color: 0x8a6a45, texture: ROAD_TEX,
  });
  solid(ctx, "support", `${id}-pier2`, x + 5, rise - 0.06, zBase + run + 45, 3, 3, {
    h: rise - 0.06, color: 0x8a6a45, texture: ROAD_TEX,
  });
}

/**
 * Stepped pyramid landmark: stacked shrinking barrier slabs with a gold
 * cap. Place well off the drive line; barriers are solid.
 */
function pyramid(ctx, id, x, z, base = 36, tiers = 6) {
  for (let i = 0; i < tiers; i++) {
    const w = base - (i * base) / (tiers + 1);
    solid(ctx, "barrier", `${id}-t${i}`, x, 2 + i * 2.4, z, w, w, {
      h: 2.4, color: 0xc89858, texture: "temple_stone_01",
    });
  }
  solid(ctx, "barrier", `${id}-cap`, x, 2 + (tiers - 1) * 2.4 + 1.6, z, 3, 3, {
    h: 1.6, color: 0xd8a428, texture: "temple_stone_01",
  });
}

/** Five-smashable spread: 2 canopic jars, 1 scarab idol, 1 sign, 1 barrel. */
function smashables(ctx, at, prefix) {
  const [chipSpots, cube, sign, barrel] = at;
  chipSpots.forEach(([x, z], i) => prefab(ctx, "canopic-jar", x, z, { id: `${prefix}-chip-${i + 1}` }));
  prefab(ctx, "scarab-idol", cube[0], cube[1], { id: `${prefix}-cube` });
  prefab(ctx, "sign", sign[0], sign[1], { id: `${prefix}-sign` });
  prefab(ctx, "barrel", barrel[0], barrel[1], { id: `${prefix}-barrel` });
}

/** Sun-obelisk scatter with varied scale (1 / 1.25 / 1.5 rotation). */
function obelisks(ctx, spots) {
  const scales = [1, 1.25, 1.5, 1.25];
  spots.forEach(([x, z], i) => {
    const s = scales[i % scales.length];
    prefab(ctx, "sun-obelisk", x, z, s === 1 ? {} : { scale: s });
  });
}

// --- Level 1: Pharaohs Freeway (L-turn west, late jump, 1 lethal) ---
{
  const ctx = makeLevel("Pharaohs Freeway");
  solid(ctx, "ground", "g1a", 0, 0, 35, 170, 130, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g1b", 0, 0, 154, 170, 80, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g2", -167.5, 0, 194, 165, 120, { texture: GROUND, color: GROUND_TINT });
  straight(ctx, "r-s1", 0, -30, 0, 100);
  jumpGap(ctx, "j1", 0, 100, 14, 40);
  arc(ctx, "r-turn", -40, 154, 40, 0, Math.PI / 2, 16, 10);
  straight(ctx, "r-leg", -40, 194, -200, 194);
  for (const [x, z] of [[0, 40], [0, 85], [0, 130], [0, 154], [-19, 188], [-40, 194], [-100, 194], [-160, 194]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, -195, 194);
  prefab(ctx, "gold-star", -10, 135, { id: "gold-star-1", y: 2 });
  // 1 lethal: firewall gate on the opening straight (blocking, timed).
  prefab(ctx, "sandstone-crusher", 0, 65, { id: "gate-1" });
  prefab(ctx, "pharaoh-statue", 40, 65);
  prefab(ctx, "sandstone-column", -30, 125);
  prefab(ctx, "sun-obelisk", -100, 211, { id: "pylon-1" });
  prefab(ctx, "desert-palm", -19, 40, { id: "coil-1" });
  prefab(ctx, "desert-palm", 19, 145, { id: "coil-2" });
  prefab(ctx, "sandstone-column", 30, 145, { scale: 1.25 });
  obelisks(ctx, [[18, 30], [-22, 60], [18, 130], [-18, 170], [-70, 214], [-130, 174], [-180, 212]]);
  smashables(ctx, [[[-1, 45], [1, 110]], [-60, 194], [-120, 194], [-170, 194]], "freeway");
  pyramid(ctx, "pyr-freeway", -132, 152, 30);
  maybeMirror(ctx, 1);
  jitterPrefabs(ctx);
  finishLevel(ctx, "Pharaohs Freeway.json");
}

// --- Level 2: Scarab Sprint (S-curve west + tomb tunnel, 2 lethals, mirrored) ---
{
  const ctx = makeLevel("Scarab Sprint");
  solid(ctx, "ground", "g1", 0, 0, 85, 170, 230, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g2", -150, 0, 165, 140, 80, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g3a", -165, 0, 230, 170, 60, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g3b", -165, 0, 314, 170, 80, { texture: GROUND, color: GROUND_TINT });
  straight(ctx, "r-s1", 0, -30, 0, 130);
  arc(ctx, "r-t1", -35, 130, 35, 0, Math.PI / 2, 16, 10);
  straight(ctx, "r-s2", -35, 165, -130, 165);
  arc(ctx, "r-t2", -130, 200, 35, -Math.PI / 2, 0, 16, 10);
  straight(ctx, "r-s3", -95, 200, -95, 260);
  jumpGap(ctx, "j1", -95, 260, 14, 80);
  // Tomb tunnel over the middle straight: slab on north-side bracket posts
  // (the gate's own posts carry the south edge), 8 stack clearance.
  solid(ctx, "barrier", "tunnel", -82.5, 9.5, 165, 100, 16, {
    h: 1.5, color: 0x8a6a45, texture: ROAD_TEX,
  });
  for (const [px, pz] of [[-40, 175], [-75, 175], [-110, 175]])
    solid(ctx, "support", `tunnel-post-${px}-${pz}`, px, 8, pz, 2, 2, {
      h: 8, color: 0x8a6a45, texture: ROAD_TEX,
    });
  for (const [x, z] of [[0, 40], [0, 105], [-17, 152], [-55, 165], [-110, 165], [-112, 188], [-95, 212], [-95, 245], [-95, 300]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, -95, 350);
  prefab(ctx, "gold-star", -107, 300, { id: "gold-star-1", y: 2 });
  // 2 lethals: flanked scarab on the opening straight, gate on the cross leg.
  prefab(ctx, "scarab-mortar", -14, 65, { id: "mortar-1", yaw: 0 });
  prefab(ctx, "sandstone-crusher", -85, 165, { id: "gate-1", yaw: Math.PI / 2 });
  prefab(ctx, "pharaoh-statue", 40, 65);
  prefab(ctx, "sandstone-column", 30, 210);
  prefab(ctx, "sun-obelisk", -55, 148, { id: "pylon-1" });
  prefab(ctx, "desert-palm", -19, 65, { id: "coil-1" });
  prefab(ctx, "sandstone-column", 30, 145, { scale: 1.25 });
  obelisks(ctx, [[14, 45], [-14, 95], [-55, 181], [-150, 155], [-140, 230], [-186, 250], [-154, 330]]);
  smashables(ctx, [[[-1, 50], [-96, 235]], [-105, 296], [-55, 165], [-125, 165]], "sprint");
  maybeMirror(ctx, 2);
  jitterPrefabs(ctx);
  finishLevel(ctx, "Scarab Sprint.json");
}

// --- Level 3: Pyramid Panic (hairpin east + quicksand twins, 3 lethals) ---
{
  const ctx = makeLevel("Pyramid Panic");
  solid(ctx, "ground", "g1", 0, 0, 75, 170, 210, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g2", 150, 0, 145, 140, 80, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g3a", 95, 0, 217.5, 170, 75, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g3b", 95, 0, 312, 170, 86, { texture: GROUND, color: GROUND_TINT });
  straight(ctx, "r-s1", 0, -30, 0, 110);
  arc(ctx, "r-t1", 35, 110, 35, Math.PI, Math.PI / 2, 16, 10);
  straight(ctx, "r-s2", 35, 145, 130, 145);
  arc(ctx, "r-t2", 130, 180, 35, Math.PI, Math.PI * 1.5, 16, 10);
  straight(ctx, "r-s3", 95, 180, 95, 255);
  jumpGap(ctx, "j1", 95, 255, 14, 80);
  for (const [x, z] of [[0, 40], [0, 95], [18, 138], [55, 145], [110, 145], [112, 170], [95, 195], [95, 245], [95, 310]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, 95, 350);
  prefab(ctx, "gold-star", 107, 310, { id: "gold-star-1", y: 2 });
  // 3 lethals: road-edge anubis on the opening straight, flanked scarab, gate on the final leg.
  prefab(ctx, "anubis-sweeper", 8, 70, { id: "sweeper-1" });
  prefab(ctx, "scarab-mortar", -14, 60, { id: "mortar-1", yaw: 0 });
  prefab(ctx, "sandstone-crusher", 95, 215, { id: "gate-1" });
  // Quicksand twins: sinking pools flanking a thread line.
  solid(ctx, "slime", "quick-1", 7, 0.12, 100, 8, 8, { h: 0.3, color: QUICK });
  solid(ctx, "slime", "quick-2", -9, 0.12, 120, 8, 8, { h: 0.3, color: QUICK });
  prefab(ctx, "pharaoh-statue", -40, 60);
  prefab(ctx, "sandstone-column", -30, 190);
  prefab(ctx, "sun-obelisk", 55, 100, { id: "pylon-1" });
  prefab(ctx, "desert-palm", 19, 60, { id: "coil-1" });
  prefab(ctx, "sandstone-column", -30, 130, { scale: 1.25 });
  obelisks(ctx, [[-14, 40], [14, 85], [55, 161], [110, 129], [79, 200], [111, 250], [79, 330]]);
  smashables(ctx, [[[-1, 45], [94, 200]], [105, 300], [55, 145], [120, 145]], "panic");
  pyramid(ctx, "pyr-panic", 45, 215);
  maybeMirror(ctx, 3);
  jitterPrefabs(ctx);
  finishLevel(ctx, "Pyramid Panic.json");
}

// --- Level 4: Curse of Anubis (chicane + pyramid climb, jump-hover star, 4 lethals, mirrored) ---
{
  const ctx = makeLevel("Curse of Anubis");
  solid(ctx, "ground", "g1a", 0, 0, 65, 170, 190, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g1b", -15, 0, 197, 170, 46, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g3", 0, 0, 295, 170, 150, { texture: GROUND, color: GROUND_TINT });
  straight(ctx, "r-s1", 0, -30, 0, 90);
  arc(ctx, "r-t1", -35, 90, 35, 0, Math.PI / 2, 16, 10);
  straight(ctx, "r-s2a", -35, 125, -35, 160);
  jumpGap(ctx, "j1", -35, 160, 14, 16);
  arc(ctx, "r-t2", 0, 190, 35, Math.PI, Math.PI / 2, 16, 10);
  straight(ctx, "r-s3", 0, 225, 0, 250);
  climb(ctx, "c1", 0, 250, 5, 52, 60);
  for (const [x, z] of [[0, 40], [0, 80], [-22, 112], [-35, 145], [-35, 182], [-28, 192], [0, 212], [0, 242]])
    checkpoint(ctx, x, z);
  checkpointY(ctx, 0, 5.5, 280);
  checkpointY(ctx, 0, 5.5, 320);
  checkpointY(ctx, 0, 5.5, 357);
  // Star hovers over the jump gap: only collectible mid-flight.
  prefab(ctx, "gold-star", -35, 167, { id: "gold-star-1", y: 6.5 });
  // 4 lethals: two blocking gates plus two road-edge anubiss.
  prefab(ctx, "sandstone-crusher", 0, 55, { id: "gate-1" });
  prefab(ctx, "anubis-sweeper", -43, 148, { id: "sweeper-1" });
  prefab(ctx, "sandstone-crusher", -35, 135, { id: "gate-2" });
  prefab(ctx, "anubis-sweeper", 10, 232, { id: "sweeper-2" });
  prefab(ctx, "pharaoh-statue", -55, 165);
  prefab(ctx, "sandstone-column", -35, 85);
  prefab(ctx, "sun-obelisk", -14, 242, { id: "pylon-1" });
  prefab(ctx, "desert-palm", 19, 110, { id: "coil-1" });
  prefab(ctx, "sandstone-column", 55, 210, { scale: 1.5 });
  obelisks(ctx, [[14, 35], [-14, 75], [49, 150], [16, 190], [14, 320], [-12, 320], [-16, 355]]);
  smashables(ctx, [[[-1, 55], [-34, 150]], [-6, 345], [0, 242], [-36, 192]], "curse");
  maybeMirror(ctx, 4);
  jitterPrefabs(ctx);
  finishLevel(ctx, "Curse of Anubis.json");
}

// --- Level 5: Tomb of the Sun (zigzag east, TWO jumps, 5 lethals) ---
{
  const ctx = makeLevel("Tomb of the Sun");
  solid(ctx, "ground", "g1a", 0, 0, 10, 170, 80, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g1b", 0, 0, 92, 170, 56, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g2", 65, 0, 187.5, 170, 135, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g3a", 65, 0, 272.5, 170, 35, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g3b", 65, 0, 332, 170, 56, { texture: GROUND, color: GROUND_TINT });
  straight(ctx, "r-s1", 0, -30, 0, 50);
  jumpGap(ctx, "j1", 0, 50, 14, 26);
  arc(ctx, "r-t1", 35, 90, 35, Math.PI, Math.PI / 2, 16, 10);
  straight(ctx, "r-s2", 35, 125, 35, 220);
  arc(ctx, "r-t2", 70, 220, 35, Math.PI, Math.PI / 2, 16, 10);
  straight(ctx, "r-s3", 70, 255, 70, 290);
  jumpGap(ctx, "j2", 70, 290, 14, 56);
  for (const [x, z] of [[0, 25], [0, 45], [0, 80], [17, 118], [35, 155], [35, 205], [52, 240], [70, 275], [70, 325]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, 70, 352);
  prefab(ctx, "gold-star", 80, 325, { id: "gold-star-1", y: 2 });
  // 5 lethals: three blocking gates and two road-edge anubiss.
  // Sweeper-1 sits 8 off the drive line: outside the blade reach, still blocking.
  prefab(ctx, "sandstone-crusher", 0, 100, { id: "gate-1" });
  prefab(ctx, "anubis-sweeper", 43, 140, { id: "sweeper-1" });
  prefab(ctx, "sandstone-crusher", 35, 190, { id: "gate-2" });
  prefab(ctx, "sandstone-crusher", 70, 240, { id: "gate-3" });
  prefab(ctx, "anubis-sweeper", 64, 340, { id: "sweeper-2" });
  prefab(ctx, "sun-obelisk", 56, 278, { id: "pylon-1" });
  prefab(ctx, "pharaoh-statue", 110, 195);
  prefab(ctx, "sandstone-column", -30, 95);
  prefab(ctx, "desert-palm", 19, 155, { id: "coil-1" });
  prefab(ctx, "sandstone-column", 110, 285, { scale: 1.25 });
  obelisks(ctx, [[14, 15], [-14, 75], [49, 155], [15, 195], [84, 245], [56, 315], [92, 358]]);
  smashables(ctx, [[[-1, 35], [71, 278]], [78, 318], [35, 175], [52, 228]], "tomb");
  maybeMirror(ctx, 5);
  jitterPrefabs(ctx);
  finishLevel(ctx, "Tomb of the Sun.json");
}

// --- Level 6: Sphinx Sprint (spiral finale west, 6 lethals, mirrored) ---
{
  const ctx = makeLevel("Sphinx Sprint");
  solid(ctx, "ground", "g1a", -15, 0, 0, 300, 60, { texture: GROUND, color: GROUND_TINT });
  solid(ctx, "ground", "g1b", -15, 0, 112, 300, 136, { texture: GROUND, color: GROUND_TINT });
  straight(ctx, "r-s1", 0, -30, 0, 30);
  jumpGap(ctx, "j1", 0, 30, 14, 46);
  arc(ctx, "r-t1", -35, 90, 35, 0, Math.PI / 2, 16, 10);
  straight(ctx, "r-e", -35, 125, -100, 125);
  arc(ctx, "r-t2", -100, 90, 35, Math.PI / 2, Math.PI, 16, 10);
  straight(ctx, "r-n", -135, 90, -135, -15);
  for (const [x, z] of [[0, 25], [0, 60], [0, 85], [-17, 112], [-50, 125], [-100, 125], [-124, 114], [-135, 90], [-135, 50], [-135, 10]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, -135, -15);
  prefab(ctx, "gold-star", -142, 5, { id: "gold-star-1", y: 2 });
  // 6 lethals: three blocking gates, two road-edge anubiss, one flanked scarab.
  prefab(ctx, "sandstone-crusher", 0, 80, { id: "gate-1" });
  prefab(ctx, "scarab-mortar", -16, 15, { id: "mortar-1", yaw: 0 });
  prefab(ctx, "sandstone-crusher", -68, 125, { id: "gate-2", yaw: Math.PI / 2 });
  prefab(ctx, "anubis-sweeper", -110, 132, { id: "sweeper-1" });
  prefab(ctx, "sandstone-crusher", -135, 50, { id: "gate-3" });
  prefab(ctx, "anubis-sweeper", -127, 10, { id: "sweeper-2" });
  prefab(ctx, "sun-obelisk", -68, 100, { id: "pylon-1" });
  prefab(ctx, "pharaoh-statue", 30, 75);
  prefab(ctx, "sandstone-column", -165, 55);
  prefab(ctx, "desert-palm", -100, 155, { id: "coil-1" });
  prefab(ctx, "sandstone-column", -165, 155, { scale: 1.5 });
  obelisks(ctx, [[14, 25], [-14, 60], [-68, 143], [-115, 145], [-155, 95], [-119, 35], [-151, -17]]);
  smashables(ctx, [[[-1, 25], [-136, 70]], [-143, -5], [-50, 125], [-100, 125]], "sphinx");
  pyramid(ctx, "pyr-sphinx", -85, 68, 40);
  maybeMirror(ctx, 6);
  jitterPrefabs(ctx);
  finishLevel(ctx, "Sphinx Sprint.json");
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
