import {
  type Director,
  type Model,
  metal,
  lit,
  sides,
  cos,
  sin,
  tau,
  PI,
  smooth,
  platform,
} from "./model";

const ink = metal(0x172a43),
  bronze = metal(0xa95727),
  gold = metal(0xf7ba58),
  rim = metal(0xffe299),
  blue = metal(0x27617a),
  black = 0x091322,
  fire = lit(0xff6233),
  ice = lit(0x46fff9);
function cog(g: Model, r: number, n: number, d: number) {
  g.shaft(ink, [0, 0, -d * 0.44], [0, 0, d * 0.44], r * 0.94, r * 0.94, 48);
  for (let s of sides) {
    g.ring(gold, 0, 0, s * d * 0.42, r * 0.91, r * 0.09);
    g.ring(bronze, 0, 0, s * d * 0.43, r * 0.68, r * 0.055);
    g.ring(fire, 0, 0, s * d * 0.45, r * 0.71, r * 0.017);
    for (let j = 0; j < 8; j++) {
      const a = (tau * j) / 8;
      g.box(
        gold,
        sin(a) * r * 0.46,
        cos(a) * r * 0.46,
        s * d * 0.46,
        r * 0.12,
        r * 0.55,
        d * 0.15,
        0.032,
        0,
        0,
        -a,
      );
      g.shaft(
        rim,
        [sin(a) * r * 0.82, cos(a) * r * 0.82, s * d * 0.42],
        [sin(a) * r * 0.82, cos(a) * r * 0.82, s * d * 0.55],
        r * 0.046,
        r * 0.046,
        8,
      );
    }
  }
  for (let j = 0; j < n; j++) {
    const a = (tau * j) / n;
    g.box(
      j % 2 ? bronze : gold,
      r * sin(a),
      r * cos(a),
      0,
      (2.74 * r) / n,
      0.31 * r,
      d,
      0.048,
      0,
      0,
      -a,
    );
  }
  g.shaft(bronze, [0, 0, -d * 0.59], [0, 0, d * 0.59], r * 0.36);
  g.shaft(gold, [0, 0, -d * 0.66], [0, 0, d * 0.66], r * 0.23, r * 0.23, 8);
  g.shaft(ink, [0, 0, -d * 0.74], [0, 0, d * 0.74], r * 0.12, r * 0.12, 6);
}

export const owl: Director = (body, trap) => {
  const hull = body.joint(),
    head = hull.joint(0, 1.53, 0.92);
  hull.orb(ink, 0, -0.52, 0, 2.43, 2.68, 2.08);
  // Overlapping enamel breast feathers and the exposed winding spring.
  for (let j = 0; j < 5; j++)
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.43,
        r = 1.98 - j * 0.12;
      hull.orb(
        (i + j) % 2 ? blue : bronze,
        r * sin(a),
        -0.58 - j * 0.47,
        r * cos(a),
        0.56,
        0.74,
        0.21,
        -0.22,
        a,
        -a * 0.23,
        12,
      );
    }
  for (const k of sides) {
    for (let j = 0; j < 4; j++)
      hull.sweep(
        j % 2 ? blue : gold,
        [
          [k * 0.36, -1, -0.62],
          [k * (0.82 + 0.25 * j), -2, -1.45],
          [k * (0.7 + 0.6 * j), -3.08, -3.35],
        ],
        [0.12, 0.55, 0.01],
        0.35,
        12,
        8,
      );
    for (let j = -1; j <= 1; j++)
      hull.sweep(
        gold,
        [
          [k * 0.91 + j * 0.22, -2.35, 0.6],
          [k * 0.91 + j * 0.24, -3.11, 1.25],
          [k * 0.91 + j * 0.29, -3.42, 1.7],
          [k * 0.91 + j * 0.29, -3.68, 1.56],
        ],
        [0.14, 0.18, 0.1, 0],
      );
  }
  head.orb(ink, 0, 0, 0, 2.91, 2.04, 1.98, 0, 0, 0, 36);
  head.sweep(
    gold,
    [
      [0, 0.49, 1.81],
      [0, -0.25, 2.64],
      [0, -1.42, 2.79],
      [0, -1.72, 2.44],
    ],
    [0.22, 0.53, 0.23, 0],
    1,
    22,
    18,
  );
  for (let j = -2; j <= 2; j++) {
    const x = j * 0.73,
      dz = Math.sqrt(1 - (x * x) / 8.45);
    head.sweep(
      j ? bronze : gold,
      [
        [x, 1.98 * dz, -0.12],
        [x, 1.47 * dz, -1.37 * dz],
        [x, 0.05, -1.98 * dz],
        [x, -1.41 * dz, -1.4 * dz],
      ],
      [0.02, 0.069, 0.065, 0.015],
      1,
      28,
      8,
    );
  }
  head.ring(gold, 0, 0.14, -1.96, 0.42, 0.08);
  head.orb(ice, 0, 0.14, -1.96, 0.33, 0.33, 0.16);
  const eyes: Model[] = [],
    wings: Model[] = [];
  for (const k of sides) {
    const socket = head.joint(k * 1.31, 0.05, 1.45);
    socket.rotation.y = k * 0.27;
    socket.orb(bronze, 0, 0, 0, 1.47, 1.48, 0.61);
    for (let j = 0; j < 3; j++)
      socket.ring(
        j === 1 ? ink : gold,
        0,
        0,
        0.24 + j * 0.16,
        1.34 - j * 0.18,
        0.12,
      );
    socket.orb(ice, 0, 0, 0.56, 0.92, 0.93, 0.27);
    const iris = socket.joint(0, 0, 0.76);
    eyes.push(iris);
    iris.orb(black, 0, 0, 0, 0.5, 0.71, 0.12);
    iris.orb(0xfaffff, -0.14, 0.26, 0.11, 0.13);
    for (let j = 0; j < 24; j++) {
      const a = (j * tau) / 24;
      socket.box(
        j % 3 ? gold : rim,
        1.11 * sin(a),
        1.11 * cos(a),
        0.53,
        0.069,
        0.19,
        0.1,
        0,
        0,
        0,
        -a,
      );
    }
    for (let j = 0; j < 4; j++)
      head.sweep(
        j % 2 ? gold : blue,
        [
          [k * 0.14, 0.41, 2.14],
          [k * 1.15, 1.11 + j * 0.12, 2.09 - j * 0.32],
          [k * 2.38, 1.65, 1.59 - j * 0.31],
          [k * (3.5 - j * 0.17), 2.39 + j * 0.13, 0.34 - j * 0.2],
        ],
        [0.02, 0.31, 0.48, 0],
        0.64,
      );
    head.sweep(
      rim,
      [
        [k * 0.1, 0.42, 2.49],
        [k * 1.36, 1.16, 2.02],
        [k * 2.48, 1.56, 1.61],
        [k * 3.59, 2.45, 0.26],
      ],
      [0.08, 0.16, 0.12, 0],
    );
    const wing = hull.joint(1.87 * k, 0.06, 0.28);
    wings.push(wing);
    wing.sweep(
      bronze,
      [
        [0, 0, 0],
        [k * 2.84, 0.83, -0.35],
        [k * 5.4, 0.44, -0.74],
        [k * 7.3, 0.15, -1.62],
      ],
      [0.52, 0.51, 0.23, 0.04],
    );
    for (let j = 0; j < 11; j++) {
      const x = 0.28 + j * 0.56,
        f = j / 10;
      const path = (z: number): import("./model").Point[] => [
        [k * x, 0.61 * sin(f * PI), -0.34],
        [k * (x + 0.85 + f), -0.21 + 0.49 * sin(f * PI), -1.72],
        [k * (x + 0.44 + f * 2.68), -1.46 + f * 1.02, -3.37 - f * 1.79 + z],
      ];
      wing.sweep(j % 2 ? ink : blue, path(0), [0.22, 0.55, 0.06], 0.41, 16, 10);
      wing.sweep(
        gold,
        path(0.45).map(([x, y, z]) => [x, y + 0.184, z]),
        [0.03, 0.097, 0],
        0.8,
        14,
        7,
      );
      wing.sweep(
        j % 2 ? bronze : gold,
        [
          [k * x, 0.19, -0.3],
          [k * (x + 0.69), 0.17 + sin(f * PI) * 0.6, -0.8],
          [k * (x + 1.68), -0.53 + sin(f * PI) * 0.56, -2.52],
        ],
        [0.14, 0.51, 0],
        0.65,
        14,
        9,
      );
    }
    wing.ring(rim, k * 0.32, 0, 0.32, 0.61, 0.14);
    wing.orb(ice, k * 0.32, 0, 0.3, 0.42);
  }
  const engine = hull.joint(0, -0.42, -1.93);
  cog(engine, 1.46, 16, 0.49);
  const jewel = hull.joint(0, -1.36, 2.05);
  jewel.ring(gold, 0, 0, 0, 0.56, 0.11);
  jewel.orb(ice, 0, 0, 0.02, 0.49, 0.49, 0.34);
  platform(trap, gold);
  const wheels: Model[] = [];
  for (const k of sides) {
    trap.box(ink, k * 5.66, 0.89, 0, 2.19, 1.28, 7.71, 0.2);
    for (const s of sides) {
      trap.box(bronze, k * 5.84, 2.94, s * 2.2, 1, 5.24, 0.77, 0.14);
      trap.box(gold, k * 4.23, 4.37, s * 2.2, 4.6, 1, 0.66, 0.12);
      for (let j = 0; j < 6; j++)
        trap.box(
          fire,
          k * 5.84,
          1.6 + j * 0.39,
          s * 2.62,
          0.73,
          0.12,
          0.095,
          0.03,
        );
    }
    const wheel = trap.joint();
    cog(wheel, 2.85, 18, 2.83);
    wheels.push(wheel);
  }
  return ({ time: t, attack: u, finale: f, rear }) => {
    const strike = smooth(u, 0.52, 1),
      crush = smooth(f, 0.76, 2.04);
    hull.position.y =
      5.12 + 0.36 * sin(t * 4.7) * (1 - u) - strike * 0.84 - crush * 1.13;
    hull.position.z = (10 - rear - 4.36) * strike;
    head.rotation.x = -0.25 * sin(PI * u) + 0.36 * strike;
    head.position.y = 1.51 - strike * 1.44;
    head.position.z = 0.92 + strike * 1.65;
    head.rotation.y = 0.17 * sin(t * 1.54) * (1 - u);
    engine.rotation.z = t * 2.48;
    eyes.forEach(
      (eye) => (eye.scale.x = 1 - 0.36 * strike + 0.12 * sin(t * 3.6)),
    );
    wings.forEach((wing, i) => {
      const k = sides[i];
      wing.rotation.z =
        k * (sin(t * 6.4) * 0.47 * (1 - u) + 0.08 + 0.22 * u - 0.2 * crush);
      wing.rotation.y = -k * (1.37 * u + 0.76 * crush);
      const wheel = wheels[i];
      wheel.position.set(k * (3.6 - 0.72 * crush), 4.32, 0);
      wheel.rotation.z = k * t * 1.84 + (i * PI) / 18;
    });
    body.scale.set(1 - crush, 1 - crush * 0.88, 1 - crush);
    body.visible &&= f < 2.05;
  };
};
