// Deterministic generator for the Egyptian Empire dream level.
// Usage: node scripts/generate-digital-dream.mjs
// Writes levels/official/egyptian-empire/Egyptian Empire Dream.json.
import { writeFileSync, mkdirSync } from "node:fs";

const DIR = "levels/official/egyptian-empire";
const OUT = `${DIR}/Egyptian Empire Dream.json`;
mkdirSync(DIR, { recursive: true });

const round2 = (n) => Math.round(n * 100) / 100;
const round4 = (n) => Math.round(n * 10000) / 10000;

const GROUND = "canyon_sand_01";
const GROUND_TINT = 0xc89858;
const ROAD_TEX = "temple_stone_01";
const ROAD_TINT = 0x9a7a4a;

const level = {
  name: "Egyptian Empire Dream",
  mode: "race",
  spawn: { x: 0, y: 2, z: -20, yaw: 0 },
  checkpoints: [],
  solids: [],
  prefabs: [],
  medals: { gold: 100, silver: 150, bronze: 220 },
  limit: 300,
  backgroundTemplate: "egyptian-empire",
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
    ...(o.lightLumens === undefined ? {} : { lightLumens: o.lightLumens }),
    ...(o.lightColor === undefined ? {} : { lightColor: o.lightColor }),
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
    ...(o.delay === undefined ? {} : { delay: o.delay }),
    ...(o.resizeScale === undefined ? {} : { resizeScale: o.resizeScale }),
  });
}

// Ground slabs (tops at y=0): the flight gap z 505..565 has no ground.
solid("ground", "g-leg1", 0, 0, 130, 170, 340, { texture: GROUND, color: GROUND_TINT });
solid("ground", "g-court", 0, 0, 380, 260, 160, { texture: GROUND, color: GROUND_TINT });
solid("ground", "g-leg2", 0, 0, 482.5, 170, 45, { texture: GROUND, color: GROUND_TINT });
solid("ground", "g-land", 0, 0, 632.5, 170, 135, { texture: GROUND, color: GROUND_TINT });

function trackRun(id, x0, z0, x1, z1, w = 16) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(len / 16));
  const yaw = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i < n; i++) {
    const ax = round2(x0 + ((x1 - x0) * i) / n), az = round2(z0 + ((z1 - z0) * i) / n);
    const bx = round2(x0 + ((x1 - x0) * (i + 1)) / n), bz = round2(z0 + ((z1 - z0) * (i + 1)) / n);
    solid("road", `${id}-${i}`, (ax + bx) / 2, 0.05, (az + bz) / 2, w,
      round2(Math.hypot(bx - ax, bz - az) - 0.04), {
        h: 0.06, color: ROAD_TINT, texture: ROAD_TEX,
        ...(yaw === 0 ? {} : { yaw }),
      });
  }
}
trackRun("r-leg1", 0, -30, 0, 300);
trackRun("r-arc-a", -12.6, 330, -42.4, 365);
trackRun("r-arc-b", -42.4, 395, -12.6, 430);
trackRun("r-leg2", 0, 445, 0, 505);
trackRun("r-land", 0, 565, 0, 695);

// Launch ramp before the gap.
solid("ramp", "kicker", 0, 1.5, 495, 12, 14, { h: 1, color: 0x8a6a45, angle: -0.35 });
// Obelisk towers lining the gap.
for (const side of [-1, 1])
  for (let i = 0; i < 3; i++)
    prefab("sun-obelisk", side * 20, 515 + i * 18, { scale: 1.25 });

checkpoint(0, 60);
checkpoint(8, 120);
checkpoint(-8, 180);
checkpoint(0, 250);
checkpoint(0, 330);
checkpoint(-55, 380);
checkpoint(0, 430);
checkpoint(0, 480);

// Air gate over the gap as a tall checkpoint prefab (height 24),
// followed by the last two gates as prefabs to preserve gate order.
prefab("checkpoint", 0, 535, { id: "gate-air", y: 12, resizeScale: 3 });
prefab("checkpoint", 0, 600, { id: "gate-600", y: 14, resizeScale: 3 });
prefab("checkpoint", 0, 665, { id: "gate-665", y: 20, resizeScale: 3 });

// ------------------------------------------------------------- pickups
prefab("wings", -4, 180, { id: "wings-1", y: 2 });
prefab("gold-star", -8, 540, { id: "gold-star-1", y: 12 });

// ---------------------------------------------------------------- hazards
prefab("anubis-sweeper", -7, 250, { id: "sweeper-dream", delay: 1.5 });
prefab("sandstone-crusher", 14, 460, { id: "gate-dream" });
prefab("scarab-mortar", -20, 330, { id: "mortar-dream", yaw: Math.PI });

// ---------------------------------------------------------------- decor
prefab("pharaoh-statue", 40, 8, { yaw: Math.PI / 2 });
prefab("desert-palm", -40, 610);
prefab("pharaoh-statue", 60, 344, { scale: 1.25 });
prefab("desert-palm", -60, 470, { scale: 1.25 });
prefab("sun-obelisk", -14, 60, { id: "obelisk-dream" });
for (const [x, z, s] of [[26, 60, 1.25], [-26, 120, 1], [26, 300, 1.5], [-26, 610, 1.5], [24, 660, 1]])
  prefab("sun-obelisk", x, z, s === 1 ? {} : { scale: s });
for (const [x, z] of [[16, 150], [-16, 220], [16, 420]])
  prefab("sandstone-column", x, z);
prefab("sandstone-column", -34, 200);
prefab("sandstone-column", 36, 450, { scale: 1.25 });
for (const [x, z] of [[22, 100], [-22, 380]])
  prefab("desert-palm", x, z);
// Floating ruins over the flight gap.
prefab("sun-obelisk", 12, 540, { id: "float-obelisk-1", y: 16, scale: 1.5 });
prefab("sun-obelisk", -14, 555, { id: "float-obelisk-2", y: 20 });
prefab("sandstone-column", -20, 600, { id: "float-column", y: 22, scale: 1.25 });

// Pyramid landmarks flanking the lower legs (off the drive line).
for (const [id, px, pz] of [["pyr-dream-a", 60, 250], ["pyr-dream-b", -60, 100]]) {
  for (let i = 0; i < 6; i++) {
    const w = 36 - (i * 36) / 7;
    solid("barrier", `${id}-t${i}`, px, 2 + i * 2.4, pz, w, w, {
      h: 2.4, color: 0xc89858, texture: "temple_stone_01",
    });
  }
  solid("barrier", `${id}-cap`, px, 2 + 5 * 2.4 + 1.6, pz, 3, 3, {
    h: 1.6, color: 0xd8a428, texture: "temple_stone_01",
  });
}

// ---------------------------------------------------------- smashables
prefab("scarab-idol", -2, 60, { id: "cube-d1" });
prefab("canopic-jar", 2, 140, { id: "chip-d2" });
prefab("canopic-jar", -32, 360, { id: "chip-dream" });
prefab("sign", 0, 470, { id: "sign-dream" });
prefab("barrel", 4, 620, { id: "barrel-dream" });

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
