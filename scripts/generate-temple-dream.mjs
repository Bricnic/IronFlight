// Deterministic generator for the Lost Temple Expedition Dream level.
// Usage: node scripts/generate-temple-dream.mjs
// Writes levels/official/lost-temple/Lost Temple Expedition Dream.json
// and prints ideal-line stats for medal tuning.
import { writeFileSync, mkdirSync } from "node:fs";

const DIR = "levels/official/lost-temple";
mkdirSync(DIR, { recursive: true });
const OUT = `${DIR}/Lost Temple Expedition Dream.json`;

const round2 = (n) => Math.round(n * 100) / 100;
const round4 = (n) => Math.round(n * 10000) / 10000;

const level = {
  name: "Lost Temple Expedition Dream",
  mode: "race",
  spawn: { x: 0, y: 2, z: -20, yaw: 0 },
  checkpoints: [],
  solids: [],
  prefabs: [],
  medals: { gold: 100, silver: 150, bronze: 220 },
  limit: 300,
  backgroundTemplate: "lost-temple",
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
  });
}

// ---------------------------------------------------------------- course
const JUNGLE = "brown_mud_leaves_01";
const STONE_ROAD = "temple_stone_01";
const ROAD_TINT = 0x9aa578;

// Ground slabs (tops at y=0): the flight gap z 505..565 has no ground.
solid("ground", "g-leg1", 0, 0, 130, 150, 340, { texture: JUNGLE });
solid("ground", "g-court", 0, 0, 380, 260, 160, { texture: JUNGLE });
solid("ground", "g-leg2", 0, 0, 482.5, 150, 45, { texture: JUNGLE });
solid("ground", "g-land", 0, 0, 632.5, 150, 135, { texture: JUNGLE });
// Quicksand lake glimmering at the bottom of the gorge.
solid("slime", "sand-gorge", 0, -6, 535, 120, 60, { h: 1, color: 0xc2a15a });

function trackRun(id, x0, z0, x1, z1, w = 16) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(len / 16));
  const yaw = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i < n; i++) {
    const ax = round2(x0 + ((x1 - x0) * i) / n), az = round2(z0 + ((z1 - z0) * i) / n);
    const bx = round2(x0 + ((x1 - x0) * (i + 1)) / n), bz = round2(z0 + ((z1 - z0) * (i + 1)) / n);
    solid("road", `${id}-${i}`, (ax + bx) / 2, 0.05, (az + bz) / 2, w,
      round2(Math.hypot(bx - ax, bz - az) - 0.04), {
        h: 0.06, color: ROAD_TINT, texture: STONE_ROAD,
        ...(yaw === 0 ? {} : { yaw }),
      });
  }
}
trackRun("r-leg1", 0, -30, 0, 300);
trackRun("r-arc-a", 12.6, 330, 42.4, 365);
trackRun("r-arc-b", 42.4, 395, 12.6, 430);
trackRun("r-leg2", 0, 445, 0, 505);
trackRun("r-land", 0, 565, 0, 695);

// Launch ramp before the gorge.
solid("ramp", "kicker", 0, 1.5, 495, 12, 14, { h: 1, color: 0x9a917f, angle: -0.35 });
// Cliff walls lining the gorge.
for (const side of [-1, 1])
  for (let i = 0; i < 4; i++)
    solid("barrier", `cliff-${side}-${i}`, side * 22, 0, 512.5 + i * 15, 8, 15, {
      h: 14, color: 0x6e685a,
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
prefab("jungle-arch", 0, 8);
for (const [x, z] of [[-24, 60], [24, 100], [-24, 250], [24, 290], [-30, 470], [30, 600], [-26, 650]])
  prefab("temple-pillar", x, z);
for (const [x, z] of [[-14, 572], [14, 572]])
  prefab("temple-pillar", x, z);
for (const [x, z] of [[-34, 150], [36, 240], [-36, 420], [38, 560]])
  prefab("idol-head", x, z);
for (const [x, z] of [[-20, 90], [20, 210], [-20, 350], [20, 450]])
  prefab("vine-gate", x, z);
for (const [x, z] of [[-30, 40], [30, 130], [-32, 280], [32, 380], [30, 640], [-28, 690]])
  prefab("ruin-wall", x, z, { yaw: 0.4 });
for (const [x, z] of [[-18, 330], [18, 430]])
  prefab("sun-disc", x, z);
for (const [x, z] of [[20, 70], [-20, 200]]) prefab("boulder", x, z, { yaw: 0 });
solid("slime", "sand-1", -40, 0.12, 120, 22, 26, { h: 0.3, color: 0xc2a15a });
solid("slime", "sand-2", -55, 0.12, 440, 22, 26, { h: 0.3, color: 0xc2a15a });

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
