import * as T from "three";
import { expect, it, vi } from "vitest";
import { blankLevel, validateCustomLevel, toTrack } from "../src/custom-level";
import { fragileIceHazards } from "../src/fragile-ice";
import { applyPrefabTextures } from "../src/prefab-textures";
vi.mock("../src/materials", () => ({ diffuseMap: (id: string) => id }));
const level = blankLevel("Wrapped bridge");
const tile = {
  kind: "rickety-plank",
  id: "plank",
  x: 15,
  z: 3,
  texture: "rock_06",
  faceTextures: { top: "grass_ground", bottom: "grass_ground" },
} as const;
level.prefabs = [tile];
it("preserves plank materials through level JSON and runtime conversion", () => {
  expect(
    fragileIceHazards(
      toTrack(validateCustomLevel(JSON.parse(JSON.stringify(level)))),
    )[0],
  ).toMatchObject(tile);
  for (const bad of [
    { texture: "no" },
    { faceTextures: { west: "rock_06" } },
    { faceTextures: { top: "unknown" } },
    { faceTextures: null },
    { faceTextures: [] },
  ])
    expect(() =>
      validateCustomLevel({ ...level, prefabs: [{ ...tile, ...bad }] }),
    ).toThrow(/texture/);
});
it("resolves faces ahead of whole-object textures without mutating shared materials", () => {
  const base = new T.MeshStandardMaterial(),
    mesh = new T.Mesh(new T.BoxGeometry(), base);
  const compile = () => {
    const shader = {
      uniforms: {},
      vertexShader: "#include <begin_vertex>",
      fragmentShader: "#include <color_fragment>",
    };
    mesh.material.onBeforeCompile(shader as never, {} as never);
    return shader;
  };
  applyPrefabTextures(mesh, tile);
  expect(mesh.material).not.toBe(base);
  const result = compile();
  expect(result.uniforms).toMatchObject({
    wrapMap0: { value: "grass_ground" },
    wrapMap1: { value: "rock_06" },
  });
  expect(result.fragmentShader.match(/texture2D/g)).toHaveLength(6);
  applyPrefabTextures(mesh, { faceTextures: { right: "grass_ground" } });
  expect(compile().fragmentShader.match(/texture2D/g)).toHaveLength(1);
  expect(base.customProgramCacheKey()).not.toContain("wrapMap");
});
