import { expect, it } from "vitest";
import { Vector3, Mesh, Triangle } from "three";
import { mineModel } from "../src/mine-models";
import { mineKinds } from "../src/custom-level";

// Separating axes in the shared plane reject adjacent triangles, which
// legitimately meet on an edge or vertex. Count interior overlaps only.
function overlaps(a: Vector3[], b: Vector3[], n: Vector3) {
  for (const face of [a, b]) {
    for (let i = 0; i < 3; i++) {
      const axis = face[i]
        .clone()
        .sub(face[(i + 1) % 3])
        .cross(n)
        .normalize();
      const p = a.map((v) => v.dot(axis)),
        q = b.map((v) => v.dot(axis));
      if (
        Math.min(Math.max(...p), Math.max(...q)) -
          Math.max(Math.min(...p), Math.min(...q)) <
        1e-5
      )
        return false;
    }
  }
  return true;
}
for (const kind of [...mineKinds, "millipede"])
  it(
    "checks mesh density and coplanar overlap for " + kind,
    () => {
      const model = mineModel(kind);
      model.updateMatrixWorld(true);
      const planes = new Map<string, Vector3[][]>();
      const conflicts: string[] = [];
      let count = 0;
      model.traverse((mesh) => {
        if (!(mesh instanceof Mesh)) return;
        const g = mesh.geometry,
          attr = g.attributes.position;
        for (let i = 0; i < (g.index?.count ?? attr.count); i += 3) {
          const f = [0, 1, 2].map((j) =>
            new Vector3()
              .fromBufferAttribute(attr, g.index?.getX(i + j) ?? i + j)
              .applyMatrix4(mesh.matrixWorld),
          );
          const normal = Triangle.getNormal(f[0], f[1], f[2], new Vector3());
          if (!normal.lengthSq()) continue;
          count++;
          const plane = [...normal.toArray(), normal.dot(f[0])]
            .map((v) => Math.round(v * 1e5))
            .join("/");
          const faces = planes.get(plane) ?? [];
          for (const other of faces) {
            if (overlaps(f, other, normal) && conflicts.length < 6)
              conflicts.push(
                plane +
                  " near " +
                  f[0]
                    .toArray()
                    .map((v) => v.toFixed(2))
                    .join(","),
              );
          }
          faces.push(f);
          planes.set(plane, faces);
        }
      });
      expect(count).toBeGreaterThan(4000);
      expect(conflicts).toEqual([]);
    },
    30000,
  );
