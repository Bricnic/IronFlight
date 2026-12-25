import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";
import { DT } from "../clock";
import type { Simulation } from "../simulation";
import type { Rig } from "./rig";
import type { Sculpt } from "./models";

export const STAR_RADIUS = 3.7;
const tips = Array.from({ length: 10 }, (_, i) => {
  const radius = i % 2 ? 1.81 : STAR_RADIUS;
  return new Vector3(
    Math.sin((i * Math.PI) / 5) * radius,
    0,
    Math.cos((i * Math.PI) / 5) * radius,
  );
});

// Separate, coplanar facets give a silver bevel without layering any faces.
export function silverStar(b: Sculpt) {
  const center = new Vector3();
  const face = (a: Vector3, v: Vector3, c: Vector3, color: number) => {
    const g = new BufferGeometry();
    g.setAttribute(
      "position",
      new Float32BufferAttribute([...a, ...v, ...c], 3),
    );
    g.computeVertexNormals();
    b.add(g, color);
  };
  for (let j = 0; j < 10; j++) {
    const a = tips[j],
      c = tips[(j + 1) % 10];
    const u = a.clone().multiplyScalar(0.82),
      v = c.clone().multiplyScalar(0.82);
    face(center, u, v, j % 2 ? 0xa6bdda : 0xf9ffff);
    face(u, a, c, 0xe8fbff);
    face(u, c, v, 0xe8fbff);
  }
}

function touchesStar(r: Rig, s: Simulation) {
  for (let i = 0; i < 4; i++) {
    if (!s.vehicle.wheelIsInContact(i)) continue;
    const q = s.vehicle.wheelContactPoint(i);
    if (!q) continue;
    const p = r.local(q);
    if (Math.abs(p.y) > 0.26) continue;
    // Check the same ten edges used by the visible star, allowing the tire
    // a little width. A jump over the star gives no boost.
    const j = Math.floor((Math.atan2(p.x, p.z) / Math.PI + 2) * 5) % 10;
    const a = tips[j],
      b = tips[(j + 1) % 10];
    const dx = b.x - a.x,
      dz = b.z - a.z;
    if ((p.x - a.x) * dz - (p.z - a.z) * dx >= -0.38 * Math.hypot(dx, dz))
      return true;
  }
  return false;
}

export class StarBoost {
  private last = -Infinity;
  private stars: Rig[];
  constructor(rigs: Rig[]) {
    this.stars = rigs.filter(
      (r) => r.p.kind === "silver-star" && r.p.enableHitbox !== false,
    );
  }
  reset() {
    this.last = -Infinity;
    for (const r of this.stars) r.occupied = false;
  }
  power(ticks: number) {
    return Math.min(1, Math.max(0, (2.5 - (ticks - this.last) * DT) / 1.5));
  }
  update(s: Simulation) {
    if (
      !this.stars.length ||
      s.status !== "driving" ||
      s.trackRun?.awaitingRespawn
    )
      return;
    const body = s.body.translation();
    for (const r of this.stars) {
      if (r.origin.distanceToSquared(body) > (STAR_RADIUS * r.scale + 5) ** 2) {
        r.occupied = false;
      } else if (!r.occupied && touchesStar(r, s)) {
        r.occupied = true;
        r.lastHit = s.journey.time;
        this.last = s.ticks;
      }
    }
  }
}
