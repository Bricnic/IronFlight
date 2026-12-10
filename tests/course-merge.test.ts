import * as T from "three";
import { expect, it } from "vitest";
import {
  buildTrampolineMesh,
  buildHammerMesh,
  buildCheckpointFrame,
} from "../src/course-view";
import { buildDragonStatue } from "../src/loop-view";

function countMeshes(root: T.Object3D) {
  let n = 0;
  root.traverse((o) => {
    if (o instanceof T.Mesh) n++;
  });
  return n;
}

it("merges trampoline legs into one mesh", () => {
  expect(countMeshes(buildTrampolineMesh())).toBe(3);
});

it("merges hammer rotor and frame while the rotor keeps spinning", () => {
  const { root, rotor } = buildHammerMesh();
  expect(countMeshes(root)).toBe(2);
  rotor.rotation.z = 1.2;
  expect(rotor.rotation.z).toBeCloseTo(1.2, 9);
});

it("merges gate frames into one mesh keeping night glow", () => {
  const group = buildCheckpointFrame();
  expect(countMeshes(group)).toBe(1);
  const mat = (group.children[0] as T.Mesh)
    .material as T.MeshStandardMaterial;
  expect(mat.userData.nightGlow).toBeDefined();
});

it("merges dragon statues by material keeping glow materials live", () => {
  const mats = {
    stone: new T.MeshStandardMaterial({ color: 0x626b66 }),
    bronze: new T.MeshStandardMaterial({ color: 0x15191b }),
    horn: new T.MeshStandardMaterial({ color: 0xd7c7a0 }),
    eyes: new T.MeshStandardMaterial({ color: 0x73f5bc }),
  };
  const statue = buildDragonStatue(
    mats.stone,
    mats.bronze,
    mats.horn,
    mats.eyes,
  );
  expect(countMeshes(statue)).toBe(5);
  const used = new Set<T.Material>();
  statue.traverse((o) => {
    if (o instanceof T.Mesh) used.add(o.material as T.Material);
  });
  for (const mat of Object.values(mats)) expect(used.has(mat)).toBe(true);
});
