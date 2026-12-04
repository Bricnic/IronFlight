// Deterministic generator for the Buccaneer Bay Dream level.
// Usage: node scripts/generate-bay-dream.mjs
// Writes levels/official/buccaneer-bay/Buccaneer Bay Dream.json
// and prints ideal-line stats for medal tuning.
import { writeFileSync, mkdirSync } from "node:fs";

const DIR = "levels/official/buccaneer-bay";
mkdirSync(DIR, { recursive: true });
const OUT = `${DIR}/Buccaneer Bay Dream.json`;

const round2 = (n) => Math.round(n * 100) / 100;
const round4 = (n) => Math.round(n * 10000) / 10000;

const level = {
  name: "Buccaneer Bay Dream",
  mode: "race",
  spawn: { x: 0, y: 2, z: -20, yaw: 0 },
  checkpoints: [],
  solids: [],
  prefabs: [],
  medals: { gold: 100, silver: 150, bronze: 220 },
  limit: 300,
  backgroundTemplate: "buccaneer-bay",
  forceNight: true,
};

function checkpoint(x, z, y) {
  level.checkpoints.push(y === undefined ? { x, z } : { x, y, z });
}

function solid(kind, id, x, yTop, z, w, d, o = {}) {
  const h = o.h ?? 1.2;
  level.solids.push({
    id, kind,
    x: round2(x), y: round2(yTop - h / 2), z: round2(z),
    w: round2(w), h, d: round2(d),
    ...(o.yaw === undefined ? {} : { yaw: round4(o.yaw) }),
    ...(o.angle === undefined ? {} : { angle: round4(o.angle) }),
    color: o.color ?? 0xffffff,
    ...(o.texture === undefined ? {} : { texture: o.texture }),
  });
}

let prefabSeq = 0;
function prefab(kind, x, z, o = {}) {
  prefabSeq += 1;
  level.prefabs.push({
    id: o.id ?? `${kind}-${prefabSeq}`,
    kind, x: round2(x), z: round2(z),
    ...(o.y === undefined ? {} : { y: round2(o.y) }),
    ...(o.yaw === undefined ? {} : { yaw: round4(o.yaw) }),
    ...(o.scale === undefined ? {} : { scale: o.scale }),
    ...(o.resizeScale === undefined ? {} : { resizeScale: o.resizeScale }),
    ...(o.delay === undefined ? {} : { delay: o.delay }),
  });
}

// ---------------------------------------------------------------- course
const BEACH = "coast_sand_rocks_02";
const PLANKS = "dock_planks_01";
const ROAD_TINT = 0xc9a06a;

// Ground slabs (tops at y=0): the flight gap z 505..565 has no ground.
solid("ground", "g-leg1", 0, 0, 130, 170, 340, { texture: BEACH });
solid("ground", "g-court", 0, 0, 380, 260, 160, { texture: BEACH });
solid("ground", "g-leg2", 0, 0, 482.5, 170, 45, { texture: BEACH });
solid("ground", "g-land", 0, 0, 632.5, 170, 135, { texture: BEACH });
// Shark water glimmering at the bottom of the strait.
solid("slime", "shark-strait", 0, -6, 535, 120, 60, { h: 1, color: 0x1a6a9a });

function trackRun(id, x0, z0, x1, z1, w = 16) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(len / 16));
  const yaw = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i < n; i++) {
    const ax = round2(x0 + ((x1 - x0) * i) / n), az = round2(z0 + ((z1 - z0) * i) / n);
    const bx = round2(x0 + ((x1 - x0) * (i + 1)) / n), bz = round2(z0 + ((z1 - z0) * (i + 1)) / n);
    solid("road", `${id}-${i}`, (ax + bx) / 2, 0.05, (az + bz) / 2, w,
      round2(Math.hypot(bx - ax, bz - az) - 0.04), {
        h: 0.06, color: ROAD_TINT, texture: PLANKS,
        ...(yaw === 0 ? {} : { yaw }),
      });
  }
}
trackRun("r-leg1", 0, -30, 0, 300);
trackRun("r-arc-a", 12.6, 330, 42.4, 365);
trackRun("r-arc-b", 42.4, 395, 12.6, 430);
trackRun("r-leg2", 0, 445, 0, 505);
trackRun("r-land", 0, 565, 0, 695);

// Launch ramp before the strait.
solid("ramp", "kicker", 0, 1.5, 495, 12, 14, { h: 1, color: 0x6b4a26, angle: -0.35 });
// Cliff walls lining the strait.
for (const side of [-1, 1])
  for (let i = 0; i < 4; i++)
    solid("barrier", `cliff-${side}-${i}`, side * 22, 0, 512.5 + i * 15, 8, 15, {
      h: 14, color: 0x6a6f75,
    });

checkpoint(0, 60);
checkpoint(-8, 120);
checkpoint(8, 180);
checkpoint(0, 250);
checkpoint(0, 330);
checkpoint(55, 380);
checkpoint(0, 430);
checkpoint(0, 480);

// Air gate over the gap as a tall checkpoint prefab (height 24),
// followed by the last two gates as prefabs to preserve gate order.
prefab("checkpoint", 0, 535, { id: "gate-air", y: 12, resizeScale: 3 });
prefab("checkpoint", 0, 600, { id: "gate-600", y: 8, resizeScale: 2 });
prefab("checkpoint", 0, 665, { id: "gate-665" });

// ------------------------------------------------------------- pickups
prefab("wings", 4, 180, { id: "wings-1", y: 2 });
prefab("gold-star", 0, 535, { id: "gold-star-1", y: 14 });

// ---------------------------------------------------------------- decor
// Flanking batteries salute the runway; krakens nest off the racing line.
for (const [x, z, yaw] of [[-16, 100, 0], [16, 200, Math.PI]])
  prefab("cannon", x, z, { yaw });
for (const [x, z] of [[-12, 300], [12, 450]])
  prefab("kraken-tentacle", x, z);
for (const [x, z] of [[-26, 60], [26, 140], [-26, 250], [26, 330], [-30, 470], [26, 610]])
  prefab("palm-tree", x, z);
for (const [x, z] of [[-14, 572], [14, 572]])
  prefab("pirate-mast", x, z);
for (const [x, z] of [[-34, 150], [36, 240], [-36, 420], [38, 560]])
  prefab("ship-hull", x, z, { yaw: 0.2 });
for (const [x, z] of [[-18, 170], [18, 320], [-18, 460], [18, 630]])
  prefab("treasure-chest", x, z);
prefab("dock-crane", -30, 380, { yaw: 0.4 });
prefab("skull-rock", 30, 660);

// Medals from the ground ideal line with flight headroom.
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

writeFileSync(OUT, JSON.stringify(level, null, 2) + "\n");
console.log(`ideal ${ideal.toFixed(1)}s over ${poly.toFixed(0)}u, ${level.solids.length} solids, ${level.prefabs.length} prefabs, medals ${level.medals.gold}/${level.medals.silver}/${level.medals.bronze}`);
