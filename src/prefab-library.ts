import {
  blankLevel,
  validateCustomLevel,
  prefabY,
  type CustomSolid,
  type CustomPrefab,
} from "./custom-level";

export interface SavedPrefab {
  version: 1;
  name: string;
  solids: CustomSolid[];
  prefabs: CustomPrefab[];
}

export function validLibraryName(name: unknown): name is string {
  return (
    typeof name === "string" &&
    /^[\p{L}\p{N}_-][\p{L}\p{N} _-]{0,63}$/u.test(name) &&
    !name.endsWith(" ") &&
    !/^(con|aux|nul|prn|com[1-9]|lpt[1-9])$/i.test(name)
  );
}

export function validateSavedPrefab(raw: unknown): SavedPrefab {
  const def = raw as Partial<SavedPrefab>;
  if (def?.version !== 1 || !validLibraryName(def.name))
    throw new Error(
      "Use up to 64 letters, numbers, spaces, underscores or hyphens for the prefab name.",
    );
  if (
    !Array.isArray(def.solids) ||
    !Array.isArray(def.prefabs) ||
    def.solids.length + def.prefabs.length === 0
  )
    throw new Error("Select at least one solid or prefab.");
  // Reuse the level schema, including footprint and internal portal checks.
  // The temporary ground is never included in a prefab-only definition.
  const level = blankLevel("Prefab");
  if (def.solids.length) level.solids = def.solids;
  level.prefabs = def.prefabs;
  const valid = validateCustomLevel(level);
  return {
    version: 1,
    name: def.name,
    solids: def.solids.length ? valid.solids : [],
    prefabs: valid.prefabs,
  };
}

export function makeSavedPrefab(
  name: string,
  solids: CustomSolid[],
  prefabs: CustomPrefab[],
) {
  const def = validateSavedPrefab(
    structuredClone({ version: 1, name: name.trim(), solids, prefabs }),
  );
  const members = [...def.solids, ...def.prefabs];
  // The bottom of the lowest solid (or a prefab's mounting point) sits on the placement surface.
  let low = Infinity,
    x0 = Infinity,
    z0 = Infinity,
    x1 = -Infinity,
    z1 = -Infinity;
  for (const member of members) {
    delete member.group;
    delete member.locked;
    const solid = "w" in member;
    member.y = solid ? member.y : prefabY(member);
    low = Math.min(low, solid ? member.y - member.h / 2 : member.y);
    x0 = Math.min(x0, member.x);
    x1 = Math.max(x1, member.x);
    z0 = Math.min(z0, member.z);
    z1 = Math.max(z1, member.z);
  }
  for (const member of members) {
    member.x -= (x0 + x1) / 2;
    member.z -= (z0 + z1) / 2;
    member.y = member.y! - low;
  }
  return def;
}
