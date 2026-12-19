import * as T from "three";
import {
  prefabY,
  validLightOffset,
  type CustomLevel,
  type CustomPrefab,
  type CustomSolid,
} from "./custom-level";

import { worldLightPosition } from "./light-position";
const DEFAULTS: Record<
  string,
  { lumens: number; color: number; height: number }
> = {
  // 15,000 lux at one unit (isotropic power = 4 pi times intensity).
  "mine-torch": { lumens: 4 * Math.PI * 15000, color: 0xff973e, height: 1.37 },
  "cave-fairy": { lumens: 150, color: 0xff6fe0, height: 0 },
  firefly: { lumens: 150, color: 0xffd23b, height: 0 },
  "glow-mushroom": { lumens: 500, color: 0x4ff5e0, height: 2.6 },
  "birthday-candle": { lumens: 250, color: 0xffe6a3, height: 1.56 },
  "gold-star": { lumens: 300, color: 0xffe6a3, height: 0 },
  lamp: { lumens: 250, color: 0xfff5cd, height: 25.5 },
  "christmas-lantern": { lumens: 200, color: 0xffc95a, height: 7.1 },
  "gumball-lamp": { lumens: 200, color: 0xffc95a, height: 8.3 },
  "jack-o-lantern": { lumens: 150, color: 0xff8a00, height: 4.9 },
  candle: { lumens: 150, color: 0xffa64a, height: 2.1 },
  "marquee-star": { lumens: 400, color: 0xffe27a, height: 11.5 },
};
export function prefabLightSettings(
  p: Pick<CustomPrefab, "kind" | "lightLumens" | "lightColor">,
) {
  const defaults = DEFAULTS[p.kind];
  return {
    lumens: p.lightLumens ?? defaults?.lumens ?? 0,
    color: p.lightColor ?? defaults?.color ?? 0xffffff,
    height: defaults?.height ?? 0,
  };
}
export function validPrefabLightPatch(patch: Record<string, unknown>) {
  return (
    validLightOffset(patch.lightOffset) &&
    (patch.lightLumens === undefined ||
      (typeof patch.lightLumens === "number" &&
        Number.isFinite(patch.lightLumens) &&
        patch.lightLumens >= 0)) &&
    (patch.lightColor === undefined ||
      (typeof patch.lightColor === "number" &&
        Number.isInteger(patch.lightColor) &&
        patch.lightColor >= 0 &&
        patch.lightColor <= 0xffffff))
  );
}
type Source = {
  id: string;
  position: T.Vector3;
  torch: boolean;
  lumens: number;
  color: number;
};

function fixture(p: CustomPrefab): Source {
  const torch = p.kind === "mine-torch";
  const settings = prefabLightSettings(p);
  const position = p.lightOffset ? worldLightPosition(p,p.lightOffset) : new T.Vector3(
    0,
    torch ? settings.height : 2.6,
    torch ? 0.83 : 0,
  )
    .multiplyScalar((p.scale ?? 1) * (p.resizeScale ?? 1))
    .applyEuler(new T.Euler(p.angle ?? 0, p.yaw ?? 0, p.roll ?? 0, "YXZ"))
    .add(new T.Vector3(p.x, p.y ?? 0, p.z));
  return { id: p.id, position, torch, ...settings };
}

/** Gameplay-only index. Rebuild on a new run so editor changes are picked up. */
export class MineLighting {
  readonly fixtures: Source[] = [];
  readonly prefabs: CustomPrefab[] = [];
  readonly solids: CustomSolid[] = [];
  readonly flashes: T.PointLight[] = [];
  readonly aim = new T.Vector3();
  readonly center = new T.Vector3();
  constructor(level: CustomLevel) {
    for (const p of level.prefabs) {
      if (p.invisible || prefabLightSettings(p).lumens <= 0) continue;
      if (p.kind === "mine-torch" || p.kind === "ore-cluster")
        this.fixtures.push(fixture(p));
      else this.prefabs.push(p);
    }
    this.solids = level.solids.filter(
      (p) => !p.invisible && (p.lightLumens ?? 0) > 0,
    );
  }
}

/** Bound shader cost while keeping the nearest emitters active. Power is in lumens. */
export class PrefabLights extends T.Group {
  static readonly capacity = 16;
  private pool: T.PointLight[] = [];
  update(
    prefabs: CustomPrefab[],
    focus: T.Vector3,
    anchorFor?: (
      id: string,
      kind: "solid" | "prefab",
    ) => T.Object3D | undefined,
    solids: CustomSolid[] = [],
    mine?: MineLighting,
    budget = PrefabLights.capacity,
    collected?: ReadonlySet<string>,
  ) {
    const sources: Source[] = [];
    let bankedLights = 0;
    // Weight the stretch visible ahead of the truck, especially with a small
    // light budget. At the default spacing one pair stays behind the driver.
    const center = mine
      ? mine.center
          .copy(focus)
          .addScaledVector(mine.aim, Math.min(24, budget * 2.5))
      : focus;
    if (mine) {
      for (const source of mine.fixtures) {
        if (source.position.distanceToSquared(center) < 100 * 100)
          sources.push(source);
      }
    }
    const visit = (p: CustomPrefab | CustomSolid, kind: "prefab" | "solid") => {
      if (p.invisible || (p.lightLumens ?? DEFAULTS[p.kind]?.lumens ?? 0) <= 0)
        return;
      if (p.kind === "gold-star") {
        // Removing the light recompiles every lit material in the frame.
        // Reuse the slot for another nearby fixture, or leave it dark.
        if (collected?.has(p.id)) {
          bankedLights++;
          return;
        }
        if (mine && Math.hypot(p.x - focus.x, p.z - focus.z) > 150) return;
      }
      if (p.kind === "mine-torch" || p.kind === "ore-cluster") {
        if (Math.abs(p.x - focus.x) <= 85 && Math.abs(p.z - focus.z) <= 85)
          sources.push(fixture(p as CustomPrefab));
        return;
      }
      const settings = prefabLightSettings(p);
      const anchor = anchorFor?.(p.id, kind);
      if (anchor && !anchor.visible) return;
      const origin =
        kind === "prefab"
          ? anchor?.getObjectByName("prefab-light-origin")
          : undefined;
      const height =
        kind === "solid" ? (p as CustomSolid).h / 2 + 0.15 : settings.height;
      const position = p.lightOffset ? worldLightPosition(p,p.lightOffset) : origin
        ? origin.getWorldPosition(new T.Vector3())
        : anchor
          ? anchor.localToWorld(new T.Vector3(0, height, 0))
          : kind === "solid"
            ? new T.Vector3(0, height, 0)
                .applyEuler(
                  new T.Euler(p.angle ?? 0, p.yaw ?? 0, p.roll ?? 0, "YXZ"),
                )
                .add(new T.Vector3(p.x, p.y, p.z))
            : new T.Vector3(
                p.x,
                prefabY(p as CustomPrefab) +
                  height * ((p as CustomPrefab).resizeScale ?? 1),
                p.z,
              );
      sources.push({ id: p.id, position, torch: false, ...settings });
    };
    for (const p of mine?.prefabs ?? prefabs) visit(p, "prefab");
    for (const s of mine?.solids ?? solids) visit(s, "solid");
    sources.sort(
      (a, b) =>
        a.position.distanceToSquared(center) -
        b.position.distanceToSquared(center),
    );
    // Three includes the number of visible lights in its shader cache key.
    // Reserve the same slots for the entire run, even at an unlit entrance.
    const slots = mine
      ? Math.min(
          budget,
          mine.fixtures.length + mine.prefabs.length + mine.solids.length,
        )
      : Math.min(sources.length + bankedLights, PrefabLights.capacity);
    // Smoothly fade the outer torches before their slots change hands. Use
    // the next fixture's distance so this also works around bends and forks.
    const edge = mine
      ? Math.min(100, sources[slots]?.position.distanceTo(center) ?? 100)
      : Infinity;
    while (this.pool.length < slots) {
      const light = new T.PointLight(0xffffff, 0, 40, 2);
      light.castShadow = false;
      this.pool.push(light);
      this.add(light);
    }
    this.pool.forEach((light, i) => {
      light.visible = i < slots;
      if (!light.visible) return;
      // Brief flashes borrow the farthest slots instead of creating a shader
      // variant for every possible number of simultaneous explosions.
      const flash = mine?.flashes[slots - 1 - i];
      if (flash) {
        light.userData.prefabId = undefined;
        light.position.copy(flash.position);
        light.color.copy(flash.color);
        light.intensity = flash.intensity;
        light.distance = flash.distance;
        light.decay = flash.decay;
        return;
      }
      const source = sources[i];
      if (!source) {
        light.userData.prefabId = undefined;
        light.intensity = 0;
        return;
      }
      light.userData.prefabId = source.id;
      light.position.copy(source.position);
      light.color.setHex(source.color);
      const fade =
        mine && source.torch
          ? T.MathUtils.smoothstep(
              edge - source.position.distanceTo(center),
              0,
              9,
            )
          : 1;
      light.power = source.lumens * fade;
      light.decay = source.torch ? 4.4 : 2;
      light.distance = source.torch
        ? 30
        : Math.max(12, Math.min(80, Math.sqrt(source.lumens) * 2));
    });
  }
  inspect() {
    return this.pool
      .filter((o) => o.visible && o.userData.prefabId !== undefined)
      .map((o) => ({
        id: o.userData.prefabId as string,
        lumens: o.power,
        color: o.color.getHex(),
        position: o.position.toArray(),
      }));
  }
}
