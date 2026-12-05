// Deterministic generator for the 4 Lost Temple Expedition race levels (dream excluded).
// Usage: node scripts/generate-temple-levels.mjs
// Writes levels/official/lost-temple/*.json and prints ideal-line stats.
// NOTE: the shipped JSONs carry post-generation hand-tuning (converging
// boulder yaws, deleted/added hazards, nudged decor, ghost placements).
// Do NOT regen blindly: it would wipe those edits. Extend levels by editing
// the JSON directly, or port the hand-tuning below first.
import { writeFileSync, mkdirSync } from "node:fs";

const DIR = "levels/official/lost-temple";
mkdirSync(DIR, { recursive: true });

const round2 = (n) => Math.round(n * 100) / 100;
const round4 = (n) => Math.round(n * 10000) / 10000;

const JUNGLE = "brown_mud_leaves_01";
const STONE_ROAD = "temple_stone_01";
const ROAD_TINT = 0x9aa578;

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
      backgroundTemplate: "lost-temple",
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
    id,
    kind,
    x: round2(x),
    y: round2(yTop - h / 2),
    z: round2(z),
    w: round2(w),
    h,
    d: round2(d),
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
    kind,
    x: round2(x),
    z: round2(z),
    ...(o.y === undefined ? {} : { y: round2(o.y) }),
    ...(o.yaw === undefined ? {} : { yaw: round4(o.yaw) }),
    ...(o.scale === undefined ? {} : { scale: o.scale }),
  });
}

/** Straight stone-paved road: butt-jointed chunks with mossy tint. */
function straight(ctx, id, x0, z0, x1, z1, w = 16) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(len / 16));
  const yaw = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i < n; i++) {
    const ax = round2(x0 + ((x1 - x0) * i) / n), az = round2(z0 + ((z1 - z0) * i) / n);
    const bx = round2(x0 + ((x1 - x0) * (i + 1)) / n), bz = round2(z0 + ((z1 - z0) * (i + 1)) / n);
    solid(ctx, "road", `${id}-${i}`, (ax + bx) / 2, 0.05, (az + bz) / 2, w,
      round2(Math.hypot(bx - ax, bz - az) - 0.04), {
        h: 0.06,
        color: ROAD_TINT,
        texture: STONE_ROAD,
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
      h: 0.06,
      color: ROAD_TINT,
      texture: STONE_ROAD,
      footprint: [
        { x: round2(ix0 - cx0), z: round2(iz0 - cz0) },
        { x: round2(ox0 - cx0), z: round2(oz0 - cz0) },
        { x: round2(ox1 - cx0), z: round2(oz1 - cz0) },
        { x: round2(ix1 - cx0), z: round2(iz1 - cz0) },
      ],
    });
  }
}

/** Quicksand pool: thin sandy slime skin lying on the jungle floor. */
function quicksand(ctx, id, x, z, w, d) {
  solid(ctx, "slime", id, x, 0.12, z, w, d, { h: 0.3, color: 0xc2a15a });
}

/** Rolling boulder pair flanking a straight: they roll parallel to the road. */
function boulderPair(ctx, x, z, dir) {
  prefab(ctx, "boulder", x - 12, z, { yaw: dir > 0 ? 0 : Math.PI });
  prefab(ctx, "boulder", x + 12, z, { yaw: dir > 0 ? 0 : Math.PI });
}

// --- Level 1: Jungle Gate Run (vine-gate slalom intro, no lethal hazards) ---
{
  const ctx = makeLevel("Jungle Gate Run");
  solid(ctx, "ground", "g1", 0, 0, 60, 160, 260, { texture: JUNGLE });
  solid(ctx, "ground", "g2", -140, 0, 190, 220, 120, { texture: JUNGLE });
  straight(ctx, "r-straight", 0, -30, 0, 150);
  arc(ctx, "r-turn", -40, 150, 40, 0, Math.PI / 2, 16, 10);
  straight(ctx, "r-leg", -40, 190, -200, 190);
  for (const [x, z] of [[0, 40], [0, 100], [0, 150], [-19, 184], [-40, 190], [-100, 190], [-160, 190]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, -195, 190);
  prefab(ctx, "gold-star", 6, 100, { id: "gold-star-1", y: 2 });
  for (const z of [30, 80, 130]) prefab(ctx, "vine-gate", 0, z);
  for (const x of [-80, -140]) prefab(ctx, "vine-gate", x, 190, { yaw: Math.PI / 2 });
  prefab(ctx, "jungle-arch", 0, -8);
  for (const [x, z] of [[-16, 45], [16, 60], [-16, 115], [16, 140], [-70, 204], [-130, 176]])
    prefab(ctx, "temple-pillar", x, z);
  for (const [x, z] of [[20, 40], [-20, 90], [20, 130], [-100, 204], [-160, 176]])
    prefab(ctx, "ruin-wall", x, z, { yaw: 0.4 });
  prefab(ctx, "idol-head", -200, 170);
  prefab(ctx, "sun-disc", 18, 190);
  quicksand(ctx, "sand-1", 26, 70, 18, 24);
  quicksand(ctx, "sand-2", -26, 120, 18, 24);
  finishLevel(ctx, "Jungle Gate Run.json");
}

// --- Level 2: Boulder Alley (long straight, parallel rolling boulders) ---
{
  const ctx = makeLevel("Boulder Alley");
  ctx.level.spawn = { x: 0, y: 2, z: -20, yaw: 0 };
  solid(ctx, "ground", "g1", 0, 0, 175, 170, 450, { texture: JUNGLE });
  straight(ctx, "r-main", 0, -30, 0, 380);
  for (const z of [30, 90, 150, 210, 270, 330]) checkpoint(ctx, 0, z);
  checkpoint(ctx, 0, 375);
  prefab(ctx, "gold-star", -4, 150, { id: "gold-star-1", y: 2 });
  prefab(ctx, "jungle-arch", 0, 8);
  for (const z of [60, 120, 180, 240, 300]) boulderPair(ctx, 0, z, 1);
  for (const z of [45, 105, 170, 225, 285, 345]) prefab(ctx, "vine-gate", 0, z);
  for (const [x, z] of [[-20, 40], [20, 80], [-20, 140], [20, 200], [-20, 260], [20, 320], [-20, 365]])
    prefab(ctx, "temple-pillar", x, z);
  for (const [x, z] of [[22, 130], [-22, 190], [22, 250], [-22, 310]])
    prefab(ctx, "idol-head", x, z, { yaw: Math.PI });
  for (const [x, z] of [[-24, 70], [24, 170], [-24, 280], [24, 350]])
    prefab(ctx, "ruin-wall", x, z);
  prefab(ctx, "sun-disc", 0, 392);
  quicksand(ctx, "sand-1", 30, 100, 20, 30);
  quicksand(ctx, "sand-2", -30, 220, 20, 30);
  quicksand(ctx, "sand-3", 30, 340, 20, 30);
  finishLevel(ctx, "Boulder Alley.json");
}

// --- Level 3: Quicksand Crossing (flanking pools + stone causeway over a sand lake) ---
{
  const ctx = makeLevel("Quicksand Crossing");
  ctx.level.spawn = { x: 0, y: 2, z: -20, yaw: 0 };
  solid(ctx, "ground", "g-south", 0, 0, 55, 180, 170, { texture: JUNGLE });
  solid(ctx, "ground", "g-north", 0, 0, 300, 180, 200, { texture: JUNGLE });
  // Sand lake fills the ground gap; the causeway road bridges over it.
  solid(ctx, "slime", "sand-lake", 0, -2, 170, 120, 60, { h: 1, color: 0xc2a15a });
  straight(ctx, "r-south", 0, -30, 0, 140);
  straight(ctx, "r-causeway", 0, 140, 0, 200);
  straight(ctx, "r-north", 0, 200, 0, 400);
  for (const z of [30, 90, 140, 170, 200, 260, 320, 370]) checkpoint(ctx, 0, z);
  checkpoint(ctx, 0, 395);
  prefab(ctx, "gold-star", 6, 260, { id: "gold-star-1", y: 2 });
  prefab(ctx, "jungle-arch", 0, 140);
  prefab(ctx, "jungle-arch", 0, 200);
  for (const z of [50, 110, 240, 300, 360]) prefab(ctx, "vine-gate", 0, z);
  for (const [x, z] of [[-18, 60], [18, 100], [-18, 240], [18, 290], [-18, 350]])
    prefab(ctx, "temple-pillar", x, z);
  for (const [x, z] of [[-30, 170], [30, 170]])
    prefab(ctx, "idol-head", x, z, { yaw: x > 0 ? -Math.PI / 2 : Math.PI / 2 });
  prefab(ctx, "sun-disc", -20, 400);
  prefab(ctx, "sun-disc", 20, 400);
  quicksand(ctx, "sand-1", 28, 60, 22, 26);
  quicksand(ctx, "sand-2", -28, 110, 22, 26);
  quicksand(ctx, "sand-3", 28, 250, 22, 26);
  quicksand(ctx, "sand-4", -28, 310, 22, 26);
  quicksand(ctx, "sand-5", 28, 365, 22, 26);
  for (const z of [70, 250]) boulderPair(ctx, 0, z, 1);
  finishLevel(ctx, "Quicksand Crossing.json");
}

// --- Level 4: Sunken Shrine (S-curve finale past idols and sun discs) ---
{
  const ctx = makeLevel("Sunken Shrine");
  ctx.level.spawn = { x: 0, y: 2, z: -20, yaw: 0 };
  solid(ctx, "ground", "g1", 40, 0, 100, 280, 300, { texture: JUNGLE });
  solid(ctx, "ground", "g2", 140, 0, 280, 280, 240, { texture: JUNGLE });
  straight(ctx, "r-s1", 0, -30, 0, 120);
  arc(ctx, "r-t1", 40, 120, 40, Math.PI, Math.PI / 2, 16, 10);
  straight(ctx, "r-s2", 40, 160, 140, 160);
  arc(ctx, "r-t2", 140, 200, 40, -Math.PI / 2, 0, 16, 10);
  straight(ctx, "r-s3", 180, 200, 180, 350);
  for (const [x, z] of [[0, 40], [0, 110], [20, 150], [60, 160], [120, 160], [168, 172], [180, 250], [180, 320]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, 180, 345);
  prefab(ctx, "gold-star", -4, 110, { id: "gold-star-1", y: 2 });
  prefab(ctx, "jungle-arch", 0, 10);
  prefab(ctx, "jungle-arch", 100, 160, { yaw: Math.PI / 2 });
  for (const [x, z, yaw] of [[0, 60, 0], [0, 90, 0], [180, 260, 0], [180, 310, 0]])
    prefab(ctx, "vine-gate", x, z, { yaw });
  for (const [x, z] of [[-16, 50], [16, 90], [60, 144], [120, 176], [164, 230], [196, 290]])
    prefab(ctx, "temple-pillar", x, z);
  for (const [x, z] of [[-18, 130], [40, 186], [150, 190], [206, 240]])
    prefab(ctx, "idol-head", x, z, { yaw: 0.6 });
  for (const [x, z] of [[164, 210], [164, 340]])
    prefab(ctx, "sun-disc", x, z);
  for (const [x, z] of [[20, 40], [90, 144], [200, 320]])
    prefab(ctx, "ruin-wall", x, z, { yaw: 0.3 });
  quicksand(ctx, "sand-1", -26, 70, 20, 26);
  quicksand(ctx, "sand-2", 90, 186, 26, 20);
  quicksand(ctx, "sand-3", 206, 280, 20, 26);
  boulderPair(ctx, 0, 70, 1);
  for (const [x, z] of [[90, 146], [90, 174]]) prefab(ctx, "boulder", x, z, { yaw: Math.PI / 2 });
  for (const [x, z] of [[166, 280], [194, 310]]) prefab(ctx, "boulder", x, z, { yaw: 0 });
  finishLevel(ctx, "Sunken Shrine.json");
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
