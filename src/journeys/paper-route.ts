import { Vector3 } from "three";
import type { CustomLevel } from "../custom-level";
import { isLiquid } from "../road-surface";

type Point = { x: number; y?: number; z: number };
type Segment = {
  start: number;
  length: number;
  origin: Vector3;
  yaw: number;
  pitch: number;
  width: number;
  bridge: boolean;
};
const { cos, sin, atan2, hypot, max, min } = Math;

// Distances follow the road, including the open spans crossed on moving folds.
// An editor road can use ordinary road/ramp solids in driving order.
export class PaperRoute {
  readonly segments: Segment[] = [];
  length = 0;
  constructor(level: CustomLevel) {
    const dry = level.solids.filter(
      (s) => s.enableHitbox !== false && !isLiquid(s),
    );
    const authored = dry.filter((s) => /^(line|bend|lip)-/.test(s.id));
    const roads = authored.length
      ? authored
      : dry.filter((s) => s.kind === "road" || s.kind === "ramp");
    let last: Vector3 | undefined;
    for (const s of roads.length
      ? roads
      : dry.filter((s) => s.kind === "ground")) {
      const yaw = s.yaw ?? 0,
        pitch = s.angle ?? 0;
      const axis = new Vector3(
        sin(yaw) * cos(pitch),
        -sin(pitch),
        cos(yaw) * cos(pitch),
      );
      const normal = new Vector3(
        sin(yaw) * sin(pitch),
        cos(pitch),
        cos(yaw) * sin(pitch),
      );
      const origin = new Vector3()
        .copy(s)
        .addScaledVector(normal, s.h / 2)
        .addScaledVector(axis, -s.d / 2);
      if (last && last.distanceTo(origin) > 0.5) {
        const gap = origin.clone().sub(last),
          length = gap.length();
        this.segments.push({
          start: this.length,
          length,
          origin: last,
          yaw: atan2(gap.x, gap.z),
          pitch: -atan2(gap.y, hypot(gap.x, gap.z)),
          width: s.w,
          bridge: true,
        });
        this.length += length;
      }
      this.segments.push({
        start: this.length,
        length: s.d,
        origin,
        yaw,
        pitch,
        width: s.w,
        bridge: false,
      });
      this.length += s.d;
      last = origin.clone().addScaledVector(axis, s.d);
    }
  }
  project(p: Point) {
    let distance = Infinity,
      at = 0;
    for (const s of this.segments) {
      const dx = p.x - s.origin.x,
        dz = p.z - s.origin.z;
      const z = dx * sin(s.yaw) + dz * cos(s.yaw),
        x = dx * cos(s.yaw) - dz * sin(s.yaw);
      const t = max(0, min(s.length, z / cos(s.pitch)));
      const y = p.y === undefined ? 0 : p.y - s.origin.y + t * sin(s.pitch);
      const d = x * x + (z - t * cos(s.pitch)) ** 2 + y * y;
      if (d < distance) {
        distance = d;
        at = s.start + t;
      }
    }
    return at;
  }
  frame(at: number, side = 0) {
    const s =
      this.segments.find((s) => s.start + s.length > at) ??
      this.segments.at(-1)!;
    const { yaw, pitch, width, bridge } = s;
    const t = at - s.start,
      d = t * cos(pitch);
    const point = s.origin.clone();
    point.x += sin(yaw) * d + cos(yaw) * side;
    point.y -= sin(pitch) * t;
    point.z += cos(yaw) * d - sin(yaw) * side;
    return { point, yaw, pitch, width, bridge };
  }
}
