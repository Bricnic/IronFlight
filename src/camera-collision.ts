import { Plane, Vector3, type Object3D } from "three";
import type { CustomSolid } from "./custom-level";
import { solidQuaternion } from "./euler";
import { twiceArea } from "./solid-clip";

// A box or clipped prism is the intersection of its face half-spaces.
function obstacle(s: CustomSolid) {
  const w = s.w / 2,
    d = s.d / 2,
    h = s.h / 2;
  const outline = s.footprint ?? [
    { x: -w, z: -d },
    { x: w, z: -d },
    { x: w, z: d },
    { x: -w, z: d },
  ];
  const winding = Math.sign(twiceArea(outline));
  const rotation = solidQuaternion(s);
  const center = new Vector3(s.x, s.y, s.z);
  const face = (normal: Vector3, distance: number) => {
    normal.applyQuaternion(rotation);
    return new Plane(normal, -distance - normal.dot(center));
  };
  const planes = [
    face(new Vector3(0, 1, 0), h),
    face(new Vector3(0, -1, 0), h),
  ];
  let radius = 0;
  for (const [i, a] of outline.entries()) {
    const b = outline[(i + 1) % outline.length];
    const normal = new Vector3(b.z - a.z, 0, a.x - b.x)
      .normalize()
      .multiplyScalar(winding);
    planes.push(face(normal, normal.x * a.x + normal.z * a.z));
    radius = Math.max(radius, Math.hypot(a.x, h, a.z));
  }
  return { center, radius, planes };
}

const clearance = 0.35;
type Obstacle = ReturnType<typeof obstacle>;

function firstHit(walls: Obstacle[], start: Vector3, end: Vector3) {
  const reach = start.distanceTo(end) + clearance;
  let nearest = 1;
  let hit: Plane | undefined;
  for (const wall of walls) {
    if (wall.center.distanceToSquared(start) > (reach + wall.radius) ** 2)
      continue;
    let enter = 0,
      exit = nearest;
    let face: Plane | undefined;
    for (const plane of wall.planes) {
      // Leave space for the near plane. A wreck already pressed against
      // a wall can still pull the camera away from it.
      const from = plane.distanceToPoint(start);
      const a =
        from >= -1e-6 ? Math.max(1e-6, from - clearance) : from - clearance;
      const b = plane.distanceToPoint(end) - clearance;
      if (a > 0 && b > 0) {
        exit = -1;
        break;
      }
      if (a > 0 && a / (a - b) > enter) {
        enter = a / (a - b);
        face = plane;
      } else if (b > 0) exit = Math.min(exit, a / (a - b));
      if (enter >= exit) break;
    }
    if (face && enter < exit) {
      nearest = enter;
      hit = face;
    }
  }
  return hit && { plane: hit, fraction: nearest };
}

export class CameraCollision {
  private source?: readonly CustomSolid[];
  private walls: Obstacle[] = [];

  constrain(
    camera: Object3D,
    target: Vector3,
    solids?: readonly CustomSolid[],
    roll = 0,
  ) {
    if (this.source !== solids) {
      this.source = solids;
      this.walls = solids?.filter((s) => s.cameraCollision).map(obstacle) ?? [];
    }
    if (!this.walls.length) return;
    const end = camera.position;
    let hit = firstHit(this.walls, target, end);
    if (!hit) return;

    // Slide along the blocking face instead of zooming into the body.
    // Recheck the entire sightline after sliding around corners.
    for (let i = 0; i < 3 && hit; i++) {
      const plane = hit.plane;
      end.addScaledVector(
        plane.normal,
        clearance + 0.01 - plane.distanceToPoint(end),
      );
      if (i === 0 && end.distanceToSquared(target) < 25) {
        if (Math.abs(plane.normal.y) < 0.5) end.y = target.y + 5;
        else {
          const along = end.clone().sub(target).projectOnPlane(plane.normal);
          const length = along.length();
          if (length < 1e-3)
            along.set(0, 0, -1).projectOnPlane(plane.normal);
          end.addScaledVector(along.normalize(), 5 - length);
        }
      }
      hit = firstHit(this.walls, target, end);
    }
    if (hit) end.lerp(target, 1 - hit.fraction);
    camera.lookAt(target);
    if (roll) camera.rotateZ(roll);
    camera.updateMatrixWorld();
  }
}
