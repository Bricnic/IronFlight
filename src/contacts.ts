import { Euler, Quaternion, Vector3 } from "three";
import type { CustomLevel, CustomSolid, CustomPrefab } from "./custom-level";
import { prefabY } from "./custom-level";
import type { Position } from "./track-run";

export const scriptFiles = [
  "mine-train.ts",
  "nightmare.ts",
  "shaft.ts",
] as const;
export function hurtSize(p: CustomPrefab) {
  const scale = p.scale ?? 1;
  const [w, h, d] = (
    {
      "nitro-barrel": [2.6, 3.6, 2.6],
      "tnt-pile": [4, 2.5, 3],
      "mole-hole": [3, 3, 3],
      "mine-rubble": [5, 2, 3],
      "warning-sign": [3, 4, 1],
      "millipede-wall": [5, 5, 5],
    } as Record<string, number[]>
  )[p.kind] ?? [4, 4, 4];
  return {
    w: p.hurtW ?? w * scale,
    h: p.hurtH ?? h * scale,
    d: p.hurtD ?? d * scale,
  };
}
export function touches(p: CustomPrefab, point: Position) {
  const { w, h, d } = hurtSize(p);
  const v = new Vector3(point.x - p.x, point.y - prefabY(p), point.z - p.z)
    .applyEuler(
      new Euler(-(p.angle ?? 0), -(p.yaw ?? 0), -(p.roll ?? 0), "ZXY"),
    )
    .divideScalar(p.resizeScale ?? 1);
  return (
    Math.abs(v.x) <= w / 2 + 1 &&
    Math.abs(v.y - h / 2) <= h / 2 + 1 &&
    Math.abs(v.z) <= d / 2 + 1.9
  );
}

/** Sweep the car center in the oriented trigger's local space. */
function crossed(s: CustomSolid, a: Position, b: Position) {
  const q = new Quaternion()
    .setFromEuler(new Euler(s.angle ?? 0, s.yaw ?? 0, s.roll ?? 0, "YXZ"))
    .invert();
  const local = (p: Position) =>
    new Vector3(p.x - s.x, p.y - s.y, p.z - s.z).applyQuaternion(q);
  const start = local(a),
    delta = local(b).sub(start);
  let lo = 0,
    hi = 1;
  for (const [axis, extent] of [
    ["x", s.w / 2 + 1],
    ["y", s.h / 2 + 0.8],
    ["z", s.d / 2 + 1.8],
  ] as const) {
    const x = start[axis],
      v = delta[axis];
    if (Math.abs(v) < 1e-8) {
      if (Math.abs(x) > extent) return false;
      continue;
    }
    const l = (-extent - x) / v,
      r = (extent - x) / v;
    lo = Math.max(lo, Math.min(l, r));
    hi = Math.min(hi, Math.max(l, r));
  }
  return lo <= hi;
}

export class Triggers {
  private pending: CustomSolid[];
  constructor(readonly level?: CustomLevel) {
    this.pending =
      level?.solids.filter((s) => s.kind === "trigger" && s.script) ?? [];
  }
  prefab(name: string) {
    return this.level?.prefabs.find((p) => p.name === name || p.id === name);
  }
  solid(name: string) {
    return this.level?.solids.find((p) => p.name === name || p.id === name);
  }
  step(a: Position, b: Position, fire: (s: CustomSolid) => void) {
    for (let i = this.pending.length - 1; i >= 0; i--) {
      const s = this.pending[i];
      if (crossed(s, a, b)) {
        this.pending.splice(i, 1);
        fire(s);
      }
    }
  }
}
