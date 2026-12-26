import type { Simulation } from "../simulation";
import type { Rig, Piece } from "./rig";
import type { Sculpt } from "./models";
import type { Group, Mesh } from "three";
import { reef } from "./reef";
import { souk } from "./souk";
import { kite } from "./kite";
import { kiln } from "./kiln";
import { polar } from "./polar";
import { orrery } from "./orrery";

export type Stage = {
  id: string;
  kinds: string[];
  colors: number[];
  /** Stacked collision cylinders, base first, given as [height, radius]. */
  skyline: [number, number][][];
  // The first three entries are the driving mechanic and two hazards.
  draw(b: Sculpt, index: number): void;
  touch(s: Simulation, r: Rig): void;
  direct?: import("./bosses/model").Director;
  range?: number;
  acid?: boolean;
  finaleAngle?: number;
  build?(b: Sculpt, part: number): void;
  lift?: (progress: number) => number;
  pose?(actor: Group, parts: Mesh[], t: number, attack: number): void;
  finish?(actor: Group, scenery: Mesh[], t: number): void;
};
export const stages: Stage[] = [orrery, polar, kiln, kite, souk, reef];
const byKind = new Map(
  stages.flatMap((stage) =>
    stage.kinds.map((kind, index) => [kind, { stage, index }] as const),
  ),
);
export const exhibit = (kind: string) => byKind.get(kind);
export function exhibitSetup(r: Rig) {
  const spec = exhibit(r.p.kind);
  if (!spec) return;
  const i = spec.index;
  const [w, h, d] = [
    [6, 0.08, 6],
    [6.4, 6.4, 1.2],
    [5.8, 4.2, 4],
    [7.4, 13, 7.4],
    [5.6, 8, 5.6],
    [2.8, 2.6, 2.8],
    [2.4, 2.2, 2.4],
  ][i];
  const v = r.add(
    r.p.kind,
    i === 0 ? "boost" : i < 3 ? "crush" : i < 5 ? "wall" : "break",
    w,
    h,
    d,
  );
  v.move(0, h / 2, 0);
  v.live = i === 1 || i === 2;
  r.near = i === 3 || i === 4 ? 210 : 145;
}
export function exhibitPose(r: Rig, t: number) {
  const spec = exhibit(r.p.kind);
  if (!spec) return;
  const v = r.pieces[0],
    m = r.p.motion;
  const phase = ((t + (m?.phase ?? 0)) * Math.PI * 2) / (m?.duration ?? 3.8);
  if (v.style === "wind-sock") v.move(0, .04, 0, 0, r.side < 0 ? Math.PI : 0);
  if (spec.index === 1) v.move(0, 3.22, 0, 0, 0, phase * r.side);
  if (spec.index === 2)
    v.move(0, 2.14 + 4.4 * (1 + Math.sin(phase)), 0, 0, 0, 0);
}
export function exhibitModel(b: Sculpt, v: Piece) {
  const spec = exhibit(v.style);
  if (!spec) return false;
  spec.stage.draw(b, spec.index);
  return true;
}
export function pad(s: Simulation, r: Rig) {
  if (r.p.enableHitbox === false || r.p.name === "Finale") return;
  const local = r.local(s.body.translation());
  const entered =
    Math.hypot(local.x, local.z) < 3.65 && local.y > 0 && local.y < 3.2;
  if (
    r.p.kind === "bubble-pump" &&
    s.journey.time - r.lastHit < 1.6 &&
    s.body.linvel().y < 0
  ) {
    const v = s.body.linvel();
    s.body.setLinvel({ ...v, y: v.y * 0.986 }, true);
  }
  if (entered && !r.occupied) {
    exhibit(r.p.kind)!.stage.touch(s, r);
    r.lastHit = s.journey.time;
    s.journey.cue++;
  }
  r.occupied = entered;
}
