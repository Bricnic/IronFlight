import * as T from "three";
import {
  type Director,
  Model,
  metal,
  lit,
  ceramic,
  cos,
  sin,
  PI,
  tau,
  sides,
  smooth,
  platform,
} from "./model";
const red = ceramic(0xb72128),
  ox = ceramic(0x57162b),
  gold = metal(0xffb42e),
  ink = 0x200f27,
  cream = ceramic(0xffe2a0),
  amber = lit(0xffc32b),
  lapis = ceramic(0x1654ab),
  turquoise = lit(0x48fff5);

// A single continuous skin. Each rib is perpendicular to the local tangent.
// Pattern and scale relief travel with the skin as the spine changes shape.
function spine(hull: Model) {
  const rings = 128,
    slices = 48,
    count = (rings + 1) * slices;
  const geo = new T.BufferGeometry(),
    indices: number[] = [];
  const p = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(
    T.DynamicDrawUsage,
  );
  const rgb = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const radii: number[] = [];
  const color = new T.Color();
  for (let i = 0; i <= rings; i++) {
    const u = i / rings;
    for (let j = 0; j < slices; j++) {
      const a = (j * tau) / slices,
        side = cos(a),
        belly = side < -0.47;
      const diamond = cos(i * 0.86) + cos(4 * a);
      const outline = diamond > 1.12 || side < -0.36;
      const base = belly
        ? i % 4 === 2
          ? 0xc07028
          : 0xffd478
        : diamond > 1.49
          ? 0x321626
          : outline
            ? 0xffa527
            : side > 0
              ? 0xa31428
              : 0xd63124;
      const relief = sin((j * PI) / 2 + (i % 2) * PI) * 0.042;
      const k = i * slices + j;
      color.setHex(base).multiplyScalar(0.94 + relief * 3.4);
      rgb.setXYZ(k, color.r, color.g, color.b);
      radii.push((0.04 + 1.04 * Math.pow(sin(u * 2.22), 0.89)) * (1 + relief));
      if (i) {
        const n = i * slices + ((j + 1) % slices);
        indices.push(k - slices, n - slices, k, n - slices, n, k);
      }
    }
  }
  geo.setIndex(indices);
  geo.setAttribute("position", p);
  geo.setAttribute("color", rgb);
  const skin = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      roughness: 0.33,
      metalness: 0.19,
      vertexColors: true,
      side: T.DoubleSide,
    }),
  );
  skin.castShadow = true;
  skin.frustumCulled = false;
  hull.add(skin);
  const points = Array.from({ length: 15 }, () => new T.Vector3());
  const curve = new T.CatmullRomCurve3(points);
  const center = new T.Vector3(),
    forward = new T.Vector3(),
    axis = new T.Vector3(),
    right = new T.Vector3();
  return (t: number, x: number, y: number, z: number, lunge: number) => {
    for (let j = 0; j <= 10; j++) {
      const v = j / 10;
      points[j].set(
        (2.24 - v * 0.66) * sin(t + j * 1.02) * (1 - v * 0.45),
        0.18 + 0.94 * Math.pow(v, 0.63),
        -21 + j * 1.79,
      );
    }
    points[11].set(0.61 * sin(t + 11), 1.51, -1.1);
    points[12].set(x - 0.65, 2.34 + lunge * 0.14, -0.08 + lunge * 0.97);
    points[13].set(x - 0.13, y - 1.65, z - 1.09);
    points[14].set(x, y, z);
    axis.set(0, 1, 0);
    for (let j = 0; j <= rings; j++) {
      curve.getPoint(j / rings, center);
      curve.getTangent(j / rings, forward);
      right.crossVectors(axis, forward).normalize();
      axis.crossVectors(forward, right).normalize();
      for (let k = 0; k < slices; k++) {
        const i = j * slices + k,
          r = radii[i],
          a = (k * tau) / slices,
          b = r * cos(a),
          s = r * sin(a);
        p.setXYZ(
          i,
          center.x + b * axis.x + s * right.x,
          center.y + b * axis.y + s * right.y,
          center.z + b * axis.z + s * right.z,
        );
      }
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  };
}
function bottle(g: Model) {
  const shape = [
    [0, 0.24],
    [1.76, 0.24],
    [2.06, 0.48],
    [1.91, 0.76],
    [2.97, 1.51],
    [3.34, 2.43],
    [3.21, 3.48],
    [2.65, 4.29],
    [1.55, 4.94],
    [0.98, 5.6],
    [0.93, 6.69],
    [1.29, 7.04],
    [1.28, 7.41],
    [0.83, 7.41],
    [0.74, 6.21],
  ];
  g.shape(
    lapis,
    new T.LatheGeometry(
      shape.map(([r, h]) => new T.Vector2(r, h)),
      64,
    ),
  );
  for (const [r, h] of [
    [2.04, 0.49],
    [3.1, 1.83],
    [3.27, 3.29],
    [1.23, 5.27],
    [1.02, 5.68],
    [0.99, 6.61],
    [1.28, 7.06],
    [1.31, 7.38],
  ])
    g.ring(gold, 0, h, 0, r, 0.11, PI / 2);
  for (let j = 0; j < 16; j++) {
    const a = (j * tau) / 16,
      k = g.joint();
    k.rotation.y = a;
    k.box(gold, 0, 2.57, 3.32, 0.92, 0.92, 0.093, 0.04, 0, 0, PI / 4);
    k.box(
      j % 2 ? lapis : turquoise,
      0,
      2.57,
      3.4,
      0.56,
      0.56,
      0.1,
      0.04,
      0,
      0,
      PI / 4,
    );
    k.sweep(
      gold,
      [
        [0, 3.25, 3.19],
        [0, 4.15, 2.79],
        [0, 4.7, 2.05],
        [0, 5.36, 1.07],
      ],
      [0.065, 0.105, 0.08, 0.04],
      1,
      10,
      6,
    );
  }
  for (const k of sides) {
    g.sweep(
      gold,
      [
        [k * 2.58, 4, 0],
        [k * 3.84, 5, 0],
        [k * 3.35, 6.07, 0],
        [k * 1.06, 5.62, 0],
      ],
      [0.27, 0.16, 0.22, 0.25],
    );
    g.orb(turquoise, k * 3.67, 5.67, 0, 0.28);
  }
}
export const cobra: Director = (body, trap) => {
  const hull = body.joint(),
    neck = hull.joint(),
    head = neck.joint(),
    jaw = head.joint(0, -0.48, 0.51);
  const slither = spine(hull);
  const hood = neck.joint(0, -1, -0.51);
  for (let k of sides) {
    // A broad flared hood with fluted scales and a pair of false eyes.
    const lobe = hood.joint();
    lobe.rotation.z = -k * 0.39;
    lobe.orb(gold, 1.29 * k, -0.21, -0.03, 1.79, 2.86, 0.53, 0, 0, 0, 32);
    lobe.orb(ox, 1.29 * k, -0.21, -0.04, 1.68, 2.77, 0.58, 0, 0, 0, 32);
    for (let j = -6; j <= 6; j++) {
      const y = j * 0.365,
        r = Math.sqrt(1 - (y / 2.7) ** 2);
      lobe.orb(
        j % 2 ? red : ox,
        1.36 * k,
        y - 0.2,
        0.12,
        1.54 * r,
        0.275,
        0.54 * r,
        0,
        0,
        k * 0.24,
        14,
      );
    }
    for (const s of sides) {
      lobe.orb(ink, 1.69 * k, 0.15, s * 0.54, 0.82, 1.14, 0.22, 0, 0, k * 0.17);
      lobe.ring(
        gold,
        1.69 * k,
        0.16,
        s * 0.739,
        0.56,
        0.095,
        0,
        0,
        0.15 * k,
        1.37,
      );
      lobe.orb(amber, 1.69 * k, 0.16, s * 0.76, 0.27, 0.38, 0.045, 0, 0, 0, 16);
    }
  }
  for (let i = 0; i < 6; i++)
    neck.orb(
      i % 2 ? cream : gold,
      0,
      -0.46 - i * 0.43,
      0.68 - i * 0.231,
      1.03 - i * 0.034,
      0.34,
      0.39,
      0.14,
    );
  head.orb(red, 0, 0.12, 0.41, 1.58, 1.03, 1.71, 0.06, 0, 0, 40);
  head.orb(red, 0, 0.05, 1.65, 1.29, 0.61, 1.17, 0.04, 0, 0, 36);
  head.orb(ink, 0, -0.43, 1.46, 1.34, 0.24, 1.31);
  jaw.orb(cream, 0, -0.29, 0.88, 1.24, 0.31, 1.38);
  jaw.orb(ox, 0, -0.1, 0.94, 1.13, 0.22, 1.31);
  for (let k of sides) {
    head.orb(ink, k * 1.13, 0.52, 1.35, 0.57, 0.63, 0.61);
    head.orb(amber, k * 1.18, 0.57, 1.55, 0.46, 0.47, 0.51);
    head.orb(ink, k * 1.38, 0.55, 1.965, 0.12, 0.41, 0.1, 0, 0.47 * k);
    head.orb(0xffffff, k * 1.34, 0.73, 2.028, 0.057);
    head.sweep(
      gold,
      [
        [k * 0.63, 0.61, 2.05],
        [k * 1.2, 1.04, 1.46],
        [k * 1.58, 0.97, 0.47],
        [k * 1.6, 0.85, -0.47],
      ],
      [0.07, 0.18, 0.23, 0],
    );
    head.orb(ink, k * 0.54, 0.23, 2.64, 0.11, 0.16, 0.19, 0.48);
    head.sweep(
      cream,
      [
        [k * 0.81, -0.29, 2.15],
        [k * 0.85, -0.88, 2.36],
        [k * 0.72, -1.61, 2.25],
        [k * 0.63, -1.95, 1.86],
      ],
      [0.24, 0.19, 0.11, 0.005],
    );
    for (let j = 0; j < 5; j++)
      head.shaft(
        cream,
        [k * 1.15, -0.44, 0.44 + j * 0.28],
        [k * 1.17, -0.8, 0.44 + j * 0.28],
        0.105,
        0.006,
        10,
      );
    jaw.sweep(
      0xf1375a,
      [
        [0, -0.03, 1.7],
        [0, -0.15, 2.72],
        [k * 0.41, -0.32, 3.36],
      ],
      [0.086, 0.062, 0],
    );
  }
  head.box(gold, 0, 1.086, 0.57, 0.73, 0.16, 0.86, 0.06, 0, 0.73);
  head.orb(turquoise, 0, 1.17, 0.57, 0.22, 0.14, 0.25);
  platform(trap, gold);
  bottle(trap);
  const stopper = trap.joint();
  stopper.shaft(0x884422, [0, -0.97, 0], [0, 0.72, 0], 0.79, 1.19);
  for (const y of [-0.46, 0, 0.65])
    stopper.ring(gold, 0, y, 0, y === 0.65 ? 1.16 : 0.98, 0.104, PI / 2);
  stopper.orb(turquoise, 0, 1.32, 0, 0.69);
  const magic = trap.joint(0, 7.4, 0);
  for (let j = 0; j < 3; j++) {
    const points: import("./model").Point[] = [];
    for (let i = 0; i <= 24; i++) {
      const a = i * 0.35 + (j * tau) / 3,
        r = 0.68 + i * 0.17;
      points.push([r * sin(a), i * 0.26, r * cos(a)]);
    }
    magic.sweep(
      j ? turquoise : gold,
      points,
      [0.025, 0.085, 0.034, 0],
      1,
      62,
      6,
    );
  }
  return ({ time: t, attack: u, finale: f, rear }) => {
    const lunge = smooth(u, 0.43, 0.96),
      rearUp = sin(PI * smooth(u, 0, 0.73));
    const x = 1.31 * sin(t * 2.94) * (1 - lunge),
      y = 5.42 + 0.34 * sin(3 * t) + rearUp * 1.57 - lunge * 1.89,
      z = 0.72 + (11 - rear - 2.81 - 0.72) * lunge;
    neck.position.set(x, y, z);
    neck.rotation.y = -0.24 * sin(t * 2.94) * (1 - lunge);
    head.rotation.x = -0.21 - 0.17 * rearUp + 0.47 * lunge;
    jaw.rotation.x = 0.19 + 0.14 * sin(t * 3) + 0.71 * sin(PI * u);
    hood.rotation.x = 0.29 + 0.11 * sin(t * 4);
    hood.scale.x = 1 + 0.15 * rearUp;
    slither(t * 5.21, x, y, z, lunge);
    const pull = smooth(f, 0.74, 2.03),
      lift = smooth(f, 0.19, 0.87);
    hull.position.y = 7.52 * lift;
    hull.rotation.y = pull * PI * 4;
    hull.rotation.x = 0.7 * sin(pull * PI);
    hull.scale.set(1 - pull, 1 - pull ** 3, 1 - pull);
    hull.visible = f < 2.04;
    magic.scale.setScalar((0.32 + 0.68 * lift) * (1 - smooth(f, 1.83, 2.1)));
    magic.rotation.y = t * 3.2;
    stopper.position.y =
      7.86 + 5.65 * smooth(f, 0, 0.48) * (1 - smooth(f, 1.83, 2.29));
    stopper.rotation.z = 0.5 * sin(PI * smooth(f, 0, 0.58));
  };
};
