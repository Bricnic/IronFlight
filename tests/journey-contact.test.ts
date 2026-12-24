import { expect, it, beforeAll } from "vitest";
import { Simulation, initPhysics } from "../src/simulation";
import { registerCustomTrack } from "../src/custom-level";
import { officialFileTracks } from "../src/official-levels";
import { buildRigs } from "../src/journeys/rig";
import { journeyKinds } from "../src/journeys/types";
import { slab } from "../src/road-surface";
import { Vector3 } from "three";
import R from "@dimforge/rapier3d-compat";

beforeAll(initPhysics);
it("every world prop has contact, even during its harmless phases", () => {
  for (const track of officialFileTracks) {
    for (const rig of buildRigs(track.custom!.prefabs)) {
      expect(rig.p.enableHitbox, track.name + " " + rig.p.id).not.toBe(false);
      for (const time of [0, 1.1, 1.5, 2.45, 3.7, 5, 8]) {
        rig.pose(time);
        expect(rig.pieces.some((v) => v.contact !== "decal" && v.solid)).toBe(
          true,
        );
        for (const v of rig.pieces)
          if (v.visible && v.contact !== "decal")
            expect(v.solid, v.style).toBe(true);
      }
    }
  }
  for (const kind of journeyKinds)
    expect(
      buildRigs([{ id: "test", x: 0, z: 0, kind }])[0].pieces.length,
      kind,
    ).toBeGreaterThan(0);
});
it("the floating whale stops a side and underside approach on each moving segment", () => {
  const t = officialFileTracks.find((t) => t.name === "First Edition")!;
  registerCustomTrack(t);
  const s = new Simulation();
  s.startTrack(t.id);
  const whale = s.journey.rigs.find((r) => r.p.kind === "paper-whale")!;
  for (let i = 0; i < 4; i++) {
    s.run(0.2);
    for (const piece of whale.pieces) {
      const col = piece.body!.collider(0);
      expect(col.isSensor()).toBe(false);
      for (const axis of [new Vector3(0, -1, 0), new Vector3(1, 0, 0)]) {
        axis.applyQuaternion(piece.rotation);
        const ray = new R.Ray(
          piece.world.clone().addScaledVector(axis, 40),
          axis.negate(),
        );
        expect(col.castRay(ray, 40, false), piece.style).toBeGreaterThan(0);
      }
    }
  }
  s.dispose();
}, 30000);
it("clears the spinning gifts and their lowest ribbon above slopes and seams", () => {
  for (const track of officialFileTracks) {
    const l = track.custom!;
    if (!buildRigs(l.prefabs).length) continue;
    const opening = l.prefabs.find((p) => p.kind === "race-gift")!;
    // Keep the opening gift beyond the five-second pickup delay.
    expect(
      Math.hypot(opening.x - track.spawn.x, opening.z - track.spawn.z),
      track.name,
    ).toBeGreaterThan(160);
    const surfaces = l.solids
      .filter((s) => s.kind !== "trigger" && s.enableHitbox !== false)
      .map(slab);
    for (const g of l.prefabs.filter(
      (p) => p.kind === "gold-gift" || p.kind === "race-gift",
    )) {
      // Lid corner radius is 1.99 and the bottom of the ribbon is 1.17 below its origin.
      const scale = g.resizeScale ?? 1;
      for (let i = -1; i < 24; i++) {
        const radius = i < 0 ? 0 : 2 * scale,
          a = (i * Math.PI) / 12;
        const top = Math.max(
          ...surfaces
            .map((f) =>
              f(g.x + radius * Math.cos(a), g.z + radius * Math.sin(a)),
            )
            .filter((y) => y < (g.y ?? 1.9) + 6),
        );
        expect(top, track.name + " " + g.id).toBeLessThan(
          (g.y ?? 1.9) - 1.17 * scale,
        );
        expect(Number.isFinite(top), track.name + " " + g.id).toBe(true);
      }
    }
  }
});
