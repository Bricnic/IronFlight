import builtins from "./builtins.json";
import type { Track } from "../tracks";
import models from "./models.json";
import type { CollisionMode, CustomPrefab, CustomSolid } from "../custom-level";

export interface Model {
  model: string;
  theme: string;
  label: string;
  mode?: CollisionMode;
  lethal?: boolean;
  distance: number;
  asset?: string;
  motion?: string;
  scene?: string;
  tiny?: boolean;
  big?: boolean;
  skin?: string;
}
export interface Variant {
  index?: number;
  variation?: number;
  side?: number;
  slot?: number;
  period?: number;
  width?: number;
  height?: number;
  depth?: number;
  color?: number;
  pitch?: number;
  bank?: number;
  /** Local plate X, Y, Z and cycle offset. */
  plates?: [number, number, number, number][];
}
export const sceneKinds = Object.keys(models) as (keyof typeof models)[];
export const pickupKinds = [
  "race-gift",
  "gold-gift",
  "prize-teeth",
  "prize-ice",
  "prize-piston",
] as const;
export function sceneModel(kind: string): Model | undefined {
  return Object.hasOwn(models, kind)
    ? (models[kind as keyof typeof models] as Model)
    : undefined;
}
export function isPrizeTrap(kind: string) {
  return (
    kind === "prize-ice" || kind === "prize-teeth" || kind === "prize-piston"
  );
}
export function validVariant(v: Variant) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  return Object.entries(v).every(([key, value]) => {
    if (key === "plates")
      return (
        Array.isArray(value) &&
        value.length > 0 &&
        value.length <= 256 &&
        value.every(
          (row) =>
            Array.isArray(row) &&
            row.length === 4 &&
            row.every(Number.isFinite),
        )
      );
    if (!Number.isFinite(value)) return false;
    if (key === "slot") return Number.isInteger(value) && value >= 0;
    if (["width", "height", "depth", "period"].includes(key))
      return value > 0 && value <= 2000;
    return ["side", "index", "variation", "color", "pitch", "bank"].includes(
      key,
    );
  });
}
export function tombSolid(p: CustomPrefab): CustomSolid | undefined {
  const coffin = p.kind === "mummy-coffin",
    arrows = p.kind === "tomb-arrows";
  if (!coffin && !arrows && p.kind !== "tomb-spikes") return;
  const size = p.resizeScale ?? 1;
  const prefix = coffin ? "coffin-" : arrows ? "arrows-" : "spikes-";
  return {
    id: p.id.startsWith(prefix) ? p.id : prefix + p.id,
    kind: coffin ? "barrier" : "tile",
    x: p.x,
    z: p.z,
    y: (p.y ?? 0) + (coffin ? 5 : 0.01) * size,
    yaw: p.yaw,
    w: (p.variant?.width ?? (coffin ? 6 : arrows ? 36 : 10)) * size,
    h: (coffin ? 10 : 0.04) * size,
    d: (p.variant?.depth ?? (coffin ? 3 : arrows ? 1.3 : 6)) * size,
    color: coffin ? 1514546 : arrows ? 8399379 : 3679515,
    texture: "temple_stone_01",
    cameraCollision: coffin,
    invisible: p.invisible,
    enableHitbox: p.enableHitbox,
  };
}

/** The eight original tracks have code-defined roads and no CustomLevel file. */
export function levelPrefabs(track: Track): readonly CustomPrefab[] {
  return (
    track.custom?.prefabs ??
    (builtins as Record<string, CustomPrefab[]>)[track.id] ??
    []
  );
}
