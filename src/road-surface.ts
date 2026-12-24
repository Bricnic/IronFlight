import { Euler, Matrix4 } from "three";
import { solidContainsXZ } from "./solid-clip";
import type { Position } from "./track-run";
export type Slab = Position & {
  footprint?: readonly { x: number; z: number }[];
  w: number;
  h: number;
  d: number;
  yaw?: number;
  angle?: number;
  roll?: number;
  kind: string;
  liquid?: boolean;
  enableHitbox?: boolean;
  enableHurtbox?: boolean;
  id?: string;
};

/** Old levels store only the slime material. An explicit editor value wins. */
export function isLiquid(s: { kind: string; liquid?: boolean }) {
  return s.liquid ?? s.kind === "slime";
}

// Intersect a vertical line with the oriented top face, including pitched ramps
// and banked roads. Work in the slab's local basis, like the physics collider.
export function slab(s: Slab) {
  const m = new Matrix4().makeRotationFromEuler(
    new Euler(s.angle ?? 0, s.yaw ?? 0, s.roll ?? 0, "YXZ"),
  ).elements;
  return (x: number, z: number) => {
    if (Math.abs(m[5]) < 0.01) return -Infinity;
    if (s.footprint && !solidContainsXZ(s, { x, z })) return -Infinity;
    const dx = x - s.x,
      dz = z - s.z;
    const dy = ((Math.sign(m[5]) * s.h) / 2 - dx * m[4] - dz * m[6]) / m[5];
    if (
      Math.abs(dx * m[0] + dy * m[1] + dz * m[2]) > s.w / 2 + 0.001 ||
      Math.abs(dx * m[8] + dy * m[9] + dz * m[10]) > s.d / 2 + 0.001
    )
      return -Infinity;
    return s.y + dy;
  };
}
