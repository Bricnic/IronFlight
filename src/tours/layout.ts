import { placeModel, laneTrim } from "./place-model";
import * as T from "three";
import { levelPrefabs } from "./prefabs";
import { alternateLane } from "./routes";

import { habitat } from "./habitat";

import { Kit } from "./kit";
import { movingDeck } from "./platform";

import { type Tour } from "./tour";
import type { TrackRun } from "../track-run";
import type { CustomSolid } from "../custom-level";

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

const layouts = new WeakMap<Tour, Kit>();

/** A single deterministic layout per run, including headless simulation. */
export function layout(tour: Tour, track: TrackRun["track"]) {
  let kit = layouts.get(tour);
  if (!kit) {
    kit = new Kit(track.custom?.sceneryCollisions);
    const solids = track.custom?.solids ?? [];
    if (
      !tour.local &&
      !track.legacy &&
      !solids.some((s) => s.id === "tomb-ceiling") &&
      !["haunted-hollow", "custom:fairground", "custom:ring-chase"].includes(
        track.id,
      )
    ) {
      const roads = solids.filter((s) =>
        ["road", "tile", "ramp"].includes(s.kind),
      );
      for (const s of roads) trimRoad(kit, s, tour, roads);
      if (!track.custom) decks(kit, tour, track);
      let state = 1234;
      for (const ch of track.id)
        state = Math.imul(state, 31) + ch.charCodeAt(0);
      habitat(
        kit,
        tour,
        solids,
        () =>
          (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296,
      );
    }
    for (const p of levelPrefabs(track)) placeModel(kit, p, tour);
    layouts.set(tour, kit);
  }
  return kit;
}

function decks(k: Kit, tour: Tour, track: TrackRun["track"]) {
  for (const deck of alternateLane(track)) {
    const at = { ...deck, yaw: deck.yaw ?? 0 };
    k.at(at, () => {
      if (tour.platform?.id === deck.id) {
        movingDeck(k, deck, tour.platform);
        return;
      }
      laneTrim(k, deck);
    });
  }
}
