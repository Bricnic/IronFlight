import type { CourseSolid } from "../course";
import type { Track } from "../tracks";
import { offset, Tour } from "./tour";

// Auxiliary lanes share a frame with the encounter so the painted approach,
// collision mesh and exit all agree on slopes, including left-hand bends.
export function alternateLane(track: Track): CourseSolid[] {
  const tour = Tour.forTrack(track);
  if (
    !tour ||
    (!tour.platform &&
      !["bridge", "climb", "bank", "bypass", "launch"].includes(tour.scene))
  )
    return [];
  const event = tour.events.find(
    (e) => e.scene && (!tour.platform || e.pose === tour.platform.pose),
  );
  if (!event) return [];
  const a = event.pose;
  const color = tour.theme.palette[1],
    texture = tour.theme.texture;
  const width = 5.4;
  const bank = tour.scene === "bank" || tour.scene === "climb";
  const launch = tour.scene === "launch" || tour.platform?.launch;
  const side = event.side;
  const lateral =
    (event.asset === "toast" ? -side : side) * (launch ? 6.1 : 8.4);
  const run = launch ? 9 : 13;
  const lift = launch ? 2.05 : bank ? 3.2 : 2.2;
  const deck = tour.scene === "bridge" ? 15 : 10;
  const grade =
    (tour.path[tour.path.indexOf(a) + 1]?.y ?? a.y) -
    (tour.path[tour.path.indexOf(a) - 1]?.y ?? a.y);
  const slope = Math.max(-0.35, Math.min(0.35, grade / 14));
  const pieces: CourseSolid[] = [];
  function segment(z: number, span: number, rise: number, mid: number) {
    const pos = offset(a, lateral, -1.96 + mid + slope * z, z);
    const pitch = -Math.atan(rise / span + slope);
    const id = "tour-lane-" + pieces.length;
    pieces.push({
      ...pos,
      id,
      ...(tour?.platform?.id === id && { invisible: true }),
      kind: rise ? "ramp" : "road",
      angle: pitch,
      y: pos.y - 0.16,
      roll: bank && rise === 0 ? side * 0.095 : 0,
      w: width,
      d: span / Math.cos(pitch) + 0.07,
      h: 0.32,
      color,
      texture,
    });
  }
  if (launch) segment(-run / 2, run, lift, lift / 2);
  else {
    segment(-(deck + run) / 2, run, lift, lift / 2);
    segment(0, deck, 0, lift);
    segment((deck + run) / 2, run, -lift, lift / 2);
  }
  return pieces;
}
