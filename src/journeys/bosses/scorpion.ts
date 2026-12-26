import { CatmullRomCurve3, Vector3, LatheGeometry, Vector2 } from "three";
import {
  type Model,
  type Director,
  sides,
  sin,
  cos,
  PI,
  tau,
  smooth,
  platform,
  lit,
  metal,
  ceramic,
} from "./model";

const violet = ceramic(0x6532b0),
  deep = metal(0x382568),
  edge = metal(0xb096ef),
  black = metal(0x182339),
  ice = metal(0xb3dff7),
  flux = lit(0x3cffe6),
  magenta = lit(0xff3871);
export const stingRange = 11.85;

function leg(root: Model, k: number, j: number) {
  const hip = root.joint(1.39 * k, 1.93, j * 1.18 - 1.81),
    shin = hip.joint(2.29 * k, 1.31, 0);
  hip.shaft(black, [0, 0, 0], [2.29 * k, 1.31, 0], 0.305, 0.24);
  hip.shaft(violet, [0.42 * k, 0.24, 0], [1.95 * k, 1.12, 0], 0.389, 0.36, 8);
  hip.shaft(flux, [0.43 * k, 0.265, 0.35], [1.96 * k, 1.125, 0.325], 0.063);
  shin.orb(deep, 0, 0, 0, 0.488);
  shin.shaft(ice, [0, 0, -0.51], [0, 0, 0.51], 0.264);
  for (const z of sides)
    shin.shaft(flux, [0, 0, z * 0.5], [0, 0, z * 0.54], 0.158, 0.158, 6);
  shin.sweep(
    violet,
    [
      [0, 0, 0],
      [0.52 * k, -0.84, 0],
      [1.01 * k, -1.84, 0],
      [1.31 * k, -2.45, 0],
    ],
    [0.26, 0.453, 0.302, 0.198],
    1,
    18,
    8,
  );
  shin.shaft(edge, [1.04 * k, -1.97, 0], [1.16 * k, -2.22, 0], 0.33, 0.3, 8);
  shin.sweep(
    black,
    [
      [1.11 * k, -2.11, 0],
      [1.39 * k, -2.68, 0],
      [1.46 * k, -3.24, 0],
    ],
    [0.234, 0.194, 0.02],
  );
  shin.joint(1.46 * k, -3.24, 0).name = "talon";
  return (phase: number, motion: number, strip: number) => {
    const a = phase + j * PI + (k * PI) / 2;
    const rise = motion * Math.max(0, sin(a));
    hip.rotation.y = k * ((1.5 - j) * 0.48 + motion * 0.24 * cos(a));
    hip.rotation.z = k * (0.27 * rise + strip * 0.8);
    shin.rotation.z = -k * 0.17 * rise;
    hip.position.x = k * (1.39 + strip * 1.2);
    hip.position.y = 1.93 + strip * (j % 2 ? 2 : -1);
  };
}

function pincer(root: Model, k: number) {
  const claw = root.joint(k * 3.21, 2.4, 4.28);
  root.sweep(
    deep,
    [
      [k, 2, 1],
      [2.66 * k, 1.8, 2.23],
      [3.57 * k, 2.16, 3.28],
      [3.2 * k, 2.42, 4.22],
    ],
    [0.47, 0.56, 0.36, 0.56],
  );
  root.shaft(ice, [k * 2.15, 2, 1.73], [k * 3.16, 2.18, 3.41], 0.16);
  claw.orb(violet, 0, 0, 0, 1.04, 0.74, 1.13);
  claw.ring(edge, 0, 0.53, 0, 0.64, 0.076, PI / 2);
  claw.orb(deep, 0, 0.595, 0, 0.49, 0.24, 0.49);
  claw.ring(flux, 0, 0.787, 0, 0.248, 0.044, PI / 2);
  claw.joint(0, 0, 2.83).name = "pincer-tip";
  const jaw = claw.joint(-0.48 * k, 0, 0.44);
  claw.sweep(
    violet,
    [
      [0.42 * k, 0, 0.21],
      [1 * k, 0, 1],
      [0.83 * k, 0, 2.06],
      [0, 0, 2.83],
    ],
    [0.61, 0.55, 0.28, 0.008],
    0.85,
  );
  claw.sweep(
    flux,
    [
      [0.62 * k, 0.39, 0.43],
      [1 * k, 0.419, 1.15],
      [0.815 * k, 0.2, 2.07],
      [0, 0, 2.83],
    ],
    [0.12, 0.123, 0.08, 0.001],
  );
  jaw.sweep(
    edge,
    [
      [0, 0, 0],
      [-0.17 * k, 0, 0.65],
      [0.091 * k, 0, 1.47],
      [0.365 * k, 0, 1.91],
    ],
    [0.48, 0.41, 0.18, 0.001],
    0.8,
  );
  jaw.shaft(magenta, [0, 0.308, 0.32], [-0.04 * k, 0.246, 1.19], 0.104, 0.06);
  for (let i = 0; i < 3; i++)
    claw.shaft(
      ice,
      [k * 0.68, 0, 1.11 + i * 0.33],
      [k * 0.25, 0, 1.28 + i * 0.33],
      0.154,
      0.012,
      6,
    );
  return (t: number, lunge: number, strip: number) => {
    claw.rotation.y = k * (0.18 + 0.091 * sin(t * 7) - 0.59 * lunge);
    claw.rotation.z = k * (0.16 + strip * 1.76);
    claw.position.x = k * (3.21 + strip * 1.13);
    claw.position.y = 2.4 + 0.29 * sin(7 * t + k) + strip * 2;
    jaw.rotation.y = k * (-0.49 + 0.58 * lunge + 0.19 * sin(9 * t));
  };
}

// Arc length resampling keeps the articulated armor following the whip as
// it uncoils. The last link is a separate barbed needle with a known tip.
function whip(root: Model) {
  const n = 14;
  const links = Array.from({ length: n }, (_, j) => {
    const link = root.joint(),
      r = 0.872 - j * 0.029;
    link.shaft(black, [0, 0, 0], [0, 0, 1], r * 0.61);
    link.shaft(
      j % 2 ? violet : deep,
      [0, 0, -0.121],
      [0, 0, 0.712],
      r * 0.78,
      r,
      12,
    );
    link.shaft(edge, [0, 0, 0.66], [0, 0, 0.77], r * 1.015, r * 0.9, 12);
    link.shaft(flux, [0, 0, 0.773], [0, 0, 0.851], r * 0.78, r * 0.73, 12);
    for (const k of sides) {
      link.shaft(black, [0, 0, 0.31], [k * r, 0, 0.31], r * 0.38, r * 0.36, 12);
      link.shaft(
        ice,
        [k * r, 0, 0.31],
        [k * r * 1.12, 0, 0.31],
        r * 0.216,
        r * 0.219,
        6,
      );
    }
    return link;
  });
  const barb = root.joint();
  barb.orb(deep, 0, 0, 0, 0.81, 0.88, 1.18);
  barb.ring(magenta, 0, 0, 0.47, 0.76, 0.096);
  for (const k of sides) barb.orb(violet, k * 0.57, 0, 0.21, 0.361, 0.69, 0.81);
  barb.sweep(
    magenta,
    [
      [0, 0, 0.68],
      [0, -0.089, 1.37],
      [0, 0, 2.43],
    ],
    [0.485, 0.29, 0.003],
    1,
    22,
    12,
  );
  for (const k of sides)
    barb.sweep(
      ice,
      [
        [k * 0.37, 0, 0.55],
        [k * 0.26, 0.07, 1.25],
        [0, 0, 2.433],
      ],
      [0.25, 0.106, 0.008],
    );
  barb.joint(0, 0, 2.43).name = "sting";
  const nodes = Array.from({ length: 6 }, () => new Vector3());
  const curve = new CatmullRomCurve3(nodes),
    delta = new Vector3(),
    last = new Vector3();
  return (t: number, u: number, rear: number, strip: number) => {
    const strike = smooth(u, 0.31, 0.625) * (1 - smooth(u, 0.83, 1)),
      coil = smooth(u, 0, 0.25) * (1 - strike);
    const target = stingRange - rear + 0.23;
    const z = 3.34 + strike * (target - 3.94) - coil * 1.3;
    const y =
      7.85 + 1.32 * coil + 0.39 * cos(t * 4) * (1 - strike) - 3.35 * strike;
    const sway = sin(t * 3.8) * (1 - strike);
    nodes[0].set(0, 2.35, -2.75);
    nodes[1].set(0.5 * sway, 3.85, -4.86 + strike * 2.39);
    nodes[2].set(0.81 * sway, 7.68, -4.39 + strike * 4.13);
    nodes[3].set(0.95 * sway, 9.52, -1.1 + strike * 4.76);
    nodes[4].set(sway, 9.3 + coil, z - 1.22);
    nodes[5].set(sway, y, z);
    curve.updateArcLengths();
    last.copy(nodes[0]);
    links.forEach((link, i) => {
      curve.getPointAt((i + 1) / n, delta).sub(last);
      link.position.copy(last);
      link.rotation.set(
        -Math.atan2(delta.y, Math.hypot(delta.x, delta.z)),
        Math.atan2(delta.x, delta.z),
        0,
        "YXZ",
      );
      link.scale.z = delta.length();
      last.add(delta);
      link.position.x += strip * (i % 2 ? 1 : -1) * (1.4 + cos(i));
      link.rotation.z = strip * i;
    });
    barb.position.copy(last);
    barb.rotation.x = 1.01 + strike * (Math.acos(0.6 / 2.43) - 1.01);
  };
}

function relay(g: Model) {
  platform(g, flux);
  const dish = g.joint(-5.82, 5.94, 0),
    field = g.joint(0, 4.28, 0);
  for (const k of sides) {
    const x = 5.77 * k;
    g.box(deep, x, 0.76, 0, 2.19, 1.03, 6.98, 0.21);
    for (const z of sides) {
      g.shaft(black, [x, 1, z * 2.99], [x, 5.7, 0], 0.39, 0.37, 8);
      g.shaft(ice, [x, 1, z * 2.29], [x, 5.2, 0], 0.169);
    }
    g.shaft(black, [x, 0.81, 0], [x, k < 0 ? 6 : 9.69, 0], 0.55);
  }
  // Double-walled paraboloid, radial trusses and a feed at its focus.
  const profile = [];
  for (let i = 0; i <= 18; i++) {
    const r = i * 0.228;
    profile.push(new Vector2(r, 0.086 * r * r));
  }
  for (let i = 18; i >= 0; i--) {
    const r = i * 0.228;
    profile.push(new Vector2(r, 0.086 * r * r - 0.19));
  }
  dish.shape(ice, new LatheGeometry(profile, 64));
  for (let j = 1; j <= 4; j++) {
    const r = j * 1.03;
    dish.ring(j % 2 ? deep : flux, 0, 0.086 * r * r, 0, r, 0.071, PI / 2);
  }
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12,
      s = sin(a),
      c = cos(a);
    dish.shaft(
      deep,
      [s * 0.4, -0.3, c * 0.4],
      [4.1 * s, 1.4, 4.1 * c],
      0.103,
      0.06,
    );
    if (j % 3 === 0)
      dish.shaft(black, [s * 3.71, 1.17, c * 3.71], [0, 3.29, 0], 0.1);
  }
  dish.shaft(deep, [0, 2.78, 0], [0, 3.76, 0], 0.58, 0.33);
  dish.orb(magenta, 0, 3.73, 0, 0.38);
  for (let i = 0; i < 10; i++) {
    const y = 2.08 + i * 0.76;
    g.shaft(violet, [5.77, y, 0], [5.77, y + 0.34, 0], 1.08, 0.911, 32);
    g.ring(i % 2 ? magenta : flux, 5.77, y + 0.09, 0, 1.074, 0.073, PI / 2);
  }
  g.orb(ice, 5.77, 9.88, 0, 0.84);
  for (let j = 0; j < 3; j++) {
    field.ring(
      j === 1 ? magenta : flux,
      0,
      1.83 * (j - 1),
      0,
      3.7,
      0.049,
      PI / 2,
    );
  }
  return (t: number, f: number) => {
    const lock = smooth(f, 0, 0.7),
      blast = smooth(f, 1.91, 2.32);
    dish.rotation.set(
      0,
      (0.46 + 0.05 * sin(t * 1.5)) * (1 - lock),
      -PI / 2 - 0.24 * lock,
      "YXZ",
    );
    field.scale.setScalar(
      (0.86 + 0.1 * sin(t * 4) + lock * 0.34 + blast * 1.65) *
        (1 - smooth(f, 2.06, 2.39)),
    );
    field.rotation.z = sin(t * 4) * 0.34;
    field.rotation.x = lock * t * 1.1;
    field.position.y = 3.42 + lock * 1.8 + 0.49 * cos(3 * t);
  };
}

export const scorpion: Director = (body, trap) => {
  const root = body.joint(),
    head = root.joint(0, 2.18, 1.48);
  head.orb(deep, 0, 0, 0, 2.16, 1.29, 1.89);
  head.orb(violet, 0, 0.61, -0.21, 1.79, 0.92, 1.49);
  head.orb(black, 0, 0.19, 1.03, 1.85, 0.89, 1.04);
  head.sweep(
    edge,
    [
      [0, 1.32, -0.79],
      [0, 1.59, 0.14],
      [0, 1.12, 1.36],
      [0, 0.44, 2.05],
    ],
    [0.18, 0.21, 0.32, 0.018],
    0.48,
  );
  const steps: ReturnType<typeof leg>[] = [],
    claws: ReturnType<typeof pincer>[] = [],
    armor: Model[] = [];
  for (const k of sides) {
    for (let j = 0; j < 4; j++) steps.push(leg(root, k, j));
    claws.push(pincer(root, k));
    head.sweep(
      violet,
      [
        [0.11 * k, 0.47, 1.96],
        [k, 0.84, 1.57],
        [1.61 * k, 1.12, 0.82],
        [2.34 * k, 1.24, -0.44],
      ],
      [0.12, 0.36, 0.43, 0.01],
    );
    for (let j = 0; j < 3; j++) {
      const x = (0.6 + j * 0.484) * k,
        y = 0.25 + j * 0.074,
        z = 1.97 - 0.159 * j * (j + 1),
        r = 0.32 - j * 0.052;
      head.orb(edge, x, y, z, r * 1.21);
      head.orb(magenta, x + 0.06 * k, y, z + 0.123, r);
      head.orb(lit(0xffeada), x + 0.09 * k, y + 0.051, z + r + 0.076, r * 0.35);
    }
    head.sweep(
      ice,
      [
        [0.71 * k, -0.39, 1.11],
        [0.9 * k, -0.51, 2.02],
        [0.23 * k, -0.84, 2.41],
      ],
      [0.44, 0.326, 0.001],
    );
  }
  for (let j = 0; j < 5; j++) {
    const p = root.joint(),
      r = 2.09 - 0.19 * j;
    p.orb(j % 2 ? deep : violet, 0, 0, 0, r, r * 0.64, 0.89);
    p.ring(flux, 0, 0, -0.21, r * 0.943, 0.07, 0, 0, 0, 0.64);
    p.ring(edge, 0, 0, -0.33, r * 0.943, 0.064, 0, 0, 0, 0.64);
    for (const k of sides)
      p.orb(black, 0.57 * k, r * 0.59, 0, 0.186, 0.144, 0.4);
    armor.push(p);
  }
  const tail = whip(root),
    focus = relay(trap);
  return ({ time: t, stride, progress: u, rear, finale: f }) => {
    const separate = smooth(f, 0.67, 1.46),
      burst = smooth(f, 1.89, 2.045),
      strip = separate + burst * 2;
    const motion = (1 - smooth(u, 0.01, 0.29)) * (1 - smooth(f, 0.37, 0.73));
    focus(t, f);
    root.scale.setScalar(1 - burst);
    root.position.y = separate * (1.42 + 0.34 * sin(6 * t));
    root.rotation.y = 0.22 * separate * sin(7 * t);
    head.rotation.x = 0.1 * cos(t * 9) + 0.29 * sin(PI * u);
    head.position.z = 1.48 + strip * 1.33;
    for (const step of steps)
      step(stride * 0.65 + Math.max(0, f) * 18, motion, strip);
    for (const claw of claws) claw(t, smooth(u, 0.03, 0.44), strip);
    for (const [j, p] of armor.entries()) {
      p.position.set(
        0,
        2.23 + 0.16 * sin(t * 9 + j * 0.74) + strip * (j % 2 ? 2 : 0.11),
        0.26 - j * (0.79 + strip * 0.48),
      );
      p.rotation.y = 0.27 * strip * sin(t * 5 + j);
    }
    tail(t, u, rear, strip);
  };
};
