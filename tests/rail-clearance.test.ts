import { expect, it } from "vitest";
import { Box3, Matrix3, Matrix4, Quaternion, Vector3 } from "three";
import { OBB } from "three/examples/jsm/math/OBB.js";
import { solidQuaternion } from "../src/euler";
import { model, Sculpt } from "../src/journeys/models";
import { railModel } from "../src/journeys/rail";
import { buildRigs, Rig, type Piece } from "../src/journeys/rig";
import { officialFileTracks } from "../src/official-levels";

const rotation = (q: Quaternion) =>
  new Matrix3().setFromMatrix4(new Matrix4().makeRotationFromQuaternion(q));

it("keeps both rail beds and moving trains out of all level solids", () => {
  const failures = new Set<string>();
  const shapes = new Map<string, Box3>();
  for (const t of officialFileTracks) {
    const l = t.custom!;
    if (!l.prefabs.some((p) => p.kind === "rail-path")) continue;
    const solids = l.solids
      .filter((s) => s.kind !== "trigger")
      .map((s) => ({
        id: s.id,
        box: new OBB(
          new Vector3(s.x, s.y, s.z),
          new Vector3(s.w, s.h, s.d).multiplyScalar(0.5),
          rotation(solidQuaternion(s)),
        ),
      }));
    for (const r of buildRigs(l.prefabs)) {
      if (!["express-train", "rail-path"].includes(r.p.kind)) continue;
      // Broad phase using the farthest spline point plus room for the divert animation.
      const path = r.target?.p ?? r.p;
      const range =
        80 +
        Math.max(
          ...(path.motion?.points ?? []).map(
            (v) => Math.hypot(...v) * (path.resizeScale ?? 1),
          ),
          180,
        );
      const nearby = solids.filter(
        (s) =>
          s.box.center.distanceTo(r.origin) < range + s.box.halfSize.length(),
      );
      function check(v: Piece) {
        const key = [v.style, v.w, v.h, v.d].join("/");
        let box = shapes.get(key);
        if (!box) {
          const mesh = model(v);
          mesh.computeBoundingBox();
          box = mesh.boundingBox!;
          shapes.set(key, box);
          mesh.dispose();
        }
        // Include projecting trim, axles and roof rivets in addition to the deck collider.
        const center = box
          .getCenter(new Vector3())
          .multiplyScalar(r.scale)
          .applyQuaternion(v.rotation)
          .add(v.world);
        const hull = new OBB(
          center,
          box.getSize(new Vector3()).multiplyScalar(r.scale / 2),
          rotation(v.rotation),
        );
        const radius = hull.halfSize.lengthSq();
        for (const s of nearby) {
          if (
            center.distanceToSquared(s.box.center) >
            2 * (radius + s.box.halfSize.lengthSq())
          )
            continue;
          if (hull.intersectsOBB(s.box))
            failures.add([t.name, r.p.name, s.id].join(" / "));
        }
      }
      const steps = r.p.kind === "rail-path" ? 0 : 220;
      for (let i = 0; i <= steps; i++) {
        const time = ((r.p.motion?.duration ?? 24) * i) / (steps || 1);
        r.pose(time);
        for (const v of r.pieces) check(v);
        if (r.p.motion?.rescue) {
          r.released = -5;
          for (const f of [0, 0.25, 0.5, 0.75, 1]) {
            r.started = time - 3 * f;
            r.pose(time);
            check(r.pieces[0]);
          }
          r.released = r.started = Infinity;
        }
      }
    }
  }
  expect([...failures]).toEqual([]);
}, 30000);

it("does not stack coplanar front or rear faces on the station clock", () => {
  const rig = new Rig({ id: "clock", kind: "station-clock", x: 0, z: 0 });
  const sculpt = new Sculpt();
  railModel(sculpt, rig.pieces[0]);
  const boxes: Box3[] = [];
  for (const g of sculpt.parts) {
    g.computeBoundingBox();
    // Unrotated rectangular pieces include the posts, header, steps and trim.
    if (
      g.attributes.position.count === 36 &&
      Array.from(g.attributes.normal.array).every(
        (n) => Math.abs(n) < 1e-5 || Math.abs(n) > 0.99999,
      )
    ) {
      const b = g.boundingBox!;
      for (const a of boxes) {
        const overlap = a.clone().intersect(b).getSize(new Vector3());
        if (overlap.x < 0.001 || overlap.y < 0.001) continue;
        for (const face of ["min", "max"] as const)
          expect(Math.abs(a[face].z - b[face].z)).toBeGreaterThan(0.005);
      }
      boxes.push(b);
    }
    g.dispose();
  }
  expect(boxes.length).toBeGreaterThan(30);
});
