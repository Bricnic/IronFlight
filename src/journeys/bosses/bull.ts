import {
  type Director,
  type Model,
  type Point,
  metal,
  ceramic,
  lit,
  sides,
  PI,
  sin,
  cos,
  smooth,
  platform,
} from "./model";

const milk = ceramic(0xfff6df),
  ink = ceramic(0x123689),
  blue = ceramic(0x2a76bd),
  sky = ceramic(0x89d6f0),
  gold = metal(0xffb942),
  gilt = metal(0xffdf75),
  black = 0x0e152c;
export const hornRange = 10.85;

function medallion(
  g: Model,
  x: number,
  y: number,
  z: number,
  r: number,
  k: number,
) {
  g.orb(ink, x, y, z, 0.16, r, r);
  g.ring(gold, x + 0.09 * k, y, z, 0.91 * r, 0.05, 0, PI / 2);
  for (let j = 0; j < 8; j++) {
    const a = (j * PI) / 4;
    g.orb(
      j % 2 ? milk : sky,
      x + 0.13 * k,
      y + 0.48 * r * cos(a),
      z + 0.48 * r * sin(a),
      0.06,
      0.34 * r,
      0.13 * r,
      a,
    );
  }
  g.orb(gilt, x + 0.19 * k, y, z, 0.12, 0.24 * r, 0.24 * r);
}

function oxHead(h: Model) {
  h.orb(milk, 0, 0.18, 0, 1.59, 1.47, 1.39, 0, 0, 0, 40);
  h.orb(milk, 0, -0.37, 0.85, 1.14, 1.31, 1.06, -0.5);
  h.orb(ink, 0, -1, 1.56, 1.27, 0.72, 0.82);
  h.orb(blue, 0, -1.39, 1.37, 1.04, 0.46, 0.69);
  h.joint(0, -1, 2.4).name = "muzzle";
  h.ring(gilt, 0, -1.45, 2.28, 0.46, 0.109);
  for (const k of sides) {
    h.orb(
      black,
      0.57 * k,
      -0.89,
      2.24,
      0.21,
      0.135,
      0.08,
      0,
      0.24 * k,
      0.31 * k,
    );
    h.orb(ink, 1.64 * k, 0.32, -0.45, 0.97, 0.4, 0.35, 0, 0.19 * k, -0.37 * k);
    h.orb(sky, 1.78 * k, 0.27, -0.2, 0.68, 0.23, 0.15, 0, 0.19 * k, -0.37 * k);
    h.orb(ink, 0.98 * k, 0.22, 0.94, 0.59, 0.5, 0.43, 0, 0.42 * k);
    h.orb(
      lit(0xff751c),
      1.02 * k,
      0.2,
      1.26,
      0.354,
      0.26,
      0.21,
      0,
      0.5 * k,
      0.24 * k,
    );
    h.orb(black, 1.016 * k, 0.21, 1.423, 0.129, 0.21, 0.1);
    h.orb(lit(0xfffac6), 0.995 * k, 0.29, 1.495, 0.064);
    h.sweep(
      ink,
      [
        [0.24 * k, 0.34, 1.4],
        [0.89 * k, 0.57, 1.31],
        [1.48 * k, 0.96, 0.62],
      ],
      [0.09, 0.24, 0.025],
    );
    h.sweep(
      blue,
      [
        [0.5 * k, 0.89, 1.13],
        [0.82 * k, 1.18, 0.78],
        [0.41 * k, 1.39, 0.54],
        [0.24 * k, 1.19, 0.89],
      ],
      [0.025, 0.13, 0.09, 0.012],
    );
    h.sweep(
      gold,
      [
        [k, 0.95, 0.06],
        [2 * k, 1.14, 0.32],
        [2.88 * k, 1.34, 1.21],
        [2.69 * k, 0.79, 2.52],
        [k, 0.0, 4],
      ],
      [0.62, 0.54, 0.39, 0.24, 0.008],
      1,
      52,
      24,
    );
    for (let j = 0; j < 4; j++)
      h.shaft(
        j % 2 ? gilt : ink,
        [k * (1.26 + 0.14 * j), 1 + 0.029 * j, 0.11 + j * 0.044],
        [k * (1.4 + 0.14 * j), 1.03 + 0.029 * j, 0.16 + j * 0.044],
        0.666 - 0.017 * j,
      );
    h.joint(k, 0, 4).name = "horn-tip";
  }
  h.orb(gold, 0, 0.86, 1.28, 0.256, 0.44, 0.106, -0.52);
  h.orb(ink, 0, 0.87, 1.36, 0.146, 0.28, 0.082, -0.52);
}

// Two-link legs. The hoof travels back on the paving on the loaded half
// of a stride and clears it on the return. Hind hocks bend the other way.
function runningLeg(g: Model, k: number, end: number) {
  const hip = g.joint(1.37 * k, 3.61, 2.03 * end);
  hip.orb(milk, 0, 0.05, 0, 0.8, 1.45, 1.08);
  hip.shaft(milk, [0, 0, 0], [0, -1.52, 0], 0.76, 0.45);
  const knee = hip.joint(0, -1.52);
  knee.orb(ink, 0, 0, 0, 0.51);
  knee.shaft(milk, [0, 0, 0], [0, -1.74, 0], 0.411, 0.29);
  for (const y of [-0.38, -1.32, -1.47])
    knee.shaft(
      y === -1.32 ? gold : ink,
      [0, y, 0],
      [0, y - 0.12, 0],
      y === -0.38 ? 0.46 : 0.386,
    );
  const foot = knee.joint(0, -1.74);
  for (const side of sides)
    foot.box(
      ink,
      side * 0.225,
      -0.1,
      0.14,
      0.437,
      0.66,
      1.12,
      0.18,
      0,
      0.04 * side,
    );
  foot.name = "hoof";
  return (phase: number, power: number, bob: number) => {
    const a = phase + (end * k < 0 ? PI : 0) + 0.4 * end;
    const dy = 3.18 + bob - 0.82 * power * Math.max(0, sin(a)),
      dz = -1.15 * cos(a) * power;
    const bend =
      end *
      Math.acos(
        Math.min(
          1,
          (dy * dy + dz * dz - 1.52 ** 2 - 1.74 ** 2) / (2 * 1.52 * 1.74),
        ),
      );
    hip.position.y = 3.61 + bob;
    hip.rotation.x =
      -Math.atan2(dz, dy) -
      Math.atan2(1.74 * sin(bend), 1.52 + 1.74 * cos(bend));
    knee.rotation.x = bend;
    foot.rotation.x = -bend - hip.rotation.x;
  };
}

function sluice(g: Model) {
  platform(g, gilt);
  const water = g.joint(),
    spray = g.joint();
  for (const k of sides) {
    const x = k * 5.39;
    for (const [y, r, h, c] of [
      [0.58, 1.51, 0.62, ink],
      [1, 1.39, 0.29, gold],
      [4.4, 1.08, 6.64, milk],
      [7.82, 1.42, 0.46, ink],
      [8.22, 1.21, 0.42, gold],
      [8.65, 0.96, 0.5, blue],
    ]) {
      g.shaft(c, [x, y - h / 2, 0], [x, y + h / 2, 0], r, r, 36);
    }
    g.orb(gilt, x, 9, 0, 0.58, 0.68, 0.58);
    for (let j = 0; j < 6; j++)
      g.ring(j % 3 ? ink : gold, x, 1.5 + j * 1.17, 0, 1.1, 0.086, PI / 2);
    for (const z of sides) {
      g.shaft(ink, [x, 1, 3.62 * z], [x, 5.9, 0], 0.35, 0.47);
      g.box(blue, x, 0.61, z * 3.61, 1.48, 0.7, 1.62, 0.18);
      g.ring(gold, x, 4.3, z * 1.09, 0.82, 0.091);
      for (let j = 0; j < 5; j++)
        g.orb(
          ink,
          x + 0.4 * sin(j * 1.257),
          4.3 + 0.4 * cos(j * 1.257),
          z * 1.067,
          0.167,
          0.364,
          0.128,
          0,
          0,
          -j * 1.257,
        );
      g.orb(gilt, x, 4.3, z * 1.23, 0.21);
    }
    for (let j = 0; j < 5; j++)
      g.shaft(
        j % 2 ? gold : ink,
        [(5.1 - 0.37 * j) * k, 7 - 0.113 * j, 0],
        [(4.72 - 0.37 * j) * k, 6.88 - 0.113 * j, 0],
        0.72 + 0.06 * j,
        0.78 + 0.06 * j,
      );
    g.orb(black, k * 3.19, 6.42, 0, 0.19, 0.83, 0.83);
    for (let j = -2; j <= 2; j++) {
      water.sweep(
        j % 2 ? lit(0x78f6ff) : ceramic(0x159fff),
        [
          [3.23 * k, 6.45, j * 0.24],
          [2.62 * k, 6.15, j * 0.31],
          [1.24 * k, 4.83, j * 0.51],
          [-0.62 * k, 0.38, j * 0.68],
        ],
        [0.33, 0.326, 0.34, 0.56],
        0.85,
      );
    }
    for (let j = 0; j < 27; j++) {
      const a = j * 2.4;
      spray.orb(
        j % 3 ? sky : lit(0xc1ffff),
        k * (1.1 + (j % 7) * 0.44),
        1 + (j % 10) * 0.53,
        3 * sin(a),
        0.093,
        0.28,
        0.126,
        0,
        0,
        -0.6 * k,
        10,
      );
    }
  }
  return (t: number, f: number) => {
    const open = smooth(f, 0.44, 0.8) * (1 - smooth(f, 1.98, 2.46));
    water.scale.z = 0.5 + 0.12 * sin(t * 26) + open;
    spray.rotation.y = 0.27 * sin(t * 14);
    spray.scale.setScalar(0.36 + 0.73 * open);
  };
}

export const bull: Director = (body, trap) => {
  const ox = body.joint(),
    torso = ox.joint(0, 3.75),
    head = ox.joint(),
    tail = torso.joint(0, 0.9, -3.17),
    cracks = torso.joint();
  torso.orb(milk, 0, 0, 0, 1.92, 1.73, 3.53, 0, 0, 0, 48);
  torso.orb(milk, 0, 0.32, 1.63, 2.13, 2.03, 1.89);
  torso.orb(ink, 0, 0.48, 2.76, 1.8, 1.86, 1.12);
  torso.ring(gold, 0, 0.48, 2.81, 1.8, 0.115);
  torso.orb(gold, 0, -1.32, 2.89, 0.37, 0.48, 0.36);
  tail.sweep(
    ink,
    [
      [0, 0, 0],
      [0, -0.4, -0.62],
      [0, -1.46, -0.98],
      [0, -2.28, -1.42],
    ],
    [0.22, 0.14, 0.09, 0.13],
  );
  tail.orb(ink, 0, -2.56, -1.56, 0.3, 0.68, 0.32, 0.52);
  tail.ring(gilt, 0, -2.14, -1.3, 0.16, 0.05, PI / 2 + 0.5);
  const feet: ReturnType<typeof runningLeg>[] = [];
  for (const k of sides) {
    for (const end of sides) feet.push(runningLeg(ox, k, end));
    medallion(torso, k * 2.14, 0.33, 1.79, 0.86, k);
    medallion(torso, k * 2.1, 0.11, -2, 0.63, k);
    for (const j of sides) {
      const path: Point[] = [];
      for (let i = 0; i <= 16; i++) {
        const a = i * 0.31,
          r = 0.81 - i * 0.034,
          y = j * (0.67 + sin(a) * r),
          z = j * (0.3 + cos(a) * r);
        path.push([
          k * 1.933 * Math.sqrt(1 - (y / 1.73) ** 2 - (z / 3.53) ** 2),
          y,
          z,
        ]);
      }
      torso.sweep(blue, path, [0.012, 0.102, 0.084, 0.116, 0.02]);
    }
    for (let i = 0; i < 5; i++) {
      const path: Point[] = [];
      for (let j = 0; j <= 11; j++) {
        const y = -1.16 + j * 0.22,
          z = -2.4 + 1.11 * i + 0.15 * sin(j * 13.5 + i * 7);
        path.push([
          k *
            1.96 *
            Math.sqrt(Math.max(0, 1 - (y / 1.73) ** 2 - (z / 3.53) ** 2)),
          y,
          z,
        ]);
      }
      cracks.sweep(lit(0xff4c0b), path, [0.01, 0.085, 0.05, 0.015], 1, 22, 6);
    }
  }
  oxHead(head);
  const quench = sluice(trap);
  return ({ time: t, progress: u, stride, rear, lift, finale: f }) => {
    quench(t, f);
    const split = smooth(f, 1.95, 2.045),
      shock = smooth(f, 0.62, 1.89);
    ox.scale.setScalar(1 - split);
    ox.rotation.z = shock * 0.094 * sin(52 * t);
    cracks.visible = f > 0.52;
    cracks.scale.x = 0.98 + 0.024 * shock;
    const phase = stride * 0.48 + (f > 0 ? f * 14 : 0),
      aim = smooth(u, 0.04, 0.43),
      run = (1 - aim) * (1 - smooth(f, 0.16, 0.79));
    const bob = -0.16 * run * cos(2 * phase) - 0.16 * aim;
    torso.position.y = 3.75 + bob;
    for (const step of feet) step(phase, run, bob);
    tail.rotation.z = 0.76 * sin(t * 8.6);
    // Pitch the tips about the poll, compensating for the changing reach
    // through the scoop so only the last few centimetres clear the bumper.
    const y = 3.73 + bob - 0.29 * aim + 0.31 * lift;
    const pitch = Math.asin((y - 1.31 - lift) / 4);
    head.rotation.x = (-0.1 + 0.053 * sin(t * 9)) * (1 - aim) + pitch * aim;
    head.position.set(
      0,
      y,
      3.85 * (1 - aim) + (hornRange - rear + 0.29 - 4 * cos(pitch)) * aim,
    );
  };
};
