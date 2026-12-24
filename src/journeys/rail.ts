import { CatmullRomCurve3, Vector3 } from "three";
import type { Rig, Piece } from "./rig";
import type { Sculpt } from "./models";
const { PI, sin, cos, atan2, hypot, min, max } = Math;
const smooth = (t: number) => {
  t = min(1, max(0, t));
  return t * t * (3 - 2 * t);
};
// Distance from the post to the center of the lane being guarded.
const craneReach = 10.8;
const suspension = 12.7;
function curve(r: Rig) {
  const c = new CatmullRomCurve3(
    (
      r.p.motion?.points ?? [
        [-1, 0, -180],
        [0, 0, 0],
        [-1, 0, 180],
      ]
    ).map(([x, y, z]) => new Vector3(x, y, z)),
  );
  c.arcLengthDivisions = 240;
  return c;
}
export function railSetup(r: Rig) {
  switch (r.p.kind) {
    case "rail-path": {
      const c = (r.path = curve(r));
      const count = Math.ceil(c.getLength() / 20);
      for (let i = 0; i < count; i++) {
        const a = c.getPointAt(i / count),
          b = c.getPointAt((i + 1) / count),
          m = a.clone().lerp(b, 0.5),
          d = b.clone().sub(a);
        r.add(
          "tracks",
          r.p.motion?.crossing ? "deck" : "wall",
          13,
          1,
          d.length(),
        ).move(
          m.x,
          m.y - 7.65,
          m.z,
          -atan2(d.y, hypot(d.x, d.z)),
          atan2(d.x, d.z),
        );
      }
      r.near = 390;
      break;
    }
    case "express-train":
      for (let i = 0; i < (r.p.motion?.crossing ? 3 : 8); i++)
        r.add(
          i === 0 ? "engine" : r.p.motion?.mirror ? "sleeper" : "coach",
          r.p.motion?.crossing ? "crush" : "deck",
          14,
          6.5,
          27.96,
        );
      r.near = 330;
      break;
    case "transfer-ramp":
      r.add("transfer", "deck", 12, 0.48, 26);
      break;
    case "turntable":
      r.add("rotary", "deck", 17, 0.6, 40);
      break;
    case "semaphore":
      r.add("signal", "club", 11, 1.25, 1.3);
      r.add("post", "wall", 1.1, 9, 1.1).move(0, 4.5, 0);
      break;
    case "mail-crane": {
      const depth = r.p.motion?.postDepth ?? 0;
      r.add("cage", "crush", 5.6, 5, 5);
      r.add("chain", "wall", 0.24, suspension, 0.24);
      r.add("post", "wall", 1.4, 17 + depth, 1.4).move(0, (17 - depth) / 2, 0);
      r.add("boom", "wall", craneReach + 3, 0.85, 1.6).move(
        (craneReach * r.side) / 2,
        16,
        0,
      );
      break;
    }
    case "steam-valve":
      r.add("vent", "steam", 5, 0.19, 5).move(0, 0.06, 0);
      break;
    case "station-clock":
      r.add("arcade", "wall", 36, 24, 5);
      r.add("hand", "wall", 0.27, 4, 0.35);
      r.near = 310;
      break;
    case "rail-water-tower":
      r.add("tank", "wall", 10, 23, 10).move(0, 11.5, 0);
      r.near = 270;
      break;
    case "luggage-cart":
      r.add("luggage", "break", 4, 3.2, 3).move(0, 1.6, 0);
      break;
    case "vent-cover":
      r.add("fan", "break", 3, 1.5, 2).move(0, 0.75, 0);
      break;
    case "brake-lever":
      r.add("paddle", "lever", 12, 0.21, 3).move(0, 0.1, 0);
      break;
  }
}

export function railPose(r: Rig, t: number) {
  const b = r.pieces,
    m = r.p.motion,
    side = r.side,
    time = t + (m?.phase ?? 0);
  const phase = (d: number) => ((time % d) + d) % d;
  switch (r.p.kind) {
    case "express-train": {
      const track = r.target;
      const c = track?.path ?? (r.path ??= curve(r));
      const length = c.getLength();
      // A shuttle reverses smoothly at its buffers. Sample distances along the
      // spline, so a wheelbase keeps its length even on unequally spaced nodes.
      const halfTrain = b.length * 14;
      const travel = min(
          m?.crossing ? 135 : 34,
          max(0, length / 2 - halfTrain),
        ),
        a = (time * 2 * PI) / (m?.duration ?? 24);
      const center = length / 2 + travel * sin(a);
      b.forEach((v, i) => {
        const uncoupled =
          m?.rescue && i === 0 ? smooth((t - r.released) / 3) : 0;
        v.live = !!m?.crossing;
        const d = center + halfTrain - 14 - i * 28 + uncoupled * 22;
        const u = min(1, max(0, d / length));
        const p = c.getPointAt(u),
          dir = c.getTangentAt(u);
        if (track) {
          const convert = track.basis
            .clone()
            .premultiply(r.basis.clone().invert());
          const anchor = r.local(track.origin);
          p.applyQuaternion(convert)
            .multiplyScalar(track.scale / r.scale)
            .add(anchor);
          dir.applyQuaternion(convert);
        }
        const stop =
          m?.rescue && i === 0 && Number.isFinite(r.started)
            ? smooth((t - r.started) / 3)
            : 0;
        v.move(
          p.x + stop * 18,
          p.y - 3.25,
          p.z + stop * 18,
          -atan2(dir.y, hypot(dir.x, dir.z)),
          atan2(dir.x, dir.z) + 0.64 * stop,
        );
      });
      break;
    }
    case "transfer-ramp": {
      const f = phase(m?.duration ?? 9);
      const ready = m?.latched || r.occupied ? 1 : smooth(f) - smooth(f - 6);
      const a = ((-(m?.angle ?? 8) * PI) / 180) * ready;
      b[0].move(0, -0.24 - 13 * sin(a), 0, a);
      r.warning = ready;
      if (r.target?.p.kind === "express-train") {
        const landing = r.target.pieces[m?.index ?? 3];
        r.warning =
          landing && Math.abs(r.local(landing.world).z - 26) < 48 ? ready : 0;
      }
      break;
    }
    case "turntable": {
      const a =
        (((m?.angle ?? 16) * PI) / 180) *
        sin((time * 2 * PI) / (m?.duration ?? 13));
      b[0].move(0, -0.3, 0, 0, a);
      break;
    }
    case "semaphore": {
      const f = phase(m?.duration ?? 6);
      const a = 1.48 * (1 - smooth((f - 1) / 0.62) + smooth((f - 3) / 1.7));
      b[0].move(side * 5.5 * cos(a), 1.8 + 5.5 * sin(a), 0, 0, 0, side * a);
      b[0].live = f > 1 && f < 1.62;
      r.warning = f < 1 ? f : 0;
      break;
    }
    case "mail-crane": {
      const period = m?.duration ?? 6.5;
      const theta = (phase(period) * 2 * PI) / period;
      // A single pendulum phase drives both shapes. Only the instantaneous
      // reversals have zero velocity, so the cage never pauses at either end.
      const angle = -side * 0.52 * cos(theta);
      const dx = suspension * sin(angle),
        dy = suspension * cos(angle);
      const pivotX = side * craneReach,
        pivotY = 15.7;
      b[0].move(pivotX + dx, pivotY - dy, 0, 0, 0, angle);
      b[1].move(pivotX + dx / 2, pivotY - dy / 2, 0, 0, 0, angle);
      b[0].live = Math.abs(sin(theta)) > 0.12;
      r.warning = (phase(period / 2) / period) * 2;
      r.warning = r.warning < 0.5 ? r.warning * 2 : 0;
      break;
    }
    case "steam-valve": {
      const f = phase(m?.duration ?? 5);
      r.warning = f < 2.5 ? min(1, f) : 0;
      b[0].live = f >= 1 && f < 2.5;
      break;
    }
    case "station-clock": {
      const a = PI * (1 - min(1, t / 200)) * 2;
      b[1].move(2 * sin(a), 21 + 2 * cos(a), -3.32, 0, 0, -a);
      break;
    }
    case "brake-lever":
      b[0].move(0, 0.14 - r.progress * 0.1, 0);
      break;
  }
}

const teal = 0x09878b,
  red = 0xc53933,
  steel = 0x203249,
  black = 0x101927,
  gold = 0xe7aa4b,
  light = 0xffe490,
  glass = 0x4c8395;
export function railModel(b: Sculpt, v: Piece) {
  const { w, h, d } = v;
  switch (v.style) {
    case "tracks":
      b.box(steel, 13, 0.8, d, 0, -0.1);
      for (let j = -3; j <= 3; j++)
        b.box(0x714228, 12, 0.17, 1, 0, 0.31, (j * d) / 7);
      for (const k of [-1, 1]) b.box(gold, 0.34, 0.23, d, 4 * k, 0.4);
      break;
    case "engine":
    case "coach":
    case "sleeper": {
      const body =
        v.style === "coach" ? teal : v.style === "engine" ? steel : red;
      b.box(body, 13.8, 5.3, 27.7, 0, 0.3);
      b.box(body, 14, 0.34, 27.96, 0, 3.08);
      for (const j of [-1, 1])
        for (let i = -5; i <= 5; i++)
          b.drum(gold, 0.086, 0.04, j * 5.94, 3.27, i * 2.37, 0, 0, 0.086, 8);
      for (const side of [-1, 1]) {
        b.box(gold, 0.34, 0.04, 27.9, side * 6.65, 3.25);
        if (v.style === "sleeper")
          b.box(gold, 0.14, 0.045, 27.9, side * 6.2, 3.25);
        for (const y of [-1.4, 2.36])
          b.box(gold, 0.22, 0.17, 27.65, side * 6.91, y);
        for (let j = -3; j <= 3; j++) {
          b.box(black, 0.22, 2.64, 2.94, side * 6.92, 0.6, j * 3.68);
          b.box(
            j % 3 ? light : glass,
            0.12,
            2.32,
            2.6,
            side * 7.03,
            0.6,
            j * 3.68,
          );
          b.box(steel, 0.1, 2.38, 0.14, side * 7.1, 0.6, j * 3.68);
        }
        for (const z of [-10, -6, 6, 10]) {
          b.drum(black, 1.59, 0.87, side * 4, -2.23, z, 0, PI / 2);
          b.drum(gold, 1.19, 1.04, side * 4, -2.23, z, 0, PI / 2);
          b.drum(steel, 0.68, 1.22, side * 4, -2.23, z, 0, PI / 2);
        }
        b.box(gold, 0.38, 0.35, 20, side * 4.66, -2.32, 0);
        if (v.style === "engine")
          b.drum(light, 0.72, 0.3, side * 4, 1.5, 13.96, PI / 2);
      }
      for (let i = -6; i <= 6; i++)
        b.box(
          v.style === "coach" ? 0x246569 : steel,
          11,
          0.022,
          0.14,
          0,
          3.25,
          i * 2,
        );
      b.box(black, 2, 1, 29, 0, -1.68);
      break;
    }
    case "rotary":
    case "transfer":
      b.box(gold, w, h, d);
      b.box(steel, w - 1, 0.025, d - 0.1, 0, h / 2);
      for (let j = -5; j <= 5; j++)
        b.box(gold, w - 2, 0.02, 0.32, 0, h / 2 + 0.02, j * (d / 12));
      if (v.style === "rotary") b.drum(black, 8, 8, 0, -4.4);
      break;
    case "post":
      b.drum(steel, 0.7, h);
      for (let i = -3; i <= 3; i++)
        b.drum(i % 2 ? red : gold, 0.72, 0.37, 0, (i * h) / 8);
      b.drum(gold, 1.1, 0.5, 0, h / 2);
      break;
    case "boom":
    case "signal":
      b.box(v.style === "signal" ? red : steel, w, h, d);
      for (let i = -3; i <= 3; i++)
        b.box(light, 0.76, h + 0.04, d + 0.03, (i * w) / 8, 0, 0, 0, 0, 0.35);
      break;
    case "cage":
      for (let i = -2; i <= 2; i++) {
        b.box(i % 2 ? red : gold, 4.86, 0.89, 4.72, 0, i * 0.9);
        for (const side of [-1, 1])
          b.box(black, 0.19, 5, 0.19, i * 1.35, 0, side * 2.42);
      }
      for (const y of [-2.27, 2.27]) b.box(steel, 5.6, 0.45, 5, 0, y);
      break;
    case "chain":
      b.drum(gold, 0.12, 12);
      break;
    case "vent":
    case "fan":
      b.box(steel, w, h, d);
      for (let j = -3; j <= 3; j++)
        b.box(gold, 0.22, 0.08, d * 0.89, (j * w) / 8, h / 2);
      break;
    case "arcade":
      for (const k of [-1, 1]) {
        b.box(steel, 4, 16.9, 5, 17 * k, 8.45);
        for (let j = -1; j <= 1; j++)
          b.box(gold, 0.27, 18, 0.29, (17 + j) * k, 9, -2.6);
        for (let j = 0; j < 5; j++)
          b.box(light, 2.7, 1.6, 0.32, k * 17, 2 + j * 3, -2.65);
        // Stop each step inside the post and recess its faces on both sides.
        // The header projects beyond the posts so its corners stay distinct.
        for (let j = 0; j < 4; j++)
          b.box(
            j % 2 ? gold : teal,
            2.4 + j * 2,
            1,
            4.6,
            (14.2 - j) * k,
            13.5 + j,
          );
        for (let j = 0; j < 7; j++)
          b.box(
            gold,
            1.52,
            0.5,
            1.25,
            k * (6 + j * 1.62),
            21 - 0.15 * j * j,
            -2.8,
          );
      }
      b.box(steel, 40, 3.4, 5.36, 0, 18.6);
      b.drum(gold, 5.74, 4, 0, 21, -0.82, PI / 2, 0, 5.74, 60);
      b.drum(light, 5.03, 4.1, 0, 21, -0.92, PI / 2, 0, 5.03, 60);
      for (let i = 0; i < 12; i++)
        b.box(
          black,
          0.32,
          0.98,
          0.18,
          4.32 * sin((i * PI) / 6),
          21 + 4.32 * cos((i * PI) / 6),
          -3,
          0,
          0,
          (-i * PI) / 6,
        );
      break;
    case "hand":
      b.box(black, w, h, d);
      break;
    case "tank":
      for (const k of [-1, 1])
        for (const j of [-1, 1]) b.drum(steel, 0.48, 14, k * 3, -4.5, j * 3);
      b.drum(teal, 5, 9, 0, 6);
      for (const y of [2, 4, 8, 10]) b.drum(gold, 5.12, 0.3, 0, y);
      b.drum(red, 5.7, 4, 0, 12, 0, 0, 0, 0.3);
      break;
    case "luggage":
      b.box(steel, 4, 0.24, 3, 0, -1.12);
      for (const j of [-1, 1])
        for (const k of [-1, 1])
          b.drum(black, 0.39, 0.24, k * 1.73, -1.21, j * 1.15, 0, PI / 2);
      for (let j = -1; j <= 1; j++) {
        b.box(
          [red, teal, 0x8b4938][j + 1],
          3.8,
          0.83,
          2.86,
          0,
          j * 0.86 + 0.28,
          0,
          0,
          j * 0.07,
        );
        for (const k of [-1, 1])
          b.box(
            gold,
            0.2,
            0.86,
            2.92,
            k * 1.31,
            j * 0.86 + 0.28,
            0,
            0,
            j * 0.07,
          );
      }
      break;
    case "paddle":
      b.box(gold, w, h, d);
      for (let i = -3; i <= 3; i++)
        b.box(red, 0.88, 0.05, d, i * 1.58, h * 0.5);
      break;
    default:
      return false;
  }
  return true;
}
