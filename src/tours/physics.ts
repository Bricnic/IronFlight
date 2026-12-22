import RAPIER from "@dimforge/rapier3d-compat";
import { Matrix4, Quaternion, Vector3 } from "three";
import { geometries, type SceneryProp, type Stamp } from "./kit";

const transform = new Matrix4(),
  center = new Vector3(),
  rotation = new Quaternion(),
  size = new Vector3();
const desc = RAPIER.ColliderDesc;

function shape(part: Stamp) {
  const { x, y, z } = size;
  const round = Math.abs(x - z) < 1e-5;
  if (part.shape === "slab") return desc.cuboid(x / 2, y / 2, z / 2);
  if (part.shape === "tube" && round) return desc.cylinder(y / 2, x / 2);
  if (part.shape === "orb" && round && Math.abs(x - y) < 1e-5)
    return desc.ball(x / 2);
  // Rounded blocks, tapered trunks, rocks, ellipsoids and other convex
  // models use the actual mesh vertices. Scale in local space before yaw.
  const points = geometries[part.shape].getAttribute("position");
  const vertices = new Float32Array(points.count * 3);
  for (let i = 0; i < points.count; i++) {
    vertices[3 * i] = points.getX(i) * x;
    vertices[3 * i + 1] = points.getY(i) * y;
    vertices[3 * i + 2] = points.getZ(i) * z;
  }
  if (part.shape === "hoop") {
    // The anchor's eye is a physical ring. Keep the hole open.
    return desc.trimesh(vertices, Uint32Array.from(geometries.hoop.index!.array));
  }
  if (part.shape === "stone") {
    // Subdividing the dodecahedron creates shallow concavities. Keep its
    // triangle faces, especially on the large rock formations by the road.
    return desc.trimesh(
      vertices,
      Uint32Array.from({ length: points.count }, (_, i) => i),
    );
  }
  return desc.convexHull(vertices)!;
}

function locate(part: Stamp) {
  transform.multiplyMatrices(part.parent.matrixWorld, part.local);
  transform.decompose(center, rotation, size);
}

// Used only to stream physics, never as the contact test. Leave room for
// rotating parts and the moving cargo on the 21 m conveyor sections.
function range(prop: SceneryProp) {
  prop.node.updateMatrixWorld(true);
  let radius = 0;
  for (const part of prop.parts) {
    locate(part);
    radius = Math.max(
      radius,
      Math.hypot(center.x - prop.pose.x, center.z - prop.pose.z) +
        size.length() / 2,
    );
  }
  if (prop.attack) return radius + 36 * Math.max(1, prop.node.scale.x);
  return radius + (prop.animate ? 30 : 18);
}

export class SceneryPhysics {
  private readonly nearby = new Map<SceneryProp, RAPIER.Collider[]>();
  readonly solids = new Set<number>();
  private readonly lastRoot = new WeakMap<SceneryProp, Matrix4>();
  private readonly sensors = new Map<number, SceneryProp>();
  private readonly regions: { prop: SceneryProp; radius: number }[];
  private readonly last = new Vector3(Infinity, 0, Infinity);

  constructor(
    private world: RAPIER.World,
    props: SceneryProp[],
    private kinds: Map<number, string>,
  ) {
    this.regions = props
      .filter((p) => p.mode !== "intangible")
      .map((prop) => ({ prop, radius: range(prop) }));
  }

  // A landing can be outside the streamed physics radius. Check the
  // individual scenery parts there as well, using oriented bounds.
  overlapsBox(at: RAPIER.Vector, yaw: RAPIER.Rotation, box: RAPIER.Cuboid) {
    const reach = Math.hypot(box.halfExtents.x, box.halfExtents.z);
    for (const { prop, radius } of this.regions) {
      if (prop.brokenAt !== undefined ||
          Math.hypot(prop.pose.x-at.x, prop.pose.z-at.z) > radius+reach) continue;
      for (const part of prop.parts) {
        locate(part);
        const bounds = new RAPIER.Cuboid(size.x/2, size.y/2, size.z/2);
        if (box.intersectsShape(at, yaw, bounds, center, rotation)) return true;
      }
    }
    return false;
  }

  private create(prop: SceneryProp) {
    const sensor = prop.mode === "destructible" || prop.mode === "lethal";
    const colliders = prop.parts.map((part) => {
      locate(part);
      const d = shape(part)
        .setTranslation(center.x, center.y, center.z)
        .setRotation(rotation);
      if (sensor)
        d.setSensor(true).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
      else
        d.setFriction(0.7).setActiveHooks(
          RAPIER.ActiveHooks.FILTER_CONTACT_PAIRS,
        );
      const collider = this.world.createCollider(d);
      if (sensor) this.sensors.set(collider.handle, prop);
      else {
        this.solids.add(collider.handle);
        this.kinds.set(collider.handle, "barrier");
      }
      return collider;
    });
    if (prop.animate) this.lastRoot.set(prop, prop.node.matrixWorld.clone());
    this.nearby.set(prop, colliders);
  }

  private remove(prop: SceneryProp) {
    for (const c of this.nearby.get(prop)!) {
      this.solids.delete(c.handle);
      this.sensors.delete(c.handle);
      this.kinds.delete(c.handle);
      this.world.removeCollider(c, false);
    }
    this.nearby.delete(prop);
  }

  before(position: RAPIER.Vector, time: number) {
    // Hysteresis avoids rebuilding colliders when driving along a boundary.
    if (
      (this.last.x - position.x) ** 2 + (this.last.z - position.z) ** 2 >
      16
    ) {
      this.last.copy(position);
      for (const { prop, radius } of this.regions) {
        if (prop.brokenAt !== undefined) continue;
        const distanceSq =
          (position.x - prop.pose.x) ** 2 + (position.z - prop.pose.z) ** 2;
        if (this.nearby.has(prop)) {
          if (distanceSq > (radius + 12) ** 2) this.remove(prop);
        } else if (distanceSq < radius ** 2) this.create(prop);
      }
    }
    for (const [prop, colliders] of this.nearby) {
      if (prop.brokenAt !== undefined) {
        this.remove(prop);
        continue;
      }
      if (!prop.animate) continue;
      // Rendering may already have moved the root since the previous step.
      const previous = this.lastRoot.get(prop)!;
      prop.animate(time, prop.node);
      if (prop.attack) {
        const active = prop.attack.visible;
        if (colliders[0].isEnabled() !== active)
          for (const c of colliders) c.setEnabled(active);
        if (!active) continue;
      }
      prop.node.updateMatrixWorld(true);
      const stationary = previous.equals(prop.node.matrixWorld);
      if (!stationary) previous.copy(prop.node.matrixWorld);
      for (let i = 0; i < colliders.length; i++) {
        const part = prop.parts[i];
        if (stationary && part.parent === prop.node) continue;
        locate(part);
        colliders[i].setTranslation(center);
        colliders[i].setRotation(rotation);
      }
    }
  }

  after(events: RAPIER.EventQueue, car: RAPIER.RigidBody, time: number) {
    if (!this.sensors.size) return;
    let lethal: string | undefined;
    events.drainCollisionEvents((a, b, started) => {
      if (!started) return;
      const prop = this.sensors.get(a) ?? this.sensors.get(b);
      if (!prop || prop.brokenAt !== undefined) return;
      const other = this.world.getCollider(this.sensors.has(a) ? b : a);
      if (other?.parent()?.handle !== car.handle) return;
      // One hit per tick even if multiple panels touch several moving parts.
      if (prop.mode === "lethal") lethal ??= prop.label;
      else prop.brokenAt = time;
    });
    return lethal;
  }
}
