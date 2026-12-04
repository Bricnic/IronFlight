// Deterministic generator for the 4 Cloud Kingdom race levels (dream excluded).
// Usage: node scripts/generate-cloud-levels.mjs
// Writes levels/official/cloud-kingdom/*.json and prints ideal-line stats.
import { writeFileSync, mkdirSync } from "node:fs";

const DIR = "levels/official/cloud-kingdom";
mkdirSync(DIR, { recursive: true });

const round2 = (n) => Math.round(n * 100) / 100;
const round4 = (n) => Math.round(n * 10000) / 10000;

const MEADOW = "sky_meadow_01";
// Rainbow bridge: consecutive pieces cycle these colors, each lit at 250lm.
const RAINBOW = [0xff3b5c, 0xff8a1e, 0xf2c200, 0x2fd35f, 0x2b7de2, 0x9a5fe0];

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
      backgroundTemplate: "cloud-kingdom",
    },
    colorSeq: 0,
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

/** Straight rainbow bridge: butt-jointed colored chunks, 250 lumens each. */
function straight(ctx, id, x0, z0, x1, z1, w = 16) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(len / 14));
  const yaw = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i < n; i++) {
    const ax = round2(x0 + ((x1 - x0) * i) / n), az = round2(z0 + ((z1 - z0) * i) / n);
    const bx = round2(x0 + ((x1 - x0) * (i + 1)) / n), bz = round2(z0 + ((z1 - z0) * (i + 1)) / n);
    const color = RAINBOW[(ctx.colorSeq + i) % RAINBOW.length];
    solid(ctx, "tile", `${id}-${i}`, (ax + bx) / 2, 0.05, (az + bz) / 2, w,
      round2(Math.hypot(bx - ax, bz - az) - 0.04), {
        h: 0.06, color, lightLumens: 250, lightColor: color,
        ...(yaw === 0 ? {} : { yaw }),
      });
  }
  ctx.colorSeq += n;
}

/**
 * Smooth arc bridge: chained convex trapezoid footprint solids sharing exact
 * miter edges (no gaps, no overlaps, no z-fighting), rainbow lit.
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
    const color = RAINBOW[(ctx.colorSeq + i) % RAINBOW.length];
    const span = Math.hypot(ix1 - ix0, iz1 - iz0);
    solid(ctx, "tile", `${id}-${i}`, cx0, 0.05, cz0, w + 1, span + 1, {
      h: 0.06, color, lightLumens: 250, lightColor: color,
      footprint: [
        { x: round2(ix0 - cx0), z: round2(iz0 - cz0) },
        { x: round2(ox0 - cx0), z: round2(oz0 - cz0) },
        { x: round2(ox1 - cx0), z: round2(oz1 - cz0) },
        { x: round2(ix1 - cx0), z: round2(iz1 - cz0) },
      ],
    });
  }
  ctx.colorSeq += pieces;
}

/** Island keel hung beneath a slab edge so the island reads as floating. */
function keel(ctx, id, x, z) {
  prefab(ctx, "island-keel", x, z, { id });
}

// --- Level 1: Cirrus Sprint (rainbow bridges between meadow isles) ---
{
  const ctx = makeLevel("Cirrus Sprint");
  solid(ctx, "ground", "isle-1", 0, 0, 60, 150, 240, { texture: MEADOW });
  solid(ctx, "ground", "isle-2", -140, 0, 190, 220, 120, { texture: MEADOW });
  straight(ctx, "r-straight", 0, -30, 0, 150);
  arc(ctx, "r-turn", -40, 150, 40, 0, Math.PI / 2, 16, 10);
  straight(ctx, "r-leg", -40, 190, -200, 190);
  for (const [x, z] of [[0, 40], [0, 100], [0, 150], [-19, 184], [-40, 190], [-100, 190], [-160, 190]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, -195, 190);
  prefab(ctx, "gold-star", 6, 100, { id: "gold-star-1", y: 2 });
  prefab(ctx, "rainbow-arch", 0, -8);
  prefab(ctx, "rainbow-arch", 0, 60);
  prefab(ctx, "rainbow-arch", -100, 190, { yaw: Math.PI / 2 });
  for (const [x, z] of [[-18, 40], [18, 90], [-18, 130], [-70, 206], [-130, 174]])
    prefab(ctx, "cloud-puff", x, z);
  for (const [x, z] of [[20, 50], [-20, 110], [20, 160]])
    prefab(ctx, "floating-rock", x, z);
  for (const [x, z] of [[-16, 70], [16, 140], [-120, 206]])
    prefab(ctx, "sky-lantern", x, z);
  prefab(ctx, "zephyr-flag", 14, 170);
  prefab(ctx, "storm-cloud", -30, 100, { id: "storm-1" });
  keel(ctx, "keel-1", 60, 100);
  keel(ctx, "keel-2", -60, 60);
  finishLevel(ctx, "Cirrus Sprint.json");
}

// --- Level 2: Rainbow Span (long bridge run under the arches) ---
{
  const ctx = makeLevel("Rainbow Span");
  solid(ctx, "ground", "g1", 0, 0, 175, 170, 450, { texture: MEADOW });
  straight(ctx, "r-main", 0, -30, 0, 380);
  for (const z of [30, 90, 150, 210, 270, 330]) checkpoint(ctx, 0, z);
  checkpoint(ctx, 0, 375);
  prefab(ctx, "gold-star", -4, 150, { id: "gold-star-1", y: 2 });
  for (const z of [8, 70, 130, 190, 250, 310, 360]) prefab(ctx, "rainbow-arch", 0, z);
  for (const [x, z] of [[-20, 50], [20, 100], [-20, 170], [20, 230], [-20, 290], [20, 350]])
    prefab(ctx, "cloud-puff", x, z);
  for (const [x, z] of [[22, 80], [-22, 140], [22, 200], [-22, 260], [22, 320]])
    prefab(ctx, "floating-rock", x, z);
  for (const [x, z] of [[-18, 110], [18, 280]])
    prefab(ctx, "storm-cloud", x, z);
  prefab(ctx, "sky-lantern", -16, 380);
  prefab(ctx, "sky-lantern", 16, 380);
  prefab(ctx, "zephyr-flag", -20, 10);
  keel(ctx, "keel-1", 70, 150);
  keel(ctx, "keel-2", -70, 300);
  finishLevel(ctx, "Rainbow Span.json");
}

// --- Level 3: Thunderhead Alley (storm cells strafe the straight) ---
{
  const ctx = makeLevel("Thunderhead Alley");
  solid(ctx, "ground", "g1", 0, 0, 175, 190, 450, { texture: MEADOW });
  straight(ctx, "r-main", 0, -30, 0, 380);
  for (const z of [30, 90, 150, 210, 270, 330]) checkpoint(ctx, 0, z);
  checkpoint(ctx, 0, 375);
  prefab(ctx, "gold-star", 4, 225, { id: "gold-star-1", y: 2 });
  // Flanking cells plus one centered cell with a tuned first strike.
  for (const [x, z] of [[-12, 70], [12, 130], [-12, 190], [12, 250], [-12, 310]])
    prefab(ctx, "storm-cloud", x, z);
  prefab(ctx, "storm-cloud", 0, 150, { id: "storm-mid", delay: 4 });
  for (const z of [40, 110, 180, 290, 350]) prefab(ctx, "rainbow-arch", 0, z);
  for (const [x, z] of [[-22, 60], [22, 120], [-22, 220], [22, 280], [-22, 350]])
    prefab(ctx, "cloud-puff", x, z);
  for (const [x, z] of [[24, 90], [-24, 160], [24, 300]])
    prefab(ctx, "floating-rock", x, z);
  prefab(ctx, "sky-lantern", -18, 395);
  prefab(ctx, "sky-lantern", 18, 395);
  keel(ctx, "keel-1", 80, 200);
  finishLevel(ctx, "Thunderhead Alley.json");
}

// --- Level 4: Tempest Spire (S-curves around the great storm) ---
{
  const ctx = makeLevel("Tempest Spire");
  solid(ctx, "ground", "g1", 40, 0, 100, 280, 300, { texture: MEADOW });
  solid(ctx, "ground", "g2", 140, 0, 280, 280, 240, { texture: MEADOW });
  straight(ctx, "r-s1", 0, -30, 0, 120);
  arc(ctx, "r-t1", 40, 120, 40, Math.PI, Math.PI / 2, 16, 10);
  straight(ctx, "r-s2", 40, 160, 140, 160);
  arc(ctx, "r-t2", 140, 200, 40, -Math.PI / 2, 0, 16, 10);
  straight(ctx, "r-s3", 180, 200, 180, 350);
  for (const [x, z] of [[0, 40], [0, 110], [20, 150], [60, 160], [120, 160], [168, 172], [180, 250], [180, 320]])
    checkpoint(ctx, x, z);
  checkpoint(ctx, 180, 345);
  prefab(ctx, "gold-star", 174, 250, { id: "gold-star-1", y: 2 });
  prefab(ctx, "rainbow-arch", 0, 10);
  prefab(ctx, "rainbow-arch", 100, 160, { yaw: Math.PI / 2 });
  prefab(ctx, "storm-cloud", 150, 195, { id: "storm-spire", delay: 8 });
  for (const [x, z] of [[-14, 60], [14, 100], [60, 144], [120, 176], [164, 230], [196, 290]])
    prefab(ctx, "storm-cloud", x, z);
  for (const [x, z] of [[-24, 80], [24, 130], [80, 190], [150, 150], [206, 250]])
    prefab(ctx, "cloud-puff", x, z);
  for (const [x, z] of [[20, 40], [140, 190], [160, 320]])
    prefab(ctx, "floating-rock", x, z);
  for (const [x, z] of [[-20, 120], [200, 280]])
    prefab(ctx, "sky-lantern", x, z);
  prefab(ctx, "zephyr-flag", 180, 365);
  keel(ctx, "keel-1", 40, 40);
  keel(ctx, "keel-2", 200, 300);
  finishLevel(ctx, "Tempest Spire.json");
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
