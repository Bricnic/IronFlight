// Generator for the 6 Clockwork Kingdom race levels (dream excluded).
// Usage: node scripts/generate-clockwork-levels.mjs [--seed N] [--out DIR]
// Writes levels/official/clockwork-kingdom/*.json and prints ideal-line stats.
// Seed 0 (default) reproduces the shipped layout byte-identically; other seeds
// apply a seeded mirror/jitter variety pass.
//
// Layout rules (per collection brief): every level has at least one turn
// (no straight-line levels), at least one ramp-gap jump, a gold star offset
// from the main path (Against the Clock's star hangs over its jump gap), 5+
// destructibles (1+ collection-unique), and a lethal count ramping 1..6
// with at least half blocking the drive line. Even levels are mirrored in X
// for variety; the mirror post-pass preserves driveability exactly.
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
const DIR = flag("out", "levels/official/clockwork-kingdom");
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

const GROUND = "concrete_floor_02";
const GROUND_TINT = 0x8f7f5e;
const ROAD_TEX = "station_deck_01";
const ROAD_TINT = 0xc7a252;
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
      backgroundTemplate: "clockwork-kingdom",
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
const LETHAL_KINDS = new Set(["pendulum-swinger", "clockhand-sweeper", "spring-launcher"]);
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

/** Straight brass road: butt-jointed chunks. */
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
    const [ix0r, iz0r] = [ix0, iz0], [ox0r, oz0r] = [ox0, oz0];
    const [ix1r, iz1r] = [ix1, iz1], [ox1r, oz1r] = [ox1, oz1];
    const cx0 = (ix0r + ox0r + ix1r + ox1r) / 4, cz0 = (iz0r + oz0r + iz1r + oz1r) / 4;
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

/** Five-smashable spread: 2 loose cogs, 1 mainspring coil, 1 sign, 1 barrel. */
function smashables(ctx, at, prefix) {
  const [cogSpots, coil, sign, barrel] = at;
  cogSpots.forEach(([x, z], i) => prefab(ctx, "loose-cog", x, z, { id: `${prefix}-cog-${i + 1}` }));
  prefab(ctx, "mainspring-coil", coil[0], coil[1], { id: `${prefix}-coil` });
  prefab(ctx, "sign", sign[0], sign[1], { id: `${prefix}-sign` });
  prefab(ctx, "barrel", barrel[0], barrel[1], { id: `${prefix}-barrel` });
}

/** Gear towers with varied scale (1 / 1.25 / 1.5 rotation). */
function gears(ctx, spots) {
  const scales = [1, 1.25, 1.5, 1.25];
  spots.forEach(([x, z], i) => {
    const s = scales[i % scales.length];
    prefab(ctx, "brass-gear", x, z, s === 1 ? {} : { scale: s });
  });
}

// --- Level 1: Gearshift (L-turn intro, 1 lethal) ---
{
  const ctx = makeLevel("Gearshift");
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
  // 1 lethal: pendulum swinger on the opening straight (blocking, timed).
  prefab(ctx, "pendulum-swinger", 0, 60, { id: "pendulum-1" });
  prefab(ctx, "piston-bank", -40, 60);
  prefab(ctx, "copper-pipe", 30, 120);
  prefab(ctx, "clock-face", 100, 190, { id: "face-1", yaw: -Math.PI / 2 });
  prefab(ctx, "pendulum-frame", 19, 40, { id: "frame-1" });
  prefab(ctx, "pendulum-frame", -19, 140, { id: "frame-2" });
  prefab(ctx, "copper-pipe", -30, 140, { scale: 1.25 });
  gears(ctx, [[-18, 30], [22, 55], [-18, 125], [18, 165], [70, 210], [130, 170], [180, 208]]);
  smashables(ctx, [[[1, 45], [-1, 105]], [60, 190], [120, 190], [170, 190]], "gearshift");
  maybeMirror(ctx, 1);
  jitterPrefabs(ctx);
  finishLevel(ctx, "Gearshift.json");
}

// --- Level 2: Pendulum Panic (S-curve west + frame slalom, 2 lethals, mirrored) ---
{
  const ctx = makeLevel("Pendulum Panic");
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
  // 2 lethals: flanked launcher on the opening straight, pendulum on the final leg.
  prefab(ctx, "spring-launcher", 14, 60, { id: "spring-1", yaw: 0 });
  prefab(ctx, "pendulum-swinger", -100, 230, { id: "pendulum-1" });
  // Frame slalom walls: staggered rows leave a z=160 thread line; the south
  // row stays east of the west arc road (which needs x < -112 at z ~165).
  for (const x of [-80, -68, -56, -44])
    prefab(ctx, "pendulum-frame", x, 155, { yaw: 0 });
  for (const x of [-98, -86, -74, -62])
    prefab(ctx, "pendulum-frame", x, 165, { yaw: 0 });
  prefab(ctx, "piston-bank", 40, 60);
  prefab(ctx, "clock-face", 0, 100, { id: "face-1" });
  prefab(ctx, "copper-pipe", 30, 140);
  prefab(ctx, "copper-pipe", 12, 100, { scale: 1.5 });
  gears(ctx, [[-14, 40], [14, 80], [-60, 144], [-120, 176], [-84, 220], [-116, 260], [-84, 340]]);
  smashables(ctx, [[[1, 45], [-99, 215]], [-110, 310], [-60, 160], [-130, 160]], "panic");
  maybeMirror(ctx, 2);
  jitterPrefabs(ctx);
  finishLevel(ctx, "Pendulum Panic.json");
}

// --- Level 3: Piston Passage (S-curve east + oil twins, 3 lethals) ---
{
  const ctx = makeLevel("Piston Passage");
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
  for (const [x, z] of [[0, 40], [0, 100], [20, 150], [60, 160], [120, 160], [120, 184], [180, 210], [180, 240], [180, 300]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, 180, 345);
  prefab(ctx, "gold-star", 192, 300, { id: "gold-star-1", y: 2 });
  // 3 lethals: clockhand on the road edge, pendulum mid-course, flanked launcher late.
  prefab(ctx, "clockhand-sweeper", 7, 70, { id: "hands-1" });
  prefab(ctx, "spring-launcher", 170, 230, { id: "spring-1", yaw: 0 });
  prefab(ctx, "pendulum-swinger", 100, 160, { id: "pendulum-1" });
  // Oil twins: slick pools flanking a 6-wide thread line.
  solid(ctx, "slime", "oil-1", -7, 0.12, 105, 8, 8, { h: 0.3, color: OIL });
  solid(ctx, "slime", "oil-2", 9, 0.12, 125, 8, 8, { h: 0.3, color: OIL });
  prefab(ctx, "piston-bank", -40, 60);
  prefab(ctx, "copper-pipe", -30, 200);
  prefab(ctx, "clock-face", 60, 160, { id: "face-1", yaw: -Math.PI / 2 });
  prefab(ctx, "pendulum-frame", 19, 60, { id: "frame-1" });
  prefab(ctx, "copper-pipe", -30, 140, { scale: 1.25 });
  gears(ctx, [[-14, 40], [14, 80], [60, 144], [120, 176], [150, 224], [196, 240], [164, 320]]);
  smashables(ctx, [[[1, 45], [181, 230]], [190, 296], [60, 160], [140, 160]], "passage");
  maybeMirror(ctx, 3);
  jitterPrefabs(ctx);
  finishLevel(ctx, "Piston Passage.json");
}

// --- Level 4: Against the Clock (chicane, jump-hover star, 4 lethals, mirrored) ---
{
  const ctx = makeLevel("Against the Clock");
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
  // Star hovers over the jump gap: only collectible mid-flight.
  prefab(ctx, "gold-star", 0, 277, { id: "gold-star-1", y: 6.5 });
  // 4 lethals: three blocking pendulums plus a flanked clockhand.
  prefab(ctx, "pendulum-swinger", 0, 60, { id: "pendulum-1" });
  prefab(ctx, "clockhand-sweeper", -44, 170, { id: "hands-1" });
  prefab(ctx, "pendulum-swinger", -30, 140, { id: "pendulum-2" });
  prefab(ctx, "pendulum-swinger", 0, 320, { id: "pendulum-3" });
  prefab(ctx, "piston-bank", 40, 150);
  prefab(ctx, "copper-pipe", 30, 90);
  prefab(ctx, "clock-face", 0, 250, { id: "face-1" });
  prefab(ctx, "pendulum-frame", 19, 120, { id: "frame-1" });
  prefab(ctx, "copper-pipe", -55, 220, { scale: 1.5 });
  gears(ctx, [[-14, 40], [14, 80], [-44, 150], [-16, 180], [-10, 290], [10, 290], [16, 335]]);
  smashables(ctx, [[[1, 60], [-29, 165]], [6, 310], [0, 250], [-31, 200]], "clock");
  maybeMirror(ctx, 4);
  jitterPrefabs(ctx);
  finishLevel(ctx, "Against the Clock.json");
}

// --- Level 5: Midnight Mechanism (U-route, TWO jumps, 5 lethals) ---
{
  const ctx = makeLevel("Midnight Mechanism");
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
  // 5 lethals: three blocking pendulums and two road-edge clockhands.
  // Hands-1 sits 8 off the drive line: outside the hand reach, still blocking.
  prefab(ctx, "pendulum-swinger", 0, 110, { id: "pendulum-1" });
  prefab(ctx, "clockhand-sweeper", -38, 148, { id: "hands-1" });
  prefab(ctx, "pendulum-swinger", -30, 200, { id: "pendulum-2" });
  prefab(ctx, "pendulum-swinger", -60, 250, { id: "pendulum-3" });
  prefab(ctx, "clockhand-sweeper", -54, 348, { id: "hands-2" });
  prefab(ctx, "clock-face", -60, 285, { id: "face-1" });
  prefab(ctx, "piston-bank", -100, 200);
  prefab(ctx, "copper-pipe", 30, 100);
  prefab(ctx, "pendulum-frame", -19, 160, { id: "frame-1" });
  prefab(ctx, "copper-pipe", -100, 290, { scale: 1.25 });
  gears(ctx, [[-14, 20], [14, 85], [-44, 160], [-16, 200], [-74, 250], [-46, 320], [-82, 362]]);
  smashables(ctx, [[[1, 40], [-61, 285]], [-68, 324], [-30, 180], [-45, 230]], "midnight");
  maybeMirror(ctx, 5);
  jitterPrefabs(ctx);
  finishLevel(ctx, "Midnight Mechanism.json");
}

// --- Level 6: Mainspring Mile (finale S, 6 lethals, mirrored) ---
{
  const ctx = makeLevel("Mainspring Mile");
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
  // 6 lethals: three blocking pendulums, two road-edge clockhands, one flanked launcher.
  prefab(ctx, "spring-launcher", 14, 50, { id: "spring-1", yaw: 0 });
  prefab(ctx, "pendulum-swinger", 0, 90, { id: "pendulum-1" });
  prefab(ctx, "clockhand-sweeper", 20, 150, { id: "hands-1" });
  prefab(ctx, "pendulum-swinger", 28, 180, { id: "pendulum-2" });
  prefab(ctx, "clockhand-sweeper", 68, 270, { id: "hands-2" });
  prefab(ctx, "pendulum-swinger", 56, 340, { id: "pendulum-3" });
  prefab(ctx, "clock-face", 0, 30, { id: "face-1" });
  prefab(ctx, "piston-bank", -30, 80);
  prefab(ctx, "copper-pipe", 90, 220);
  prefab(ctx, "pendulum-frame", -19, 60, { id: "frame-1" });
  prefab(ctx, "copper-pipe", 90, 290, { scale: 1.5 });
  gears(ctx, [[-14, 30], [14, 70], [10, 150], [50, 196], [20, 255], [74, 292], [46, 355]]);
  smashables(ctx, [[[1, 50], [61, 285]], [66, 345], [24, 156], [45, 230]], "mile");
  maybeMirror(ctx, 6);
  jitterPrefabs(ctx);
  finishLevel(ctx, "Mainspring Mile.json");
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
