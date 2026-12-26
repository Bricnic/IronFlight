import { it, expect, beforeAll } from "vitest";
import R from "@dimforge/rapier3d-compat";
import { Box3, Matrix3, Matrix4, Quaternion, Vector3 } from "three";
import { OBB } from "three/examples/jsm/math/OBB.js";
import { officialFileTracks } from "../src/official-levels";
import { initPhysics } from "../src/simulation";
import { model } from "../src/journeys/models";
import { buildRigs, type Piece } from "../src/journeys/rig";

beforeAll(initPhysics);

type Volume = {
  id: string;
  kind: string;
  bounds: OBB;
  position: Vector3;
  rotation: Quaternion;
  shape: R.ColliderDesc;
};

function deliberateContact(a: string, b: string, t: number) {
  // Transfer ramps sit in the departure roof. Runners break through cycads
  // during play, but should be clear of them in the initial editor pose.
  return (
    (a === "transfer-ramp" && b === "express-train") ||
    (t > 0 && a === "runner-flock" && b === "cycad")
  );
}

it("keeps independent scenery, moving mechanisms and pickups separated", () => {
  const overlaps = new Set<string>();
  const world = new R.World({ x: 0, y: 0, z: 0 });
  // Reuse two copies per model, even when both objects are the same kind.
  // This keeps repeated triangle queries from rebuilding the mesh every frame.
  const probes = [
    new Map<R.ColliderDesc, R.Collider>(),
    new Map<R.ColliderDesc, R.Collider>(),
  ];
  function probe(v: Volume, index: number) {
    const cache = probes[index];
    let collider = cache.get(v.shape);
    if (!collider) {
      collider = world.createCollider(v.shape);
      cache.set(v.shape, collider);
    }
    collider.setTranslation(v.position);
    collider.setRotation(v.rotation);
    return collider;
  }

  const meshes = new Map<string, { box: Box3; shape: R.ColliderDesc }>();
  function mesh(piece: Piece, scale: number) {
    const key = [piece.style, piece.w, piece.h, piece.d, scale].join("/");
    let m = meshes.get(key);
    if (!m) {
      const g = model(piece).scale(scale, scale, scale);
      g.computeBoundingBox();
      const vertices = g.attributes.position.array as Float32Array;
      const shape = R.ColliderDesc.trimesh(
        vertices,
        Uint32Array.from({ length: vertices.length / 3 }, (_, i) => i),
      );
      m = { box: g.boundingBox!, shape };
      meshes.set(key, m);
      g.dispose();
    }
    return m;
  }
  try {
    for (const track of officialFileTracks) {
      const { prefabs } = track.custom!;
      const rigs = buildRigs(prefabs);
      if (!rigs.length) continue;
      const pickups: Volume[] = [];
      for (const p of prefabs) {
        if (
          ![
            "race-gift",
            "gold-gift",
            "gold-star",
            "magic-portal",
            "magic-portal-exit",
          ].includes(p.kind)
        )
          continue;
        const portal = p.kind.includes("portal");
        const half = (portal ? 2.8 : 1.5) * (p.resizeScale ?? 1);
        const position = new Vector3(p.x, (p.y ?? 1.9) + (portal ? 2 : 0), p.z);
        pickups.push({
          id: p.id,
          kind: p.kind,
          position,
          rotation: new Quaternion(),
          bounds: new OBB(position, new Vector3(half, 1, half)),
          shape: R.ColliderDesc.cuboid(half, 1, half),
        });
      }
      for (let t = 0; t <= 28; t += 0.5) {
        const objects = [...pickups];
        for (const r of rigs) {
          r.pose(t);
          for (const p of r.pieces) {
            if (!p.visible || p.contact === "decal") continue;
            const { box, shape } = mesh(p, r.scale);
            const half = box.getSize(new Vector3()).multiplyScalar(0.5);
            // Permit small joins. The narrow phase checks actual fins, foliage,
            // open arches and cutouts inside the remaining overlapping bounds.
            for (const axis of ["x", "y", "z"] as const)
              half[axis] -= Math.min(half[axis] * 0.1, 0.22);
            const center = box
              .getCenter(new Vector3())
              .applyQuaternion(p.rotation)
              .add(p.world);
            const bounds = new OBB(
              center,
              half,
              new Matrix3().setFromMatrix4(
                new Matrix4().makeRotationFromQuaternion(p.rotation),
              ),
            );
            objects.push({
              id: r.p.id,
              kind: r.p.kind,
              bounds,
              shape,
              position: p.world,
              rotation: p.rotation,
            });
          }
        }
        // Sweep the boxes along X. Even a rotated box is bounded by its
        // half-diagonal, so disjoint intervals can skip the narrow phase.
        const radius = (item:Volume)=>item.bounds.halfSize.length();
        objects.sort((a,b)=>a.bounds.center.x-b.bounds.center.x);
        const largest = objects.reduce((value,v)=>Math.max(value,radius(v)),0);
        for (let i = 0; i < objects.length; i++) {
          const a = objects[i];
          const reach=largest+radius(a);
          for (let j = i-1; j >= 0; j--) {
            const b = objects[j];
            if(a.bounds.center.x-b.bounds.center.x>reach)break;
            if (a.id === b.id) continue;
            const d = a.bounds.center.distanceToSquared(b.bounds.center);
            if (
              d >
              2 * (a.bounds.halfSize.lengthSq() + b.bounds.halfSize.lengthSq())
            )
              continue;
            if (
              deliberateContact(a.kind, b.kind, t) ||
              deliberateContact(b.kind, a.kind, t)
            )
              continue;
            if (
              a.bounds.intersectsOBB(b.bounds) &&
              probe(a, 0).contactCollider(probe(b, 1), 0)
            )
              overlaps.add(track.name + " — " + a.id + " and " + b.id);
          }
        }
      }
    }
    expect([...overlaps]).toEqual([]);
  } finally {
    world.free();
  }
}, 120000);
