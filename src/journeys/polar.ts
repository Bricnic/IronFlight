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
  build(g, i) {
    if (i === 0) {
      g.oval(a, 3.2, 1.77, 3.52);
      for (let k of [-1, 1])
        for (let j = -1; j <= 1; j++) {
          g.drum(c, 0.29, 4.76, k * 3.24, -1.58, j * 1.94, 0, k * 0.61);
          g.oval(b, 0.48, 0.51, 0.48, j * 1.19, 0.38, 3.26);
        }
    } else if (i === 1) {
      for (let j = 0; j < 12; j++) {
        const t = j * 0.31;
        g.oval(
          j % 2 ? b : a,
          0.88,
          0.88,
          0.87,
          0,
          2.85 - 3 * cos(t),
          -2.72 - 3.54 * sin(t),
          0,
          12,
        );
      }
      g.drum(d, 0.025, 2.66, 0, 4.38, 0.06, -0.55, 0, 0.67);
    } else if (i < 4) {
      g.oval(a, 1.81, 1.09, 2.48);
      for (let k of [-1, 1])
        g.oval(b, 0.53, 0.43, 2.21, k * 0.84, 0, 1.91, k * 0.24);
    } else if (i === 4) {
      g.drum(c, 2.67, 10, 0, 4, 0, 0, 0, 1.41);
      g.drum(b, 1.62, 4, 0, 8, 0, PI / 2, 0, 7);
      g.drum(a, 6.66, 0.46, 0, 8, 2, PI / 2);
      for (let j = 1; j <= 4; j++)
        g.add(new TorusGeometry(j * 1.51, 0.13, 6, 36), d, 0, 8, 2.32);
    } else
      for (let j = 0; j < 3; j++)
        g.add(
          new TorusGeometry(5.72, 0.18, 6, 42),
          j === 1 ? d : b,
          0,
          0,
          0,
          j * 0.91,
          j * 1.82,
        );
  },
  pose(actor, p, t, u) {
    const snap = Math.max(0, (u - 0.44) / 0.56);
    actor.position.y -= 0.46 + u;
    p[1].position.y = 0;
    p[2].rotation.z = p[3].rotation.z = 0;
    p[1].rotation.x = 0.27 * sin(t * 3) + snap * 1.48;
    p[1].position.z = 2.4 * snap;
    for (let j = 2; j < 4; j++) {
      const k = j === 2 ? 1 : -1;
      p[j].position.set(k * (3.8 - u * 2.19), -1.12, 2.25);
      p[j].rotation.y = k * (0.41 * sin(t * 5) * (1 - u) - u * 0.69);
    }
  },
  finish(actor, p, t) {
    p[0].position.z = -9;
    p[0].rotation.y = 1.57 * (1 - Math.min(t * 2, 1));
    p[1].scale.setScalar(t > 2.05 ? 0 : Math.min(1, t * 1.67));
    p[1].position.y = 5;
    p[1].rotation.set(t * 2, t * 4, t * 6);
    // Separate the stinger and claws before the polarity reverses.
    const field = Math.min(1, Math.max(0, (t - 0.56) * 2));
    const eject = Math.max(0, t - 1.76) ** 2 * 58;
    actor.children[1].position.y = field * 2.5 + eject;
    actor.children[1].rotation.x = field * 0.65;
    for (let j = 2; j < 4; j++) {
      const claw = actor.children[j];
      claw.position.x += (j === 2 ? 1 : -1) * (field * 2.7 + eject);
      claw.rotation.z = field * t * 3;
    }
    actor.rotation.z = t * t * 3.2;
    actor.position.y = 5 + sin(t * 8);
    actor.scale.setScalar(Math.max(0, Math.min(1, (2.05 - t) * 17)));
  },
};
