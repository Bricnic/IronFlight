import { TorusGeometry } from "three";
import type { Stage } from "./expeditions";
const [a, b, c, d] = [0xb92829, 0xffdc74, 0x049979, 0xfff5c4];
const { PI, sin, cos } = Math;
export const kite: Stage = {
  id: "windward-festival",
  kinds: [
    "wind-sock",
    "pinwheel-cutter",
    "drum-beater",
    "kite-tower",
    "festival-pole",
    "paper-lantern",
    "reel-box",
  ],
  colors: [a, b, c, d],
  skyline: [
    [
      [3, 3.4],
      [6, 2],
      [4, 3],
    ],
    [
      [2, 1.5],
      [3, 0.46],
      [3, 2.2],
    ],
  ],
  draw(g, i) {
    if (i === 0) {
      g.drum(a, 3, 0.075);
      g.add(new TorusGeometry(2.7, 0.06, 6, 36), b, 0, 0.045, 0, PI / 2);
    }
    if (i === 0) {
      g.drum(d, 0.087, 2, 0, 1);
      for (let j = 0; j < 6; j++)
        g.drum(
          j % 2 ? d : a,
          0.49 - j * 0.06,
          0.48,
          j * 0.4 - 1,
          1.98,
          0,
          0,
          PI / 2,
          0.5 - j * 0.06,
          10,
        );
    } else if (i === 1) {
      for (let j = 0; j < 6; j++) {
        const t = (PI * j) / 3;
        g.box(
          j % 2 ? c : a,
          1.41,
          2.52,
          0.59,
          1.6 * sin(t),
          1.6 * cos(t),
          0,
          0.41,
          0,
          0.24 - t,
        );
        g.box(b, 0.1, 2.76, 0.24, 1.41 * sin(t), 1.41 * cos(t), 0, 0, 0, -t);
      }
      g.drum(b, 0.76, 1.3, 0, 0, 0, PI / 2);
    } else if (i === 2) {
      g.drum(a, 2, 4, 0, 0, 0, PI / 2);
      for (let k of [-1, 1]) {
        g.drum(b, 2.03, 0.33, 0, 0, k * 1.81, PI / 2);
        g.drum(d, 1.76, 0.21, 0, 0, k * 2, PI / 2);
        g.drum(c, 0.88, 0.24, 0, 0, k * 2, PI / 2);
      }
      for (let j = 0; j < 12; j++) {
        const t = (j * PI) / 6;
        g.box(b, 0.21, 0.24, 3.52, 2 * sin(t), 2 * cos(t), 0, 0.2, 0, -t);
      }
    } else if (i === 3) {
      for (let k of [-1, 1])
        for (let q of [-1, 1])
          g.box(a, 0.51, 12, 0.51, k * 1.91, -0.56, q * 1.91, 0, 0, k * 0.15);
      for (let y of [-5.4, -3.2, 0.2, 4.2]) g.box(b, 5.84, 0.32, 5.84, 0, y);
      g.box(c, 4.9, 4.9, 0.37, 0, 2.8, 2.49, 0, 0, PI / 4);
      g.box(b, 3.9, 3.9, 0.38, 0, 2.8, 2.51, 0, 0, PI / 4);
      g.box(a, 2.9, 2.9, 0.42, 0, 2.8, 2.55, 0, 0, PI / 4);
      for (let k of [-1, 1])
        g.box(d, 0.12, 5.9, 0.51, 0, 2.8, 2.51, 0, 0, (k * PI) / 4);
    } else if (i === 4) {
      g.drum(a, 1.47, 2, 0, -3, 0, 0, 0, 0.73);
      g.drum(b, 0.27, 6.7, 0, 0.5);
      g.box(a, 5, 0.24, 0.38, 0, 3.7);
      for (let j = -1; j <= 1; j++) {
        g.oval(j ? c : a, 0.8, 1.38, 0.8, j * 1.54, 2.16, 0, 0, 12);
        g.drum(b, 0.4, 0.38, j * 1.54, 0.86);
      }
    } else if (i === 5) {
      g.oval(a, 1.34, 1.2, 1.34);
      for (let j = -3; j <= 3; j++)
        g.drum(
          j % 3 ? b : c,
          1.37 * Math.sqrt(1 - (j / 3.6) ** 2),
          0.12,
          0,
          j * 0.33,
        );
    } else {
      g.drum(b, 1, 2, 0, 0, 0, PI / 2);
      for (let k of [-1, 1]) {
        g.drum(c, 1.21, 0.19, 0, 0, k, PI / 2);
        g.drum(a, 0.28, 0.27, 0, 0, k, PI / 2);
      }
    }
  },
  touch(s, r) {
    const v = s.body.linvel(),
      angle = (r.p.yaw ?? 0) + (r.side < 0 ? Math.PI : 0);
    s.body.setLinvel(
      { x: v.x + 8 * Math.cos(angle), z: v.z - 8 * Math.sin(angle), y: v.y },
      true,
    );
  },
  build(g, i) {
    if (i === 0) {
      for (let j = 0; j < 10; j++) {
        const y = 1.6 * sin(0.73 * j);
        g.box(
          j % 2 ? a : c,
          3 - j * 0.13,
          3 - j * 0.13,
          1.61,
          0,
          y,
          -1.51 * j,
          0,
          0,
          PI / 4,
        );
        g.drum(b, 0.12, 2.25, 0, y + 1.8, -1.51 * j, 0, 0, 0);
      }
    } else if (i === 1) {
      g.box(a, 5, 4.51, 4.34);
      g.box(c, 5.4, 1.44, 2.56, 0, -0.65, 2.31);
      for (let k of [-1, 1]) {
        g.oval(d, 0.99, 0.92, 0.75, 1.5 * k, 0.82, 2.24);
        g.oval(a, 0.44, 0.58, 0.4, 1.5 * k, 0.83, 2.75);
        g.drum(b, 0.75, 3, 1.62 * k, 2.91, -0.6, 0, -k * 0.49, 0.05);
        g.drum(b, 0.17, 5, k * 3.21, -0.33, 3.36, 0, -k * 1.18);
        g.drum(d, 0.06, 1.38, k * 1.43, -1.66, 3.16, 0, 0, 0.42);
      }
    } else if (i < 4) {
      for (let j = 0; j < 4; j++)
        g.box(
          j % 2 ? c : b,
          4 - j * 0.5,
          0.19,
          3,
          0,
          0,
          -1.4 * j,
          0,
          0.45 * (i === 2 ? -1 : 1),
        );
    } else if (i === 4) {
      g.drum(a, 1.66, 8);
      for (let k of [-1, 1]) g.drum(b, 4, 1, 0, 4.1 * k);
    } else
      for (let j = 0; j < 20; j++)
        g.add(
          new TorusGeometry(1.85 + j * 0.067, 0.19, 6, 32),
          j % 2 ? c : a,
          0,
          -3 + j * 0.31,
          0,
          PI / 2,
        );
  },
  pose(actor, p, t, u) {
    actor.rotation.z = 0.32 * sin(3 * t) + sin(u * PI) * 1.78;
    actor.rotation.y += sin(u * PI) * 2;
    actor.position.y += sin(t * 4) - u * 1.5;
    p[1].position.set(0, 2 - u * 2, 1.9 + u * 1.19);
    p[1].rotation.x = u * 0.98;
    for (let j = 2; j < 4; j++) {
      const k = j === 2 ? 1 : -1;
      p[j].position.set(k * 3.8, 0.6, -1.42);
      p[j].rotation.z = k * 0.44 * sin(t * 6.8);
    }
  },
  finish(actor, p, t) {
    const wind = Math.min(1, t / 2.04);
    p[0].position.y = 4.8;
    p[1].position.y = 4.8;
    p[0].rotation.y = t * t * 7;
    p[1].scale.setScalar(t > 2.04 ? 0 : wind);
    actor.rotation.y = t * t * 7;
    actor.position.x += 4 * sin(t * t * 7) * (1 - wind);
    actor.position.z += 4 * cos(t * t * 7) * (1 - wind);
    actor.scale.setScalar(1 - wind);
  },
};
