import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export interface MergeOptions {
  /** Mesh names that must survive as individual meshes (lookups/animation). */
  keepNames?: ReadonlySet<string>;
  /** Groups whose first child must stay untouched (e.g. dent targets). */
  preserveFirstChild?: (group: T.Object3D) => boolean;
}

function mergeable(
  o: T.Object3D,
  keepNames: ReadonlySet<string> | undefined,
): o is T.Mesh {
  if (!(o instanceof T.Mesh)) return false;
  if (o instanceof T.InstancedMesh || o instanceof T.SkinnedMesh) return false;
  if (Array.isArray(o.material)) return false;
  if (o.morphTargetInfluences !== undefined) return false;
  if (o.children.length > 0) return false;
  if (keepNames?.has(o.name)) return false;
  return true;
}

function signature(geometry: T.BufferGeometry) {
  return (
    Object.keys(geometry.attributes)
      .sort()
      .join(",") +
    "|" +
    Object.keys(geometry.morphAttributes ?? {}).length
  );
}

/**
 * Merge static Mesh children by material instance, bottom-up. Preserves
 * transforms, shadow flags, material sharing and group structure; skips
 * instanced/skinned/multi-material/morphed meshes and anything with children
 * or a kept name. Returns the number of meshes removed.
 */
export function mergeStaticChildren(
  root: T.Object3D,
  options: MergeOptions = {},
): number {
  let removed = 0;
  for (const child of [...root.children])
    if (child instanceof T.Group || child instanceof T.Mesh)
      removed += mergeStaticChildren(child, options);
  const keepFirst =
    options.preserveFirstChild?.(root) === true ? root.children[0] : undefined;
  const groups = new Map<string, { material: T.Material; meshes: T.Mesh[] }>();
  let keySerial = 0;
  const keys = new Map<T.Material, string>();
  for (const child of [...root.children]) {
    if (child === keepFirst || !mergeable(child, options.keepNames)) continue;
    let key = keys.get(child.material as T.Material);
    if (key === undefined) {
      key = `m${keySerial++}`;
      keys.set(child.material as T.Material, key);
    }
    const groupKey = `${key}|${signature(child.geometry)}`;
    let group = groups.get(groupKey);
    if (!group) {
      group = { material: child.material as T.Material, meshes: [] };
      groups.set(groupKey, group);
    }
    group.meshes.push(child);
  }
  for (const group of groups.values()) {
    if (group.meshes.length < 2) continue;
    const parts: T.BufferGeometry[] = [];
    let castShadow = false;
    let receiveShadow = false;
    for (const mesh of group.meshes) {
      mesh.updateMatrix();
      const flat = mesh.geometry.index
        ? mesh.geometry.toNonIndexed()
        : mesh.geometry.clone();
      const baked = flat.applyMatrix4(mesh.matrix);
      parts.push(baked);
      castShadow = castShadow || mesh.castShadow;
      receiveShadow = receiveShadow || mesh.receiveShadow;
    }
    const merged = mergeGeometries(parts, false);
    if (!merged) {
      for (const part of parts) part.dispose();
      continue;
    }
    const combined = new T.Mesh(merged, group.material);
    combined.name = `${root.name || "part"}-merged`;
    combined.castShadow = castShadow;
    combined.receiveShadow = receiveShadow;
    for (const mesh of group.meshes) {
      root.remove(mesh);
      removed++;
    }
    root.add(combined);
    removed--;
  }
  return removed;
}
