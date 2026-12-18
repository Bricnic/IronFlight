import { expect, it } from "vitest";
import { Vector3 } from "three";
import { solidQuaternion } from "../src/euler";
import { readFileSync } from "node:fs";

// Prefab bases must not sit inside structural solids (container/barrier/support).
// Mounts (prefab base at/above the solid top, e.g. volcano on volcano-island) are fine.
const STRUCT = new Set(["container", "barrier", "support"]);

type Solid = {
  id: string;
  kind: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  yaw?: number;
  angle?: number;
  roll?: number;
  footprint?: { x: number; z: number }[];
};

function inside(s: Solid, point: Vector3): boolean {
  const { x: lx, y, z: lz } = point;
  if (y > s.h / 2 - 0.5 || y < -s.h / 2) return false;
  if (s.footprint) {
    const p = s.footprint;
    let hit = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      if (
        p[i].z > lz !== p[j].z > lz &&
        lx < ((p[j].x - p[i].x) * (lz - p[i].z)) / (p[j].z - p[i].z) + p[i].x
      )
        hit = !hit;
    }
    return hit;
  }
  return Math.abs(lx) <= s.w / 2 && Math.abs(lz) <= s.d / 2;
}

it("keeps every official prefab base out of structural solid volumes", () => {
  const order = JSON.parse(
    readFileSync("levels/official/order.json", "utf8"),
  ) as { file: string }[];
  const embedded: string[] = [];
  for (const { file } of order) {
    const level = JSON.parse(readFileSync(`levels${file}`, "utf8")) as {
      solids: Solid[];
      prefabs: { id: string; kind: string; x: number; z: number; y?: number }[];
    };
    const local = new Vector3();
    const structs = level.solids
      .filter((s) => STRUCT.has(s.kind))
      .map((s) => ({
        s,
        inverse: solidQuaternion(s).invert(),
      }));
    for (const p of level.prefabs) {
      for (const { s, inverse } of structs) {
        local
          .set(p.x - s.x, (p.y ?? 0) - s.y, p.z - s.z)
          .applyQuaternion(inverse);
        if (!inside(s, local)) continue;
        embedded.push(`${file}: ${p.id} in ${s.id}`);
      }
    }
  }
  expect(embedded).toEqual([]);
});
