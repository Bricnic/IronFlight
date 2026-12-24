import type { Rig, Piece } from "./rig";
import type { Sculpt } from "./models";

export function herdSetup(r: Rig) {
  switch (r.p.kind) {
    case "eruption-crater":
      r.add("crater", "wall", 112, 71, 112);
      r.near = 720;
      break;
    case "herd-crossing":
    case "valley-calf":
      r.add("giant", "wall", 20, 14, 32);
      for (let i = 0; i < 4; i++) {
        r.add("ankle", "crush", 10, 5, 10);
        r.add("shin", "wall", 6, 11, 6);
        r.add("thigh", "wall", 8, 12, 8);
      }
      r.near = 270;
      break;
    case "club-tail":
      r.add("armour", "wall", 6, 6, 12);
      r.add("tail-stock", "club", 2, 1.8, 10);
      r.add("club", "club", 4.4, 3.6, 4.4);
      break;
    case "runner-flock":
      for (let i = 0; i < 5; i++) r.add("runner", "wall", 1.35, 2.5, 3.6);
      break;
    case "mud-print":
      r.add("pool", "mud", 11, 0.16, 15).move(0, 0.035, 0);
      break;
    case "footprint-ramp":
      r.add("clay", "deck", 12, 0.68, 27);
      break;
    case "falling-basalt":
      r.add("pillar", "crush", 3.35, 12, 3.35);
      break;
    case "tree-fern":
      r.add("palm", "wall", 2.5, 17, 2.5).move(0, 8.5, 0);
      r.near = 210;
      break;
    case "cycad":
      r.add("frond", "break", 4, 4, 4).move(0, 2, 0);
      break;
    case "split-log":
      r.add("timber", "break", 7, 2, 2).move(0, 1, 0);
      break;
    case "seed-pod":
      r.add("pod", "pod", 1.6, 1.6, 1.6).move(0, 0.82, 0);
      break;
    case "fossil-arch":
      r.add("rib", "wall", 36, 18, 4).move(0, 0, 0);
      r.near = 225;
      break;
    case "fallen-redwood":
      r.add("trunk", "deck", 6, 4, 32);
      break;
  }
}
const { sin, cos, PI, max, min } = Math;
const phase = (t: number, cycle: number) => ((t % cycle) + cycle) % cycle;
function step(t: number) {
  const f = max(0, min(1, t));
  return f * f * (3 - 2 * f);
}
function gait(r: Rig, t: number, i: number) {
  return phase(
    ((t + (r.p.motion?.phase ?? 0)) * 12) / (r.p.motion?.duration ?? 12) +
      [0, 6, 9, 3][i],
    12,
  );
}
export function herdPose(r: Rig, t: number) {
  const b = r.pieces,
    m = r.p.motion,
    side = r.side,
    time = t + (m?.phase ?? 0);
  switch (r.p.kind) {
    case "herd-crossing":
    case "valley-calf": {
      const calf = r.p.kind === "valley-calf";
      const z = calf ? 110 * step((t - r.started - 0.34) / 1.62) : 0;
      const sway = sin((time / (m?.duration ?? 12)) * 4 * PI);
      b[0].move(1.3 * sway, 22 + 0.6 * cos(time * 2), z, 0, 0, 0.036 * sway);
      r.warning = 0;
      for (let i = 0; i < 4; i++) {
        const f = gait(r, t, i);
        const lift = step((f - 3.7) / 1.6) - step((f - 11.35) / 0.65);
        const travel = 6 * (step((f - 4.2) / 2.4) - step((f - 8) / 2.8));
        const x = (i % 2 ? -1 : 1) * side * 8,
          leg = z + (i < 2 ? 10 : -10);
        const legLift = lift * (calf ? 4 : 9),
          knee = leg + travel * 0.5 + (i < 2 ? -1 : 1) * (2.4 + legLift * 0.35);
        const ankle = b[1 + i * 3];
        ankle.move(x, 2.5 + legLift, leg + travel);
        ankle.live = !calf && (f >= 11.35 || f < 0.025);
        b[2 + i * 3].move(
          x,
          8.5 + legLift * 0.7,
          (leg + travel + knee) / 2,
          Math.atan2(knee - leg - travel, 9),
        );
        b[3 + i * 3].move(
          x + 0.5 * sway,
          16 + legLift * 0.28,
          (leg + knee) / 2,
          Math.atan2(leg - knee, 9),
        );
        if (f > 10.5) r.warning = (f - 10.5) / 1.5;
      }
      break;
    }
    case "club-tail": {
      const f = phase(time, m?.duration ?? 5.5);
      const a =
        side *
        (0.2 -
          0.44 * step(f) +
          1.44 * step((f - 1) / 0.68) -
          step((f - 2.6) / 1.8));
      b[0].move(0, 3, -4);
      b[1].move(5 * sin(a), 2, 1 + 5 * cos(a), 0, a);
      b[2].move(10 * sin(a), 2, 1 + 10 * cos(a), 0, a);
      b[1].live = b[2].live = f >= 1 && f <= 1.68;
      break;
    }
    case "runner-flock": {
      const f = phase(time, m?.duration ?? 8);
      r.warning = f < 1 ? f : 0;
      b.forEach((v, i) => {
        const x = side * (46 * step((f - 1 - i * 0.33) / 3.8) - 23);
        v.move(
          x,
          1.35 + 0.22 * Math.sin(time * 13 + i) + r.dodge,
          3 * i,
          0,
          (side * PI) / 2,
          0.11 * sin(time * 10 + i),
        );
      });
      break;
    }
    case "footprint-ramp": {
      const f = r.target ? gait(r.target, t, m?.index ?? 0) : phase(time, 12);
      const a =
        ((-(m?.angle ?? 8) * PI) / 180) *
        (step((f - 3) / 0.7) - step((f - 11.7) / 0.3));
      // Pin the low edge of the top face just above the road, even when folded.
      const center = 0.055 + 13.5 * Math.abs(sin(a)) - 0.34 * cos(a);
      if (!r.occupied || center >= b[0].pos.y) b[0].move(0, center, 0, a);
      break;
    }
    case "falling-basalt": {
      const f = phase(time, m?.duration ?? 8);
      const a =
        side *
        (0.12 * step(f / 1.5) +
          1.45 * step((f - 1.5) / 0.85) -
          1.57 * step((f - 6) / 1.7));
      r.warning = f < 1.5 ? f / 1.5 : 0;
      b[0].move(6 * sin(a), 6 * cos(a) + 1.63 * Math.abs(sin(a)), 0, 0, 0, -a);
      b[0].live = f >= 1.5 && f < 2.37;
      break;
    }
    case "fallen-redwood": {
      const a = -1.56 * (1 - step((t - r.started) / 0.7));
      b[0].move(0, -2 - 16 * sin(a), 16 * cos(a), a);
      break;
    }
  }
}
const jade = 0x237e78,
  dark = 0x144f51,
  amber = 0xf9af3b,
  leaf = 0x4c9a45,
  ivory = 0xffdeb1;
export function herdModel(b: Sculpt, v: Piece) {
  switch (v.style) {
    case "crater":
      b.drum(0x582c32, 56, 68, 0, 34, 0, 0, 0, 12, 32);
      b.drum(0xff531d, 12, 1, 0, 68.3, 0);
      b.drum(0xffc42b, 9, 0.7, 0, 68.62, 0);
      for (let j = 0; j < 32; j++) {
        const a = (j * PI) / 16;
        const rim = 2 + 1.6 * sin(j * 7);
        b.oval(
          j % 3 ? 0x411d2b : 0x7d4135,
          2.3,
          rim,
          2.3,
          12 * sin(a),
          68,
          12 * cos(a),
          0,
          9,
        );
        b.box(
          j % 4 ? 0x733734 : 0xfa4b1b,
          j % 4 ? 4.4 : 1.4,
          79,
          1.8,
          33 * sin(a),
          34,
          33 * cos(a),
          -0.57,
          a,
        );
      }
      break;
    case "giant":
      b.oval(jade, 11, 9, 18, 0, 0, 0, 0, 30);
      b.oval(0x90ab79, 9.65, 7, 16, 0, -2.5);
      for (let i = 0; i < 13; i++) {
        const n = i / 12;
        b.oval(
          i % 2 ? jade : 0x2b8983,
          5.6 - 3.3 * n,
          6 - 2.7 * n,
          6 - 2.4 * n,
          0,
          24 * n,
          10 + 22 * n,
        );
        b.oval(amber, 1.2, 0.95, 1.6, 0, 5.55 + 21 * n, 10 + 22 * n);
        b.oval(
          dark,
          5 - 4.45 * n,
          5 - 4.45 * n,
          5 - 2 * n,
          2 * sin(n * 4),
          -n * 8,
          -14 - 27 * n,
        );
        for (const s of [-1, 1])
          b.oval(
            amber,
            0.5,
            0.76,
            1.14,
            s * (5.6 - 3.3 * n),
            24 * n,
            10 + 22 * n,
          );
      }
      b.oval(jade, 4.3, 4.5, 6.7, 0, 25, 35);
      b.oval(0x7ca861, 3.7, 2, 5.3, 0, 22.6, 37);
      for (const s of [-1, 1]) {
        b.oval(amber, 1.14, 1.43, 1.6, s * 3.67, 26, 36.6);
        b.oval(0x14131c, 0.78, 1, 1, s * 4.24, 26, 37.15);
        b.oval(ivory, 0.38, 0.38, 0.38, s * 4.65, 26.6, 37.58);
        b.oval(dark, 0.44, 0.34, 0.5, s * 1.6, 25.9, 40.9);
      }
      b.oval(ivory, 0.66, 0.36, 2.3, 3.73, 27.65, 36.5, 0.4);
      break;
    case "ankle":
    case "shin":
    case "thigh":
      b.drum(
        jade,
        v.w * 0.5,
        v.h,
        0,
        0,
        0,
        0,
        0,
        v.w * (v.style === "ankle" ? 0.32 : 0.5),
      );
      for (let i = 0; i < 3; i++)
        b.drum(dark, v.w * (0.47 - i * 0.035), 0.13, 0, -v.h * 0.3 + i * 0.4);
      if (v.style === "ankle")
        for (let i = -2; i <= 2; i++)
          b.oval(ivory, 0.94, 0.96, 1.27, i * 1.65, -1.55, 3.96 - i * i * 0.28);
      else b.oval(jade, v.w * 0.53, v.w * 0.49, v.w * 0.52, 0, v.h * 0.4);
      break;
    case "armour":
      b.oval(dark, 4, 3.3, 7);
      b.oval(jade, 2.6, 2, 3, 0, -0.6, -6);
      for (let i = -3; i <= 3; i++)
        for (const side of [-1, 1]) {
          b.drum(
            amber,
            0.96,
            2,
            1.95 * side,
            3 - Math.abs(i) * 0.42,
            i * 1.7,
            0,
            side * -0.5,
            0,
            6,
          );
          b.oval(amber, 0.6, 0.45, 0.4, side * 2.3, 0, -7);
        }
      break;
    case "tail-stock":
      b.drum(jade, 1.35, 10, 0, 0, 0, PI / 2, 0, 0.86);
      break;
    case "club":
      b.oval(amber, 2.25, 1.86, 2.25);
      for (let i = 0; i < 10; i++)
        b.drum(
          ivory,
          0.5,
          1.5,
          2 * sin(i * 0.63),
          0,
          2 * cos(i * 0.63),
          0,
          -1.4 * sin(i * 0.63),
          0,
          6,
        );
      break;
    case "pillar":
      b.drum(0x463545, 1.8, 12, 0, 0, 0, 0, 0, 1.68, 7);
      for (let j = -2; j <= 2; j++)
        b.drum(0xdd7931, 1.81, 0.14, 0, j * 2, 0, 0.08 * j, 0, 1.8, 7);
      b.oval(0x554257, 1.65, 1.25, 1.65, 0, 5.66);
      break;
    case "rib":
      for (let i = 0; i < 19; i++) {
        const a = (PI * i) / 18;
        b.drum(ivory, 1.66, 3.4, 18 * cos(a), 18 * sin(a), 0, 0, a, 1.34);
        b.oval(0xe0b881, 1.69, 1.69, 1.69, 18 * cos(a), 18 * sin(a), 0);
      }
      break;
    case "palm":
    case "frond": {
      const tall = v.style === "palm",
        r = tall ? 1.15 : 0.45;
      b.drum(0x633828, tall ? 1.45 : 0.66, v.h, 0, 0, 0, 0, 0, 0.77);
      if (tall) {
        for (let j = -5; j <= 5; j++)
          b.drum(
            0x925038,
            1.18 - 0.053 * j,
            0.29,
            0,
            j * 1.37,
            0,
            0,
            0,
            1.3 - 0.053 * j,
            10,
          );
        for (let i = 0; i < 7; i++)
          b.oval(0xfb9331, 0.58, 0.87, 0.58, 1.1 * sin(i), 7.36, 1.1 * cos(i));
      }
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6;
        for (let j = 0; j < 6; j++) {
          const q = j + 0.52;
          b.box(
            [leaf, 0x1a7848, 0x8bbc39][i % 3],
            (3.5 - j * 0.35) * r,
            0.38 * r,
            2 * r,
            q * 1.58 * sin(a) * r,
            v.h * 0.45 + (q * 1.2 - q * q * 0.27) * r,
            q * 1.58 * cos(a) * r,
            (q * 0.54 - 1.2) * 0.55,
            a,
          );
        }
      }
      break;
    }
    case "timber":
    case "trunk":
      b.drum(
        0x82411e,
        v.h / 2,
        v.style === "timber" ? 7 : 32,
        0,
        0,
        0,
        v.style === "timber" ? 0 : PI / 2,
        v.style === "timber" ? PI / 2 : 0,
      );
      for (const s of [-1, 1])
        b.drum(
          amber,
          v.h * 0.38,
          0.2,
          v.style === "timber" ? s * 3.5 : 0,
          0,
          v.style === "timber" ? 0 : s * 16,
          v.style === "timber" ? 0 : PI / 2,
          v.style === "timber" ? PI / 2 : 0,
        );
      break;
    case "clay":
      b.box(0xbb5c2a, 12, 0.68, 27);
      for (let i = -2; i <= 2; i++)
        b.box(0xce823b, 0.26, 0.08, 26.84, i * 2, 0.35);
      break;
    case "pool":
      b.oval(0x885332, 5.5, 0.08, 7.5);
      break;
    case "pod":
      b.oval(amber, 0.8, 0.8, 0.8);
      b.drum(dark, 0.48, 0.12, 0, 0.74);
      break;
    case "runner":
      b.oval(0xe57a37, 0.68, 0.79, 1.35);
      b.oval(amber, 0.48, 0.6, 0.79, 0, 0.81, 1);
      for (const s of [-1, 1]) {
        b.drum(dark, 0.14, 1, s * 0.3, -0.81, 0);
        b.oval(dark, 0.14, 0.14, 0.15, s * 0.42, 0.99, 1.12);
        b.oval(jade, 0.28, 0.42, 1, s * 0.56, 0.17, -0.72);
      }
      break;
    default:
      return false;
  }
  return true;
}
