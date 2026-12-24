// Original heading scores. Each bearing holds through a gallery and blends
// into the next over a polygonal arc. All dimensions are in game units.
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
const scores = [
  [
    "Claim Jumper",
    120,
    [0, 38, 78, 51, -9, -62, -28, 17, 69, 41, 5],
    [3],
    "Dodge open shafts in the quarry and board the freight lift.",
  ],
  [
    "Gilded Fault",
    150,
    [0, -36, -82, -124, -61, 8, 55, 91, 46, 7, -49, -14, 48, 85],
    [5],
    "Follow the gold seam through torchlit terraces and mole beds.",
  ],
  [
    "Burrow Bend",
    180,
    [0, 43, 91, 130, 84, 22, 63, 114, 62, 0, -58, -87, -32, 7, -42, -96, -58],
    [2, 12],
    "Vault two broken galleries and outrun the burrowers.",
  ],
  [
    "Amethyst Drift",
    210,
    [
      0, -58, -18, 33, -12, -76, -111, -68, -6, 53, 114, 81, 25, -28, 20, 77,
      115, 148, 82, 29,
    ],
    [9],
    "Thread the violet galleries as the walls split open.",
  ],
  [
    "Powder Keg",
    240,
    [
      0, 39, -22, -84, -39, 24, -35, -96, -141, -78, -13, 35, 81, 24, -35, -1,
      63, 110, 54, -3, 51, 103, 64,
    ],
    [6, 15],
    "Read the skull signs and weave between powder stores.",
  ],
  [
    "The Long Drop",
    270,
    [
      0, -32, 23, 73, 132, 87, 48, 9, 57, 103, 153, 102, 61, 23, -26, -69, -20,
      31, -21, -76, -121, -69, -28, 27, 78, 31,
    ],
    [4, 18, 23],
    "Climb the shelves, then plunge past three abandoned shafts.",
  ],
  [
    "Heart of the Mountain",
    300,
    [
      0, 54, 101, 60, -7, -61, -113, -57, -8, 29, -20, -75, -126, -81, -24, 35,
      94, 130, 77, 14, -51, -9, 50, 113, 76, 21, 62, 121, 65,
    ],
    [5, 14, 24],
    "Race through the deepest crystal vaults and escape the swarm.",
  ],
  [
    "Magical Mines Nightmare",
    180,
    [0, -31, 17, 56, 20, -19, -54, -13, 37, -9, -61, -26, 26, 67, 19, -32, -7],
    [4, 12],
    "Strafe past rolling boulders. Reach the Sunstone on the left to destroy your pursuer.",
  ],
];
const { sin, cos, tan, PI, hypot } = Math;
const out = "levels/official/magical-mines",
  orderFile = "levels/official/order.json";
mkdirSync(out, { recursive: true });
const order = JSON.parse(readFileSync(orderFile)).filter(
  (o) => !o.file.includes("/magical-mines/"),
);
const distances = [3567, 4698, 5619, 6550, 7478, 8406, 9340, 5636];
const slug = (name) => name.toLowerCase().replaceAll(" ", "-");
for (const [
  n,
  [name, target, bearings, jumps, description],
] of scores.entries()) {
  const day = n === 0,
    chase = n === 7;
  // Floor stone, flame color and dominant crystals give each depth its own palette.
  const [floor, fire, gem] = [
    [0xffebcf, 0xff973e, undefined],
    [0xb3a6a1, 0xffad50, 0xffb627],
    [0xb5a49b, 0xff8242, 0x42e3bc],
    [0xa98acb, 0xff8960, 0xbd55ff],
    [0xbd8f82, 0xff681e, 0xff5740],
    [0x92a9cf, 0xffb966, 0x469aff],
    [0x9ea5ad, 0xff822e, 0x36f2d3],
    [0xb1909d, 0xff833c, 0xff4183],
  ][n];
  // Seed each course independently so regenerating an official file is stable.
  let seed = (n + 1) * 15839;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  // Long straight sections clear of jump approaches, portal rings and exits.
  const forks = [
    [18, 52],
    [35, 88],
    [46, 72],
    [37, 100, 145],
    [38, 87, 134, 180],
    [18, 62, 105, 148],
    [28, 92, 139, 230],
    [42, 108],
  ][n];
  const blastStations = [];
  const solids = [],
    prefabs = [],
    checkpoints = [],
    pieces = [];
  const lengths = bearings.map((_, i) => 1 + 0.13 * sin(i * 3.79 + n * 1.4));
  const arc = bearings
    .slice(1)
    .map((a, i) => Math.max(72, Math.abs(a - bearings[i]) * 2.35));
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  const unit = (distances[n] - sum(arc)) / sum(lengths);
  let x = 0,
    y = 0,
    z = -35,
    yaw = 0,
    station = 0;
  function at(offset, along, up = 0) {
    return {
      x: x + cos(yaw) * offset + sin(yaw) * along,
      y: y + up,
      z: z + cos(yaw) * along - sin(yaw) * offset,
      yaw,
    };
  }
  function prop(kind, off, d, h = 0, extra = {}) {
    prefabs.push({
      id: kind + "-" + prefabs.length,
      kind,
      ...at(off, d, h),
      ...(kind === "ore-cluster" &&
        gem !== undefined &&
        prefabs.length % 5 !== 0 && { lightColor: gem }),
      ...(kind === "mine-torch" && { lightColor: fire }),
      ...extra,
    });
  }
  function box(id, kind, off, d, h, w, depth, height, texture, extra = {}) {
    solids.push({
      id,
      kind,
      ...at(off, d, h),
      w,
      d: depth,
      h: height,
      color: 0xffffff,
      texture,
      ...extra,
    });
  }
  function trigger(id, script, off, d, h, w, depth, height) {
    box(id, "trigger", off, d, h, w, depth, height, undefined, {
      script,
      invisible: true,
      enableHitbox: false,
    });
  }
  function shaft(id, off, d, w, depth, drop, bridge = false, lava = false) {
    // Tuck the lining into the 1.2-unit deck and into the rock floor.
    // Stagger the inner faces slightly so the outer track wall never shimmers.
    const bottom = -drop - 0.25;
    // From the low lanes the sides of the bridge are exposed. Recess
    // successive layers inside the rims so the ramp, end wall, floor and
    // lava never share a side plane. The rims still overlap every layer.
    const insetWidth = (inset) => bridge ? w - 2 * inset : w;
    box(id + "-floor", "ground", off, d, -drop - 1, insetWidth(0.2), depth, 2, "mine_rock");
    for (const side of [-1, 1]) {
      const rim = bridge ? -0.26 : -0.95;
      const lip = bridge
        ? rim - 0.05
        : id.startsWith("chasm-") && side > 0
          ? rim - 5.2
          : rim;
      box(
        id + "-rim-" + side,
        "barrier",
        off + side * (w / 2 + (bridge ? -0.22 : 0.46)),
        d,
        (bottom + rim) / 2,
        bridge ? 0.4 : 1,
        depth + 0.4,
        rim - bottom,
        "mine_gold",
      );
      box(
        id + "-end-" + side,
        "barrier",
        off,
        d + side * (depth / 2 + 0.46),
        (bottom + lip) / 2,
        insetWidth(0.1),
        1,
        lip - bottom,
        "mine_rock",
      );
    }
    if (lava) {
      box(id + "-pool", "lava", off, d, -drop + 4, insetWidth(0.3), depth, 8);
      return;
    }
    trigger(
      id,
      "shaft.ts",
      off,
      d,
      -drop / 2 - 1.5,
      w - (bridge ? 2.4 : 0.3),
      depth - 0.3,
      drop - 3,
    );
  }
  function breach(sides, center, d, dy) {
    // At scale 1.25 the cracked face sits 1.5 units forward of its pivot.
    for (const side of sides)
      prop("millipede-wall", side * 16.44, center, (dy * center) / d - 2, {
        yaw: yaw - (side * PI) / 2,
        scale: 1.25,
      });
    return { sides, center };
  }
  function advance(d, dy = 0, gap = false, w = 30, off = 0) {
    pieces.push({ x, y, z, yaw, d, dy, w, off, gap, station });
    x += sin(yaw) * d;
    z += cos(yaw) * d;
    y += dy;
    station += d;
  }
  if (chase) {
    trigger("Pursuit", "nightmare.ts", 0, 35, 3, 30, 10, 12);
    prop("nightmare-centipede", 0, 9, 0, { name: "Pursuer", scale: 3 });
  }
  for (let i = 0; i < bearings.length; i++) {
    const last = i === bearings.length - 1;
    yaw = (bearings[i] * PI) / 180;
    const length = lengths[i] * unit;
    const side = (i + n) % 2 === 0 ? 1 : -1,
      sc = [1, 1.25, 1.5, 1.12][(i + n) % 4];
    if (!day || last) prop("mine-arch", 0, 13);
    if (i === 0) advance(35);
    const span = length - (i === 0 ? 35 : 0);
    const jump = jumps.includes(i);
    if (last) {
      // Looking down local +Z in the chase camera, +X is screen left.
      const starSide = [1, -1, 1, -1, 1, -1, -1, 1][n];
      advance(20);
      const cache = [72, 51, 84, 38, 63, 91, 48, 52][n];
      prop("gold-star", starSide * 9, cache, 2, { name: "Sunstone" });
      if (!chase)
        prop("warning-sign", starSide * (day ? 11 : 9), cache - 10, 0, {
          scale: 1.25,
        });
      // Keep the exit from the Sunstone clear of solid ore.
      prop("ore-cluster", starSide * 14.5, cache + 5, 0, { scale: 0.8 });
      advance(span - 20 - (day ? 18 : 0));
      if (day) {
        trigger("Board", "mine-train.ts", 0, 0, 3, 30, 5, 10);
        prop("mine-train", 0, 0, 0, { name: "Lift" });
        prop("mine-arch", 0, -37);
        checkpoints.push({ ...at(0, 95, -65), finish: true });
        const angle = Math.atan2(67, 95),
          trackLength = hypot(67, 95);
        for (const side of [-1, 1]) {
          box(
            "rail-" + side,
            "support",
            side * 2.68,
            47.5,
            -36.25,
            0.34,
            trackLength,
            0.4,
            undefined,
            { angle, color: 0x9d9183 },
          );
        }
        for (let tie = 0; tie < 33; tie++)
          box(
            "tie-" + tie,
            "support",
            0,
            tie * 3,
            -3.23 - (tie * 3 * 67) / 95,
            7,
            0.58,
            0.31,
            "bark_brown_01",
            { angle },
          );
        box(
          "pit-bed",
          "ground",
          0,
          48,
          -39.6,
          30,
          trackLength + 2,
          2,
          "mine_rock",
          { angle },
        );
        box("pit-back", "barrier", 0, 99, -57, 32, 2, 76, "mine_gems");
        advance(96, -67, true);
      } else {
        checkpoints.push({ ...at(0, -20, 2), finish: true });
        if (chase)
          box("terminus", "barrier", 0, -1, 10, 30, 2, 24, "mine_gems");
      }
      break;
    }
    if (jump) {
      advance(span * 0.37);
      prop("warning-sign", -12, 5);
      prop("warning-sign", 12, 5);
      // High-contrast takeoff markers sit above the ramp and have no collision.
      for (const dir of [-1, 1])
        for (let j = 0; j < 6; j++) {
          const dist = 7 + j * 4.8;
          box(
            "launch-" + i + "-" + dir + "-" + j,
            "support",
            dir * 11,
            dist,
            (dist * 4.1) / 36 + 0.055,
            1.85,
            2.7,
            0.07,
            undefined,
            {
              color: j % 2 ? 0xffba30 : 0x19121a,
              angle: -Math.atan2(4.1, 36),
              enableHitbox: false,
            },
          );
        }
      advance(36, 4.1);
      shaft("chasm-" + i, 0, 6, 30, 12, 85);
      advance(12, -5.2, true);
      advance(span * 0.63 - 48);
    } else if (day && [1, 4, 7, 9].includes(i)) {
      advance(span * 0.42);
      const opening = i % 2 ? 18 : 11;
      shaft(
        "quarry-" + i,
        side * (15 - opening / 2),
        14,
        opening,
        28,
        i % 2 ? 87 : 16,
      );
      prop("warning-sign", side * 8, -15);
      advance(28, 0, false, 30 - opening, (-side * opening) / 2);
      advance(span * 0.58 - 28);
    } else {
      const climb = (i + 2 * n) % 5 === 2;
      const dy = (climb ? 0.065 : day ? -0.105 : -0.135) * (span - 88);
      const type = chase
        ? [
            "nitro-barrel",
            "mine-rubble",
            "boulder",
            "rock",
            "skull",
            "tnt-pile",
          ][i % 6]
        : [
            "nitro-barrel",
            "mole-hole",
            "tnt-pile",
            "mine-rubble",
            "millipede-wall",
            "nitro-barrel",
            "tnt-pile",
          ][(i + n * 2) % 7];
      const hazard = day && type === "millipede-wall" ? "tnt-pile" : type;
      advance(20);
      const len = span - 88;
      const height = (d) => (dy * d) / len;
      const fork = forks.includes(pieces.length);
      if (fork) {
        blastStations.push(station + 25, station + len - 20);
      } else if (hazard === "rock")
        box(
          "block-" + i,
          "barrier",
          side * 3,
          len * 0.5,
          height(len * 0.5) + 4,
          14,
          6,
          11,
          "mine_rock",
        );
      else if (hazard === "boulder")
        prop(hazard, side * 8, len * 0.5, height(len * 0.5), {
          yaw: yaw - (side * PI) / 2,
        });
      else if (hazard !== "millipede-wall") {
        if (
          !day &&
          (hazard === "nitro-barrel" || (chase && hazard === "tnt-pile"))
        )
          blastStations.push(station + len * 0.5);
        if (["nitro-barrel", "tnt-pile"].includes(hazard)) {
          prop(
            "warning-sign",
            side * 10,
            len * 0.5 - 32,
            height(len * 0.5 - 32),
          );
          if (hazard === "nitro-barrel" || i % 2 === 0)
            prop(hazard, side * 12, len * 0.5, height(len * 0.5), {
              scale: 1.25,
              angle: -Math.atan2(dy, len),
            });
        }
        prop(
          hazard,
          side * 1.2,
          len * 0.5,
          height(len * 0.5),
          hazard === "skull" ? {} : { scale: sc, angle: -Math.atan2(dy, len) },
        );
      }
      advance(len, dy);
      if (fork) {
        pieces.at(-1).fork = {
          lane: Math.floor(random() * 3) - 1,
          lava: random() < 0.5,
        };
      } else pieces.at(-1).hazard = hazard !== "millipede-wall";
      advance(68);
    }
    if (i % 2 === n % 2 || i === 0) checkpoints.push(at(0, -32, 2));
    const delta = ((bearings[i + 1] - bearings[i]) * PI) / 180,
      steps = Math.ceil(arc[i] / 22);
    for (let j = 0; j < steps; j++) {
      yaw =
        ((bearings[i] + ((bearings[i + 1] - bearings[i]) * (j + 0.5)) / steps) *
          PI) /
        180;
      advance(arc[i] / steps);
    }
  }
  if (forks.some((k) => !pieces[k]?.fork))
    throw Error("Invalid fork in " + name);
  const pattern = [[1], [-1], [1, -1]]; // Local +X is left.
  if (chase) {
    // Straight lane and distance from its start. Stagger with existing
    // obstacles, leaving room to land after the two jumps.
    const encounters = [
      [9, 160],
      [26, 16],
      [35, 75],
      [49, 160],
      [66, 16],
      [74, 131],
      [90, 17],
      [101, 64],
      [117, 135],
    ];
    for (const [i, [lane, center]] of encounters.entries()) {
      const p = pieces[lane];
      if (p.gap || Math.min(center, p.d - center) < 10)
        throw Error("Invalid millipede opening on lane " + lane);
      ({ x, y, z, yaw } = p);
      p.breach = breach(pattern[i % pattern.length], center, p.d, p.dy);
    }
  } else if (!day) {
    // Count paired openings twice. Fit the repeating pattern to the nearest
    // available stretches, avoiding ramps, other hazards and the final star.
    const sides = [];
    for (let count = 0; count < checkpoints.length * 3; ) {
      const group = pattern[sides.length % 3];
      sides.push(group);
      count += group.length;
    }
    const candidates = [];
    for (const p of pieces) {
      if (p.gap || p.fork || p.d < 20 || p.station > station - 300) continue;
      for (let center = 10; center <= p.d - 10; center += 4) {
        if (p.hazard && Math.abs(center - p.d / 2) < 40) continue;
        const at = p.station + center;
        if (
          pieces.some(
            (other) =>
              (other.gap && Math.abs(at - other.station - other.d / 2) < 46) ||
              (other.fork &&
                other.fork.lane !== 0 &&
                at > other.station - 62 &&
                at < other.station + other.d + 30),
          )
        )
          continue;
        const tight = pieces.some((other) =>
          other.fork
            ? at > other.station - 74 && at < other.station + other.d + 65
            : other.hazard && Math.abs(at - other.station - other.d / 2) < 75,
        );
        candidates.push({ p, center, at, tight });
      }
    }
    // Minimize spacing error over the whole course so a late fork can't
    // crowd the final few pairs. Leave room for each chase to finish.
    let paths = [];
    const interval = (station - 260) / sides.length;
    for (const [i, group] of sides.entries()) {
      const target = (i + 0.7) * interval;
      const next = [];
      for (const c of candidates) {
        if (c.at < 90 || Math.abs(c.at - target) > interval * 1.3) continue;
        let prev;
        for (const path of paths) {
          if (c.p === path.p || c.at - path.at < interval * 0.55) continue;
          if (!prev || path.cost < prev.cost) prev = path;
        }
        if (i && !prev) continue;
        next.push({
          ...c,
          group,
          prev,
          cost:
            (prev?.cost ?? 0) +
            (c.at - target) ** 2 +
            (c.tight ? interval ** 2 : 0),
        });
      }
      paths = next;
    }
    let best = paths.sort((a, b) => a.cost - b.cost)[0];
    if (!best) throw Error("No millipede layout in " + name);
    const layout = [];
    for (; best; best = best.prev) layout.push(best);
    for (const { p, center, group } of layout.reverse()) {
      ({ x, y, z, yaw } = p);
      p.breach = breach(group, center, p.d, p.dy); // Recess both sides at the same station.
    }
  }
  const finishY = checkpoints.at(-1).y;
  // Clip both ends to the common angle bisector, including the wall offsets.
  let nextTorch = 10,
    nextVein = 30,
    nextArch = 100;
  let previousVault = 23;
  for (const [k, p] of pieces.entries()) {
    ({ x, y, z, yaw } = p);
    const { d, dy, off, w, gap } = p;
    const a = tan((yaw - (pieces[k - 1]?.yaw ?? yaw)) / 2);
    const b = tan(((pieces[k + 1]?.yaw ?? yaw) - yaw) / 2);
    // Only the ends adjoining a bend need clipping. The edges of the
    // recessed opening itself stay square to the lane.
    function clippedEnds(c, width, depth, start = a, finish = b) {
      if (!start && !finish) return {};
      const edge = (sign, end) => ({
        x: (sign * width) / 2,
        z: end
          ? depth / 2 - (c + (sign * width) / 2) * finish
          : -depth / 2 + (c + (sign * width) / 2) * start,
      });
      return {
        footprint: [
          edge(-1, false),
          edge(1, false),
          edge(1, true),
          edge(-1, true),
        ],
      };
    }
    function slab(
      id,
      kind,
      c,
      width,
      bottom,
      h,
      texture,
      slope = 0,
      color = 0xffffff,
    ) {
      const depth = hypot(d, slope),
        angle = -Math.atan2(slope, d);
      const loc = at(
        c,
        d / 2 - (h / 2) * sin(angle),
        bottom + (h / 2) * (1 - cos(angle)),
      );
      solids.push({
        id,
        kind,
        ...loc,
        w: width,
        h,
        d: depth,
        color,
        texture,
        angle,
        ...clippedEnds(c, width, depth),
      });
    }
    if (p.fork) {
      const high = p.fork.lane * 10;
      const up = dy > 0 ? 55 : 32,
        span = 30,
        down = d - up - span;
      const rise = dy > 0 ? dy + 2.5 : 3.25;
      const road = (id, kind, lane, start, length, bottom, climb, color) => {
        const angle = -Math.atan2(climb, length);
        box(
          id,
          kind,
          lane,
          start + length / 2 - 0.6 * sin(angle),
          bottom + climb / 2 - 0.6 * cos(angle),
          10,
          hypot(length, climb),
          1.2,
          day ? "mine_dirt" : "mine_rock",
          { angle, color },
        );
      };
      road("high-up-" + k, "ramp", high, 0, up, 0, rise, 0xffcb74);
      road(
        "high-down-" + k,
        "ramp",
        high,
        up + span,
        down,
        rise,
        dy - rise,
        0xffcb74,
      );
      for (let j = 0; j < span; j += 5)
        for (const side of [-1, 1])
          prop("rickety-plank", high + side * 2.5, up + j + 2.5, rise);
      y = p.y + rise;
      shaft(
        "bridge-" + k,
        high,
        up + span / 2,
        10,
        span,
        p.fork.lava ? 22 : 65,
        true,
        p.fork.lava,
      );
      y = p.y;
      for (const lane of [-10, 0, 10]) {
        if (lane === high) continue;
        road("low-" + k + "-" + lane, "ground", lane, 0, d, 0, dy, floor);
        const angle = -Math.atan2(dy, d);
        for (let j = 0; j < 7; j++) {
          const z = (d * (j + 1)) / 8;
          const kind =
            j % 2 === 0 ? "tnt-pile" : j === 3 ? "mine-rubble" : "mole-hole";
          prop(kind, lane + (j % 4 < 2 ? 1.8 : -1.8), z, (dy * z) / d, {
            angle,
            id: "low-hazard-" + k + "-" + lane + "-" + j,
          });
        }
      }
    } else if (!gap)
      slab(
        "lane-" + k,
        dy > 0 ? "ramp" : "road",
        off,
        w,
        dy / 2 - 0.6,
        1.2,
        day ? "mine_dirt" : "mine_rock",
        dy,
        floor,
      );
    const tunnel = !day || k >= pieces.length - 3;
    // Give the wreck and chase camera headroom through the rising arc
    // and the next stretch of downhill travel. Seal the changes of height.
    const vault = blastStations.some(
      (s) => p.station + d > s - 24 && p.station < s + 110,
    )
      ? 39
      : 23;
    if (k && vault !== previousVault)
      box("vault-step-" + k, "support", 0, 0, 31, 34, 0.85, 17, "mine_rock", {
        yaw: yaw - Math.atan(a),
        color: 0x827499,
      });
    previousVault = vault;
    if (day && k === pieces.length - 3) {
      // The track disappears into the hillside through a timber-framed adit.
      for (const dir of [-1, 1]) {
        prop("quarry-bluff", dir * 30, 8, -4, {
          scale: 1.19,
          yaw: yaw + dir * 0.28,
        });
        prop("quarry-bluff", dir * 47, 19, -4, {
          scale: 1.94,
          yaw: yaw + dir * 1.12,
        });
        prop("quarry-bluff", dir * 14, 16, 25.1, {
          scale: 1.11,
          yaw: yaw - dir * 0.87,
        });
        prop("ore-cluster", dir * 19, 3, 22.4, { scale: 1.87 });
      }
      prop("quarry-bluff", 0, 17, 26, { scale: 1.44 });
      prop("mine-arch", 0, 1.5);
    }
    for (const side of [-1, 1]) {
      const tex = ["mine_dirt", "mine_rock", "mine_gold", "mine_gems"][
        (Math.floor(p.station / 210) + n + (side === 1 ? 1 : 0)) % 4
      ];
      const top = tunnel ? Math.max(0, dy) + vault : Math.max(0, dy) + 1.3;
      const base = Math.min(0, dy) - 3;
      if (!tunnel) {
        slab(
          "bank-" + k + "-" + side,
          "ground",
          side * 52,
          70,
          dy / 2 - 2.9,
          5,
          "mine_dirt",
          dy,
          0xc5a377,
        );
      }
      if (p.breach?.sides.includes(side)) {
        // Recess with a real back wall. The cavity stays sealed after the face breaks.
        const { center } = p.breach;
        const cut = 13 * 1.25;
        const lintel = (dy * center) / d - 2 + 9 * 1.25;
        const wall = (tag, from, to, low, high, inner = 15, outer = 19) => {
          const offset = (side * (inner + outer)) / 2;
          box(
            "wall-" + k + "-" + side + "-" + tag,
            "barrier",
            offset,
            (from + to) / 2,
            (low + high) / 2,
            outer - inner,
            to - from,
            high - low,
            tex,
            clippedEnds(
              offset,
              outer - inner,
              to - from,
              from === 0 ? a : 0,
              to === d ? b : 0,
            ),
          );
        };
        wall("before", 0, center - cut / 2, base, top);
        wall("after", center + cut / 2, d, base, top);
        wall("lintel", center - cut / 2, center + cut / 2, lintel, top);
        wall("back", center - cut / 2, center + cut / 2, base, lintel, 18, 19);
        box(
          "sill-" + k + (p.breach.sides.length > 1 ? "-" + side : ""),
          "ground",
          side * 16.5,
          center,
          lintel - 11.25,
          3,
          cut,
          1,
          "mine_rock",
        );
        continue;
      }
      slab(
        "wall-" + k + "-" + side,
        "barrier",
        side * (tunnel ? 16 : 17),
        tunnel ? 2 : 4,
        tunnel ? (top + base) / 2 : dy / 2 - 0.85,
        tunnel ? top - base : 4.3,
        tunnel ? tex : "mine_dirt",
        tunnel ? 0 : dy,
      );
    }
    // Flanking timbers, cable runs and stalactites break up the gallery silhouette.
    if (tunnel && !gap && d > 10) {
      for (const dir of [-1, 1]) {
        const pitch = -Math.atan2(dy, d);
        const center = p.breach?.sides.includes(dir) ? p.breach.center : null;
        const runs =
          center === null
            ? [[0, d]]
            : [
                [0, center - 8.125],
                [center + 8.125, d],
              ];
        for (const [start, end] of runs)
          for (const h of [1.05, 1.53]) {
            box(
              "pipe-" + k + "-" + dir + "-" + h + (start ? "-after" : ""),
              "support",
              dir * 14.73,
              (start + end) / 2,
              (dy * (start + end)) / (2 * d) + h,
              0.32,
              (hypot(d, dy) * (end - start)) / d - 0.06,
              0.25,
              undefined,
              {
                angle: pitch,
                enableHitbox: false,
                color: h > 1.1 ? 0xb38246 : 0x422b27,
              },
            );
          }
        if (d > 48) {
          for (let dist = 17; dist < d; dist += 33) {
            prop(
              "ore-cluster",
              dir * (11.5 + sin(k + dist)),
              dist,
              // Keep each inverted crystal's base just under the tilted roof.
              vault - 1.16 + (dy * dist) / d,
              {
                scale: 1 + 0.6 * Math.cos(k * 2 + dist),
                angle: PI,
                yaw: yaw + dist,
              },
            );
          }
        }
      }
    }
    if (tunnel)
      slab(
        "vault-" + k,
        "support",
        0,
        34,
        dy / 2 + vault,
        2.2,
        "mine_rock",
        dy,
        0x827499,
      );
    while (nextTorch < p.station + d) {
      const dist = nextTorch - p.station;
      if (tunnel)
        for (const side of [-1, 1]) {
          // On the outside of a fork the bridge end can be several metres
          // above the regular lane. Mount the sconce above that lip.
          const up = dy > 0 ? 55 : 32;
          const onEnd = p.fork?.lane === side &&
            [up - 0.46, up + 30.46].some(end => Math.abs(dist - end) <= 0.5);
          const base = onEnd ? (dy > 0 ? dy + 2.5 : 3.25) : (dist * dy) / d;
          prop(
            "mine-torch",
            side * 14.5,
            dist,
            p.breach?.sides.includes(side) &&
              Math.abs(dist - p.breach.center) < 9
              ? 10.4 + (p.breach.center * dy) / d
              : 4 + base,
            {
              yaw: yaw - (side * PI) / 2,
            },
          );
        }
      nextTorch += 20;
    }
    while (nextVein < p.station + d) {
      const dist = nextVein - p.station,
        side = sin(nextVein) > 0.1 ? 1 : -1;
      if (!tunnel) {
        for (const dir of [-1, 1]) {
          prop(
            "quarry-bluff",
            dir * (44 + 4 * cos(nextVein)),
            dist,
            (dy * dist) / d - 3,
            {
              scale: 1.2 + 0.64 * sin(k + dir + dist),
              yaw: yaw + dist,
            },
          );
          if (dir === side || sin(nextVein) > 0.45)
            prop(
              "ore-cluster",
              dir * (26 + 3 * cos(nextVein)),
              dist,
              (dy * dist) / d - 1.3,
              { scale: 2.92 + 1.35 * sin(k + dir), yaw: yaw + k },
            );
        }
      }
      if (
        !gap &&
        w === 30 &&
        !p.fork &&
        !forks.some(
          (k) =>
            pieces[k].fork.lane === side &&
            nextVein > pieces[k].station - 60 &&
            nextVein < pieces[k].station + pieces[k].d + 48,
        ) &&
        nextVein > 38 &&
        dy !== 4.1 &&
        !(
          p.breach?.sides.includes(side) &&
          Math.abs(dist - p.breach.center) < 11
        )
      )
        prop("ore-cluster", side * 13.9, dist, (dy * dist) / d - 0.2, {
          scale: 1.25 + 0.42 * sin(nextVein * 0.24),
          yaw: yaw + nextVein,
        });
      nextVein += 47 + (k % 4) * 6;
    }
    while (nextArch < p.station + d) {
      const dist = nextArch - p.station;
      if (
        tunnel &&
        !gap &&
        !p.fork &&
        dist > 6 &&
        dist < d - 6 &&
        (!p.breach || Math.abs(dist - p.breach.center) > 10)
      )
        prop("mine-arch", 0, dist, (dy * dist) / d);
      nextArch += 115;
    }
  }
  // Five seconds along the stock truck's clean line. Each marker records
  // the last gate number, lane id and horizontal offset from the lane center
  // along its heading. Keep the last sector playable, including the star.
  const shortcuts = [
    [
      [1, 9, -11.42],
      [2, 24, 13.28],
      [4, 59, -38.17],
    ],
    [
      [2, 16, 4.89],
      [4, 55, 2.49],
      [6, 86, 2.54],
    ],
    [
      [2, 28, -70.59],
      [4, 62, -6.77],
      [7, 117, -70],
    ],
    [
      [1, 10, -3.54],
      [5, 69, 8.61],
      [8, 126, 0.28],
    ],
    [
      [2, 27, 8.6],
      [5, 84, 6.83],
      [8, 140, 7.13],
      [10, 178, -1.35],
    ],
    [
      [2, 16, 4.6, -6], // Line up with the approach to the right-hand ramp.
      [5, 70, 0.04],
      [8, 121, -2.02],
      [11, 174, 7.33],
    ],
    [
      [1, 9, 6.72],
      [4, 65, 2.49],
      [8, 137, -5.66],
      [12, 210, 6.84],
    ],
    [
      [2, 17, 0.76],
      [5, 65, -3.85],
      [8, 116, 0.41],
    ],
  ][n];
  for (const [gate, lane, along, offset = 0] of shortcuts) {
    const segment = pieces[lane];
    const dist = segment.d / 2 + along;
    const exit = checkpoints[gate];
    const destination = "Gate " + (gate + 1);
    if (segment.gap || exit.finish || dist < 0 || dist > segment.d)
      throw Error("Invalid shortcut in " + name);
    prefabs.push(
      {
        id: "shortcut-" + gate,
        name: "Shortcut after gate " + gate,
        kind: "magic-portal",
        x: segment.x + sin(segment.yaw) * dist + cos(segment.yaw) * offset,
        y: segment.y + (segment.dy * dist) / segment.d,
        z: segment.z + cos(segment.yaw) * dist - sin(segment.yaw) * offset,
        yaw: segment.yaw,
        angle: -Math.atan2(segment.dy, segment.d),
        destination,
      },
      {
        id: "landing-" + gate,
        name: destination,
        kind: "magic-portal-exit",
        x: exit.x,
        y: exit.y - 2,
        z: exit.z,
        yaw: exit.yaw,
      },
    );
  }
  // Keep the camera inside the gallery, including clipped bends and shaft linings.
  for (const solid of solids)
    if (
      solid.kind === "barrier" ||
      solid.id.startsWith("vault-") ||
      solid.kind === "road" ||
      solid.kind === "ramp" ||
      solid.kind === "ground"
    )
      solid.cameraCollision = true;
  const level = {
    name,
    mode: "race",
    backgroundTemplate: day ? "crystal-quarry" : "magical-mines",
    forceNight: !day,
    underground: !day,
    fallY: Math.min(...solids.map((s) => s.y - s.h / 2)) - 12,
    spawn: { x: 0, y: 2.1, z: 0, yaw: 0 },
    checkpoints,
    solids,
    prefabs,
    medals: {
      gold: Math.ceil(target * 1.12),
      silver: Math.ceil(target * 1.33),
      bronze: Math.ceil(target * 1.65),
    },
  };
  const json = JSON.stringify(level, (_, v) =>
    typeof v === "number" ? +v.toFixed(6) : v,
  );
  writeFileSync(out + "/" + name + ".json", json + "\n");
  order.push({
    file: "/official/magical-mines/" + name + ".json",
    thumbnail: "/tracks/" + slug(name) + ".png",
    description,
  });
  console.log(
    name,
    Math.round(station),
    Math.round(finishY),
    solids.length,
    prefabs.length,
  );
}
writeFileSync(orderFile, JSON.stringify(order, null, 2) + "\n");
