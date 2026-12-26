import { scorpion, stingRange } from "./bosses/scorpion";
import { TorusGeometry } from "three";
import type { Stage } from "./expeditions";
const [a, b, c, d] = [0x44267c, 0x38eddc, 0xe1f7ff, 0xef517f];
const { PI, sin, cos } = Math;
export const polar: Stage = {
  id: "aurora-relay",
  kinds: [
    "flux-coil",
    "plasma-rotor",
    "ice-drill",
    "relay-dish",
    "aurora-beacon",
    "battery-cell",
    "relay-pack",
  ],
  colors: [a, b, c, d],
  skyline: [
    [
      [3, 3.2],
      [5, 1.23],
      [5, 3.55],
    ],
    [
      [2, 2.1],
      [4, 1],
      [2, 2.5],
    ],
  ],
  draw(g, i) {
    if (i === 0) {
      g.drum(a, 3, 0.075);
      g.add(new TorusGeometry(2.7, 0.06, 6, 36), b, 0, 0.045, 0, PI / 2);
    }
    if (i === 0) {
      for (let j = 1; j <= 4; j++)
        g.add(
          new TorusGeometry(j * 0.56, 0.084, 5, 32),
          j % 2 ? b : d,
          0,
          0.09,
          0,
          PI / 2,
        );
      g.drum(c, 0.66, 0.12);
    } else if (i === 1) {
      for (let j = 0; j < 3; j++) {
        const t = (j * PI) / 3;
        g.box(a, 6.13, 0.74, 0.78, 0, 0, 0, 0, 0, t);
        g.box(b, 6.27, 0.26, 0.91, 0, 0, 0, 0, 0, t);
      }
      g.add(new TorusGeometry(2.89, 0.19, 8, 30), d);
      g.drum(c, 1.07, 1.11, 0, 0, 0, PI / 2);
      g.drum(a, 0.66, 1.23, 0, 0, 0, PI / 2);
    } else if (i === 2) {
      g.drum(a, 0.23, 4, 0, 0, 0, 0, 0, 2.3, 8);
      for (let j = 0; j < 8; j++) {
        g.drum(
          j % 2 ? b : c,
          0.58 + j * 0.27,
          0.29,
          0,
          -1.62 + j * 0.47,
          0,
          0,
          0,
          0.76 + j * 0.27,
          8,
        );
      }
      g.drum(d, 2.45, 0.33, 0, 1.73);
    } else if (i === 3) {
      g.drum(a, 3.23, 3, 0, -5, 0, 0, 0, 2.8, 10);
      g.drum(c, 1.21, 6, 0, -0.66);
      for (let y of [-3, -2.62, 1, 1.5]) g.drum(d, 1.4, 0.29, 0, y);
      g.drum(c, 0.68, 2.61, 0, 3.26, 0, 0.94, 0, 3.63, 16);
      g.drum(a, 3.51, 0.23, 0, 4.04, 1.13, 0.94);
      for (let j = 1; j < 4; j++)
        g.add(
          new TorusGeometry(j * 1.04, 0.057, 6, 20),
          b,
          0,
          4.15,
          1.24,
          -0.63,
        );
      g.drum(d, 0.16, 4, 0, 4.78, 2, 0.94);
      g.oval(b, 0.49, 0.49, 0.49, 0, 5.91, 3.52);
    } else if (i === 4) {
      g.drum(c, 2.12, 2, 0, -3, 0, 0, 0, 1.67, 6);
      g.drum(a, 1, 5, 0, 0.37);
      for (let j = 0; j < 5; j++) g.drum(b, 1.07, 0.33, 0, -1.93 + j * 0.81);
      g.oval(d, 1.38, 1.38, 1.38, 0, 2.72);
      g.add(new TorusGeometry(2.39, 0.19, 6, 24), b, 0, 2.72, 0, PI / 2);
    } else if (i === 5) {
      g.drum(a, 1.29, 2.52);
      for (let j = -1; j <= 1; j++) g.drum(b, 1.34, 0.24, 0, j * 0.89);
      g.drum(d, 0.58, 0.29, 0, 1.3);
    } else {
      g.box(a, 2.38, 2.16, 2.32);
      g.box(b, 1.62, 0.79, 2.45, 0, 0.34);
      for (let y of [-0.31, -0.54, -0.77]) g.box(c, 1.62, 0.13, 2.42, 0, y);
      g.drum(d, 0.16, 1.54, 0.91, 1.3);
    }
  },
  touch(s, r) {
    s.journey.fluxUntil = s.journey.time + 3;
  },
  range: stingRange,
  direct: scorpion,
};
