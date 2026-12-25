import type { Rig, Piece } from "./rig";
import { silverStar, STAR_RADIUS } from "./silver-star";
import type { Sculpt } from "./models";

const { sin, cos, PI } = Math;
const ink = 0x172037,
  gold = 0xfeae34,
  cream = 0xffefc8,
  red = 0xa9283c,
  teal = 0x178b86,
  steel = 0x65758b,
  wood = 0xb46939;
export function cinemaSetup(r: Rig) {
  switch (r.p.kind) {
    case "silver-star":
      r.add(
        "studio-star",
        "boost",
        2 * STAR_RADIUS,
        0.02,
        2 * STAR_RADIUS,
      ).move(0, 0.01 / r.scale, 0);
      break;
    case "stunt-flat":
      r.add("false-front", "crush", 8, 12, 0.62);
      r.add("hinge", "wall", 8.3, 0.6, 0.59).move(0, 0.33, 0);
      break;
    case "slate-trap":
      r.add("clapper", "crush", 10, 1.76, 1.51);
      r.add("slate-pin", "wall", 1.3, 2.9, 1.66).move(-4.6 * r.side, 1.45, 0);
      break;
    case "camera-dolly":
      r.add("twin-reel", "club", 3.9, 5.6, 4.4);
      break;
    case "marquee-set":
      r.add("odeon", "wall", 14, 17, 5);
      r.near = 290;
      break;
    case "klieg-light":
      r.add("klieg", "wall", 4.1, 12, 4.1);
      r.near = 200;
      break;
    case "prop-crate":
      r.add("prop-box", "break", 3.4, 3.3, 3.2).move(0, 1.65, 0);
      break;
    case "film-can":
      r.add("reel-stack", "break", 3.1, 2.7, 3.1).move(0, 1.35, 0);
      break;
  }
}
export function cinemaPose(r: Rig, t: number) {
  const b = r.pieces,
    m = r.p.motion;
  const f = ((t + (m?.phase ?? 0)) / (m?.duration ?? 5)) % 1;
  switch (r.p.kind) {
    case "stunt-flat": {
      const u = Math.min(1, Math.max(0, (f - 0.24) / 0.15));
      const lift = Math.min(1, Math.max(0, (f - 0.61) / 0.32));
      const a = PI * 0.5 * (u * u - 0.5 + 0.5 * cos(PI * lift));
      b[0].move(0, 0.37 + 6 * cos(a), -6 * sin(a), -a);
      b[0].live = f >= 0.24 && f < 0.405;
      r.warning = f < 0.24 ? f / 0.24 : 0;
      break;
    }
    case "slate-trap": {
      const fraction = Number.isFinite(r.started) ? (t - r.started) / 3.65 : f;
      const up = Math.min(
        1,
        Math.max(0, (0.44 - fraction) / 0.125, (fraction - 0.69) / 0.22),
      );
      const a = 1.21 * (0.5 - 0.5 * cos(up * PI));
      b[0].move(
        r.side * 4.6 * (cos(a) - 1),
        1.29 + 4.6 * sin(a),
        0,
        0,
        0,
        a * r.side,
      );
      b[0].live = fraction >= 0.315 && fraction < 0.445;
      break;
    }
    case "camera-dolly": {
      b[0].move(r.side * sin(2 * PI * f) * 3.8, 2.8, 0);
      b[0].live = Math.abs(cos(f * 2 * PI)) > 0.13;
      break;
    }
  }
}
function reel(b: Sculpt, x: number, y: number, z: number) {
  b.drum(steel, 1.05, 0.38, x, y, z, PI / 2, 0, 1.05, 20);
  for (const k of [-1, 1]) {
    b.drum(gold, 0.28, 0.14, x, y, z + k * 0.2, PI / 2);
    for (let j = 0; j < 6; j++)
      b.drum(
        ink,
        0.227,
        0.06,
        x + 0.66 * cos((j * PI) / 3),
        y + 0.66 * sin((j * PI) / 3),
        z + k * 0.2,
        PI / 2,
        0,
        0.227,
        8,
      );
  }
}
export function cinemaModel(b: Sculpt, v: Piece) {
  switch (v.style) {
    case "studio-star":
      silverStar(b);
      break;
    case "false-front":
      b.box(teal, 8, 12, 0.31);
      for (let j = -3; j <= 3; j++)
        b.box(j % 2 ? cream : red, 1.11, 1.36, 0.1, j * 1.12, 4.97, -0.185);
      for (const x of [-2.1, 2.1])
        for (const y of [-2.5, 1.55]) {
          b.box(cream, 3.13, 3.48, 0.1, x, y, -0.18);
          b.box(ink, 2.67, 3.09, 0.1, x, y, -0.24);
          b.box(gold, 0.13, 3.15, 0.085, x, y, -0.31);
          b.box(gold, 2.93, 0.14, 0.085, x, y, -0.31);
        }
      for (const k of [-1, 1]) {
        b.box(wood, 0.35, 12, 0.24, 3.74 * k, 0, 0.24);
        b.box(gold, 0.31, 7.17, 0.19, 0, k * 2.96, 0.24, 0, 0, k * 1.02);
      }
      b.box(red, 8, 1.2, 0.14, 0, -5.35, -0.177);
      break;
    case "hinge":
      b.drum(ink, 0.32, 8.31, 0, 0, 0, 0, PI / 2);
      break;
    case "clapper":
      b.box(ink, 10, 1.76, 1.48);
      for (let j = -3; j <= 3; j++)
        for (const k of [-1, 1])
          b.box(cream, 0.67, 1.89, 0.055, j * 1.27, 0, k * 0.75, 0, 0, -0.46);
      for (const x of [-4.58, 4.58]) b.drum(gold, 0.22, 1.62, x, 0, 0, PI / 2);
      break;
    case "slate-pin":
      b.box(red, 1.29, 2.87, 1.67);
      b.drum(steel, 0.62, 1.8, 0, 0.03, 0, PI / 2);
      break;
    case "twin-reel":
      b.box(red, 3.7, 0.55, 3.5, 0, -1.94);
      b.drum(gold, 0.31, 1.83, 0, -1.14, 0);
      for (const k of [-1, 1]) {
        for (const j of [-1, 1])
          b.drum(ink, 0.52, 0.45, k * 1.69, -2.26, j * 1.39, 0, PI / 2);
        reel(b, k * 1.07, 1.86, 0.31);
      }
      b.box(ink, 3.55, 1.98, 2.3, 0, 0.27, 0.23);
      b.drum(gold, 0.75, 1.6, 0, 0.22, -1.26, -PI / 2, 0, 1.01);
      b.drum(ink, 0.87, 0.12, 0, 0.22, -2.09, PI / 2);
      b.oval(0x72bfe1, 0.52, 0.52, 0.16, 0, 0.22, -2.18, 0, 12);
      break;
    case "odeon":
      b.box(cream, 14, 13, 1.5, 0, 6.5);
      for (const k of [-1, 1]) {
        b.box(teal, 2.56, 14, 0.58, 5.62 * k, 7, -0.89);
        b.box(red, 1.39, 15, 0.68, 3.83 * k, 7.5, -1.1);
        b.box(gold, 0.32, 15.1, 0.76, 3.43 * k, 7.55, -1.2);
        b.box(wood, 0.5, 12.94, 0.53, 5.8 * k, 6.47, 0.9);
        b.box(wood, 0.53, 12.7, 0.54, 5.8 * k, 6, 3.02, -0.33);
        for (let j = 0; j < 4; j++)
          b.box(ink, 1.49, 1.82, 0.35, 5.63 * k, 1.9 + 3.15 * j, -1.17);
      }
      b.box(teal, 6.62, 16, 0.87, 0, 8, -1.13);
      b.box(gold, 4.64, 17, 0.66, 0, 8.5, -1.4);
      b.box(ink, 4.24, 5.2, 0.42, 0, 2.64, -1.94);
      b.box(gold, 0.13, 5.2, 0.52, 0, 2.64, -2.04);
      b.box(red, 12.17, 2.24, 3.6, 0, 7, -2.61);
      b.box(cream, 11.88, 1.24, 0.12, 0, 7, -4.42);
      for (let j = -7; j <= 7; j++)
        for (const k of [-1, 1])
          b.oval(gold, 0.16, 0.16, 0.163, 0.761 * j, 7 + k * 0.88, -4.43, 0, 7);
      b.drum(red, 2.51, 0.65, 0, 12.4, -1.72, PI / 2);
      for (let i = 0; i < 5; i++) {
        const a = (i * 2 * PI) / 5;
        b.drum(
          cream,
          0.91,
          2.12,
          1.01 * sin(-a),
          12.4 + 1.01 * cos(a),
          -2.15,
          0,
          a,
          0,
          4,
        );
      }
      break;
    case "klieg":
      b.drum(ink, 1.7, 0.64, 0, 0.32);
      b.drum(steel, 0.25, 9.1, 0, 4.55);
      for (let j = -1; j <= 1; j++) b.drum(gold, 0.36, 0.45, 0, 3 + j);
      b.drum(ink, 1.85, 3.39, 0, 9, 0, PI / 2);
      b.drum(gold, 1.96, 0.33, 0, 9, -1.7, PI / 2);
      b.oval(0xfff9b3, 1.76, 1.76, 0.41, 0, 9, -1.87, 0, 15);
      for (const k of [-1, 1]) {
        b.box(ink, 3.33, 0.14, 1.62, 0, 9 + k * 2.04, -2.54, k * 0.4);
        b.box(ink, 0.14, 3.33, 1.62, k * 2.04, 9, -2.54, 0, -k * 0.4);
      }
      break;
    case "prop-box":
      b.box(wood, 3, 3.2, 3);
      for (let j = -1; j <= 1; j++)
        for (let k of [-1, 1])
          b.box(cream, 0.23, 3.29, 0.14, j * 1.42, 0, k * 1.54);
      for (const k of [-1, 1]) b.box(gold, 3.36, 0.28, 3.28, 0, k * 1.41);
      break;
    case "reel-stack":
      for (let j = -2; j <= 2; j++) {
        b.drum(j === 1 ? red : steel, 1.51, 0.54, 0, j * 0.54, 0);
        b.drum(ink, 1.53, 0.072, 0, j * 0.54 + 0.15, 0);
        b.box(cream, 1, 0.25, 0.12, 0, j * 0.54 - 0.04, -1.49);
      }
      b.drum(gold, 0.69, 0.04, 0, 1.36, 0);
      break;
    default:
      return false;
  }
  return true;
}
