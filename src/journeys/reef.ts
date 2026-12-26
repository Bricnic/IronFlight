import { TorusGeometry } from "three";
import type { Stage } from "./expeditions";
const [a, b, c, d] = [0x046087, 0xff826d, 0x90f6dc, 0xffd75c];
const { PI, sin, cos } = Math;
export const reef: Stage = {
  id: "pearlwater-reef",
  kinds: [
    "bubble-pump",
    "clam-bite",
    "urchin-wheel",
    "coral-spire",
    "conch-tower",
    "pearl-pot",
    "shell-basket",
  ],
  colors: [a, b, c, d],
  skyline: [
    [
      [3, 1.7],
      [6, 3],
      [4, 2],
    ],
    [
      [3, 2.55],
      [3, 1.96],
      [2, 0.96],
    ],
  ],
  draw(g, i) {
    if (i === 0) {
      g.drum(a, 3, 0.075);
      g.add(new TorusGeometry(2.7, 0.06, 6, 36), b, 0, 0.045, 0, PI / 2);
    }
    if (i === 0) {
      for (let j = 0; j < 10; j++) {
        const t = j * 2.4,
          r = 1 + (j % 3) * 0.57;
        g.oval(
          j % 2 ? c : b,
          0.36,
          0.26,
          0.36,
          sin(t) * r,
          0.18,
          cos(t) * r,
          0,
          10,
        );
      }
      g.oval(c, 0.96, 0.44, 0.96, 0, 0.4);
    } else if (i === 1) {
      g.oval(a, 2.7, 2.85, 0.5);
      for (let j = -5; j <= 5; j++) {
        const t = j * 0.27;
        g.oval(
          j % 2 ? b : d,
          0.55,
          1.92,
          0.61,
          1.34 * sin(t),
          1.33 * cos(t) - 0.27,
          0,
          -t,
          10,
        );
      }
      for (let k of [-1, 1]) g.oval(c, 0.95, 0.95, 0.61, 0, -1.44, k * 0.12);
    } else if (i === 2) {
      g.oval(a, 2, 1.52, 1.42);
      for (let j = 0; j < 18; j++) {
        const t = (j * PI) / 9;
        g.drum(d, 0.26, 1.33, sin(t) * 2, cos(t) * 1.36, 0, 0, -t, 0.03, 6);
      }
      for (let k of [-1, 1]) {
        g.oval(c, 0.52, 0.6, 0.38, k * 0.7, 0.25, 1.26);
        g.oval(a, 0.23, 0.31, 0.15, k * 0.7, 0.25, 1.58);
      }
    } else if (i === 3) {
      g.drum(a, 1.92, 3.8, 0, -4.6, 0, 0, 0, 1.25);
      for (let j = 0; j < 9; j++) {
        const t = j * 2.4,
          x = sin(t) * 1.8,
          z = cos(t) * 1.8;
        g.drum(j % 2 ? b : d, 0.64, 6.3, x, -0.76, z, 0, -x * 0.19, 0.47, 9);
        g.oval(b, 0.93, 1.7, 0.9, 1.56 * x, 2.4, z, 0, 10);
        g.oval(c, 0.35, 0.5, 0.36, 1.56 * x, 3.98, z, 0, 8);
      }
      g.drum(b, 0.95, 10, 0, 1.5, 0, 0, 0, 0.4, 10);
    } else if (i === 4) {
      for (let j = 0; j < 22; j++) {
        const t = j * 0.84,
          r = 1.32 - j * 0.045;
        g.oval(
          j % 3 ? c : d,
          r,
          r,
          r,
          r * 0.92 * sin(t),
          -2.68 + j * 0.29,
          r * 0.92 * cos(t),
          0,
          10,
        );
      }
    } else if (i === 5) {
      g.drum(b, 1, 2, 0, -0.3, 0, 0, 0, 1.41);
      g.drum(a, 1.51, 0.28, 0, 0.57);
      g.oval(c, 1.12, 0.73, 1.12, 0, 0.57);
    } else {
      g.drum(d, 1, 1.6, 0, -0.3, 0, 0, 0, 1.22, 12);
      for (let y of [-0.87, -0.24, 0.35]) g.drum(a, 1.23, 0.1, 0, y);
      for (let k = -1; k <= 1; k++)
        g.oval(k ? b : c, 0.52, 0.55, 0.7, k * 0.67, 0.56, 0);
    }
  },
  touch(s, r) {
    s.launchVehicle(1.28);
  },
  build(g, i) {
    if (i === 0) {
      g.oval(a, 3.9, 3.42, 4.62);
      for (let k of [-1, 1]) {
        g.oval(c, 0.96, 1.09, 0.8, k * 2.15, 1.7, 3.15);
        g.oval(a, 0.43, 0.58, 0.41, k * 2.15, 1.81, 3.77);
      }
      g.drum(b, 0.14, 4, 0, 4.22, 0.98, 0.51);
      g.drum(b, 0.16, 3.3, 0, 5.55, 3.22, 1.89);
      g.oval(d, 0.86, 0.84, 0.87, 0, 5, 4.8);
      for (let j = -5; j <= 5; j++)
        g.drum(
          c,
          0.02,
          1.54,
          j * 0.55,
          -0.52,
          4.45 - j * j * 0.047,
          0,
          0,
          0.28,
        );
    } else if (i === 1) {
      g.oval(b, 3.54, 1, 2.89);
      for (let j = -5; j <= 5; j++)
        g.drum(c, 0.31, 1.8, j * 0.55, 1.46, 2.4 - j * j * 0.053, 0, 0, 0.025);
    } else if (i < 4) {
      for (let j = 0; j < 6; j++)
        g.oval(j % 2 ? b : d, 2.22, 0.22, 0.45, 0, 0.23 * j, -j * 0.74);
    } else if (i === 4)
      for (let j = 0; j < 5; j++)
        g.add(
          new TorusGeometry(6.4, 0.125, 8, 48),
          j % 2 ? c : d,
          0,
          0,
          0,
          j * 0.67,
          j * 0.97,
        );
    else
      for (let j = 0; j < 16; j++)
        g.oval(
          j % 2 ? c : b,
          0.56,
          0.46,
          0.56,
          4 * sin(j * 2.4),
          j * 0.33,
          4 * cos(j * 2.4),
        );
  },
  pose(actor, p, t, u) {
    const chomp = sin(PI * u);
    actor.position.y += 0.65 * sin(4 * t) - 2 * u;
    p[1].position.set(0, -1.91 - 2.4 * chomp, 2.39);
    p[1].rotation.x = 0.86 * chomp + 0.15 * u;
    for (let j = 2; j < 4; j++) {
      const k = j === 2 ? 1 : -1;
      p[j].position.set(k * 4, 0, -0.7);
      p[j].rotation.z = k * sin(t * 6) * 0.62;
    }
  },
  finish(actor, p, t) {
    const rise = Math.min(1, t / 2) ** 2;
    actor.position.y = 4 + rise * 7;
    actor.rotation.z = t * 4 * rise;
    p[0].position.copy(actor.position);
    p[0].rotation.y = t * 2;
    p[0].scale.setScalar(Math.min(1, t * 1.65) * (t > 2.04 ? 0 : 1));
    p[1].position.y = t * 3;
    p[1].rotation.y = 2 * t;
    actor.scale.setScalar(Math.max(0, 1 - 13 * Math.max(0, t - 1.98)));
  },
};
