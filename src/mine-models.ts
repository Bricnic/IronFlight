import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeStaticChildren } from "./merge-meshes";
import { pbr } from "./materials";

const pi = Math.PI;
const paint = (color: number, metalness = 0.18, emissiveIntensity = 0) =>
  new T.MeshStandardMaterial({
    color,
    metalness,
    roughness: 0.42,
    emissive: color,
    emissiveIntensity,
  });
function tools(root: T.Group, simple = false) {
  function mesh(
    geo: T.BufferGeometry,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
  ) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    root.add(m);
    return m;
  }
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: T.Material,
  ) => mesh(new RoundedBoxGeometry(w, h, d, 2, 0.055), mat, x, y, z);
  const cyl = (
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    mat: T.Material,
    r2 = r,
  ) =>
    mesh(
      new T.CylinderGeometry(r, r2, h, simple ? 10 : 32, simple ? 1 : 3),
      mat,
      x,
      y,
      z,
    );
  const ball = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: T.Material,
  ) => {
    const m = mesh(
      new T.SphereGeometry(1, simple ? 10 : 28, simple ? 6 : 18),
      mat,
      x,
      y,
      z,
    );
    m.scale.set(w, h, d);
    return m;
  };
  const rod = (
    a: number[],
    b: number[],
    r: number,
    mat: T.Material,
    tip = r,
  ) => {
    const v = new T.Vector3(...a),
      delta = new T.Vector3(...b).sub(v);
    v.addScaledVector(delta, 0.5);
    const m = cyl(v.x, v.y, v.z, tip, delta.length(), mat, r);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
    return m;
  };
  return { mesh, box, cyl, ball, rod };
}

/** Local +Z is always the forward vector. Warning art faces approaching cars (-Z). */
export function mineModel(
  kind: string,
  lightColor?: number,
  simpleTorch = false,
) {
  const root = new T.Group();
  const { mesh, box, cyl, ball, rod } = tools(
    root,
    simpleTorch && kind === "mine-torch",
  );
  const iron = paint(0x283446, 0.82),
    brass = paint(0xe29633, 0.65, 0.1),
    black = paint(0x14101c),
    wood = paint(0x95482b),
    red = paint(0xe91616, 0.3, 0.32),
    ivory = paint(0xffedcb, 0.1, 0.5),
    green = paint(0x30da30, 0.24, 0.4),
    flame = paint(0xff680d, 0, 2);
  function skull(y: number, z: number) {
    ball(0, y, z, 0.63, 0.56, 0.13, ivory);
    for (const side of [-1, 1]) {
      ball(side * 0.235, y + 0.05, z - 0.116, 0.164, 0.175, 0.048, black);
      rod(
        [side * 0.63, y - 0.7, z + 0.065],
        [-side * 0.63, y + 0.55, z + 0.065],
        0.07,
        ivory,
      );
      box(side * 0.16, y - 0.53, z, 0.113, 0.29, 0.15, ivory);
    }
    box(0, y - 0.52, z, 0.115, 0.33, 0.17, ivory);
    ball(0, y - 0.21, z - 0.127, 0.069, 0.1, 0.04, black);
  }
  if (kind === "magic-portal" || kind === "magic-portal-exit") {
    const exit = kind === "magic-portal-exit";
    const glow = new T.MeshBasicMaterial({ color: exit ? 0xffc75a : 0x46fff7 });
    const crystal = paint(exit ? 0xff6f22 : 0x6935ff, 0.22, 1.5);
    const orbit = new T.Group();
    orbit.name = "portal-orbit";
    orbit.position.y = 4.6;
    root.add(orbit);
    const jewels = tools(orbit);
    for (const [radius, thickness, material] of [
      [6.34, 0.32, iron],
      [6.55, 0.13, brass],
      [6.03, 0.115, glow],
      [5.76, 0.055, crystal],
    ] as const)
      mesh(new T.TorusGeometry(radius, thickness, 12, 96), material, 0, 4.6, 0);
    for (let i = 0; i < 18; i++) {
      const theta = (2 * pi * i) / 18;
      const stone = jewels.mesh(
        new T.OctahedronGeometry(0.55, 1),
        i % 3 ? crystal : glow,
        6.37 * Math.cos(theta),
        6.37 * Math.sin(theta),
        0,
      );
      stone.scale.set(i % 3 ? 0.92 : 1.64, 0.66, 0.96);
      stone.rotation.z = theta;
    }
    // Tapering spiral trails leave the road and traffic ahead visible.
    for (let arm = 0; arm < 3; arm++)
      for (let i = 0; i < 17; i++) {
        const theta = (arm * 2 * pi) / 3 + i * 0.103;
        const r = 5.64 - i * 0.088;
        const size = 0.135 - i * 0.006;
        const mote = jewels.mesh(
          new T.IcosahedronGeometry(size),
          i % 2 ? glow : crystal,
          r * Math.cos(theta),
          r * Math.sin(theta),
          -0.1,
        );
        mote.scale.y = 1.62;
        mote.rotation.z = theta;
      }
    for (const sign of [-1, 1]) {
      box(sign * 5.22, 0.52, 0, 1.65, 1.06, 1.95, iron);
      box(sign * 5.22, 0.64, 0, 1.77, 0.18, 2.02, glow);
    }
  } else if (kind === "tnt-pile") {
    for (let layer = 0; layer < 3; layer++)
      for (let j = 0; j < 4 - layer; j++) {
        const x = (j - (3 - layer) / 2) * 0.91,
          y = 0.45 + layer * 0.79;
        cyl(x, y, 0, 0.43, 2.78, red).rotation.x = pi / 2;
        for (const s of [-1, 1])
          cyl(x, y, s * 0.87, 0.45, 0.26, iron).rotation.x = pi / 2;
        cyl(x, y, -1.403, 0.31, 0.025, wood).rotation.x = pi / 2;
      }
    box(0, 1.22, -1.48, 2.82, 1.03, 0.12, ivory);
    for (const x of [-0.86, 0.86]) {
      box(x, 1.52, -1.56, 0.68, 0.16, 0.05, red);
      box(x, 1.15, -1.56, 0.16, 0.59, 0.05, red);
    }
    for (const x of [-0.27, 0.27]) box(x, 1.22, -1.56, 0.13, 0.77, 0.05, red);
    box(0, 1.22, -1.56, 0.14, 0.83, 0.06, red).rotation.z = -0.61;
    rod([0.44, 2.25, 0], [0.9, 2.91, 0], 0.07, black);
    ball(0.9, 2.91, 0, 0.14, 0.2, 0.14, flame);
  } else if (kind === "nitro-barrel") {
    cyl(0, 1.75, 0, 1.28, 3.5, green);
    for (const y of [0.08, 0.92, 2.59, 3.49]) cyl(0, y, 0, 1.335, 0.14, iron);
    cyl(0.72, 3.57, 0.24, 0.23, 0.16, brass);
    box(0, 1.76, -1.24, 1.65, 1.58, 0.18, black);
    skull(1.83, -1.37);
  } else if (kind === "warning-sign") {
    box(0, 1.6, 0, 0.29, 3.6, 0.31, wood);
    for (const [size, z, mat] of [
      [2.43, 0, black],
      [2.22, -0.12, brass],
      [1.94, -0.24, red],
    ] as const)
      box(0, 2.92, z, size, size, 0.18, mat).rotation.z = pi / 4;
    skull(3, -0.39);
    for (const y of [1.94, 3.94]) ball(0, y, -0.35, 0.08, 0.08, 0.055, iron);
  } else if (
    kind === "mine-rubble" ||
    kind === "ore-cluster" ||
    kind === "mole-hole"
  ) {
    const rock = paint(0x786071),
      slate = paint(0x53445b);
    const count = kind === "mole-hole" ? 21 : 31;
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996,
        r = kind === "mole-hole" ? 1.55 : Math.sqrt(i / count) * 2.35;
      const size = kind === "mole-hole" ? 0.35 : 0.32 + 0.6 * (1 - i / count);
      const g = mesh(
        new T.DodecahedronGeometry(size, 1),
        i % 3 ? rock : slate,
        Math.cos(a) * r,
        kind === "mole-hole" ? 0.03 : size * 0.84,
        Math.sin(a) * r * (kind === "mine-rubble" ? 0.61 : 1),
      );
      g.scale.set(1, 0.72 + 0.42 * Math.sin(i * 8), 0.9);
      g.rotation.set(i * 0.16, a, i * 0.41);
    }
    if (kind === "ore-cluster") {
      const colors = [
        paint(0x2beed4, 0.32, 0.7),
        paint(0x9558ff, 0.4, 0.74),
        paint(0x3e96ff, 0.3, 0.78),
        paint(0xffad27, 0.42, 0.5),
      ];
      if (lightColor !== undefined) {
        // The editor light color sets a vein's dominant mineral. Preserve
        // highlights, small contrasting crystals and the unlit rock base.
        for (const [j, color] of colors.entries()) {
          color.color
            .setHex(lightColor)
            .offsetHSL(
              [0, 0.058, -0.047, 0.12][j],
              0,
              [0, 0.16, -0.08, 0.04][j],
            );
          color.emissive.copy(color.color);
        }
      }
      for (const color of colors) {
        color.flatShading = true;
        color.emissiveIntensity *= 0.61;
      }
      for (let i = 0; i < 12; i++) {
        const a = i * 2.4,
          h = 1.4 + 4.9 * (1 - i / 12);
        const geo = new T.LatheGeometry(
          [
            new T.Vector2(0.36, 0),
            new T.Vector2(0.58, h * 0.68),
            new T.Vector2(0.56, h * 0.76),
            new T.Vector2(0.004, h),
          ],
          6,
        );
        geo.computeVertexNormals();
        const m = mesh(
          geo,
          colors[i % 4],
          Math.cos(a) * 1.25,
          0.16,
          Math.sin(a) * 1.25,
        );
        m.rotation.set(Math.sin(a) * 0.47, a * 0.04, -Math.cos(a) * 0.47);
      }
    }
    if (kind === "mole-hole") {
      cyl(0, 0.035, 0, 1.48, 0.06, black);
      const mole = new T.Group();
      mole.name = "mole";
      root.add(mole);
      const m = tools(mole);
      const fur = paint(0x61332a);
      m.ball(0, 1.15, 0, 1.13, 1.55, 1, fur);
      m.ball(0, 1.9, -0.8, 0.65, 0.45, 0.5, paint(0xd29869));
      m.ball(0, 2.02, -1.21, 0.34, 0.24, 0.21, paint(0xee7183));
      for (const s of [-1, 1]) {
        m.ball(s * 0.48, 2.25, -0.74, 0.17, 0.2, 0.17, black);
        m.ball(s * 0.45, 2.32, -0.89, 0.05, 0.05, 0.05, ivory);
        m.ball(s * 0.88, 1.15, -0.63, 0.41, 0.44, 0.32, fur);
        for (let i = 0; i < 3; i++)
          m.rod(
            [s * (0.65 + i * 0.21), 1.12, -0.8],
            [s * (0.69 + i * 0.2), 1.52, -1.19],
            0.12,
            ivory,
            0.01,
          );
      }
      m.cyl(0, 2.55, 0, 0.97, 0.12, brass);
      m.ball(0, 2.57, 0, 0.8, 0.51, 0.78, brass);
      m.ball(0, 2.76, -0.72, 0.24, 0.24, 0.12, ivory);
    }
  } else if (kind === "millipede-wall") {
    const wall =
      typeof document === "undefined" ? wood : pbr("mine_fissure", 1);
    mesh(new T.BoxGeometry(2.4, 9, 13), wall, 0, 4.5, 0).rotation.y = pi / 2;
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4;
      const shard = mesh(
        new T.IcosahedronGeometry(0.45 + 0.18 * Math.cos(i), 3),
        i % 5 ? iron : flame,
        4.3 * Math.cos(a),
        4 + 3.2 * Math.sin(a),
        1.2,
      );
      shard.rotation.set(i * 0.3, i, 0.5);
      shard.scale.y = 1.65;
    }
  } else if (kind === "quarry-bluff") {
    // Strata on a weathered outcrop, with a wider talus skirt at its base.
    const stone =
      typeof document === "undefined"
        ? wood
        : pbr("mine_rock", 3, { color: 0xe4ad84, roughness: 0.83 });
    const gold =
      typeof document === "undefined"
        ? brass
        : pbr("mine_gold", 2, { color: 0xd1925e, roughness: 0.73 });
    for (let i = 0; i < 11; i++) {
      const geo = new T.DodecahedronGeometry(1, 3);
      const pos = geo.attributes.position;
      for (let j = 0; j < pos.count; j++) {
        const x = pos.getX(j),
          y = pos.getY(j),
          z = pos.getZ(j);
        const facet =
          1 + 0.065 * Math.cos(y * 18 + i) + 0.04 * Math.sin(x * 5 + z * 7);
        pos.setXYZ(
          j,
          x * facet,
          0.65 * y + 0.35 * Math.tanh(3.4 * y),
          z * facet,
        );
      }
      geo.computeVertexNormals();
      const a = i * 2.4,
        r = i === 0 ? 0 : 6.7 + Math.sin(i * 7);
      const height = i === 0 ? 12 : 3.2 + 3 * Math.cos(i * 3.71);
      const part = mesh(
        geo,
        i % 4 === 2 ? gold : stone,
        r * Math.sin(a),
        height - 2,
        r * Math.cos(a),
      );
      const width = i === 0 ? 9.3 : 5 + Math.sin(i * 9);
      part.scale.set(width, height + 3, width * 1.2);
      part.rotation.set(0.11 * Math.cos(a), a, 0.12 * Math.sin(a));
    }
  } else if (kind === "mine-torch") {
    box(0, 0, -0.37, 0.64, 1.45, 0.36, iron);
    rod([0, -0.52, -0.35], [0, 0.21, 0.83], 0.125, brass);
    cyl(0, 0.32, 0.83, 0.51, 0.65, iron, 0.27);
    for (const y of [0.16, 0.6])
      cyl(0, y, 0.83, y > 0.4 ? 0.55 : 0.42, 0.105, brass);
    const fire = new T.Group();
    fire.name = "flame";
    fire.position.set(0, 0.64, 0.83);
    root.add(fire);
    const f = tools(fire, simpleTorch);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4;
      f.ball(
        0.21 * Math.cos(a),
        0.51,
        0.21 * Math.sin(a),
        0.22,
        0.64 + 0.21 * Math.cos(i),
        0.21,
        flame,
      ).rotation.z = Math.sin(i) * 0.24;
    }
    f.ball(0, 0.85, 0, 0.24, 1, 0.23, paint(0xffcd47, 0, 4)).rotation.z = -0.17;
  } else if (kind === "mine-arch") {
    const timber =
      typeof document === "undefined"
        ? wood
        : pbr("bark_brown_01", 2, { color: 0xfab072, roughness: 0.78 });
    for (const s of [-1, 1]) {
      box(14 * s, 8, 0, 1.25, 18, 1.4, timber);
      box(10.9 * s, 14, 0, 1.1, 9, 1.1, timber).rotation.z = s * 0.78;
      for (const y of [1, 10, 16]) {
        box(14 * s, y, 0, 1.38, 1, 1.53, iron);
        for (const dx of [-0.4, 0.4])
          ball(14 * s + dx, y, -0.77, 0.12, 0.12, 0.09, brass);
      }
    }
    box(0, 17.2, 0, 30, 1.45, 1.6, timber);
    for (let i = -3; i <= 3; i++) {
      box(i * 3.6, 17.2, 0, 0.38, 1.6, 1.8, iron);
      cyl(i * 3.6, 16.1, 0, 0.2, 0.68, brass);
      ball(i * 3.6, 15.7, 0, 0.34, 0.46, 0.34, flame);
    }
  } else if (kind === "mine-train") {
    box(0, -0.52, 4, 6, 1, 18, iron);
    for (let i = 0; i < 19; i++)
      box(0, 0.04, -4.48 + i * 0.55, 5.81, 0.14, 0.53, wood);
    cyl(0, 2, 9.2, 1.83, 6.8, iron).rotation.x = pi / 2;
    for (const z of [6.3, 9, 12.4])
      cyl(0, 2, z, 1.89, 0.27, brass).rotation.x = pi / 2;
    cyl(0, 4.2, 11.5, 0.83, 2, black, 0.55);
    cyl(0, 5.22, 11.5, 0.95, 0.23, brass);
    box(0, 2.2, 5.2, 5.1, 4.6, 1.5, red);
    box(0, 4.6, 5.2, 5.7, 0.3, 2.3, iron);
    for (const s of [-1, 1]) {
      box(s * 1.2, 3.05, 4.43, 1.62, 1.8, 0.09, brass);
      box(s * 1.2, 3.05, 4.36, 1.37, 1.5, 0.07, black);
      for (let i = 0; i < 6; i++) {
        const z = i * 2.9 - 3.35;
        cyl(s * 2.65, -0.87, z, 1.19, 0.87, black).rotation.z = pi / 2;
        cyl(s * 3.12, -0.87, z, 0.94, 0.15, red).rotation.z = pi / 2;
        cyl(s * 3.25, -0.87, z, 0.29, 0.19, brass).rotation.z = pi / 2;
      }
      box(s * 3.38, -0.88, 3.9, 0.12, 0.19, 14.8, iron);
    }
  } else if (kind === "nightmare-centipede" || kind === "millipede") {
    const shell = paint(0x682240, 0.53, 0.12),
      edge = paint(0xf36a12, 0.55, 0.28);
    for (let i = 0; i < 12; i++) {
      const segment = new T.Group();
      segment.name = "segment-" + i;
      root.add(segment);
      const m = tools(segment);
      segment.position.set(0, i ? 1.5 : 1.96, -i * 1.6);
      segment.scale.setScalar(1 - i * 0.031);
      m.ball(0, 0, 0, 1.91, 1.46, 1.47, i ? shell : iron);
      m.ball(0, 0.29, -0.46, 2.06, 1.3, 1.09, edge);
      m.ball(0, 0.43, -0.28, 1.97, 1.27, 1.1, shell);
      m.rod([0, 1.53, -0.1], [0, 2.23, -0.71], 0.3, brass, 0.018);
      for (const s of [-1, 1]) {
        m.rod([s * 1.25, -0.2, 0], [s * 2.41, 0.21, 0.4], 0.24, edge, 0.17);
        m.rod([s * 2.41, 0.21, 0.4], [s * 2.99, -1.61, 0.8], 0.19, iron, 0.036);
        m.ball(s * 2.41, 0.21, 0.4, 0.27, 0.27, 0.27, brass);
        if (!i) {
          m.ball(s * 0.82, 0.36, 1.11, 0.53, 0.39, 0.34, flame);
          m.ball(s * 0.8, 0.35, 1.41, 0.118, 0.3, 0.08, black);
          m.rod(
            [s * 1.29, -0.4, 0.76],
            [s * 1.6, -0.79, 2.14],
            0.39,
            ivory,
            0.21,
          );
          m.rod(
            [s * 1.6, -0.79, 2.14],
            [s * 0.41, -0.71, 2.94],
            0.23,
            ivory,
            0.015,
          );
          m.rod(
            [s * 0.73, 1.14, 0.33],
            [s * 1.84, 2.64, 1.24],
            0.14,
            edge,
            0.042,
          );
        }
      }
    }
  }
  mergeStaticChildren(root);
  return root;
}
