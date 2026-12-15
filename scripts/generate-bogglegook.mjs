// Bogglegook: toybox race from the a55e2734 reference photo.
// Start straight through a smashable toy-brick wall, east dogleg, elevated
// ring around the chomp spinosaurus with ramps down, kicker jump over a
// cactus blockade (gold star tucked in the side cluster), a screw-field,
// then the elevated flame road to the finish. Lava floor throughout.
// Usage: node scripts/generate-bogglegook.mjs [--out <file>]
import { writeFileSync } from "node:fs";

const TILE_H = 1.3;
const RAINBOW = [1277585, 11877689, 15925504, 2699334, 3109334, 8087254, 14716972];
let colorAt = 0;
const paint = () => RAINBOW[colorAt++ % RAINBOW.length];

const solids = [];
const tile = (id, x, y, z, w, d, color) =>
  solids.push({ id, kind: "tile", x, y, z, w, h: TILE_H, d, color: color ?? paint() });
const ramp = (id, x, y, z, w, d, yaw, angle, color) =>
  solids.push({ id, kind: "ramp", x, y, z, w, h: 1.15, d, color: color ?? paint(), yaw, angle });
const barrier = (id, x, y, z, w, d) =>
  solids.push({ id, kind: "barrier", x, y, z, w, h: 2, d, color: 0xf4f1e6 });

// Lava floor: the wooden table is lava.
solids.push({
  id: "lava-lake", name: "Lava lake", kind: "lava",
  x: 5, y: -1, z: 215, w: 270, h: 1, d: 540,
  color: 16734751, locked: true,
});

// Section A: start straight (top 9.0), z 440 -> 330.
for (const z of [429, 407, 385, 363, 341]) {
  tile(`start-w-${z}`, -5.5, 8.35, z, 11, 22);
  tile(`start-e-${z}`, 5.5, 8.35, z, 11, 22);
}
// Section B: east straight (top 9.02), x 0 -> 70.
for (const x of [11, 33, 55]) tile(`east-${x}`, x, 8.37, 330, 22, 22);
tile("corner-se", 70, 8.39, 330, 26, 22);
// Section C: dino loop approach (top 9.06).
tile("loop-ap-w", 64.5, 8.41, 315, 11, 30);
tile("loop-ap-e", 75.5, 8.41, 315, 11, 30);
// Entry ramp up: top 9 -> 13 heading -z (local +z dips down).
ramp("loop-up", 70, 10.425, 292, 22, 16, Math.PI, -0.245);
// Elevated ring (top ~13.0) around the jaws, R=15. Heavy tile overlaps
// stall the footprint clipper, so each tile steps 6mm (past the 5mm scan
// epsilon) like the staggered Screwball slabs.
const RC = { x: 70, z: 265 };
for (let i = 0; i < 10; i++) {
  const a = (i / 10) * Math.PI * 2;
  tile(
    `ring-${i}`,
    RC.x + 15 * Math.sin(a), 12.35 + i * 0.006, RC.z + 15 * Math.cos(a), 14, 14,
  );
  solids[solids.length - 1].yaw = a + Math.PI / 2;
}
// Dino island (clear of the ring road inner edge).
tile("dino-island", RC.x, 12.35, RC.z, 10, 10);
// Guard rails both sides of the ring (the photo loop is railed); staggered
// like the tiles so the rail overlaps scan clean.
for (let i = 0; i < 10; i++) {
  const a = (i / 10) * Math.PI * 2;
  // Rail long axis is local X: yaw = a lays it tangent (a + PI/2 would
  // spoke it radially across the road).
  const yaw = a;
  // Outer rail gaps at the entry (south) and exit (north) ramps.
  if (i !== 0 && i !== 5) {
    solids.push({
      id: `ring-rail-o-${i}`, kind: "barrier",
      x: RC.x + 22.5 * Math.sin(a), y: 14.5 + i * 0.006, z: RC.z + 22.5 * Math.cos(a),
      w: 15, h: 3, d: 1, color: 0xf4f1e6, yaw,
    });
  }
  // Inner rails run chord-short (w=5 over 4.6 chord gaps): full-length
  // segments would stab their ends past R=10 into the roadway.
  solids.push({
    id: `ring-rail-i-${i}`, kind: "barrier",
    x: RC.x + 7.5 * Math.sin(a), y: 14.5 + (i + 10) * 0.006, z: RC.z + 7.5 * Math.cos(a),
    w: 5, h: 3, d: 1, color: 0xf4f1e6, yaw,
  });
}
// Exit ramp down: top 13 -> 9 heading -z.
ramp("loop-down", 70, 10.425, 238, 22, 16, Math.PI, 0.245);
// Section D: cactus straight (top 9.08), z 230 -> 140.
for (const z of [215, 185, 155]) {
  tile(`cactus-w-${z}`, 64.5, 8.43, z, 11, 30);
  tile(`cactus-e-${z}`, 75.5, 8.43, z, 11, 30);
}
// Kicker over the cactus blockade: lip top ~12.2 heading -z.
ramp("cactus-kicker", 70, 10.025, 204, 14, 10, Math.PI, -0.31);
// Star apron beside the cluster.
tile("star-apron", 90, 8.45, 199, 18, 18);
// Section E: screw straight (top 9.12), z 140 -> 90.
for (const z of [125, 95]) {
  tile(`screw-w-${z}`, 64.5, 8.47, z, 11, 30);
  tile(`screw-e-${z}`, 75.5, 8.47, z, 11, 30);
}
// Section F: west straight (top 9.14) then the flame climb.
tile("corner-fw", 70, 8.49, 90, 26, 26);
tile("west-44", 44, 8.51, 90, 26, 22);
tile("west-18", 18, 8.51, 90, 26, 22);
// Flame ramp up: top 9 -> 13 heading -x (local +z dips down).
ramp("flame-up", -5, 10.425, 90, 22, 20, Math.PI / 2, 0.1973);
// Flame flat (top 13.0), narrowed to 10 wide so the burn is unavoidable.
tile("flame-23", -23, 12.35, 90, 16, 10);
tile("flame-39", -39, 12.35, 90, 16, 10);
barrier("flame-rail-n", -31, 14.5, 83.5, 32, 1);
barrier("flame-rail-s", -31, 14.5, 96.5, 32, 1);

const prefabs = [];
const put = (p) => prefabs.push(p);
// Toy-brick wall across the start straight.
[-9, -6, -3, 0, 3, 6, 9].forEach((x, i) =>
  put({ id: `wall-${i}`, kind: "wall-piece", x, y: 9, z: 396, scale: i % 2 ? 1.25 : 1 }),
);
put({ id: "barrel-1", kind: "barrel", x: -9, y: 9, z: 368 });
put({ id: "barrel-2", kind: "barrel", x: 9, y: 9, z: 368 });
// Chomp dinosaur on the island, facing the ring entry.
put({ id: "chomp-spino", kind: "spinosaurus", x: RC.x, y: 13, z: RC.z, yaw: 0, scale: 2 });
// Cactus blockade across the road.
put({ id: "cactus-1", kind: "cacti-patch", x: 64, y: 9, z: 195 });
put({ id: "cactus-2", kind: "cacti-patch", x: 70, y: 9, z: 195 });
put({ id: "cactus-3", kind: "cacti-patch", x: 76, y: 9, z: 195 });
// Side cluster hiding the star.
put({ id: "cactus-4", kind: "cacti-patch", x: 89, y: 9, z: 194 });
put({ id: "cactus-5", kind: "cacti-patch", x: 89, y: 9, z: 204 });
put({ id: "cactus-6", kind: "cacti-patch", x: 95, y: 9, z: 199 });
put({ id: "gold-star-1", kind: "gold-star", x: 86, y: 10.5, z: 199 });
// Screw-field on the screws straight.
put({ id: "screw-1", kind: "screw-field", x: 70, y: 9.05, z: 118 });
// Flame road: two unavoidable burn rows plus two flanked decor patches.
put({ id: "flames-1", kind: "road-flames", x: -22, y: 13.05, z: 90 });
put({ id: "flames-2", kind: "road-flames", x: -30, y: 13.05, z: 90 });
put({ id: "flames-3", kind: "road-flames", x: 30, y: 9.05, z: 321 });
put({ id: "flames-4", kind: "road-flames", x: 48, y: 9.05, z: 339 });

const level = {
  name: "Bogglegook",
  mode: "race",
  spawn: { x: 0, y: 10.1, z: 425, yaw: Math.PI },
  checkpoints: [
    { name: "Blockade", x: 0, y: 10, z: 350 },
    { name: "Jaws Loop", x: 70, y: 10, z: 222 },
    { name: "Finish", x: -42, y: 14, z: 90 },
  ],
  solids,
  prefabs,
  medals: { gold: 58, silver: 85, bronze: 120 },
  limit: 240,
  backgroundTemplate: "toybox-volcano",
};

const out = process.argv.includes("--out")
  ? process.argv[process.argv.indexOf("--out") + 1]
  : "levels/official/toybox-adventures/Bogglegook.json";
writeFileSync(out, JSON.stringify(level, null, 2) + "\n");
console.log(`wrote ${out}: ${solids.length} solids, ${prefabs.length} prefabs`);
