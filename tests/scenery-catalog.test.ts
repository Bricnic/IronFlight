import { expect, it, beforeAll } from "vitest";
import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import { officialTracks } from "../src/official-levels";
import { layout } from "../src/tours/layout";
import { geometries } from "../src/tours/kit";
import { SceneryPhysics } from "../src/tours/physics";
import { Tour } from "../src/tours/tour";
import { initPhysics } from "../src/simulation";

beforeAll(initPhysics);

// Use an independent Three raycast against the visible mesh. This catches
// axis-aligned replacements, extra padding, decal hits and lost parent transforms.
it("matches gameplay contacts to the models across the shipped scenery catalogue", () => {
  const samples = new Set<string>();
  const material = new T.MeshBasicMaterial({ side: T.DoubleSide });
  const errors: string[] = [];
  for (const track of officialTracks) {
    for (const prefab of track.custom?.prefabs ?? []) {
      if (prefab.enableHitbox === false || prefab.collisionMode === "intangible")
        errors.push(`${track.id} ${prefab.id} has collisions disabled`);
    }
    const tour = Tour.forTrack(track);
    if (!tour) continue;
    const kit = layout(tour, track);
    expect(new Set(kit.props.map((p) => p.id)).size, track.id).toBe(
      kit.props.length,
    );
    for (const prop of kit.props) {
      expect(prop.mode, `${track.id} ${prop.id}`).not.toBe("intangible");
      const key = [
        tour.theme.landscape,
        prop.label,
        prop.parts.length,
        prop.mode,
      ].join(" ");
      if (samples.has(key)) continue;
      samples.add(key);
      const world = new R.World({ x: 0, y: 0, z: 0 });
      try {
        const physics = new SceneryPhysics(world, [prop], new Map());
        physics.before(prop.pose, 1.47);
        const colliders: R.Collider[] = [];
        world.forEachCollider((c) => colliders.push(c));
        expect(colliders, key).toHaveLength(prop.parts.length);
        prop.parts.forEach((part, i) => {
          const c = colliders[i],
            mesh = new T.Mesh(geometries[part.shape], material);
          mesh.matrixWorld.multiplyMatrices(
            part.parent.matrixWorld,
            part.local,
          );
          const center = new T.Vector3().setFromMatrixPosition(
            mesh.matrixWorld,
          );
          const span = new T.Vector3()
            .setFromMatrixScale(mesh.matrixWorld)
            .length();
          if (
            center.distanceTo(c.translation()) > 0.002 ||
            c.isSensor() !== (prop.mode === "destructible" || prop.mode === "lethal")
          )
            errors.push(`${key} part ${i} has an incorrect transform or mode`);
          if (part.shape === "hoop") {
            // The anchor's eye is hollow. Probe through the opening, then
            // aim the usual three contact rays at the metal on its rim.
            const normal = new T.Vector3(0, 0, 1).transformDirection(mesh.matrixWorld);
            const through = center.clone().addScaledVector(normal, -span);
            expect(c.castRay(new R.Ray(through, normal), 2 * span, true)).toBeLessThan(0);
            center.set(0.5, 0, 0).applyMatrix4(mesh.matrixWorld);
          }
          for (const v of [
            [1, 0.31, 0.15],
            [-0.18, -0.45, 1],
            [0.15, 1, -0.21],
          ]) {
            const d = new T.Vector3(...v).normalize();
            const start = center.clone().addScaledVector(d, -span - 2);
            const visual = new T.Raycaster(start, d).intersectObject(
              mesh,
              false,
            )[0]?.distance;
            const hit = c.castRay(new R.Ray(start, d), span * 2 + 4, true);
            // Smooth balls and cylinders bound their faceted render meshes.
            const tolerance =
              part.shape === "orb" || part.shape === "tube"
                ? 0.008 * span
                : 0.01;
            if (
              visual === undefined ||
              hit < 0 ||
              Math.abs(visual - hit) > Math.max(0.01, tolerance)
            )
              errors.push(
                `${key} part ${i} (${part.shape}) visual ${visual}, contact ${hit}`,
              );
          }
        });
      } finally {
        world.free();
      }
    }
  }
  material.dispose();
  expect(samples.size).toBeGreaterThan(100);
  expect(errors).toEqual([]);
}, 60000);
