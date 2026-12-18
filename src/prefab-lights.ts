import * as T from "three";
import { prefabY, type CustomPrefab, type CustomSolid } from "./custom-level";

const DEFAULTS: Record<
  string,
  { lumens: number; color: number; height: number }
> = {
  // 50,000 lux at one unit (isotropic power = 4 pi times intensity).
  "mine-torch": { lumens: 4 * Math.PI * 50000, color: 0xff973e, height: 1.37 },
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
  ) {
    // Discard distant sconces and unlit geometry before allocating candidates.
    const sources: {
      id: string;
      position: T.Vector3;
      torch: boolean;
      lumens: number;
      color: number;
    }[] = [];
    const visit = (p: CustomPrefab | CustomSolid, kind: "prefab" | "solid") => {
      if (p.invisible || (p.lightLumens ?? DEFAULTS[p.kind]?.lumens ?? 0) <= 0)
        return;
      const torch = p.kind === "mine-torch";
      const gem = p.kind === "ore-cluster";
      if (
        (torch || gem) &&
        (Math.abs(p.x - focus.x) > 85 || Math.abs(p.z - focus.z) > 85)
      )
        return;
      const settings = prefabLightSettings(p);
      const anchor = torch || gem ? undefined : anchorFor?.(p.id, kind);
      if (anchor && !anchor.visible) return;
      const origin =
        kind === "prefab"
          ? anchor?.getObjectByName("prefab-light-origin")
          : undefined;
      const height =
        kind === "solid" ? (p as CustomSolid).h / 2 + 0.15 : settings.height;
      const position = origin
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
      if (torch || gem) {
        const scale =
          ((p as CustomPrefab).scale ?? 1) *
          ((p as CustomPrefab).resizeScale ?? 1);
        position
          .set(0, torch ? height : 2.6, torch ? 0.83 : 0)
          .multiplyScalar(scale)
          .applyEuler(new T.Euler(p.angle ?? 0, p.yaw ?? 0, p.roll ?? 0, "YXZ"))
          .add(new T.Vector3(p.x, p.y ?? 0, p.z));
      }
      sources.push({ id: p.id, position, torch, ...settings });
    };
    for (const p of prefabs) visit(p, "prefab");
    for (const s of solids) visit(s, "solid");
    sources.sort(
      (a, b) =>
        a.position.distanceToSquared(focus) -
        b.position.distanceToSquared(focus),
    );
    sources.length = Math.min(sources.length, PrefabLights.capacity);
    while (this.pool.length < sources.length) {
      const light = new T.PointLight(0xffffff, 0, 40, 2);
      this.pool.push(light);
      this.add(light);
    }
    this.pool.forEach((light, i) => {
      const source = sources[i];
      light.visible = !!source;
      if (!source) return;
      light.userData.prefabId = source.id;
      light.position.copy(source.position);
      light.color.setHex(source.color);
      light.power = source.lumens;
      light.decay = source.torch ? 4.4 : 2;
      light.distance = source.torch
        ? 30
        : Math.max(12, Math.min(80, Math.sqrt(source.lumens) * 2));
    });
  }
  inspect() {
    return this.pool
      .filter((o) => o.visible)
      .map((o) => ({
        id: o.userData.prefabId as string,
        lumens: o.power,
        color: o.color.getHex(),
        position: o.position.toArray(),
      }));
  }
}
