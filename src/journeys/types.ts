export const journeyKinds = [
  "pull-tab",
  "accordion-bridge",
  "valley-fold",
  "book-press",
  "compass-cutter",
  "type-block",
  "brass-spool",
  "paper-house",
  "blotter",
  "paper-whale",
  "atlas-beacon",
  "popup-port",
  "paper-cape",
  "paper-sloop",
  "closing-atlas",
  "herd-crossing",
  "footprint-ramp",
  "club-tail",
  "runner-flock",
  "falling-basalt",
  "mud-print",
  "tree-fern",
  "fossil-arch",
  "cycad",
  "split-log",
  "seed-pod",
  "valley-calf",
  "fallen-redwood",
] as const;
export type JourneyKind = (typeof journeyKinds)[number];
export function isJourney(kind: string): kind is JourneyKind {
  return (journeyKinds as readonly string[]).includes(kind);
}

export interface Motion {
  target?: string;
  index?: number;
  duration?: number;
  phase?: number;
  angle?: number;
  mirror?: boolean;
  latched?: boolean;
}
export function validMotion(m: Motion) {
  return (
    !!m &&
    typeof m === "object" &&
    !Array.isArray(m) &&
    (m.index === undefined ||
      (Number.isInteger(m.index) && m.index >= 0 && m.index < 4)) &&
    (m.target === undefined || typeof m.target === "string") &&
    (m.duration === undefined ||
      (Number.isFinite(m.duration) &&
        m.duration >= 0.1 &&
        m.duration <= 120)) &&
    (m.angle === undefined ||
      (Number.isFinite(m.angle) && Math.abs(m.angle) <= 90)) &&
    (m.phase === undefined || Number.isFinite(m.phase)) &&
    [m.mirror, m.latched].every(
      (v) => v === undefined || typeof v === "boolean",
    )
  );
}
