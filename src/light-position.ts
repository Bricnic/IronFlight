import * as T from "three";
import { prefabY, type CustomSolid, type CustomPrefab } from "./custom-level";
type SourceObject = CustomSolid | CustomPrefab;
type Offset = { x: number; y: number; z: number };
function origin(p: SourceObject) {
  return new T.Vector3(p.x, "w" in p ? p.y : prefabY(p), p.z);
}
function orientation(p: SourceObject) {
  return new T.Quaternion().setFromEuler(
    new T.Euler(p.angle ?? 0, p.yaw ?? 0, p.roll ?? 0, "YXZ"),
  );
}
function size(p: SourceObject) {
  return "w" in p ? 1 : (p.resizeScale ?? 1) * (p.scale ?? 1);
}
// Store world-unit distances along the unscaled, unrotated local axes.
// No model bounding box is needed to reconstruct the position during play.
export function worldLightPosition(p: SourceObject, offset: Offset) {
  return new T.Vector3(offset.x, offset.y, offset.z)
    .multiplyScalar(size(p))
    .applyQuaternion(orientation(p))
    .add(origin(p));
}
export function localLightOffset(p: SourceObject, point: T.Vector3): Offset {
  const v = point
    .clone()
    .sub(origin(p))
    .applyQuaternion(orientation(p).invert())
    .divideScalar(size(p));
  return { x: v.x, y: v.y, z: v.z };
}
export function resizeSolidLight(
  s: CustomSolid,
  patch: Record<string, unknown>,
) {
  const offset = s.lightOffset;
  if (!offset) return;
  for (const [key, axis] of [
    ["w", "x"],
    ["h", "y"],
    ["d", "z"],
  ] as const) {
    const dim = patch[key];
    if (typeof dim === "number" && Number.isFinite(dim) && dim > 0)
      offset[axis] *= dim / s[key];
  }
}
