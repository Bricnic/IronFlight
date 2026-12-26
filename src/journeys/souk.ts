import { cobra } from "./bosses/cobra";
import {
  DataTexture,
  LinearFilter,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
} from "three";
import type { Stage } from "./expeditions";
const [a, b, c, d] = [0x902941, 0xf3aa28, 0x27b1b8, 0xffe3a5];
const { PI, sin, cos } = Math;
export const souk: Stage = {
  id: "saffron-bazaar",
  kinds: [
    "spice-brazier",
    "saber-disc",
    "pestle-press",
    "silk-kiosk",
    "minaret",
    "spice-jar",
    "date-box",
  ],
  colors: [a, b, c, d],
  skyline: [
    [
      [6, 3.4],
      [4, 3.6],
      [3, 2],
    ],
    [
      [2, 2],
      [3, 1.5],
      [3, 2.22],
    ],
  ],
  draw(g, i) {
    if (i === 0) {
      g.drum(a, 3, 0.075);
      g.add(new TorusGeometry(2.7, 0.06, 6, 36), b, 0, 0.045, 0, PI / 2);
    }
    if (i === 0) {
      for (let k = -2; k <= 2; k++) {
        g.drum(d, 0.7, 0.8, k, 0.36, 0, 0, 0, 0.37, 9);
        g.oval(b, 0.43, 0.72, 0.37, k, 1, 0, 0, 8);
      }
    } else if (i === 1) {
      for (let j = 0; j < 9; j++) {
        const t = (j * 2 * PI) / 9;
        g.box(
          d,
          0.44,
          2.42,
          0.37,
          1.82 * sin(t),
          1.82 * cos(t),
          0,
          0,
          0,
          -t - 0.43,
        );
        g.box(b, 0.72, 1.28, 0.57, 1.21 * sin(t), 1.21 * cos(t), 0, 0, 0, -t);
      }
      g.drum(a, 1.22, 0.93, 0, 0, 0, PI / 2);
      g.drum(c, 0.62, 1.17, 0, 0, 0, PI / 2);
    } else if (i === 2) {
      g.drum(a, 1.9, 3.7, 0, 0, 0, 0, 0, 1.4, 14);
      g.drum(b, 2, 0.65, 0, -1.61);
      g.drum(c, 1.57, 0.24, 0, 1.58);
      for (let j = -2; j <= 2; j++)
        g.oval(d, 0.32, 0.68, 0.26, j * 0.65, -0.1, 1.58 - j * j * 0.14);
    } else if (i === 3) {
      g.box(a, 6.6, 5.9, 6.48, 0, -3.55);
      g.box(c, 5.9, 3.5, 0.2, 0, -2.86, 3.26);
      g.box(b, 6.74, 0.21, 1.06, 0, -4.59, 3.44);
      for (let k = -3; k <= 3; k++) {
        const x = k * 1.04;
        g.box(k % 2 ? b : a, 1.044, 0.39, 7.58, x, 0.32, 0, 0.21);
        g.oval(k % 2 ? b : a, 0.52, 0.83, 0.3, x, -0.81, 3.58, 0, 10);
        g.drum(k % 2 ? a : d, 0.46, 1.44, x, -3.78, 3.31, 0, 0, 0.33, 10);
      }
      g.drum(c, 3.5, 3.5, 0, 2.04, 0, 0, 0, 0.42, 8);
      g.drum(b, 0.16, 3.4, 0, 4.8);
      g.oval(b, 0.67, 0.67, 0.67, 0, 4.83);
    } else if (i === 4) {
      g.drum(c, 2, 2, 0, -3, 0, 0, 0, 1.91, 8);
      g.drum(a, 1.41, 3.1, 0, -0.53, 0, 0, 0, 1.41, 8);
      for (let y of [-2, -0.24, 0.18, 1]) g.drum(b, 1.67, 0.18, 0, y);
      g.oval(d, 2.11, 1.49, 2.11, 0, 2.3);
      g.drum(b, 0.28, 1, 0, 3.5, 0, 0, 0, 0.05);
    } else if (i === 5) {
      g.oval(a, 1.42, 1.3, 1.42);
      g.drum(b, 1.41, 0.36);
      g.drum(c, 0.85, 0.24, 0, 1.1);
      g.drum(d, 0.39, 0.24, 0, 1.31);
    } else {
      g.box(a, 2.3, 2.2, 2.3);
      for (let j = -2; j <= 2; j++)
        g.box(j % 2 ? b : d, 2.4, 0.31, 2.39, 0, j * 0.44);
      for (const k of [-1, 1]) g.box(c, 0.24, 2.28, 2.43, k * 0.85);
    }
  },
  touch(s, r) {
    s.journey.dustUntil = s.journey.time + 1.75;
  },
  range: 11,
  direct: cobra,
};


// One soft particulate layer parented to the lens. Reuse it on every hit.
export function spiceDust() {
  const pixels = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < 128 * 128; i++) {
    const x = ((i % 128) - 64) / 64,
      y = ((i >> 7) - 64) / 64;
    const opacity =
      Math.max(0, 1 - x * x - y * y) *
      (0.78 +
        0.08 * Math.cos(23 * x + 8 * y) +
        0.12 * Math.sin(32 * y + 5 * x) +
        0.13 * Math.cos(16 * y - 17 * x));
    pixels.set(
      [
        255,
        134 + Math.floor(47 * Math.cos(x * 8)),
        16,
        Math.min(255, 255 * opacity),
      ],
      i * 4,
    );
  }
  const map = new DataTexture(pixels, 128, 128);
  map.magFilter = LinearFilter;
  map.needsUpdate = true;
  const cloud = new Sprite(
    new SpriteMaterial({
      map,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      opacity: 0,
      toneMapped: false,
    }),
  );
  cloud.position.z = -1.4;
  cloud.scale.set(4.8, 3.3, 1);
  cloud.renderOrder = 930;
  cloud.frustumCulled = false;
  return cloud;
}
