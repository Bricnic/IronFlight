import { goldGifts } from "./gold-gifts";
import { ROUTES } from "./routes";
import locations from "./race-gifts.json";
import type { Track } from "./tracks";
import type { Position } from "./track-run";
const routes: Record<string, number[][]> = locations;
export const GIFT_RADIUS = 3.6;
// A tighter sweep makes the driver commit to the hazardous line.
export const GOLD_GIFT_RADIUS = 2.25;
type Gift = Position & {
  id?: string;
  taken: boolean;
  gold?: boolean;
  yaw?: number;
  size?: number;
  invisible?: boolean;
};

function customLine(track: Track) {
  const line = [
    track.spawn,
    ...track.checkpoints.map((p) => ({ x: p.x, y: p.y ?? 2, z: p.z })),
  ];
  const lengths = line
    .slice(1)
    .map((p, i) =>
      Math.hypot(p.x - line[i].x, p.y - line[i].y, p.z - line[i].z),
    );
  const total = lengths.reduce((a, b) => a + b, 0);
  if (total < 15) return [];
  const margin = Math.min(total * 0.34, Math.max(115, total * 0.18));
  return Array.from({ length: 5 }, (_, j) => {
    let d = margin + ((total - 2 * margin) * j) / 4;
    let i = 0;
    while (i < lengths.length - 1 && d > lengths[i]) d -= lengths[i++];
    const u = d / Math.max(0.001, lengths[i]),
      a = line[i],
      b = line[i + 1];
    return [
      a.x + (b.x - a.x) * u,
      a.y + (b.y - a.y) * u,
      a.z + (b.z - a.z) * u,
    ];
  });
}
export class RaceGifts {
  readonly trackId: string;
  readonly boxes: Gift[];
  readonly bonus?: Gift;
  readonly bonuses: Gift[];
  readonly all: readonly Gift[];
  count = 0;
  awarded = false;
  restored?: { part: string; at: number };
  constructor(track: Track, variant = "default") {
    this.trackId = track.id;
    const placed =
      track.custom?.prefabs.filter(
        (p) => p.kind === "race-gift" || p.kind === "gold-gift",
      ) ?? [];
    if (track.custom && (track.sourceFile || placed.length)) {
      const gifts = placed.map((p) => ({
        id: p.id,
        x: p.x,
        y: p.y ?? 1.9,
        z: p.z,
        taken: false,
        gold: p.kind === "gold-gift",
        yaw: p.yaw,
        size: p.resizeScale,
        invisible: p.invisible,
      }));
      this.boxes = gifts.filter((p) => !p.gold);
      this.bonuses = gifts.filter((p) => p.gold);
      this.bonus = this.bonuses[0];
      this.all = [...this.boxes, ...this.bonuses];
      return;
    }
    const official = !track.custom || track.sourceFile;
    const positions =
      track.mode !== "race"
        ? []
        : (official && routes[track.id]) || customLine(track);
    const laneX = track.legacy
      ? (ROUTES.find((r) => r.id === variant)?.x ?? track.spawn.x)
      : 0;
    this.boxes = positions.map(([x, y, z]) => ({
      x: laneX + x,
      y,
      z,
      taken: false,
    }));
    const bonus = official && goldGifts[track.id];
    if (bonus) {
      const [x, y, z] = bonus;
      this.bonus = { x: laneX + x, y, z, taken: false, gold: true };
    }
    this.bonuses = this.bonus ? [this.bonus] : [];
    this.all = this.bonus ? [...this.boxes, this.bonus] : this.boxes;
  }
}
