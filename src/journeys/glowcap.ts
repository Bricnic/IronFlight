import type { Rig, Piece } from "./rig";
import type { Sculpt } from "./models";
const { PI, sin, cos } = Math;
const mint = 0x8effc9,
  leaf = 0x23777c,
  stem = 0x226556,
  teal = 0x1ab294,
  coral = 0xf84d62,
  rose = 0xd82c65,
  purple = 0x8124ae,
  ivory = 0xffefbc,
  amber = 0xffba31;
export function glowcapSetup(r: Rig) {
  switch (r.p.kind) {
    case "lantern-cap":
      r.add("cap-stem", "wall", 3.2, 15, 3.2).move(0, 7.5, 0);
      r.add("parasol", "wall", 12, 5, 12).move(0, 15, 0);
      r.near = 290;
      break;
    case "dew-lantern":
      r.add("dewdrop", "wall", 3.4, 9, 2.1).move(0, 4.5, 0);
      break;
    case "snap-bloom":
      for (let i = 0; i < 2; i++) r.add("snap-leaf", "crush", 4.8, 1.1, 6.5);
      r.add("hinge-bud", "wall", 0.81, 0.93, 6.2).move(0, 0.44, 0);
      break;
    case "spore-puff":
      r.add("bulb", "wall", 5, 6, 5).move(0, 3, 0);
      break;
    case "spring-cap":
      r.add("spring", "deck", 6, 0.48, 6);
      break;
    case "puffball":
      r.add("spotted", "break", 3.2, 3.5, 3.2).move(0, 1.75, 0);
      break;
    case "curl-fern":
      r.add("curl", "break", 3.6, 4.2, 2).move(0, 2.1, 0);
      break;
  }
}
export function glowcapPose(r: Rig, t: number) {
  const b = r.pieces,
    m = r.p.motion;
  switch (r.p.kind) {
    case "snap-bloom": {
      const f = Number.isFinite(r.started)
        ? t - r.started
        : (t + (m?.phase ?? 0)) % (m?.duration ?? 5);
      const queen = r.p.name === "Queen of the Marsh";
      const u = queen
        ? Number.isFinite(r.started) ? Math.max(0, Math.min(1,f/0.22)) : 0
        : Math.max(0, Math.min(1, (f - 0.81) / 0.49, (3.26 - f) / 1.12));
      const a = 0.09 + 1.22 * (0.5 - 0.5 * cos(PI * u));
      for (let j = 0; j < 2; j++) {
        const k = j ? 1 : -1;
        b[j].move(
          k * (0.42 + 2.4 * cos(a)),
          0.56 + 2.4 * sin(a),
          0,
          0,
          j ? 0 : PI,
          a,
        );
        b[j].live = queen || (f >= 0.81 && f < 1.33);
      }
      break;
    }
    case "spore-puff": {
      const f = (t + (m?.phase ?? 0)) % (m?.duration ?? 5);
      r.warning = f >= 1.2 && f < 2.9 ? 1 : 0;
      b[0].move(
        0,
        3 + 0.23 * sin(PI * Math.min(1, f / 1.2)),
        0,
        0,
        0.17 * sin(5 * f),
      );
      break;
    }
    case "spring-cap":
      b[0].move(0, r.occupied ? -0.22 : -0.12, 0);
      break;
  }
}
export function glowcapModel(b: Sculpt, v: Piece) {
  switch (v.style) {
    case "cap-stem":
      b.drum(leaf, 2, 14.99, 0, 0, 0, 0, 0, 0.99, 16);
      b.drum(teal, 1.38, 3.7, 0, 4, 0, 0, 0, 2.42, 18);
      for (let j = 0; j < 5; j++)
        b.drum(
          j % 2 ? purple : mint,
          1.43 + j * 0.14,
          0.23,
          0,
          2.4 + 0.4 * j,
          0,
          0,
          0,
          1.59 + j * 0.14,
          18,
        );
      break;
    case "parasol":
      b.oval(purple, 5.91, 1.36, 5.91);
      b.oval(rose, 6.05, 2.42, 6.05, 0, 1.04, 0);
      b.oval(coral, 5.56, 2.42, 5.56, 0, 1.37, 0);
      for (let j = 0; j < 22; j++) {
        const a = (j * PI) / 11;
        b.box(
          j % 2 ? mint : ivory,
          0.18,
          0.19,
          4.38,
          3.44 * sin(a),
          -1.03,
          3.44 * cos(a),
          -0.18,
          a,
        );
        const r = j % 2 ? 3.7 : 5.23;
        b.oval(
          j % 2 ? ivory : amber,
          0.44,
          0.24,
          0.44,
          r * sin(a),
          j % 2 ? 3.08 : 2.21,
          r * cos(a),
          0,
          8,
        );
      }
      b.oval(ivory, 1.18, 0.18, 1.18, 0, 3.81, 0, 0, 12);
      break;
    case "dewdrop":
      b.drum(stem, 0.62, 6.93, 0, -1.04, 0, 0, 0, 0.22, 10);
      b.drum(leaf, 0.23, 2.1, 0.86, 2.86, 0, 0, -1.17, 0.17, 10);
      b.drum(teal, 0.17, 1.2, 1.83, 2.77, 0, 0, 0.14, 0.14, 9);
      b.oval(mint, 0.96, 1.36, 0.96, 1.84, 1.24, 0, 0, 10);
      b.drum(leaf, 0.95, 0.5, 1.84, 2.29, 0, 0, 0, 0.36, 9);
      for (let i = 0; i < 7; i++)
        b.drum(
          teal,
          0.19,
          2.65,
          1.83 + 0.41 * sin(i * 0.9),
          1.21,
          0.41 * cos(i * 0.9),
          0,
          0.34 * sin(i * 0.9),
          0.052,
          5,
        );
      b.oval(mint, 0.28, 0.39, 0.28, 1.86, -0.35, 0, 0, 8);
      break;
    case "snap-leaf":
      b.oval(teal, 2.45, 0.53, 3.26);
      b.oval(rose, 2.19, 0.47, 2.9, 0, 0.19, 0);
      for (let j = -5; j <= 5; j++) {
        const a = j * 0.27;
        b.drum(
          ivory,
          0.28,
          1.07,
          2.09 * cos(a),
          0.84,
          2.87 * sin(a),
          0,
          0.2,
          0.01,
          7,
        );
        b.oval(
          mint,
          0.26,
          0.21,
          0.26,
          1.98 * cos(a),
          0.44,
          2.78 * sin(a),
          0,
          7,
        );
      }
      break;
    case "hinge-bud":
      b.drum(stem, 0.45, 6.2, 0, 0, 0, PI / 2);
      break;
    case "bulb":
      b.drum(stem, 2.45, 3.14, 0, -1.97, 0, 0, 0, 1.2, 12);
      for (let j = 0; j < 9; j++)
        b.oval(
          j % 2 ? purple : rose,
          1.26,
          2.19,
          1.26,
          1.13 * sin((j * PI * 2) / 9),
          0.32,
          1.13 * cos((j * PI * 2) / 9),
          0,
          12,
        );
      b.drum(coral, 1.1, 0.98, 0, 2.3, 0, 0, 0, 1.67, 13);
      b.drum(0x421734, 1.31, 0.1, 0, 2.76, 0, 0, 0, 1.28, 13);
      break;
    case "spring":
      b.drum(amber, 3, 0.48, 0, 0, 0, 0, 0, 3);
      for (let j = 0; j < 14; j++)
        b.drum(
          ivory,
          0.31,
          0.035,
          2.3 * sin((PI * j) / 7),
          0.243,
          2.3 * cos((PI * j) / 7),
          0,
          0,
          0.31,
          10,
        );
      b.drum(coral, 1.45, 0.04, 0, 0.245, 0);
      break;
    case "spotted":
      for (let i = -1; i <= 1; i++) {
        const y = i === 0 ? 0.66 : -0.24;
        b.drum(leaf, 0.3, y + 1.76, i * 0.86, (y - 1.76) / 2);
        b.oval(i ? mint : coral, 0.89, 0.84, 0.89, i * 0.86, y, 0, 0, 12);
        for (let j = 0; j < 6; j++)
          b.oval(
            ivory,
            0.16,
            0.16,
            0.16,
            i * 0.86 + 0.6 * cos(j),
            y + 0.6,
            0.6 * sin(j),
            0,
            6,
          );
      }
      break;
    case "curl":
      b.drum(teal, 0.15, 3.62, 0, -0.3, 0, 0, 0, 0.11, 8);
      for (let j = 0; j < 13; j++) {
        const a = j * 0.46,
          r = 0.83 - j * 0.051;
        b.oval(
          mint,
          0.21,
          0.22,
          0.21,
          0.77 - r * cos(a),
          1.33 + r * sin(a),
          0,
          0,
          6,
        );
      }
      for (let k of [-1, 1])
        for (let j = 0; j < 4; j++)
          b.oval(
            j % 2 ? teal : leaf,
            1.03 - 0.1 * j,
            0.26,
            0.47,
            k * (0.94 - 0.09 * j),
            -1.32 + j * 0.59,
            0,
            k * 0.51,
            9,
          );
      break;
    default:
      return false;
  }
  return true;
}
