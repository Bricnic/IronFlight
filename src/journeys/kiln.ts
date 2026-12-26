import { bull, hornRange } from "./bosses/bull";
import { TorusGeometry } from "three";
import type { Stage } from "./expeditions";
const [a, b, c, d] = [0x163885, 0xfff2d1, 0xed9952, 0x7cbee3];
const { PI, sin, cos } = Math;
export const kiln: Stage = {
  id: "porcelain-court",
  kinds: [
    "potter-wheel",
    "shard-blade",
    "kiln-pounder",
    "tea-pagoda",
    "willow-vase",
    "tea-cup",
    "plate-stack",
  ],
  colors: [a, b, c, d],
  skyline: [
    [
      [6, 3.2],
      [4, 2.7],
      [3, 1.85],
    ],
    [
      [2, 1.98],
      [3, 2.65],
      [3, 1.26],
    ],
  ],
  draw(g, i) {
    if (i === 0) {
      g.drum(a, 3, 0.075);
      g.add(new TorusGeometry(2.7, 0.06, 6, 36), b, 0, 0.045, 0, PI / 2);
    }
    if (i === 0) {
      for (let j = 1; j < 4; j++)
        g.add(new TorusGeometry(j * 0.62, 0.07, 5, 32), d, 0, 0.08, 0, PI / 2);
      for (let j = 0; j < 8; j++) {
        const t = (j * PI) / 4;
        g.oval(b, 0.14, 0.07, 0.52, 2.11 * sin(t), 0.1, 2.11 * cos(t), 0, 8);
      }
    } else if (i === 1) {
      g.drum(a, 2.25, 0.7, 0, 0, 0, PI / 2);
      for (let j = 0; j < 12; j++) {
        const t = (j * PI) / 6;
        g.drum(
          j % 2 ? b : c,
          0.69,
          2.16,
          2.08 * sin(t),
          2.08 * cos(t),
          0,
          0,
          -t,
          0.02,
          4,
        );
      }
      g.drum(d, 1.34, 1.12, 0, 0, 0, PI / 2);
      g.drum(a, 0.65, 1.22, 0, 0, 0, PI / 2);
    } else if (i === 2) {
      g.box(c, 5.68, 4, 3.9);
      for (let k = -3; k <= 3; k++) g.box(a, 0.43, 3.82, 4.02, k * 0.77);
      for (let k of [-1, 1]) g.box(b, 5.82, 0.35, 4.13, 0, k * 1.77);
      g.drum(a, 1.26, 4.25, 0, 0, 0, PI / 2);
      g.drum(b, 0.73, 4.37, 0, 0, 0, PI / 2);
    } else if (i === 3) {
      g.box(c, 6, 6, 6, 0, -3.5);
      g.box(a, 4.66, 4.2, 0.32, 0, -4.36, 3.1);
      g.oval(a, 2.34, 1.3, 0.22, 0, -2.38, 3.07);
      for (let j = 0; j < 5; j++)
        g.box(b, 0.21, 3.96, 0.51, (j - 2) * 0.81, -4.37, 3.24);
      for (let j = 0; j < 3; j++) {
        let y = -0.54 + j * 2.37;
        g.box(b, 5 - j, 2.3, 5 - j, 0, y + 1.05);
        g.drum(a, 4.21 - j, 1.51, 0, y + 0.2, 0, 0, 0, 2.63 - j * 0.51, 4);
        g.drum(d, 4.23 - j, 0.16, 0, y - 0.49, 0, 0, 0, 4.11 - j, 4);
      }
    } else if (i === 4 || i === 5) {
      const q = i === 4 ? 1 : 0.4;
      g.drum(b, 1.65 * q, 2 * q, 0, -2.86 * q, 0, 0, 0, 2.55 * q);
      g.oval(b, 2.62 * q, 2.33 * q, 2.62 * q, 0, -0.49 * q, 0, 0, 14);
      g.drum(b, 1.53 * q, 2.95 * q, 0, 2.15 * q, 0, 0, 0, 0.88 * q);
      for (let j = 0; j < 12; j++) {
        const t = (j * PI) / 6;
        g.oval(
          a,
          0.32 * q,
          1.1 * q,
          0.32 * q,
          2.42 * q * sin(t),
          -0.37 * q,
          2.42 * q * cos(t),
          0.33,
          7,
        );
      }
      g.drum(a, 1.3 * q, 0.27 * q, 0, 3.56 * q);
      g.drum(a, 2.66 * q, 0.35 * q, 0, -1.62 * q);
      if (i === 5) g.add(new TorusGeometry(0.51, 0.1, 6, 12), a, 0.96, 0, 0);
    } else
      for (let j = -3; j <= 3; j++) {
        g.drum(b, 0.81, 0.26, 0, j * 0.3, 0, 0, 0, 1.2);
        g.drum(a, 1.21, 0.06, 0, j * 0.3 + 0.12);
      }
  },
  touch(s, r) {
    const v = s.body.angvel();
    s.body.setAngvel({ x: v.x, y: v.y + 3.8 * r.side, z: v.z }, true);
  },
  range: hornRange,
  direct: bull,
  finaleAngle: 0.56,
  lift(progress) {
    const toss = Math.max(0, (progress - 0.43) / 0.57);
    return 16 * toss * (1 - toss);
  },
};
