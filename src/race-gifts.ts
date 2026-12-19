import locations from "./race-gifts.json";
import type { Track } from "./tracks";
import type { Position } from "./track-run";
const routes: Record<string, number[][]> = locations;
export const GIFT_RADIUS = 3.6;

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
  readonly boxes: (Position & { taken: boolean })[];
  count = 0;
  awarded = false;
  restored?: { part: string; at: number };
  constructor(track: Track) {
    this.trackId = track.id;
    const official = !track.custom || track.sourceFile;
    const positions =
      track.mode !== "race"
        ? []
        : (official && routes[track.id]) || customLine(track);
    this.boxes = positions.map(([x, y, z]) => ({
      x: track.legacy ? x + track.spawn.x : x,
      y,
      z,
      taken: false,
    }));
  }
}
