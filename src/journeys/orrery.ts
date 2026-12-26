import { TorusGeometry } from "three";
import type { Stage } from "./expeditions";
const [a, b, c, d] = [0x122948, 0xefb847, 0x5bdfdb, 0xdb4842];
const { PI, sin, cos } = Math;
export const orrery: Stage = {
  id: "clockwork-observatory",
  skyline: [
    [
      [9, 3.6],
      [2.6, 3],
      [1.4, 1.1],
    ],
    [
      [1, 2.2],
      [1.6, 0.66],
      [5.4, 2.5],
    ],
  ],
  kinds: [
    "orbit-well",
    "eclipse-saw",
    "comet-hammer",
    "star-dome",
    "sundial",
    "lens-case",
    "gear-stack",
  ],
  colors: [a, b, c, d],
  draw(g, i) {
    if (i === 0) {
      g.drum(a, 3, 0.075);
      g.add(new TorusGeometry(2.7, 0.06, 6, 36), b, 0, 0.045, 0, PI / 2);
    }
    if (i === 0) {
      g.drum(c, 0.66, 0.055, 0, 0.06);
      for (let j = 0; j < 8; j++)
        g.box(b, 0.14, 0.05, 4, 0, 0.055, 0, 0, (j * PI) / 8);
      g.oval(b, 0.57, 0.32, 0.57, 1.52, 0.3, 0);
    } else if (i === 1 || i === 6) {
      const z = i === 1 ? 1 : 0.365;
      const wheel = (y: number) => {
        const rot = i === 1 ? PI / 2 : 0;
        g.drum(b, 2.63 * z, 0.8 * z, 0, y, 0, rot);
        g.drum(a, 2.3 * z, 0.86 * z, 0, y, 0, rot);
        g.drum(d, 1.05 * z, 1.13 * z, 0, y, 0, rot);
        for (let j = 0; j < 16; j++) {
          const f = (j * PI) / 8;
          if (i === 1)
            g.box(
              j % 2 ? b : d,
              0.77,
              1.4,
              0.78,
              2.54 * sin(f),
              2.54 * cos(f),
              0,
              0,
              0,
              -f,
            );
          else
            g.box(b, 0.35, 0.31, 0.42, 0.98 * sin(f), y, 0.98 * cos(f), 0, f);
        }
      };
      if (i === 1) wheel(0);
      else for (let j = -2; j <= 2; j++) wheel(j * 0.45);
    } else if (i === 2) {
      g.box(a, 5.6, 4, 3.9);
      g.drum(b, 1.12, 1.6, 0, 2.32);
      g.drum(a, 1.02, 0.46, 0, 3.21);
      for (let k of [-1, 1]) {
        g.box(b, 5.83, 0.46, 4.08, 0, k * 1.7);
        g.oval(d, 1.36, 1.36, 0.3, 0, 0, 1.9 * k);
        for (let j = -2; j <= 2; j++)
          g.box(b, 0.22, 1, 0.14, k * 1.98, j * 0.43, 2, 0, 0, -0.72);
      }
    } else if (i === 3) {
      g.drum(a, 3.55, 8, 0, -2.5, 0, 0, 0, 3.45, 16);
      for (let j = 0; j < 12; j++) {
        const f = (j * PI) / 6;
        g.box(c, 1, 4, 0.16, 3.48 * sin(f), -1, 3.48 * cos(f), 0, f);
        g.box(
          b,
          0.22,
          7,
          0.28,
          3.48 * sin(f + 0.2),
          -2.5,
          3.48 * cos(f + 0.2),
          0,
          f + 0.2,
        );
      }
      for (let y of [-6, -4, 1.5]) g.drum(b, 3.77, 0.38, 0, y);
      g.oval(b, 3.55, 3.6, 3.55, 0, 1.65, 0);
      g.box(a, 0.88, 2.8, 3.23, 0, 3.25, 1.3);
      g.drum(a, 0.69, 3.3, 0, 3.3, 2, -1.17);
      g.oval(c, 0.75, 0.75, 0.75, 0, 5.66, 0);
    } else if (i === 4) {
      g.drum(a, 2.2, 1, 0, -3.5);
      g.drum(b, 0.66, 4.6, 0, -1.5);
      g.oval(c, 1.36, 1.36, 1.36, 0, 1.2);
      for (let k of [-1, 0, 1])
        g.add(
          new TorusGeometry(2.53, 0.2, 6, 22),
          b,
          0,
          1.2,
          0,
          k * 0.98,
          k * 0.45,
        );
    } else {
      g.box(a, 2.8, 2.6, 2.8);
      for (let k of [-1, 1]) {
        g.box(b, 0.25, 2.66, 2.87, k * 0.9);
        g.drum(c, 0.7, 0.28, 0, 0, k * 1.37, PI / 2);
      }
    }
  },
  touch(s, r) {
    const v = s.body.linvel(),
      p = s.body.translation();
    s.body.setLinvel(
      {
        x: v.x + (r.origin.x - p.x) * 2.25,
        z: v.z + (r.origin.z - p.z) * 2.25,
        y: v.y,
      },
      true,
    );
  },
  build(g, i) {
    if (i === 0) {
      g.oval(a, 2.8, 3, 2.4);
      for (let j = 0; j < 4; j++)
        g.drum(b, 1.8 + j * 0.22, 0.25, 0, -2 + j * 0.67);
    }
    if (i === 1) {
      g.oval(b, 3.15, 2.18, 2.33);
      for (const k of [-1, 1]) {
        g.oval(a, 1.38, 1.4, 0.8, k * 1.36, 0.27, 1.81);
        g.oval(c, 0.88, 0.91, 0.42, k * 1.36, 0.3, 2.48);
        g.oval(a, 0.22, 0.7, 0.24, k * 1.36, 0.32, 2.79);
        g.drum(b, 0.08, 2, k * 2.05, 1.85, 0, 0, -k * 0.51, 1);
      }
      g.drum(d, 0.09, 2, 0, -0.86, 2.55, -0.28, 0, 0.7);
    }
    if (i === 2 || i === 3)
      for (let j = 0; j < 7; j++)
        g.oval(
          j % 2 ? b : a,
          3.35 - j * 0.25,
          0.38,
          1.04,
          (i === 2 ? -1 : 1) * (3.32 - j * 0.16),
          0,
          -j * 0.64,
          0,
          12,
        );
    if (i >= 4) {
      g.drum(b, 5, 2, 0, 0, 0, PI / 2);
      g.drum(a, 4.35, 2.1, 0, 0, 0, PI / 2);
      g.drum(c, 1.3, 2.35, 0, 0, 0, PI / 2);
      for (let j = 0; j < 16; j++) {
        const f = (j * PI) / 8;
        g.box(b, 1.16, 2, 1.77, 5.24 * sin(f), 5.24 * cos(f), 0, 0, 0, -f);
        g.box(b, 0.43, 8, 2.25, 0, 0, 0, 0, 0, f);
      }
    }
  },
  pose(actor, p, t, u) {
    const strike = Math.max(0, (u - 0.56) / 0.44);
    actor.position.y += 1.65 + 0.55 * sin(t * 5) - strike * 4;
    p[1].position.set(0, 2 - strike * 2, 1.85 + strike);
    p[1].rotation.x = 0.94 * strike;
    for (const [j, k] of [
      [2, -1],
      [3, 1],
    ]) {
      p[j].position.set(k * 2, 0.6, 1);
      p[j].rotation.set(
        0,
        -k * u * 1.35,
        k * (0.58 * sin(t * 6) * (1 - u) - u * 0.73),
      );
    }
  },
  finish(actor, p, t) {
    const crush = Math.min(1, Math.max(0, (t - 0.6) / 1.48));
    for (let j = 0; j < 2; j++) {
      const k = j ? 1 : -1;
      p[j].position.set(k * (10 - 4.6 * crush), 4, 0);
      p[j].rotation.z = k * t * 2.5 + j * 0.196;
    }
    actor.scale.set(1 - crush, 1 + crush * 0.24, 1);
    actor.rotation.x = crush * 1.6;
    actor.position.y -= crush * 5;
  },
};
