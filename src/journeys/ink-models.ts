import * as T from "three";
import { Sculpt } from "./models";
import type { Painting } from "./ink";
const { cos, sin, PI } = Math;
const ink = 0x05040a,
  jet = 0x010104,
  slate = 0x252338,
  shine = 0x4b495e,
  paper = 0xfff6dd;
function lathe(b: Sculpt, c: number, profile: number[][]) {
  b.add(
    new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      40,
    ),
    c,
  );
}
export function brushModel(second = false) {
  const b = new Sculpt(),
    gold = 0xffc14b,
    red = second ? 0x007682 : 0xb32236;
  // Tapered lacquer handle, a loop, crimped ferrule and ink-soaked hairs.
  lathe(b, red, [
    [1.27, 6.6],
    [1.45, 7.8],
    [1.3, 10],
    [0.71, 18.6],
    [0.8, 19.6],
    [0.6, 20.2],
    [0, 20.4],
  ]);
  lathe(b, 0xf0ce86, [
    [0.01, 0.03],
    [0.67, 1.15],
    [1.32, 2.1],
    [1.56, 3.15],
    [1.42, 4.5],
    [0, 4.5],
  ]);
  lathe(b, ink, [
    [0.001, 0],
    [0.72, 1.15],
    [1.36, 2.08],
    [1.53, 2.75],
    [1.47, 2.84],
  ]);
  for (let j = 0; j < 34; j++) {
    const a = (2 * PI * j) / 34,
      h = 0.58 + 0.39 * sin(j * 7);
    b.oval(
      j % 4 ? ink : slate,
      0.096,
      h,
      0.096,
      1.48 * cos(a),
      2.63,
      1.48 * sin(a),
      0,
      8,
    );
  }
  b.drum(0xe3dfcf, 1.54, 2.42, 0, 5.55, 0, 0, 0, 1.32);
  for (const [y, r, h] of [
    [4.34, 1.62, 0.31],
    [4.86, 1.55, 0.15],
    [6.33, 1.47, 0.14],
    [6.76, 1.52, 0.4],
    [7.25, 1.44, 0.12],
    [10, 1.32, 0.16],
    [10.45, 1.31, 0.08],
    [18.5, 0.77, 0.24],
    [19.7, 0.8, 0.4],
  ])
    b.drum(gold, r, h, 0, y);
  for (let i = 0; i < 10; i++) {
    const a = (PI * i) / 5;
    b.oval(gold, 0.13, 0.55, 0.13, cos(a) * 1.4, 8.57, sin(a) * 1.4);
    b.oval(paper, 0.09, 0.12, 0.09, cos(a) * 1.39, 9.34, sin(a) * 1.39);
  }
  b.add(new T.TorusGeometry(0.55, 0.15, 10, 30), gold, 0, 20.78);
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.38,
    metalness: 0.17,
  });
  // Retain the lacquer and gold colors beyond the headlights on the night course.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      "#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.48;",
    );
  };
  const mesh = new T.Mesh(b.bake(), material);
  mesh.rotation.z = second ? -0.31 : 0.31;
  mesh.castShadow = true;
  return mesh;
}
function eyes(b: Sculpt, y: number, z: number, w: number, r = 0.23) {
  for (const side of [-1, 1]) {
    b.oval(paper, r, r * 1.36, r * 0.68, w * side, y, z);
    b.oval(jet, r * 0.43, r * 0.72, r * 0.4, w * side, y, z - r * 0.52);
  }
}
export function figure(kind: Painting) {
  const b = new Sculpt();
  switch (kind) {
    case "plane": {
      const tip = [0, 1.6, 3.2];
      for (const k of [-1, 1]) {
        const a = [k * 3.6, 1.93, -2.2],
          m = [k * 0.3, 1.54, -1.25],
          tail = [0, 0.5, -1.68];
        for (const [color, left, right] of [
          [ink, a, m],
          [slate, m, tail],
          [jet, tail, [0, 1.54, -1.25]],
        ] as const) {
          const g = new T.BufferGeometry();
          g.setAttribute(
            "position",
            new T.Float32BufferAttribute([...tip, ...left, ...right], 3),
          );
          g.computeVertexNormals();
          b.add(g, color);
        }
        b.box(shine, 0.08, 0.08, 4.48, k * 0.15, 1.58, 1, 0, -k * 0.068);
      }
      break;
    }
    case "tortoise":
      b.oval(ink, 2, 1.46, 2.35, 0, 1.52);
      b.oval(slate, 2.07, 0.3, 2.42, 0, 1.19);
      b.oval(jet, 1.54, 0.45, 1.84, 0, 1);
      for (let j = 0; j < 9; j++) {
        const angle = (j * PI * 2) / 9;
        b.add(
          new T.CylinderGeometry(0.59, 0.72, 0.25, 6),
          j % 2 ? slate : 0x191927,
          1.65 * sin(angle),
          2.29,
          1.9 * cos(angle),
          1.01,
          angle,
        );
      }
      b.drum(slate, 0.77, 0.18, 0, 2.94, 0, 0, 0, 0.63, 6);
      b.oval(ink, 0.75, 0.82, 1.08, 0, 1.75, 2.28);
      for (const k of [-1, 1]) {
        b.oval(paper, 0.21, 0.29, 0.21, k * 0.61, 1.92, 2.69);
        b.oval(jet, 0.13, 0.17, 0.11, k * 0.68, 1.92, 2.78);
      }
      break;
    case "hare":
      b.oval(ink, 1.17, 1.26, 1.44, 0, 1.55);
      b.oval(ink, 1.04, 1, 1.04, 0, 3, 0.51);
      for (const k of [-1, 1]) {
        b.oval(ink, 0.41, 1.5, 0.38, k * 0.6, 4.65, 0.53, -k * 0.21);
        b.oval(shine, 0.2, 1.14, 0.18, k * 0.61, 4.71, 0.24, -k * 0.21);
        b.oval(slate, 0.48, 0.77, 0.56, k, 1.27, -0.32);
        b.oval(ink, 0.42, 0.29, 1, k * 0.91, 0.48, 0.26);
        b.oval(paper, 0.18, 0.23, 0.15, k * 0.8, 3.12, 1.1);
        b.oval(jet, 0.12, 0.14, 0.09, k * 0.83, 3.12, 1.2);
      }
      b.oval(shine, 0.53, 0.5, 0.53, 0, 1.57, -1.4);
      b.oval(slate, 0.23, 0.15, 0.14, 0, 2.8, 1.53);
      break;
    case "ghost":
      b.oval(jet, 1.8, 1.86, 1.56, 0, 2.65);
      b.drum(jet, 1.91, 1.54, 0, 1.69, 0, 0, 0, 1.74);
      for (let j = 0; j < 10; j++)
        b.oval(
          jet,
          0.6,
          0.46 + 0.36 * cos(j * 2),
          0.62,
          1.33 * sin((j * PI) / 5),
          1,
          1.33 * cos((j * PI) / 5),
        );
      for (const k of [-1, 1])
        b.oval(ink, 0.55, 1.2, 0.61, 1.84 * k, 2.12, 0, k * 0.76);
      eyes(b, 2.98, -1.45, 0.62, 0.33);
      b.oval(paper, 0.33, 0.46, 0.13, 0, 1.98, -1.61);
      break;
    case "bomb":
      b.oval(jet, 1.83, 1.83, 1.83, 0, 1.84);
      b.oval(shine, 0.34, 0.52, 0.18, 0.85, 2.77, -1.29, -0.61);
      b.drum(slate, 0.65, 0.58, 0, 3.67);
      b.drum(ink, 0.72, 0.14, 0, 3.94);
      b.add(
        new T.TubeGeometry(
          new T.CatmullRomCurve3([
            new T.Vector3(0, 3.95, 0),
            new T.Vector3(0.42, 4.72, 0),
            new T.Vector3(1.3, 4.83, 0),
          ]),
          16,
          0.13,
          8,
        ),
        ink,
      );
      for (let i = 0; i < 5; i++)
        b.box(paper, 0.11, 1.1, 0.1, 1.35, 4.85, 0, 0, 0, (i * PI) / 5);
      eyes(b, 2, -1.68, 0.48, 0.28);
      break;
    case "gift":
      b.box(ink, 3, 2.65, 3, 0, 1.35);
      b.box(jet, 3.2, 0.56, 3.2, 0, 2.69);
      for (let j = 0; j < 2; j++)
        b.box(shine, 0.46, 3, 3.23, 0, 1.53, 0, 0, (j * PI) / 2);
      for (const k of [-1, 1])
        b.add(
          new T.TorusGeometry(0.59, 0.18, 8, 24).scale(1, 0.66, 1),
          slate,
          k * 0.57,
          3.5,
          0,
          0,
          0,
          k * 0.55,
        );
      b.oval(ink, 0.39, 0.35, 0.43, 0, 3.16);
      break;
  }
  return b.bake();
}
export function limbs(kind: "gift" | "tortoise", side: number) {
  const b = new Sculpt();
  if (kind === "gift") {
    b.drum(ink, 0.23, 1.48, 0.81 * side, -0.49);
    b.oval(ink, 0.43, 0.32, 0.65, 0.81 * side, -1.11, -0.18);
    b.add(
      new T.ConeGeometry(0.42, 1.49, 16),
      ink,
      1.24 * side,
      3.51,
      0,
      0,
      0,
      -0.29 * side,
    );
    b.oval(paper, 0.34, 0.17, 0.09, side * 0.7, 2, -1.54, -side * 0.38);
    for (let i = 0; i < 3; i++)
      b.add(
        new T.ConeGeometry(0.13, 0.35, 6),
        paper,
        side * (0.15 + i * 0.25),
        1.09,
        -1.54,
        PI,
      );
  } else {
    for (const k of [-1, 1])
      b.oval(ink, 0.56, 0.72, 0.71, side * 1.36, 0.73, k * 1.41);
  }
  return b.bake();
}
