import {exhibit} from "../src/journeys/expeditions";
import {studioLine} from "./studio-line";
import type { CustomLevel } from "../src/custom-level";
import type { Simulation } from "../src/simulation";
import { stormCells } from "../src/journeys/storms";
import { Vector3 } from "three";
import { mulberry32 } from "../src/backgrounds";

// Reproduce the sequence of paintings while still driving through live hazards.
export function seedBrushes(sim: Simulation, seed: number) {
  if (sim.journey.ink) sim.journey.ink.random = mulberry32(seed);
}
const { cos, sin, min, max, hypot, atan2 } = Math;
/** Follow the authored ribbon using steering and throttle alone. */
export function driver(l: CustomLevel, portals = false, detours = true) {
  if (
    l.prefabs.some(
      (p) => p.name === "Canyon points" || p.name === "Cliff wings",
    )
  )
    return pursuitDriver(l, portals, detours);
  // Narrow sidings need a full approach to line up between the presses.
  const giftReach = l.backgroundTemplate === "thunderfoot-valley" ? 110 : 132;
  const silver = !detours && !portals && l.backgroundTemplate === "silver-screen-studios";
  const path: { x: number; z: number; id: string }[] = silver ? studioLine(l) : [];
  const targets = l.prefabs.filter((p) =>
    (p.name==="Finale" && !!exhibit(p.kind)?.stage.direct) || [1,2].includes(exhibit(p.kind)?.index ?? -1) || [
      "clash-cymbals",
      "baton-sweep",
      "snap-bloom",
      "spore-puff",
      "slate-trap",
      "camera-dolly",
      "mail-crane",
      "semaphore",
      "falling-basalt",
      "herd-crossing",
      "brass-spool",
      "club-tail",
      "book-press",
      "magic-portal",
      "gold-star",
      "gold-gift",
      "type-block",
      "pull-tab",
      "compass-cutter",
    ].includes(p.kind),
  );
  for (const s of silver ? [] : l.solids.filter((s) => /^(line|bend|lip)-/.test(s.id))) {
    const yaw = s.yaw ?? 0,
      len = s.d * cos(s.angle ?? 0);
    for (
      let a = -len / 2;
      a < len / 2 + (s.id.startsWith("lip-") ? 14 : 0);
      a += 3
    ) {
      let x = s.x + sin(yaw) * a,
        z = s.z + cos(yaw) * a,
        off = 0;
      for (const p of targets) {
        const dx = (p.x - x) * cos(yaw) - (p.z - z) * sin(yaw);
        const dz = (p.x - x) * sin(yaw) + (p.z - z) * cos(yaw);
        if (
          Math.abs(dz) >
            (p.kind === "gold-gift" ||
            (p.kind === "gold-star" &&
              l.backgroundTemplate === "paperbound-seas")
              ? giftReach
              : 110) ||
          Math.abs(dx) > 26 ||
          Math.abs((p.yaw ?? 0) - yaw) > 0.005
        )
          continue;
        let to = 0,
          flat = 16,
          ramp = 65;
        if (p.name==="Finale") {
          to=portals?-11.65:11.65;
          ramp=46;
          flat=28;
        } else if (p.kind === "gold-star" || p.kind === "gold-gift") {
          if (!detours) continue;
          to = dx;
          flat = 66;
          ramp = 66;
        } else if (p.kind === "magic-portal" && portals) to = dx;
        else if ((p.kind === "clash-cymbals" || p.kind === "baton-sweep") && Math.abs(dx) < 1) to = p.motion?.mirror ? -10 : 10;
        else if ((p.kind === "snap-bloom" || p.kind === "spore-puff") && Math.abs(dx) < 1) to = p.motion?.mirror ? -10 : 10;
        else if ((p.kind === "slate-trap" || p.kind === "camera-dolly") && Math.abs(dx) < 1) to = p.motion?.mirror ? -10 : 10;
        else if (exhibit(p.kind) && Math.abs(dx)<1) to=p.motion?.mirror?-9:9;
        else if (p.kind === "mail-crane" && Math.abs(dx) < 13) {
          // Clear the cage at full swing and return in time for narrow bridges.
          to = -Math.sign(dx) * 12;
          flat = 8;
          ramp = 46;
        } else if (p.kind === "herd-crossing" && Math.abs(dx) < 12) {
          to = -Math.sign(dx) * 9;
          flat = 22;
          ramp = 44;
        } else if (p.kind === "brass-spool" && Math.abs(dx) < 2) to = 9;
        else if (p.kind === "semaphore" && Math.abs(dx) < 1) {
          to = p.motion?.mirror ? 8 : -8;
          flat = 9;
          ramp = 52;
        } else if (
          p.kind === "semaphore" &&
          Math.abs(dx) < 13 * (p.resizeScale ?? 1)
        )
          to = -Math.sign(dx) * 9;
        else if (p.kind === "falling-basalt" && Math.abs(dx) < 2)
          to = p.motion?.mirror ? 8 : -8;
        else if (p.kind === "club-tail") to = -Math.sign(dx) * 5;
        else if (p.kind === "book-press" && Math.abs(dx) < 2) to = 9;
        else if (p.kind === "type-block" && Math.abs(dx) < 11)
          to = -Math.sign(dx) * 6;
        else if (p.kind === "compass-cutter" && Math.abs(dx) < 15)
          to = -Math.sign(dx) * 6;
        else continue;
        const shift = to * max(0, min(1, (ramp + flat - Math.abs(dz)) / ramp));
        if (Math.abs(shift) > Math.abs(off)) off = shift;
      }
      if (s.id.startsWith("lip-")) {
        const pair = l.prefabs.find(
          (p) =>
            p.kind === "transfer-ramp" && Math.hypot(x - p.x, z - p.z) < 118,
        );
        if (pair)
          off =
            -Math.sign(Math.sin((pair.yaw ?? 0) - yaw)) *
            7 *
            max(0, min(1, (a + len / 2) / len));
      }
      path.push({ x: x + cos(yaw) * off, z: z - sin(yaw) * off, id: s.id });
    }
    if (
      s.id.startsWith("lip-") &&
      l.backgroundTemplate === "midnight-switchyard"
    ) {
      const start = path.at(-1)!;
      const pair = l.prefabs.find(
        (p) =>
          p.kind === "transfer-ramp" &&
          Math.hypot(start.x - p.x, start.z - p.z) < 69,
      );
      for (let d = 3; d <= 120; d += 3) {
        const off = pair
          ? Math.sign(Math.sin((pair.yaw ?? 0) - yaw)) *
            14 *
            max(0, min(1, (d - 37) / 50))
          : 0;
        path.push({
          x: start.x + d * sin(yaw) + off * cos(yaw),
          z: start.z + d * cos(yaw) - off * sin(yaw),
          id: "roof",
        });
      }
    }
  }
  let j = 0,
    prev = -1;
  return (sim: Simulation) => {
    const p = sim.body.translation(),
      q = sim.body.rotation();
    const dist = (i: number) => hypot(path[i].x - p.x, path[i].z - p.z);
    let best = j;
    const skip = prev !== sim.portals.lastUse;
    prev = sim.portals.lastUse;
    for (
      let i = j + 1;
      i < (skip ? path.length : min(j + 14, path.length));
      i++
    )
      if (dist(i) < dist(best)) best = i;
    j = best;
    const next = path[min(j + 7, path.length - 1)];
    const yaw = atan2(
      2 * (q.x * q.z + q.y * q.w),
      1 - 2 * (q.x * q.x + q.y * q.y),
    );
    let tx = next.x,
      tz = next.z;
    const ink = sim.journey.ink;
    if (ink) {
      const avoid = (at: number, lane: number, slick: boolean) => {
        const dz = at - ink.progress;
        if (dz < -6 || dz > 48) return;
        const { point, yaw } = ink.route.frame(ink.progress + 21);
        const x = (tx - point.x) * cos(yaw) - (tz - point.z) * sin(yaw);
        const clearance = slick ? 8 : 5;
        if (Math.abs(x - lane) > clearance) return;
        // Leave room for type blocks near both shoulders. Prefer the side
        // opposite a nearby live bomb when a slick spans the center.
        const bomb = ink.drawings.find(
          (a) => a.kind === "bomb" && Math.abs(a.at - at) < 30,
        );
        let goal = lane - Math.sign(lane) * clearance;
        if (slick) {
          const blocked = (side: number) => {
            const pass = ink.route.frame(at, side * 9);
            return targets.some((p) => {
              if (p.kind !== "type-block" && p.kind !== "book-press")
                return false;
              const dx = p.x - pass.point.x,
                dz = p.z - pass.point.z;
              const along = dx * sin(pass.yaw) + dz * cos(pass.yaw);
              return (
                Math.abs(dx * cos(pass.yaw) - dz * sin(pass.yaw)) < 6 &&
                along > -20 &&
                along < 45
              );
            });
          };
          let side = -Math.sign(bomb?.lane ?? lane);
          if (!bomb && blocked(side) && !blocked(-side)) side = -side;
          const narrow = blocked(side);
          goal = side * (narrow ? 7 : 9);
        }
        const shift = (goal - x) * min(1, (48 - dz) / 14);
        tx += cos(yaw) * shift;
        tz -= sin(yaw) * shift;
      };
      for (const a of ink.drawings)
        if (a.kind === "bomb") avoid(a.at, a.lane, false);
      for (const puddle of ink.slicks) avoid(puddle.at, puddle.lane, true);
    }
    const a = atan2(tx - p.x, tz - p.z) - yaw;
    return {
      id: path[j].id,
      error: dist(j),
      steer: max(-1, min(1, atan2(sin(a), cos(a)) * 0.94)),
      throttle: 1,
    };
  };
}

/** Look ahead to each raised crossing or collectible. Keep steering live
 * during the glide, with a flap if the car sinks below the crater lip. */
function pursuitDriver(l: CustomLevel, portals: boolean, detours: boolean) {
  const lanes = l.solids
    .filter((s) => s.id.startsWith("catwalk-"))
    .map((s) => ({ x: s.x, z: s.z, flat: 106, ramp: 88 }));
  for (const p of l.prefabs) {
    if (p.name === "Cliff wings") {
      lanes.push({ x: p.x, z: p.z, flat: 15, ramp: 53 });
      const goal = l.checkpoints.at(-1)!;
      for (const cell of stormCells(
        p.z + 42,
        new Vector3(goal.x, goal.y, goal.z),
      ))
        lanes.push({ x: -cell.x, z: cell.z, flat: 22, ramp: 66 });
    }
    if (p.kind === "herd-crossing" && Math.abs(p.x) < 12)
      lanes.push({ x: -Math.sign(p.x) * 9, z: p.z, flat: 23, ramp: 43 });
    if (
      (p.kind === "falling-basalt" || p.kind === "semaphore") &&
      Math.abs(p.x) < 1
    )
      lanes.push({ x: p.motion?.mirror ? 8 : -8, z: p.z, flat: 11, ramp: 49 });
    if (detours && (p.kind === "gold-gift" || p.kind === "gold-star"))
      lanes.push({ x: p.x, z: p.z, flat: 61, ramp: 67 });
    if (portals && p.kind === "magic-portal")
      lanes.push({ x: p.x, z: p.z, flat: 15, ramp: 60 });
  }
  return (sim: Simulation) => {
    const p = sim.body.translation(),
      v = sim.body.linvel();
    const z = p.z + Math.max(10, v.z * 0.62);
    let x = 0;
    for (const a of lanes) {
      const shift =
        a.x *
        Math.max(
          0,
          Math.min(1, (a.flat + a.ramp - Math.abs(z - a.z)) / a.ramp),
        );
      if (Math.abs(shift) > Math.abs(x)) x = shift;
    }
    const q = sim.body.rotation();
    const yaw = atan2(
      2 * (q.x * q.z + q.y * q.w),
      1 - 2 * (q.x * q.x + q.y * q.y),
    );
    const steer = atan2(x - p.x, z - p.z) - yaw;
    return {
      id: "pursuit",
      error: Math.abs(x - p.x),
      steer: max(-1, min(1, steer)),
      throttle: 1,
      handbrake: sim.flying && p.y < 12 && v.y < 0.3 ? 1 : 0,
    };
  };
}
