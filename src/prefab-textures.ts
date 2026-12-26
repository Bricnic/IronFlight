import * as T from "three";
import { PREFAB_FACES, type PrefabTextures } from "./custom-level";
import { diffuseMap } from "./materials";

export const textureKey = (p: PrefabTextures) =>
  PREFAB_FACES.map((f) => p.faceTextures?.[f] ?? p.texture ?? "").join("|");

// Use box projection in the prefab's rest pose. This also works for sculpted
// meshes without UVs and keeps the pattern attached during motion.
const directions = [
  "n.y >= 0. && a.y >= max(a.x,a.z)",
  "n.y < 0. && a.y >= max(a.x,a.z)",
  "n.x < 0. && a.x > a.y && a.x >= a.z",
  "n.x >= 0. && a.x > a.y && a.x >= a.z",
  "n.z >= 0. && a.z > max(a.x,a.y)",
  "n.z < 0. && a.z > max(a.x,a.y)",
];
const baseMaterial = new WeakMap<T.Material, T.Material>();
export function applyPrefabTextures(root: T.Object3D, p: PrefabTextures) {
  if (!p.texture && !p.faceTextures) return;
  const faces = PREFAB_FACES.map((f) => p.faceTextures?.[f] ?? p.texture);
  const maps = [
    ...new Set(faces.filter((id): id is NonNullable<typeof id> => !!id)),
  ];
  if (!maps.length) return;
  const slots = faces.map((id) => (id ? maps.indexOf(id) : -1));
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  root.traverse((o) => {
    if (!(o instanceof T.Mesh) || !o.geometry.getAttribute("normal")) return;
    const local = inverse.clone().multiply(o.matrixWorld);
    const normal = new T.Matrix3().getNormalMatrix(local);
    const paint = (material: T.Material) => {
      const original = baseMaterial.get(material) ?? material;
      if (original !== material) material.dispose();
      const m = original.clone();
      baseMaterial.set(m, original);
      m.customProgramCacheKey = () =>
        original.customProgramCacheKey() + "/prefab/" + slots.join(",");
      m.onBeforeCompile = (shader, renderer) => {
        original.onBeforeCompile.call(m, shader, renderer);
        shader.uniforms.wrapFrame = { value: local };
        shader.uniforms.wrapNormal = { value: normal };
        const vary = "varying vec3 vWrapPos, vWrapNormal;\n";
        shader.vertexShader =
          vary +
          "uniform mat4 wrapFrame; uniform mat3 wrapNormal;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
            vWrapPos = (wrapFrame * vec4(position,1.)).xyz;
            vWrapNormal = wrapNormal * normal;`,
          );
        const samplers = maps
          .map((id, i) => {
            shader.uniforms["wrapMap" + i] = { value: diffuseMap(id) };
            return "uniform sampler2D wrapMap" + i + ";\n";
          })
          .join("");
        const select = slots
          .map((slot, i) =>
            slot < 0
              ? ""
              : "if (" +
                directions[i] +
                ") diffuseColor.rgb = texture2D(wrapMap" +
                slot +
                ",vWrapPos." +
                ["xz", "xz", "zy", "zy", "xy", "xy"][i] +
                " * 0.2 + 0.5).rgb;",
          )
          .join("\n");
        shader.fragmentShader =
          vary +
          samplers +
          shader.fragmentShader.replace(
            "#include <color_fragment>",
            `#include <color_fragment>
          { vec3 n = vWrapNormal, a = abs(n); ${select} }`,
          );
      };
      return m;
    };
    o.material = Array.isArray(o.material)
      ? o.material.map(paint)
      : paint(o.material);
  });
}
