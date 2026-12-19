import { Plane, Quaternion, Vector3, type Ray } from "three";
import { prefabY, type CustomPrefab } from "./custom-level";
import { solidQuaternion } from "./euler";
import { FRAGILE_ICE_SIZE } from "./fragile-ice";

export function tilePitch(p: CustomPrefab) {
  if (p.kind === "rickety-plank" || p.kind === "fragile-ice")
    return FRAGILE_ICE_SIZE * (p.resizeScale ?? 1);
}

// A stroke is anchored to the copied prefab, including its elevation and
// local axes. Generate from integer cells, never accumulated world offsets.
export class PrefabStroke {
  private origin: Vector3;
  private rotation: Quaternion;
  private inverse: Quaternion;
  private plane: Plane;
  private occupied = new Set<string>();
  private last?: { x: number; z: number };
  constructor(
    source: CustomPrefab,
    existing: CustomPrefab[],
    private width: number,
    private depth: number,
  ) {
    this.origin = new Vector3(source.x, prefabY(source), source.z);
    this.rotation = solidQuaternion(source);
    this.inverse = this.rotation.clone().invert();
    this.plane = new Plane().setFromNormalAndCoplanarPoint(
      new Vector3(0, 1, 0).applyQuaternion(this.rotation),
      this.origin,
    );
    for (const p of existing) {
      if (p.kind !== source.kind) continue;
      const v = new Vector3(p.x, prefabY(p), p.z)
        .sub(this.origin)
        .applyQuaternion(this.inverse);
      if (Math.abs(v.y) > 0.01) continue;
      // A pre-existing, off-grid tile can overlap up to four cells.
      const x = v.x / width,
        z = v.z / depth;
      for (let i = Math.floor(x + 1e-5); i <= Math.ceil(x - 1e-5); i++)
        for (let j = Math.floor(z + 1e-5); j <= Math.ceil(z - 1e-5); j++)
          this.occupied.add(i + ":" + j);
    }
  }
  sample(ray: Ray) {
    const hit = ray.intersectPlane(this.plane, new Vector3());
    if (!hit || hit.distanceTo(ray.origin) > 2000) {
      this.last = undefined;
      return [];
    }
    hit.sub(this.origin).applyQuaternion(this.inverse);
    const x = Math.round(hit.x / this.width),
      z = Math.round(hit.z / this.depth);
    let { x: i, z: j } = this.last ?? { x, z };
    this.last = { x, z };
    const dx = Math.abs(x - i),
      dz = Math.abs(z - j);
    const cells: Vector3[] = [];
    // Walk crossed grid edges even if two pointer events are many cells apart.
    for (let a = 0, b = 0; ; ) {
      const key = i + ":" + j;
      if (!this.occupied.has(key)) {
        this.occupied.add(key);
        cells.push(
          new Vector3(i * this.width, 0, j * this.depth)
            .applyQuaternion(this.rotation)
            .add(this.origin),
        );
      }
      if (i === x && j === z) return cells;
      if ((2 * a + 1) * dz <= (2 * b + 1) * dx) {
        i += Math.sign(x - i);
        a++;
      } else {
        j += Math.sign(z - j);
        b++;
      }
    }
  }
}
