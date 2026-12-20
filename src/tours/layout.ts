import * as T from "three";
import { CRUSHER_REACH } from "../gift-crusher";
import { goldGifts } from "../gold-gifts";
import { alternateLane } from "./routes";
import { pyramid } from "./pyramid";
import { habitat } from "./habitat";
import { approach } from "./approach";
import { Kit } from "./kit";
import { movingDeck } from "./platform";
import { prop, stage } from "./actors";
import { landmark, placeLandmark } from "./scenery";
import { offset, trafficX, type Tour, type Frame } from "./tour";
import type { Position, TrackRun } from "../track-run";
import type { CustomSolid } from "../custom-level";

const pi = Math.PI;
const both = [-1, 1];
// Curve slabs store the two cross-sections as [left, right, right, left].
// Follow the two longitudinal edges, including the outside of tight hairpins.
function trimBend(k: Kit, r: CustomSolid, t: Tour) {
  const points = r.footprint!;
  // Editor cuts also use four-point footprints. Their cut faces are
  // internal seams, not a joined pair of road cross-sections.
  if (
    points.length !== 4 ||
    r.invisible ||
    r.yaw ||
    r.angle ||
    r.roll ||
    r.id.includes("-piece-") ||
    !/^(r-)|-curve-/.test(r.id)
  )
    return;
  const [base, stripe] = t.theme.palette;
  for (const side of [0, 2]) {
    const a = points[side + 1],
      b = points[(side + 2) % 4];
    const x = (a.x + b.x) / 2,
      z = (a.z + b.z) / 2;
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    if (len < 0.01) continue;
    const yaw = Math.atan2(b.x - a.x, b.z - a.z);
    const inset = Math.sign(z * Math.sin(yaw) - x * Math.cos(yaw)) * 0.28;
    k.at(
      {
        x: r.x + x + Math.cos(yaw) * inset,
        y: r.y + r.h / 2,
        z: r.z + z - Math.sin(yaw) * inset,
        yaw,
      },
      () => {
        k.box(base, 0, 0.05, 0, 0.59, 0.11, len + 0.08);
        k.box(stripe, 0, 0.129, 0, 0.57, 0.09, len * 0.57);
      },
    );
  }
}

function trimRoad(k: Kit, r: CustomSolid, t: Tour, roads: CustomSolid[]) {
  if (r.footprint) return trimBend(k, r, t);
  if (r.id.includes("-pad-")) return;
  const {
    landscape: w,
    palette: [c, b, d],
  } = t.theme;
  if (
    r.w < 5 ||
    r.w > 42 ||
    r.d < 3 ||
    r.invisible ||
    r.footprint ||
    r.pianoKey !== undefined
  )
    return;
  const pose = { x: r.x, y: r.y, z: r.z, yaw: r.yaw ?? 0 };
  const joins = roads.filter(
    (other) =>
      other !== r &&
      !other.footprint &&
      other.w >= 5 &&
      !other.invisible &&
      Math.abs(other.y + other.h / 2 - r.y - r.h / 2) < 0.18 &&
      Math.abs(Math.sin((other.yaw ?? 0) - pose.yaw)) > 0.08 &&
      Math.hypot(other.x - r.x, other.z - r.z) <
        (other.d + other.w + r.w + r.d) * 0.5,
  );
  const count = Math.ceil(r.d / (joins.length ? 4 : 24));
  for (let j = 0; j < count; j++) {
    const length = r.d / count,
      u = (j + 0.5) * length - r.d / 2;
    const rot = new T.Euler(r.angle ?? 0, r.yaw ?? 0, r.roll ?? 0, "YXZ");
    const loc = new T.Vector3(0, r.h / 2, u)
      .applyEuler(rot)
      .add(new T.Vector3(r.x, r.y, r.z));
    k.at(
      { ...pose, x: loc.x, y: loc.y, z: loc.z },
      () => {
        const seg = k.group(0, 0, 0, 0, () => {
          for (const s of both) {
            const x = s * (r.w / 2 - 0.28);
            // At branches and crossover pads the shared pavement must stay clear.
            if (
              joins.some((other) => {
                const dx = loc.x + x * Math.cos(pose.yaw) - other.x,
                  dz = loc.z - x * Math.sin(pose.yaw) - other.z;
                const c = Math.cos(other.yaw ?? 0),
                  s = Math.sin(other.yaw ?? 0);
                return (
                  Math.abs(dx * c - dz * s) < other.w / 2 + 0.12 &&
                  Math.abs(dx * s + dz * c) < other.d / 2 + 0.12
                );
              })
            )
              continue;
            const electric = [
              "orbit",
              "city",
              "board",
              "volcano",
              "crypt",
              "works",
            ].includes(w);
            if (electric) {
              k.box(0x222037, x, 0.034, 0, 0.65, 0.13, length);
              k.light(
                w === "volcano" ? 0xff9031 : s > 0 ? d : b,
                x,
                0.116,
                0,
                0.19,
                0.05,
                length * 0.96,
              );
              k.light(
                w === "volcano" ? 0xffc852 : b,
                x - 0.5 * s,
                0.079,
                0,
                0.12,
                0.05,
                length * 0.63,
              );
            } else {
              k.box(c, x, 0.05, 0, 0.59, 0.11, length);
              k.box(
                w === "ocean" ? 0xf7df96 : b,
                x,
                0.129,
                0,
                0.57,
                0.09,
                length * 0.43,
              );
            }
            if (w === "ocean") {
              k.rod(0x693c24, x + s * 0.5, -2, 0, 0.79, 6.5);
              k.rod(0xffda87, x + s * 0.5, 0.65, 0, 0.84, 0.2);
            }
            if (w === "fields" || w === "desert" || w === "west") {
              for (let h = 0; h < 2; h++)
                k.box(
                  w === "fields" ? 0x704223 : 0xad6238,
                  x * 0.59 + s * h * 1.63,
                  0.058,
                  0,
                  0.24,
                  0.026,
                  length * 0.93,
                );
            }
            if (w === "board") {
              for (let j = 0; j < 3; j++)
                k.light(
                  b,
                  x - s * j * 0.66,
                  0.07,
                  0,
                  0.085,
                  0.045,
                  length * 0.62,
                );
              k.ball(d, x - s, 0.14, 0, 0.6, 0.26, 0.6, true);
            }
          }
        });
        seg.rotation.set(r.angle ?? 0, 0, r.roll ?? 0, "YXZ");
      },
      195,
    );
  }
}

const details: Record<string, string> = {
  desert: "Rock torch",
  jungle: "Rock torch",
  west: "Cactus fence",
  fields: "Fence",
  snow: "Snow fence",
  spring: "Lantern",
  castle: "Flag",
  park: "Balloon",
  party: "Balloon",
  toys: "Balloon",
  garden: "Grass",
  reef: "Seaweed",
  plant: "Barrels",
  works: "Barrels",
  kitchen: "Cans",
  ocean: "Pier posts",
  cloud: "Cloud bank",
};
function detail(
  k: Kit,
  tour: Tour,
  a: Frame,
  index: number,
  side: number,
  seed: number,
) {
  const {
    landscape: w,
    palette: [c, b, d],
  } = tour.theme;
  const { box, light, rod, ball } = k;
  const h = seed * 3;
  if (w === "volcano" || w === "crypt") return;
  if (w === "desert" || w === "jungle") {
    k.part(
      "stone",
      0xa69873,
      0,
      0,
      0,
      4 + h,
      3 + h,
      5,
      0,
      seed * 3,
      0,
      "rock_06",
    );
    rod(0x452622, 0, 3, 0, 0.43, 6);
    rod(0xffb366, 0, 5.8, 0, 1.12, 0.42);
    for (let j = 0; j < 4; j++)
      ball(
        j % 2 ? b : 0xffec9c,
        0.47 * Math.sin(j * 2),
        6 + j * 0.27,
        0.47 * Math.cos(j),
        0.86,
        1.4,
        0.88,
        true,
      );
  } else if (w === "west" || w === "fields" || w === "snow") {
    for (const x of [-3, 3]) box(0x8c4c2f, x, 1.3, 0, 0.45, 3.15, 0.41);
    for (const y of [1, 2])
      box(w === "snow" ? 0xf3f8ff : 0xa35830, 0, y, 0, 8.1, 0.36, 0.24);
    if (w === "snow") ball(0xeef9ff, 0, 0.3, 1, 9, 2.2, 4);
    if (w === "west")
      for (const x of [-1.8, 1.8]) {
        rod(0x207453, x, 2, 2, 0.82, 5);
        ball(0x439631, x, 4.6, 2, 1);
      }
  } else if (
    w === "spring" ||
    w === "castle" ||
    w === "park" ||
    w === "party" ||
    w === "toys"
  ) {
    rod(0x574033, 0, 3, 0, 0.25, 6);
    if (w === "spring") {
      ball(c, 0, 6, 0, 2.4, 3, 2.4, true);
      for (const y of [4.6, 7.4]) rod(0x302234, 0, y, 0, 1.3, 0.47);
    } else if (w === "castle") {
      box(b, 1.7, 5, 0, 3.4, 2.7, 0.15);
      box(d, 1.7, 5, 0, 0.38, 2.7, 0.27);
    } else {
      ball(index % 2 ? c : d, 0, 7, 0, 2.9, 3.8, 2.9);
      ball(0xffffbc, 0.55, 7.7, -1, 0.58, 0.87, 0.31, true);
    }
  } else if (w === "garden" || w === "reef") {
    for (let j = 0; j < 7; j++) {
      const x = Math.sin(j * 3.7) * 4;
      k.part(
        "cone",
        w === "reef" ? 0x24c39f : 0x679535,
        x,
        1 + h,
        Math.cos(j * 2) * 3,
        1.57,
        6 + h,
        1,
        0,
        0,
        x * 0.16,
      );
      ball(
        w === "reef" ? 0x71eeff : ivory,
        x,
        5 + h + x,
        1,
        0.38,
        0.38,
        0.38,
        true,
      );
    }
  } else if (w === "plant" || w === "works" || w === "kitchen") {
    for (let j = 0; j < 3; j++) {
      rod(j % 2 ? c : 0x584238, j * 1.76, 1.45, 0, 1.6, 3);
      rod(b, j * 1.76, 2.5, 0, 1.66, 0.28);
    }
  } else if (w === "ocean") {
    for (const x of [-2, 2]) {
      rod(wood, x, 0.2, 0, 1.1, 4);
      rod(0xcbb282, x, 1.75, 0, 1.15, 0.41);
    }
    box(wood, 0, 1.1, 0, 5, 0.33, 1);
  } else if (w === "cloud") {
    for (let j = 0; j < 4; j++) ball(ivory, j, 0, j * 0.5, 4, 3, 4);
  } else {
    box(ink, 0, 2, 0, 1.21, 5, 1.21);
    for (let i = 0; i < 4; i++)
      light(i % 2 ? d : b, 0, 3 + i * 0.37, 0, 1.27, 0.22, 1.27);
  }
}
const ivory = 0xffefdc,
  ink = 0x242431,
  wood = 0x623526;
function populate(k: Kit, tour: Tour, track: TrackRun["track"]) {
  if (tour.tomb) {
    pyramid(
      k,
      tour.tomb,
      track.custom!.solids,
      track.id === "custom:pyramid-panic",
    );
    return;
  }
  if (track.id === "haunted-hollow") return;
  if (track.id === "custom:catapult-field") {
    k.at({ x: 0, y: 0, z: 200, yaw: 0 }, () => {
      for (let j = -4; j <= 4; j++)
        for (let i = -5; i <= 5; i++)
          k.part(
            "cone",
            (i + j) % 2 ? 0xe9d9bc : 0xd69665,
            j,
            -10.8,
            i,
            0.94,
            5,
            0.94,
          );
      for (const side of both) {
        k.box(0x412c20, 5.12 * side, -6, 0, 0.24, 12, 12);
        k.box(0x412c20, 0, -6, 6.12 * side, 10, 12, 0.24);
        for (let i = -4; i <= 4; i++)
          k.box(
            i % 2 ? 0xffc236 : 0x211820,
            i,
            0.06,
            6.25 * side,
            1,
            0.11,
            0.5,
          );
      }
    });
  }
  if (track.id === "custom:fairground" || track.id === "custom:ring-chase") {
    // Authored rides and collectible rings are the navigation markers here.
    return;
  }
  if (track.legacy) {
    for (const side of [-1, 1]) {
      for (let z = -95; z <= 115; z += 30)
        k.prop(
          { x: 65 * side, y: 0, z, yaw: 0 },
          "Grandstand",
          "solid",
          () => {
            for (let row = 0; row < 7; row++) {
              const x = side * row * 3,
                y = row * 1.6;
              k.box(0x293358, x, y - 1, 0, 4.96, 1.2, 30);
              for (let j = 0; j < 12; j++) {
                const color = [
                  0xf46747, 0xf7cb50, 0x65d7da, 0xf5eee0, 0x5c7deb,
                ][(j + row * 2) % 5];
                k.ball(color, x, y + 0.3, j * 2.5 - 14, 1.28, 1.68, 1.29);
                k.ball(0xffc495, x, y + 1.39, j * 2.5 - 14, 0.9);
              }
            }
          },
          240,
        );
      k.prop(
        { x: side * 92, y: 0, z: 204, yaw: -side * 0.84 },
        "Ferris wheel",
        "solid",
        () => landmark(k, tour.theme, 0.5, true),
        370,
      );
    }
    return;
  }
  const f = tour.theme,
    w = f.landscape,
    p = tour.path;
  let state = 1234;
  for (const ch of track.id) state = Math.imul(state, 31) + ch.charCodeAt(0);
  const rand = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const safe = (a: Frame, r: number) =>
    !p.some((v) => (a.x - v.x) ** 2 + (a.z - v.z) ** 2 < r * r);
  const solids = track.custom?.solids ?? [];
  const roads = solids.filter(
    (s) => s.kind === "road" || s.kind === "ramp" || s.kind === "tile",
  );
  for (const s of roads) trimRoad(k, s, tour, roads);
  for (const deck of alternateLane(track)) {
    const at = { ...deck, yaw: deck.yaw ?? 0 };
    k.at(at, () => {
      if (tour.platform?.id === deck.id) {
        movingDeck(k, deck, tour.platform);
        return;
      }
      const surface = k.group(0, 0, 0, 0, () => {
        for (const x of [-2.52, 2.52]) {
          k.light(0x39ffdf, x, 0.2, 0, 0.18, 0.06, deck.d);
          for (let z = 1; z < deck.d; z += 2)
            k.box(0x252538, x, 0.245, z - deck.d / 2, 0.24, 0.06, 0.86);
        }
      });
      surface.rotation.set(deck.angle ?? 0, 0, deck.roll ?? 0, "YXZ");
    });
  }
  habitat(k, tour, solids, rand);
  if (
    [
      "party",
      "snow",
      "crypt",
      "toys",
      "plant",
      "park",
      "gorge",
      "orbit",
      "volcano",
      "spring",
      "fields",
      "kitchen",
    ].includes(w)
  )
    approach(k, tour);
  const occupied: Frame[] = [];
  const indoor = ["party", "toys", "kitchen"].includes(w);
  const stride = Math.max(2, Math.ceil(p.length / 60));
  for (let i = 0; i < p.length; i += stride) {
    const a = p[i];
    for (const s of both) {
      const seed = rand(),
        big = (i / stride + (s > 0 ? 0 : 1)) % 3 === 0;
      const terrain = ["volcano", "west", "gorge"].includes(w);
      const range = (big ? (indoor ? 64 : 46) : 30) + seed * (big ? 16 : 7);
      const b = offset(a, s * range, 0, rand() * 7);
      if (
        safe(b, big ? 23 : 14) &&
        !occupied.some(
          (q) => Math.hypot(q.x - b.x, q.z - b.z) < (big ? 23 : 12),
        )
      ) {
        b.y =
          w === "cloud" ? -12 : terrain ? a.y - 6 : Math.min(a.y - 2, 0) - 0.15;
        b.yaw += s * (1.54 + (rand() - 0.5) * 1.1);
        occupied.push(b);
        placeLandmark(k, b, f, seed, big);
      }
      const small = offset(a, s * (14 + rand() * 3), -2.26);
      if (
        safe(small, 10) &&
        !["chompworks", "bouncy-house"].includes(track.id.slice(7))
      ) {
        small.yaw -= (s * pi) / 2;
        k.prop(
          small,
          details[w] ?? "Bollard",
          w === "desert" || w === "jungle" ? "solid" : "destructible",
          () => detail(k, tour, a, i / stride, s, seed),
          115,
        );
      }
    }
  }
  const star = track.goldStars?.[0];
  if (star && tour.scene === "lift" && w === "reef") {
    k.at({ ...star, yaw: 0 }, () => {
      for (let i = 0; i < 24; i++) {
        const a = 2.4 * i,
          r = 2.4 + (i % 6) * 0.51;
        const bubble = k.group(r * Math.cos(a), 0, r * Math.sin(a), 0, () => {
          k.ball(0x71f5ff, 0, 0, 0, 0.31, 0.43, 0.31, true);
          k.ball(0xeeffff, 0.07, 0.12, 0.09, 0.13, 0.13, 0.13, true);
        });
        k.animate((t) => {
          const h = (t * 0.63 + i / 24) % 1;
          bubble.position.y = -6.5 + 7 * h;
          bubble.scale.setScalar(Math.sin(Math.PI * h));
        });
      }
    });
  }
  if (tour.crossing) {
    const { pose, cars } = tour.crossing;
    k.at(pose, () => {
      k.box(0x4d4951, 0, -pose.y - 0.02, 0, 51, 0.24, 8);
      for (const side of both)
        k.box(0xf8c867, 0, 0.12 - pose.y, side * 3.55, 51, 0.04, 0.2);
      for (const car of cars) {
        const color = [0xb33236, 0x2a8482, 0xffb433, 0x659443][car.index];
        const node = k.group(
          0,
          0,
          0,
          0,
          () => prop(k, "cart", color, 0x191916, 0xf8d662),
          0.9,
        );
        k.animate((time) => {
          const hit = car.crash;
          if (!hit) {
            node.position.x = trafficX(car, time);
            return;
          }
          const age = time - hit.time;
          node.position.set(
            hit.x + age * 9,
            17 * age - 10 * age * age,
            hit.direction * age * 16,
          );
          node.rotation.set(8 * age, 3 * age, age * 4);
          node.scale.setScalar(0.9 * Math.min(1, Math.max(0, (1.7 - age) * 5)));
          node.visible = age < 1.7;
        });
      }
    });
  }
  for (const e of tour.events) stage(k, e, f);
}

const detours: Record<string, number[][]> = {
  "custom:desperado-ridge": [
    [0, 33], [32, 42], [77, 42], [91, 50], [91, 64], [76, 64], [23, 65], [0, 85],
    [0, 33], [38, 28], [75, 30], [90, 41], [94, 55], [85, 65],
  ],
  "inferno-vault": [
    [0, -90],
    [18, -76],
    [75, -60],
  ],
  "skyline-circuit": [
    [-31, -74],
    [-57, -57],
    [-74, -31],
    [-80, 0],
    [-74, 31],
    [-57, 57],
    [-31, 74],
    [-6, 79],
    [0, 96],
  ],
  "custom:birthday-cake-circuit": [
    [135, 135],
    [0, 0],
  ],
  "custom:mud-pit-run": [
    [110, 195],
    [108, 205],
    [112, 215],
    [122, 220],
    [135, 220],
  ],
  "custom:nutcracker-run": [
    [-310, -140],
    [-280, -140],
    [-270, -126],
    [-240, -126],
    [-210, -120],
    [-190, -120],
  ],
  "custom:tabletop-brawl": [
    [-125, -125],
    [-132, -40],
    [-140, 140],
  ],
};

// Keep fixed scenery off the driving line, including star detours and
// sections where the road has changed since the original reference drive.
function clearRoute(kit: Kit, tour: Tour, track: TrackRun["track"]) {
  const route: Position[] = [
    track.spawn,
    ...tour.path,
    ...track.checkpoints,
    ...track.collectibles,
    ...(track.goldStars ?? []),
    ...(track.demolish ?? []),
  ];
  // Reserve these areas against breakable scenery as well as solid scenery.
  const clearances: Position[] = [];
  // Leave room for the whole crusher stroke, including both road shoulders.
  for (const p of track.custom?.prefabs ?? []) {
    if (p.id.startsWith("bonus-")) clearances.push({ x: p.x, y: p.y ?? 0, z: p.z });
    if (p.kind !== "gift-crusher") continue;
    const yaw = p.yaw ?? 0, y = (p.y ?? 0) + 2;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const reach = CRUSHER_REACH * (p.resizeScale ?? 1);
    const steps = Math.ceil(reach / 8);
    for (let i = -steps; i <= steps; i++) {
      const side = (i / steps) * reach;
      clearances.push({ x: p.x + side * c, y, z: p.z - side * s });
    }
    // Keep the warning visible from the driver's approach.
    for (const back of [8, 16, 24])
      clearances.push({ x: p.x - back * s, y, z: p.z - back * c });
  }
  const bonus = goldGifts[track.id];
  if (bonus && !track.legacy) {
    const [x, y, z] = bonus;
    clearances.push({ x, y, z });
  }
  for (const s of track.custom?.solids ?? []) {
    if (s.kind !== "road" && s.kind !== "ramp") continue;
    const n = Math.ceil(s.d / 7),
      yaw = s.yaw ?? 0;
    if (s.id.startsWith("bonus-")) {
      // Leave room for the run-up, the chase camera and a rolling landing.
      for (let d = -s.d/2 - 25; d <= s.d/2 + 25; d += 5) {
        for (const side of [-7,0,7]) clearances.push({
          x: s.x + d*Math.sin(yaw) + side*Math.cos(yaw),
          y: s.y,
          z: s.z + d*Math.cos(yaw) - side*Math.sin(yaw),
        });
      }
    }
    for (let i = 0; i < n; i++) {
      const d = ((i + 0.5) / n - 0.5) * s.d;
      const point = {
        x: s.x + d * Math.sin(yaw),
        y: s.y,
        z: s.z + d * Math.cos(yaw),
      };
      route.push(point);
      if (s.id === "frosting-detour" || s.id === "frosting-ledge")
        clearances.push(point);
    }
  }
  if (track.id === "canyon-plunge") {
    // Leave both shoulders available through the entire axe slalom.
    for (let z = 875; z <= 2500; z += 7)
      for (const x of [-11, 0, 11]) route.push({ x, y: 3, z });
  }
  if (track.id === "skyline-circuit") {
    // The car starts facing east. Reserve the full turning circle inside
    // the start gate so it can double back toward the western star route.
    for (let x = -34; x <= 23; x += 6)
      for (let z = -84; z <= -35; z += 6) route.push({ x, y: 2, z });
  }
  // These optional paths cross open ground with no underlying road slab.
  const extra = detours[track.id] ?? [];
  for (let i = 1; i < extra.length; i++) {
    const [x, z] = extra[i - 1],
      dx = extra[i][0] - x,
      dz = extra[i][1] - z;
    const count = Math.ceil(Math.hypot(dx, dz) / 4);
    for (let j = 0; j <= count; j++)
      route.push({ x: x + (dx * j) / count, y: 2, z: z + (dz * j) / count });
  }
  route.push(...clearances);
  const model = new T.Box3(),
    unit = new T.Box3(
      new T.Vector3(-0.5, -0.5, -0.5),
      new T.Vector3(0.5, 0.5, 0.5),
    );
  const matrix = new T.Matrix4(),
    partBox = new T.Box3();
  for (const prop of kit.props) {
    if (prop.anchored) continue;
    const { node, pose } = prop;
    const solid = prop.defaultMode === "solid";
    if (!solid && !clearances.some(p =>
      Math.abs(p.x - pose.x) < 32 && Math.abs(p.z - pose.z) < 32
    )) continue;
    node.updateMatrixWorld(true);
    model.makeEmpty();
    for (const part of prop.parts) {
      matrix.multiplyMatrices(part.parent.matrixWorld, part.local);
      model.union(partBox.copy(unit).applyMatrix4(matrix));
    }
    // These bounds only guide placement. Contact is always resolved per part.
    // Long sections of rail need extra space for turning onto a side route.
    const margin = prop.label === "Rails" ? 11 : 5;
    const obstruction = (x: number, z: number, points = route) =>
      points.find(
        (p) =>
          p.x >= model.min.x + x - margin &&
          p.x <= model.max.x + x + margin &&
          p.z >= model.min.z + z - margin &&
          p.z <= model.max.z + z + margin &&
          p.y >= model.min.y - 4 &&
          p.y <= model.max.y + 4,
      );
    const conflict = obstruction(0, 0, solid ? route : clearances);
    if (!solid && !conflict) continue;
    let dx = 0,
      dz = 0;
    if (track.id === "custom:dungeon") {
      // The entire maze floor is explorable, including the side corridors.
      if (Math.abs(pose.x) > Math.abs(pose.z))
        dx = Math.sign(pose.x || 1) * 232 - pose.x;
      else dz = Math.sign(pose.z || 1) * 252 - pose.z;
    } else if (conflict) {
      const heading = Math.atan2(pose.x - conflict.x, pose.z - conflict.z);
      search: for (let r = 4; r <= 64; r += 4) {
        for (const turn of [0, 1, -1, 2, -2, 3, -3, 4]) {
          const a = heading + (turn * Math.PI) / 4;
          dx = r * Math.sin(a);
          dz = r * Math.cos(a);
          if (!obstruction(dx, dz)) break search;
        }
      }
    }
    if (dx || dz) {
      node.position.x += dx;
      node.position.z += dz;
      prop.pose = { ...pose, x: node.position.x, z: node.position.z };
    }
  }
}

const layouts = new WeakMap<Tour, Kit>();

/** A single deterministic layout per run, including headless simulation. */
export function layout(tour: Tour, track: TrackRun["track"]) {
  let kit = layouts.get(tour);
  if (!kit) {
    kit = new Kit(track.custom?.sceneryCollisions);
    populate(kit, tour, track);
    clearRoute(kit, tour, track);
    layouts.set(tour, kit);
  }
  return kit;
}
