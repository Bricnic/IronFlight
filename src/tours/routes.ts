import type { CourseSolid } from "../course";
import type { Track } from "../tracks";
import { sceneModel } from "./prefabs";
import type { CustomPrefab } from "../custom-level";
import { themes, offset, Tour } from "./tour";

export function placedDeck(p: CustomPrefab): CourseSolid {
  const m = sceneModel(p.kind)!;
  const f = themes[m.theme];
  const size = p.resizeScale ?? 1;
  const pitch =
    p.variant?.pitch ??
    (p.kind.endsWith("-ramp") || m.skin === "chip" ? -0.23 : 0);
  return {
    id: p.id,
    x: p.x,
    y: p.y ?? 0,
    z: p.z,
    yaw: p.yaw ?? 0,
    kind: pitch ? "ramp" : "road",
    w: 5.4 * size,
    h: 0.32 * size,
    d: (p.variant?.depth ?? (m.skin === "candle" ? 15 : 10)) * size,
    angle: pitch,
    roll: p.variant?.bank ?? 0,
    color: f.palette[1],
    texture: f.texture,
    invisible: !!m.skin || p.invisible,
    enableHitbox: p.enableHitbox,
  };
}

// Auxiliary lanes share a frame with the encounter so the painted approach,
// collision mesh and exit all agree on slopes, including left-hand bends.
export function alternateLane(track: Track): CourseSolid[] {
  if (track.custom)
    return track.custom.prefabs
      .filter((p) => sceneModel(p.kind)?.model === "deck")
      .map(placedDeck);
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
export function roomWalls(track: Track): CourseSolid[] {
  // Stop the camera at the visible panels, including when an editor moves
  // a wall or opens a gap in the perimeter.
  const walls: CourseSolid[] = [];
  for (const p of track.custom?.prefabs ?? []) {
    if (
      sceneModel(p.kind)?.model !== "room" ||
      p.enableHitbox === false ||
      (p.collisionMode ??
        track.custom?.sceneryCollisions?.[p.id] ??
        "solid") !== "solid"
    )
      continue;
    const size = p.resizeScale ?? 1;
    walls.push({
      id: p.id,
      kind: "barrier",
      color: 0xffd5ac,
      x: p.x,
      y: (p.y ?? 0) + 30 * size,
      z: p.z,
      yaw: p.yaw,
      w: 48 * size,
      d: 2 * size,
      h: 100 * size,
      invisible: true,
      enableHitbox: true,
      cameraCollision: true,
    });
  }
  return walls;
}
