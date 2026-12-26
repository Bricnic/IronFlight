import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type Point = [number, number, number];
export const { sin, cos, PI } = Math;
export const tau = 2 * PI,
  sides = [-1, 1] as const;
export const smooth = (t: number, from = 0, to = 1) => {
  const f = T.MathUtils.clamp((t - from) / (to - from), 0, 1);
  return f * f * (3 - 2 * f);
};
export const metal = (color: number) => color | 0x1000000;
export const lit = (color: number) => color | 0x2000000;
export const ceramic = (color: number) => color | 0x3000000;
const point = (p: Point) => new T.Vector3(...p);
export type Frame = {
  time: number;
  attack: number;
  progress: number;
  finale: number;
  stride: number;
  rear: number;
  lift: number;
};
export type Director = (body: Model, trap: Model) => (frame: Frame) => void;

// Each joint owns batches by surface finish. The geometry stays on the GPU
// through retries, portal transit, capture and the victory sequence.
export class Model extends T.Group {
  private batches = new Map<number, T.BufferGeometry[]>();
  joint(x = 0, y = 0, z = 0) {
    const part = new Model();
    part.position.set(x, y, z);
    this.add(part);
    return part;
  }
  shape(
    paint: number,
    g: T.BufferGeometry,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    g.deleteAttribute("uv");
    g.applyMatrix4(
      new T.Matrix4()
        .makeRotationFromEuler(new T.Euler(rx, ry, rz, "YXZ"))
        .setPosition(x, y, z),
    );
    const color = new T.Color(paint & 0xffffff);
    const rgb = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i);
    g.setAttribute("color", new T.BufferAttribute(rgb, 3));
    if (!g.index)
      g.setIndex(Array.from({ length: rgb.length / 3 }, (_, i) => i));
    const finish = paint >>> 24;
    if (!this.batches.has(finish)) this.batches.set(finish, []);
    this.batches.get(finish)!.push(g);
  }
  orb(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    rx = 0,
    ry = 0,
    rz = 0,
    n = 24,
  ) {
    this.shape(
      c,
      new T.SphereGeometry(1, n, Math.max(6, Math.ceil(n * 0.625))).scale(
        w,
        h,
        d,
      ),
      x,
      y,
      z,
      rx,
      ry,
      rz,
    );
  }
  box(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    bevel = 0.06,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    this.shape(
      c,
      bevel
        ? new RoundedBoxGeometry(w, h, d, 2, bevel)
        : new T.BoxGeometry(w, h, d),
      x,
      y,
      z,
      rx,
      ry,
      rz,
    );
  }
  ring(
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    width: number,
    rx = 0,
    ry = 0,
    rz = 0,
    sy = 1,
    n = 48,
  ) {
    this.shape(
      c,
      new T.TorusGeometry(r, width, 10, n).scale(1, sy, 1),
      x,
      y,
      z,
      rx,
      ry,
      rz,
    );
  }
  shaft(c: number, base: Point, end: Point, r: number, tip = r, n = 24) {
    const a = point(base),
      b = point(end),
      delta = b.clone().sub(a),
      center = a.lerp(b, 0.5);
    const g = new T.CylinderGeometry(tip, r, delta.length(), n);
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        delta.normalize(),
      ),
    );
    this.shape(c, g, center.x, center.y, center.z);
  }
  // A smooth tapered sweep, with optional flattened cross-section for fins.
  sweep(
    c: number,
    path: Point[],
    radius: number[],
    flat = 1,
    steps = 20,
    sides = 12,
    up: Point = [0, 1, 0],
  ) {
    const curve = new T.CatmullRomCurve3(path.map(point));
    const pos: number[] = [],
      indices: number[] = [];
    let normal = point(up);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        center = curve.getPoint(t),
        axis = curve.getTangent(t);
      if (Math.abs(normal.dot(axis)) > 0.995)
        normal.set(
          Math.abs(axis.x) < 0.9 ? 1 : 0,
          0,
          Math.abs(axis.x) < 0.9 ? 0 : 1,
        );
      const side = normal.clone().cross(axis).normalize();
      normal = axis.clone().cross(side).normalize();
      const u = t * (radius.length - 1),
        j = Math.floor(u);
      const r = Math.max(
        0.001,
        T.MathUtils.lerp(radius[j], radius[j + 1] ?? radius[j], u - j),
      );
      for (let k = 0; k < sides; k++) {
        const a = (tau * k) / sides;
        const v = center
          .clone()
          .addScaledVector(side, r * cos(a))
          .addScaledVector(normal, r * flat * sin(a));
        pos.push(v.x, v.y, v.z);
        const l = i * sides + k,
          m = i * sides + ((k + 1) % sides);
        if (i) indices.push(l - sides, m - sides, l, m - sides, m, l);
      }
    }
    for (let j = 1; j < sides - 1; j++) {
      const n = steps * sides;
      indices.push(0, j + 1, j, n, n + j, n + j + 1);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    this.shape(c, g);
  }
  bake(materials = new Map<number, T.Material>()) {
    for (const part of this.children)
      if (part instanceof Model) part.bake(materials);
    for (const [finish, parts] of this.batches) {
      if (!materials.has(finish))
        materials.set(
          finish,
          finish === 2
            ? new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
            : new T.MeshStandardMaterial({
                vertexColors: true,
                roughness: [0.56, 0.27, 1, 0.19][finish],
                metalness: [0.06, 0.68, 0, 0.16][finish],
                emissive: 0x0c0d17,
                side: T.DoubleSide,
              }),
        );
      const mesh = new T.Mesh(mergeGeometries(parts)!, materials.get(finish));
      mesh.castShadow = finish !== 2;
      mesh.receiveShadow = true;
      this.add(mesh);
      parts.forEach((g) => g.dispose());
    }
    this.batches.clear();
  }
  dispose() {
    const materials = new Set<T.Material>();
    this.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose();
        materials.add(o.material);
      }
    });
    materials.forEach((m) => m.dispose());
  }
}

export function platform(g: Model, accent: number) {
  const iron = metal(0x253044),
    warning = lit(0xff5933);
  g.box(iron, 0, 0.085, 0, 14, 0.18, 11.6, 0.08);
  g.box(metal(0x50546a), 0, 0.192, 0, 13.55, 0.07, 10.97, 0.03);
  for (let k of sides) {
    g.box(warning, 6.86 * k, 0.221, 0, 0.16, 0.09, 11.36, 0.025);
    g.box(warning, 0, 0.23, k * 5.61, 13.6, 0.07, 0.14, 0.02);
    for (let j = -7; j <= 7; j++)
      g.box(
        j % 3 ? accent : warning,
        j * 0.87,
        0.24,
        k * 4.96,
        0.48,
        0.06,
        0.98,
        0.015,
        0,
        0.42,
      );
    for (let j = -4; j <= 4; j++)
      g.shaft(iron, [6.32 * k, 0.22, j], [6.32 * k, 0.32, j], 0.115, 0.105, 6);
  }
}
