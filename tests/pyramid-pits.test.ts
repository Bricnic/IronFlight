import { expect, it } from "vitest";
import { officialFileTracks } from "../src/official-levels";

it.each(["custom:pyramid-panic", "custom:curse-of-anubis"])(
  "joins every spike-pit liner to the floor and pit base without overlaps in %s",
  (id) => {
    const solids = officialFileTracks.find((t) => t.id === id)!.custom!.solids;
    for (const name of ["pit-base", "well-base"]) {
      const base = solids.find((s) => s.id === name)!;
      const walls = solids.filter((s) => s.id.startsWith(name + "-"));
      expect(walls, name).toHaveLength(4);
      for (const wall of walls) {
        const floor = solids.find(
          (s) =>
            s.kind === "ground" &&
            Math.abs(wall.x - s.x) < s.w / 2 &&
            Math.abs(wall.z - s.z) < s.d / 2,
        )!;
        // The floor already supplies the top course of stone. Extending the
        // liner through it would duplicate the exposed rim and inside face.
        expect(wall.y + wall.h / 2, wall.id).toBeCloseTo(floor.y - floor.h / 2);
        expect(wall.y - wall.h / 2, wall.id).toBeCloseTo(base.y + base.h / 2);
        const edge = wall.id.includes("-edge-");
        const axis = edge ? "x" : "z";
        const size = edge ? "w" : "d";
        const side = Math.sign(wall[axis] - base[axis]);
        const inner = wall[axis] - side * wall[size] / 2;
        expect(inner, wall.id).toBeCloseTo(floor[axis] - side * floor[size] / 2);
        expect(inner, wall.id).toBeCloseTo(base[axis] + side * base[size] / 2);
      }
    }
  },
);
