import type { CustomPrefab } from "../custom-level";
import { actor, prop } from "./actors";
import { display, verge, waterfall } from "./approach";
import { backdrop } from "./backdrop";
import {
  edge,
  inflatableWall,
  leaf,
  planet,
  rails,
  roomWall,
  trafficLane,
} from "./habitat";
import {
  bleachers,
  bubbles,
  catapultPit,
  detail,
  trafficCrossing,
} from "./details";
import type { Kit } from "./kit";
import * as pyramid from "./pyramid";
import { sceneModel, tombSolid } from "./prefabs";
import { landmark } from "./scenery";
import { placedDeck } from "./routes";
import { movingDeck } from "./platform";
import {
  Platform,
  placedEncounter,
  placementPose,
  themes,
  type Tour,
} from "./tour";
import { Tomb } from "./tomb";

/** Build one placement in the gameplay batches, or an editor-local kit. */
export function placeModel(k: Kit, p: CustomPrefab, tour?: Tour) {
  const model = sceneModel(p.kind);
  if (!model) return;
  const f = themes[model.theme],
    [c, b, d] = f.palette;
  const pose = placementPose(p);
  const v = p.variant ?? {},
    i = v.index ?? 1,
    side = v.side ?? 1;
  const variation = v.variation ?? (p.kind === "snow-pine-tree" ? 0.3 : 0.8);
  const size = p.resizeScale ?? 1;
  const build = () => {
    switch (model.model) {
      case "deck": {
        const deck = placedDeck({ ...p, resizeScale: 1 });
        if (!model.skin) return laneTrim(k, deck);
        const platform =
          tour?.platforms.get(p.id) ??
          new Platform(model.skin, pose, model.skin === "chip");
        return movingDeck(k, deck, platform);
      }
      case "landmark":
        return landmark(k, f, variation, !!model.big, pose.y);
      case "detail":
        return detail(k, f, i, variation);
      case "waterfall":
        return waterfall(k, f, i, side);
      case "display":
        return display(k, f, i, !!model.tiny, model.asset!, v.period ?? 5);
      case "verge":
        return verge(k, f, side);
      case "inflatable":
        return inflatableWall(k, v.width ?? 20, v.height ?? 1, v.color ?? c);
      case "room":
        return roomWall(k, f, i);
      case "planet":
        return planet(k, f);
      case "leaf":
        return leaf(k, i, side);
      case "rails":
        return rails(k, f);
      case "lane":
        return trafficLane(k, f);
      case "edge":
        return edge(k, f, i, side, variation);
      case "pit":
        return catapultPit(k);
      case "grandstand":
        return bleachers(k, side);
      case "bubbles":
        return bubbles(k);
      case "crossing":
        return trafficCrossing(
          k,
          tour?.crossings.get(p.id)?.cars ??
            Array.from({ length: 4 }, (_, index) => ({ index })),
        );
      case "actor":
        return actor(k, f, tour?.placed.get(p.id) ?? placedEncounter(p));
      case "set":
        return backdrop(
          k,
          tour?.placed.get(p.id) ?? placedEncounter(p),
          f,
          () => prop(k, model.asset!, c, b, d),
        );
      case "sign":
        return pyramid.sign(k);
      case "layer":
        return pyramid.layer(k, i, v.width ?? 20);
      case "gate":
        return pyramid.gate(k);
      case "panel":
        return pyramid.wallPanel(k, i, v.width ?? 11);
      case "flame":
        return pyramid.flame(k, i);
      case "pitSpikes":
        return pyramid.pitSpikes(k, v.width ?? 12, v.depth ?? 12);
      case "arrows":
      case "spikes":
        return pyramid.trap(k, tombSolid({ ...p, resizeScale: 1 })!);
      case "statue":
        return pyramid.statue(k);
      case "treasure":
        return pyramid.treasure(k);
      case "mummy": {
        const home = tombSolid(p)!;
        const m =
          tour?.tomb?.mummies.find((m) => m.home.id === home.id) ??
          new Tomb([home]).mummies[0];
        pyramid.lid(k, m);
        return;
      }
      case "crown":
        return pyramid.crown(k);
      default:
        throw new Error("Unknown scenery model " + model.model);
    }
  };
  const node = model.lethal && p.enableHurtbox !== false
    ? k.prop(pose, p.kind, "lethal", build, model.distance, true, { id: p.id })
    : model.mode
      ? k.prop(pose, model.label, model.mode, build, model.distance, false, {
          id: p.id,
          collisionMode:
            p.enableHitbox === false ? "intangible" : p.collisionMode,
        })
      : k.at(pose, build, model.distance);
  node.name = p.id;
  node.visible = !p.invisible;
  node.scale.setScalar(size);
  if (model.model === "mummy" && tour?.tomb && !p.invisible) {
    const m = tour.tomb.mummies.find((m) => m.home.id === tombSolid(p)!.id);
    if (m) k.at(pose, () => pyramid.mummy(k, m)).scale.setScalar(size);
  }
  return node;
}

export function laneTrim(k: Kit, deck: import("../course").CourseSolid) {
  const surface = k.group(0, 0, 0, 0, () => {
    for (const x of [-2.52, 2.52]) {
      k.light(0x39ffdf, x, 0.2, 0, 0.18, 0.06, deck.d);
      for (let z = 1; z < deck.d; z += 2)
        k.box(0x252538, x, 0.245, z - deck.d / 2, 0.24, 0.06, 0.86);
    }
  });
  surface.rotation.set(deck.angle ?? 0, 0, deck.roll ?? 0, "YXZ");
}
