import { expect, it } from "vitest";
import { Box3 } from "three";
import { Sculpt } from "../src/journeys/models";
import { railModel } from "../src/journeys/rail";
import { Rig } from "../src/journeys/rig";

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
