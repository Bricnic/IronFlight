import {
  Mesh,
  MeshPhysicalMaterial,
  SphereGeometry,
  BufferGeometry,
  Float32BufferAttribute,
} from "three";
import {
  type Director,
  type Model,
  type Point,
  smooth,
  platform,
  lit,
  metal,
  ceramic,
  sin,
  cos,
  PI,
  sides,
  tau,
} from "./model";

const jade = ceramic(0x047d93),
  deep = ceramic(0x09335a),
  foam = lit(0x97ffee),
  aqua = ceramic(0x28c5ca),
  coral = ceramic(0xff644b),
  apricot = ceramic(0xffb65c),
  light = lit(0xffee76),
  pearl = ceramic(0xfff5d8);
const plum = 0x401236,
  mouth = 0x851c3d,
  abyss = 0x180f2a;

// Fan the fin out from a narrow root, with a swept edge and scallops
// between the raised rays. Local -Z points away from the fish.
function fin(g: Model, length: number, span: number, notch: number) {
  const pos: number[] = [],
    idx: number[] = [];
  const point = (v: number, u: number): Point => {
    const s = u * 2 - 1,
      curve = 0.65 + 0.35 * sin((v * PI) / 2),
      edge = 1 - notch * (1 - s * s) + 0.037 * cos(u * tau * 8);
    return [
      0.21 * sin(PI * v) + 0.11 * cos(u * tau * 8) * v,
      span * s * (0.13 + 0.87 * v) * curve,
      -length * v * edge,
    ];
  };
  for (let j = 0; j <= 16; j++)
    for (let i = 0; i <= 48; i++) {
      pos.push(...point(j / 16, i / 48));
      const n = j * 49 + i;
      if (i && j) idx.push(n - 50, n - 1, n, n - 50, n, n - 49);
    }
  const sheet = new BufferGeometry();
  sheet.setAttribute("position", new Float32BufferAttribute(pos, 3));
  sheet.setIndex(idx);
  sheet.computeVertexNormals();
  g.shape(coral, sheet);
  for (let j = 0; j <= 8; j++) {
    g.sweep(
      j % 2 ? apricot : pearl,
      Array.from({ length: 6 }, (_, i) => point(i / 5, j / 8)),
      [0.097, 0.067, 0.019],
      1,
      12,
      7,
    );
  }
  g.sweep(
    apricot,
    Array.from({ length: 49 }, (_, j) => point(1, j / 48)),
    [0.077, 0.038, 0.077],
    1,
    60,
    7,
  );
}

function teeth(g: Model, upper: boolean) {
  const k = upper ? 1 : -1,
    path: Point[] = [];
  for (let j = 0; j <= 42; j++) {
    const a = (((j - 21) / 21) * PI) / 2;
    path.push([2.88 * sin(a), k * (0.16 + 1.33 * cos(a)), 2.88 * cos(a)]);
  }
  g.sweep(
    upper ? aqua : apricot,
    path,
    [0.34, 0.26, 0.18, 0.26, 0.34],
    0.91,
    48,
    16,
  );
  for (let j = -8; j <= 8; j++) {
    const a = (j + (upper ? 0 : 0.42)) * 0.169,
      x = 2.77 * sin(a),
      y = k * (0.14 + 1.32 * cos(a)),
      z = 2.81 * cos(a),
      len = (j % 2 ? 0.72 : 1.21) * (0.57 + 0.46 * cos(a));
    g.sweep(
      pearl,
      [
        [x, y, z],
        [x * 0.97, y - 0.38 * k * len, z + 0.082],
        [x * 0.87, y - k * len, z - 0.24],
      ],
      [0.158, 0.098, 0.002],
      1,
      12,
      10,
    );
  }
}

function pearlPump(g: Model) {
  platform(g, apricot);
  const brass = metal(0xe9984c),
    casing = metal(0x106c7a);
  const bellows = g.joint(0, 0.25, 0);
  for (let i = 0; i <= 6; i++) {
    const r = i === 0 || i === 6 ? 3.88 : 3.48;
    bellows.shaft(
      i % 2 ? deep : casing,
      [0, 0.21 * i, 0],
      [0, 0.21 * i + 0.21, 0],
      r - 0.16,
      r,
      48,
    );
    bellows.ring(
      i % 3 ? coral : brass,
      0,
      0.21 * i + 0.13,
      0,
      r,
      0.108,
      PI / 2,
    );
  }
  bellows.orb(aqua, 0, 1.46, 0, 3.43, 0.198, 3.43);
  for (const k of sides) {
    const x = k * 5.31;
    g.shaft(casing, [x, 0.23, 0], [x, 4.91, 0], 1.16, 1, 32);
    for (let j = 0; j < 4; j++) {
      g.ring(j % 2 ? brass : coral, x, 1 + 1.02 * j, 0, 1.11, 0.158, PI / 2);
    }
    g.shaft(brass, [x, 4.62, 0], [x, 4.99, 0], 1.16, 1.46);
    g.orb(pearl, x, 5.45, 0, 1.12);
    for (let i = 0; i < 10; i++) {
      const a = (tau * i) / 10;
      g.orb(
        i % 2 ? coral : apricot,
        x + sin(a),
        5.11,
        cos(a),
        0.34,
        0.91,
        0.32,
        0.39,
        a,
      );
    }
    for (const z of sides) {
      g.sweep(
        casing,
        [
          [x, 3.19, z * 0.49],
          [x, 3.19, z * 1.91],
          [x, 1.18, z * 3.12],
          [k * 3.65, 0.74, z * 3.14],
          [k * 2.09, 0.74, z * 2.72],
        ],
        [0.39, 0.46, 0.379, 0.349, 0.25],
      );
      g.shaft(brass, [x, 3.19, z * 1.54], [x, 3.19, z * 1.82], 0.54);
      for (let j = 0; j < 5; j++) {
        const q = j * 0.51,
          w = 2.09 + 0.52 * j;
        g.sweep(
          j % 2 ? apricot : coral,
          [
            [x, 0.26, z * 3.22],
            [x + k * 0.35 * cos(q * 3), 1.18, z * 3.67],
            [x + 1.28 * cos(q * 3), w, z * (3.44 + 0.75 * sin(q * 6))],
          ],
          [0.22, 0.165, 0.056],
          1,
          12,
          8,
        );
        g.orb(
          foam,
          x + 1.28 * cos(q * 3),
          w,
          z * (3.44 + 0.75 * sin(q * 6)),
          0.108,
        );
      }
    }
  }
  const bubble = g.joint();
  const skin = new Mesh(
    new SphereGeometry(1, 56, 36),
    new MeshPhysicalMaterial({
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      iridescence: 1,
      iridescenceIOR: 1.49,
      roughness: 0.13,
      metalness: 0.12,
      color: 0x58e9ff,
      emissive: 0x126579,
    }),
  );
  bubble.add(skin);
  for (const k of sides) {
    for (const i of sides)
      bubble.orb(
        pearl,
        k * 0.48,
        0.652,
        i * 0.59,
        0.19,
        0.063,
        0.047,
        -i * 0.75,
        0,
        -k * 0.62,
      );
    bubble.orb(foam, -0.57, 0.43, 0.695 * k, 0.044);
  }
  const stream = g.joint();
  for (let j = 0; j < 32; j++) {
    const a = j * 2.4;
    stream.orb(
      j % 3 ? ceramic(0x72dcee) : pearl,
      4.08 * sin(a),
      0.78 + j * 0.171,
      4.08 * cos(a),
      0.08 + (j % 4) * 0.051,
    );
  }
  return (t: number, f: number) => {
    const inflate = smooth(f, 0.41, 1.15),
      rise = smooth(f, 1.13, 2.07),
      pop = smooth(f, 2.01, 2.079);
    bellows.scale.y = 0.73 + 0.23 * cos(t * 5) - 0.32 * inflate;
    bubble.position.y = 3.51 + 0.24 * cos(t * 5) + 1.79 * inflate + 4.13 * rise;
    bubble.scale.setScalar(
      (2.34 + 2.98 * inflate + 0.081 * sin(6 * t)) * (1 - pop),
    );
    bubble.visible = pop < 1;
    stream.rotation.y = t * 0.79;
    stream.position.y = 0.5 * sin(t * 4) + 3 * rise;
  };
}

export const biteRange = 9.4;
export const angler: Director = (body, trap) => {
  const fish = body.joint(),
    jaw = fish.joint(0, -0.44, 1.6),
    lip = fish.joint(0, -0.44, 1.6);
  fish.orb(jade, 0, 0.34, -0.84, 3.38, 2.81, 3.99, 0, 0, 0, 48);
  fish.orb(aqua, 0, -0.89, -0.71, 3.22, 1.89, 3.47);
  fish.orb(deep, 0, 0.75, -1.94, 3.12, 2.58, 3.24);
  fish.orb(jade, 0, 1.19, 1.11, 3.23, 1.97, 2.62, 0, 0, 0, 40);
  // Recessed throat, a separate hinged lower palate and an alternating
  // arcade of recurved teeth on each side of the bite.
  lip.orb(plum, 0, 0, 0.31, 2.96, 1.7, 1.31);
  lip.orb(abyss, 0, 0.09, 1.14, 2.69, 1.54, 0.69);
  lip.orb(jade, 0, 1.68, 1.09, 2.82, 0.77, 1.84);
  jaw.orb(aqua, 0, -1.44, 0.49, 2.96, 0.97, 2.41);
  jaw.orb(mouth, 0, -1.09, 0.62, 2.84, 0.72, 2.29);
  jaw.orb(0xdb486a, 0, -0.53, 1.06, 1.72, 0.294, 1.58);
  lip.joint(0, 1.49, 2.88).name = "upper-bite";
  jaw.joint(0, -1.49, 2.88).name = "lower-bite";
  teeth(lip, true);
  teeth(jaw, false);
  const fins: Model[] = [];
  for (const k of sides) {
    const socket = fish.joint(k * 1.81, 1.69, 2.26);
    socket.rotation.y = 0.39 * k;
    socket.orb(deep, 0, 0, 0, 1.24, 1.22, 0.82);
    socket.orb(apricot, 0, 0, 0.44, 0.979, 0.987, 0.64);
    socket.ring(light, 0, 0, 0.805, 0.761, 0.086);
    socket.orb(abyss, -0.056 * k, 0, 0.89, 0.63, 0.689, 0.43);
    socket.orb(foam, 0.117 * k, 0.24, 1.244, 0.182);
    socket.orb(pearl, 0.29 * k, 0.056, 1.241, 0.074);
    socket.sweep(
      jade,
      [
        [-k, 0, 0.72],
        [-0.57 * k, 0.68, 0.86],
        [0.45 * k, 1.01, 0.57],
        [1.26 * k, 1.32, -0.48],
      ],
      [0.101, 0.328, 0.332, 0.007],
    );
    for (let j = 0; j < 3; j++) {
      fish.sweep(
        j === 0 ? apricot : aqua,
        [
          [k * 2.29, 2.13, 0.61 - j * 0.49],
          [3.24 * k, 0.49, 1.06 - j * 0.52],
          [3.17 * k, -0.28, 1.19 - j * 0.53],
          [k * 2.28, -1.82, 1.28 - j * 0.57],
        ],
        [0.058, 0.19, 0.21, 0.03],
      );
    }
    for (let j = 0; j < 16; j++) {
      const z = -0.71 - j * 0.221,
        y = 0.25 + 1.13 * sin(j * 0.427),
        r = Math.sqrt(
          Math.max(
            0.016,
            1 - ((z + 0.84) / 3.99) ** 2 - ((y - 0.34) / 2.81) ** 2,
          ),
        );
      fish.orb(
        j % 4 ? foam : apricot,
        k * 3.37 * r,
        y,
        z,
        j % 4 ? 0.105 : 0.199,
      );
    }
    const flipper = fish.joint(k * 2.58, -0.57, 0.02);
    fin(flipper, 3.93, 1.17, 0.22);
    fins.push(flipper);
  }
  const fluke = fish.joint(0, 0.26, -3.76);
  fluke.sweep(
    jade,
    [
      [0, 0, 0],
      [0, 0.17, -0.75],
      [0, 0, -1.69],
    ],
    [1.59, 1.12, 0.536],
  );
  const fan = fluke.joint(0, 0, -1.58);
  fin(fan, 3.48, 2.94, 0.46);
  const crest = fish.joint(0, 2.3, -1.32);
  crest.rotation.x = 0.66;
  fin(crest, 3.61, 1.44, 0.28);
  const rod = fish.joint(0, 2.45, 0.35);
  rod.sweep(
    deep,
    [
      [0, 0, 0],
      [0, 2.43, 0.94],
      [0, 3.52, 3.42],
      [0, 2.96, 5.31],
      [0, 1.78, 5.61],
    ],
    [0.252, 0.178, 0.129, 0.087, 0.163],
    1,
    42,
  );
  rod.orb(coral, 0, 1.83, 5.61, 0.38, 0.471, 0.389);
  const glow = rod.joint(0, 1.29, 5.61);
  glow.orb(light, 0, 0, 0, 0.64, 0.76, 0.64);
  glow.orb(lit(0xfffdee), -0.21, 0.14, 0.54, 0.22);
  glow.ring(apricot, 0, 0.52, 0, 0.431, 0.071, PI / 2);
  const pump = pearlPump(trap);
  return ({ time: t, progress: u, finale: f, rear }) => {
    const open = smooth(u, 0.03, 0.43) * (1 - smooth(u, 0.65, 0.91)),
      bite = smooth(u, 0.31, 0.68);
    const capture = smooth(f, 0.42, 1.09),
      rise = smooth(f, 1.13, 2.07),
      pop = smooth(f, 1.97, 2.044);
    pump(t, f);
    fish.scale.setScalar((1 - 0.46 * capture) * (1 - pop));
    fish.position.set(
      0,
      4.39 +
        0.33 * sin(t * 3) * (1 - bite) -
        1.41 * bite +
        0.72 * capture +
        4.13 * rise,
      // The lip extends 4.48 units past the head. Short vehicles also need
      // clearance around the cab as the lower jaw swings forward.
      Math.min(biteRange - rear - 2.56, biteRange - 6.35) * bite +
        0.53 * capture,
    );
    fish.rotation.set(
      -open * 0.174,
      0.095 * sin(4 * t) * (1 - bite) - 0.57 * sin(rise * PI * 2),
      0.062 * cos(t * 3) + rise * PI * 1.43,
    );
    fluke.rotation.y = 0.52 * sin(t * 6.3);
    fan.rotation.y = 0.53 * sin(t * 6.3 - 1.38);
    fins.forEach((fin, j) => {
      const k = sides[j];
      fin.rotation.set(
        0.13 * sin(t * 5),
        -k * (0.82 + 0.32 * cos(6 * t)),
        k * (1.16 + 0.29 * sin(6 * t)),
      );
    });
    jaw.rotation.x = 0.48 * open + 0.048 * (1 + cos(t * 7)) - 0.11 * bite;
    rod.rotation.z = 0.13 * sin(4 * t);
    rod.rotation.x = 0.17 * sin(PI * u * 2);
    glow.scale.setScalar(1 + 0.115 * sin(8 * t));
  };
};
