import * as T from "three";
import { expect, it, vi, beforeEach } from "vitest";
import {
  pbr,
  setLowMaps,
  applyLavaTier,
  bulkLavaMaterialLow,
} from "../src/materials";

beforeEach(() => {
  vi.spyOn(T.TextureLoader.prototype, "load").mockReturnValue(new T.Texture());
});

function soloMesh(material: T.Material) {
  const root = new T.Group();
  root.add(new T.Mesh(new T.BoxGeometry(1, 1, 1), material));
  return root;
}

it("strips and restores PBR maps on tier toggle", () => {
  const mat = pbr("asphalt_02", 1, { color: 0xc3c4c5 });
  const root = soloMesh(mat);
  const normal = mat.normalMap;
  const rough = mat.roughnessMap;
  expect(normal).toBeDefined();
  expect(rough).toBeDefined();
  setLowMaps(root, true);
  expect(mat.normalMap).toBeNull();
  expect(mat.roughnessMap).toBeNull();
  expect(mat.map).toBeDefined();
  expect(mat.version).toBe(1);
  setLowMaps(root, true);
  expect(mat.version).toBe(1);
  setLowMaps(root, false);
  expect(mat.normalMap).toBe(normal);
  expect(mat.roughnessMap).toBe(rough);
  expect(mat.version).toBe(2);
});

it("leaves untagged, Lambert and multi-materials alone", () => {
  const plain = new T.MeshStandardMaterial({
    color: 0xffffff,
    normalMap: new T.Texture(),
  });
  const lambert = new T.MeshLambertMaterial({ color: 0xffffff });
  const root = new T.Group();
  root.add(new T.Mesh(new T.BoxGeometry(1, 1, 1), plain));
  root.add(new T.Mesh(new T.BoxGeometry(1, 1, 1), lambert));
  root.add(new T.Mesh(new T.BoxGeometry(1, 1, 1), [plain, lambert]));
  setLowMaps(root, true);
  expect(plain.normalMap).toBeDefined();
});

it("swaps prebuilt lava variants both ways", () => {
  const high = new T.MeshStandardMaterial({ color: 0x581800 });
  const low = new T.MeshLambertMaterial({ color: 0x581800 });
  const mesh = new T.Mesh(new T.BoxGeometry(1, 1, 1), high);
  mesh.userData.lavaHigh = high;
  mesh.userData.lavaLow = low;
  const other = new T.Mesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshStandardMaterial({ color: 0xffffff }),
  );
  const root = new T.Group();
  root.add(mesh, other);
  applyLavaTier(root, true);
  expect(mesh.material).toBe(low);
  applyLavaTier(root, false);
  expect(mesh.material).toBe(high);
  expect(other.material).not.toBe(low);
});

it("builds a Lambert bulk lava with the same drifting pattern", () => {
  const material = bulkLavaMaterialLow();
  expect(material.isMeshLambertMaterial).toBe(true);
  expect(material.userData.time).toBeDefined();
  expect(material.userData.time.value).toBe(0);
  const shader = {
    uniforms: {} as Record<string, { value: unknown }>,
    vertexShader: "#include <uv_vertex>",
    fragmentShader: "#include <color_fragment>\n#include <emissivemap_fragment>",
  };
  material.onBeforeCompile!(shader as never, {} as never);
  expect(shader.uniforms.lavaTime).toBe(material.userData.time);
  expect(shader.fragmentShader).toContain("uniform float lavaTime;");
  expect(shader.fragmentShader).toContain("totalEmissiveRadiance");
});
