// Stormfall Canyon, tracing the sketch in plan view (+X east, +Z south).
// Run from the repository root with node scripts/generate-stormfall.mjs.
import { writeFileSync } from "node:fs";

const level = {
  name: "Stormfall Canyon",
  backgroundTemplate: "desert-mesas",
  mode: "race",
  spawn: { x: 158, y: 2, z: -84, yaw: Math.atan2(-30, 6) },
  checkpoints: [],
  solids: [],
  prefabs: [],
  medals: { gold: 55, silver: 82, bronze: 120 },
  limit: 180,
  fallY: 3.5,
};
const main = [
  [171, -86.6],
  [129, -78],
  [98, -70],
  [78, -62],
  [53, -62],
  [22, -62],
  [-16, -62],
  [-60, -54],
  [-111, -44],
  [-143, -37],
  [-157, -29],
  [-165, -13],
  [-164, 13],
  [-157, 39],
  [-164, 65],
  [-157, 88],
  [-141, 112],
  [-127, 123],
  [-111, 122],
  [-90, 110],
  [-64, 87],
  [-50, 72],
];
const falls = [
  [2, -49],
  [2, -5],
  [-4, 9],
  [-16, 16],
  [-39, 16],
  [-50, 21],
  [-54, 31],
  [-54, 40],
];
const spur = [
  [66, -49],
  [66, 53],
];
const direction = ([x, z], [u, v]) => Math.atan2(u - x, v - z);
const round = (n) => Math.round(n * 1e5) / 1e5;
function deck(id, vertices) {
  const xs = vertices.map((p) => p[0]),
    zs = vertices.map((p) => p[1]);
  const x = (Math.min(...xs) + Math.max(...xs)) / 2,
    z = (Math.min(...zs) + Math.max(...zs)) / 2;
  const outline = {
    x,
    z,
    w: Math.max(...xs) - Math.min(...xs),
    d: Math.max(...zs) - Math.min(...zs),
    footprint: vertices.map(([u, v]) => ({ x: u - x, z: v - z })),
  };
  level.solids.push(
    { id, kind: "road", ...outline, y: -0.6, h: 1.2, texture: "red_bricks", color: 0xc57572 },
    {
      id: id + "-cliff",
      kind: "ground",
      ...outline,
      y: -15.6,
      h: 28.8,
      texture: "rock_06",
      color: 0xba7852,
    },
  );
}
// Share the miter at each vertex. All deck prisms face world north, so
// brick courses stay continuous across bends and both T junctions.
function trace(name, path, halfWidth) {
  const edges = path.map(([x, z], i) => {
    const a = direction(path[Math.max(0, i - 1)], path[Math.max(1, i)]);
    const b = i === path.length - 1 ? a : direction(path[i], path[i + 1]);
    const nx = (Math.cos(a) + Math.cos(b)) / (1 + Math.cos(a - b));
    const nz = -(Math.sin(a) + Math.sin(b)) / (1 + Math.cos(a - b));
    return [-halfWidth, halfWidth].map((r) => [x + nx * r, z + nz * r]);
  });
  for (let i = 1; i < edges.length; i++)
    deck(name + "-" + i, [...edges[i - 1], ...edges[i].slice().reverse()]);
}
trace("rim", main, 13);
trace("falls", falls, 10);
trace("fumarole", spur, 12);
deck("overlook", [
  [54, -25],
  [54, -2],
  [32, 4],
  [32, -17],
]);
function gate(name, x, z, yaw) {
  level.checkpoints.push({ name, x, y: 2, z, yaw });
}
gate("Thunderhead", 111, -73.35, direction(main[1], main[2]));
gate("Twin Forks", 33, -62, -Math.PI / 2);
gate("Red Mesa", -75, -51.06, direction(main[7], main[8]));
gate("Cactus Wash", -164.5, 0, direction(main[11], main[12]));
gate("Lightning Bend", -160, 78, direction(main[14], main[15]));
gate("Canyon Rim", -76, 97.6, direction(main[19], main[20]));
function place(kind, x, z, yaw = 0, y = 0, extra = {}) {
  const id = kind + "-" + (level.prefabs.filter((p) => p.kind === kind).length + 1);
  level.prefabs.push({ id, kind, x, y, z, yaw, ...extra });
}
// Broad cells over the three bands of the drawing. Strike across each
// straight, then turn the storm with the descent around the western rim.
for (const [x, z, yaw, delay] of [
  [143, -73, 1.29, 1.8],
  [75, -48, 1.65, 2.9],
  [-26, -47, 1.36, 1.3],
  [-148, -31, 2.15, 1.9],
  [-143, 33, -0.16, 2.35],
  [-111, 116, 2.16, 1.35],
  [-39, 29, 0.5, 1.6],
  [64, 32, -0.2, 2.6],
])
  place("laser-storm", x, z, yaw, 0, { delay });
function butte(id, x, z, r, top) {
  const footprint = Array.from({ length: 10 }, (_, i) => ({
    x: r * Math.sin((i * Math.PI) / 5),
    z: r * Math.cos((i * Math.PI) / 5),
  }));
  level.solids.push({
    id,
    kind: "ground",
    x,
    z,
    y: (top - 30) / 2,
    w: r * 2,
    d: r * 2,
    h: top + 30,
    footprint,
    texture: "rock_06",
    color: 0xbe8866,
  });
}
butte("caldera", 10, 73, 25, 0);
place("slime-volcano", 10, 73, 0, 0, {
  spots: [
    { x: 54, z: -53 },
    { x: -39, z: -57 },
    { x: -99, z: 36 },
  ],
});
// Water flows over the open end of the inner spur. Keep the rock backs
// under the deck so nothing blocks a car rolling off the edge.
for (const x of [-59, -49]) place("waterfall", x, 39.5, 0, -14.35, { variant: { depth: 1.35 } });
level.solids.push({
  id: "plunge-pool",
  kind: "ground",
  x: -54,
  y: -14.9,
  z: 54,
  w: 35,
  d: 38,
  h: 1.6,
  texture: "blue_plaster_wall",
  color: 0x1295b8,
  footprint: Array.from({ length: 20 }, (_, i) => ({
    x: 17.5 * Math.sin((i * Math.PI) / 10),
    z: 19 * Math.cos((i * Math.PI) / 10),
  })),
});
for (const [i, [x, z, r, y]] of [
  [145, -26, 11, 5],
  [97, -102, 17, 13],
  [28, -105, 21, 9],
  [-46, -101, 13, 4],
  [-111, -83, 15, 10],
  [-198, -41, 17, 15],
  [-205, 31, 18, 6],
  [-100, 0, 17, 7],
  [-108, 58, 15, 11],
  [-182, 123, 16, 9],
  [-110, 162, 14, 6],
  [-31, 127, 14, 9],
  [105, 18, 11, 7],
  [104, 82, 21, 15],
].entries()) {
  butte("outcrop-" + i, x, z, r, y);
  place("mesa-rock", x, z, i * 1.7, y);
  if (i % 2 === 0) place("cacti-patch", x + 8, z - 2, i, y);
}
place("water-tower", 97, -91, 0.3, 13);
place("windmill-pump", -98, 67, -0.4, 11);
place("windmill-pump", -194, -30, 0.8, 15);
place("canyon-arch", 136, -79.4, direction(main[0], main[1]));
place("trail-arch", -119, -42.25, direction(main[8], main[9]));
place("canyon-arch", -162, 58, 0);
place("compass-rock", 39, -10);
for (const [i, [x, z]] of [
  [150, -74],
  [123, -85],
  [100, -62],
  [87, -74],
  [51, -70],
  [18, -54],
  [-11, -70],
  [-42, -49],
  [-68, -61],
  [-97, -39],
  [-135, -47],
  [-153, -17],
  [-173, 5],
  [-152, 24],
  [-168, 49],
  [-151, 81],
  [-156, 104],
  [-130, 131],
  [-107, 110],
  [-89, 120],
  [-59, 69],
  [74, -31],
  [58, 2],
  [73, 16],
  [10, -26],
  [-6, -13],
  [-19, 9],
  [-33, 22],
].entries())
  place("cacti-patch", x, z, i * 0.64);
for (const [i, [x, z]] of [
  [145, -88],
  [122, -69],
  [94, -76],
  [81, -56],
  [53, -55],
  [23, -68],
  [-5, -55],
  [-36, -66],
  [-60, -47],
  [-88, -55],
  [-106, -38],
  [-143, -29],
  [-170, -11],
  [-155, 15],
  [-164, 38],
  [-156, 52],
  [-165, 80],
  [-140, 102],
  [-124, 116],
  [-111, 129],
  [-93, 105],
  [-68, 100],
  [60, -32],
  [73, -10],
  [58, 21],
  [10, -11],
  [-5, -32],
  [-39, 10],
  [-62, 29],
].entries()) {
  place(["barrel", "supply-crate", "wanted-sign", "gold-cart", "tnt-crate"][i % 5], x, z, i * 0.87);
  if (i % 5 === 0) place("barrel", x + 2.2, z + 0.4, i);
}
for (const [x, z] of [
  [131, -82],
  [78, -58],
  [1, -68],
  [-91, -43],
  [-161, -23],
  [-161, 29],
  [-161, 90],
  [-115, 118],
  [69, -17],
  [42, -7],
  [-19, 18],
])
  place("race-gift", x, z, 0, 1.9);
place("gold-gift", 66, 41, 0, 1.9);
for (const side of [-1, 1])
  for (const z of [30, 34, 38, 42, 46, 50]) place("nitro-barrel", 66 + side * 3.55, z);
place("gold-star", -54, 33, 0, 1.9);
const plates = [];
for (const z of [-4, 0, 4]) for (let x = -6; x <= 6; x += 2) plates.push([x, -1.9, z, 0.2 + z * 0.045]);
place("prize-teeth", -54, 33, 0, 1.9, { variant: { period: 3.5, plates } });
// The horizon mesas sit at Y=0. Raise the whole plateau above the
// valley floor so the falls land in water and the backdrop stays grounded.
// A fixed pair on the first straight demonstrates the charge and safe interval.
place("laser-storm", 125, -76.97, direction(main[1],main[2]), 0, {
  name: "First crossing", variant: { width: 26 }, delay: 0.3,
});
const elevation = 14.5;
for (const p of [level.spawn, ...level.checkpoints, ...level.prefabs, ...level.solids])
  p.y += elevation;
level.solids.push({
  id: "valley-floor",
  kind: "ground",
  x: 0,
  y: -1,
  z: 0,
  w: 1150,
  d: 1150,
  h: 2,
  texture: "canyon_sand_01",
  color: 0xb99069,
});
for (const [i, [x, z]] of [
  [-74, 51],
  [-68, 70],
  [-35, 64],
  [-28, 7],
  [18, 16],
  [-124, 24],
  [52, 83],
  [114, -30],
].entries()) {
  place(i % 3 === 0 ? "mesa-rock" : "cacti-patch", x, z, i * 0.8, 0);
}
writeFileSync(
  "levels/official/outdoor-adventures/Stormfall Canyon.json",
  JSON.stringify(level, (_, v) => (typeof v === "number" ? round(v) : v), 2) + "\n",
);
