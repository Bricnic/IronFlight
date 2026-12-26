export const brushKinds = ["paintbrush-start", "paintbrush-end"] as const;
export function isBrush(kind: string): kind is (typeof brushKinds)[number] {
  return kind === "paintbrush-start" || kind === "paintbrush-end";
}

export const journeyKinds = [
  "flux-coil",
  "plasma-rotor",
  "ice-drill",
  "relay-dish",
  "aurora-beacon",
  "battery-cell",
  "relay-pack",
  "potter-wheel",
  "shard-blade",
  "kiln-pounder",
  "tea-pagoda",
  "willow-vase",
  "tea-cup",
  "plate-stack",
  "wind-sock",
  "pinwheel-cutter",
  "drum-beater",
  "kite-tower",
  "festival-pole",
  "paper-lantern",
  "reel-box",
  "spice-brazier",
  "saber-disc",
  "pestle-press",
  "silk-kiosk",
  "minaret",
  "spice-jar",
  "date-box",
  "bubble-pump",
  "clam-bite",
  "urchin-wheel",
  "coral-spire",
  "conch-tower",
  "pearl-pot",
  "shell-basket",
  "orbit-well",
  "eclipse-saw",
  "comet-hammer",
  "star-dome",
  "sundial",
  "lens-case",
  "gear-stack",
  "silver-star",
  "stunt-flat",
  "slate-trap",
  "camera-dolly",
  "marquee-set",
  "klieg-light",
  "prop-crate",
  "film-can",
  "spring-cap",
  "snap-bloom",
  "spore-puff",
  "lantern-cap",
  "dew-lantern",
  "puffball",
  "curl-fern",
  "stage-arch",
  "concert-key",
  "clash-cymbals",
  "baton-sweep",
  "organ-pipes",
  "concert-horn",
  "snare-drum",
  "score-stand",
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
  "eruption-crater",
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
  "rail-path",
  "express-train",
  "transfer-ramp",
  "turntable",
  "semaphore",
  "mail-crane",
  "steam-valve",
  "station-clock",
  "rail-water-tower",
  "luggage-cart",
  "vent-cover",
  "brake-lever",
] as const;
export type JourneyKind = (typeof journeyKinds)[number];
export function isJourney(kind: string): kind is JourneyKind {
  return (journeyKinds as readonly string[]).includes(kind);
}

export interface Motion {
  target?: string;
  rescue?: boolean;
  crossing?: boolean;
  points?: [number, number, number][];
  index?: number;
  duration?: number;
  phase?: number;
  postDepth?: number;
  angle?: number;
  mirror?: boolean;
  latched?: boolean;
}
export function validMotion(m: Motion) {
  return (
    !!m &&
    typeof m === "object" &&
    !Array.isArray(m) &&
    (m.points === undefined ||
      (Array.isArray(m.points) &&
        m.points.length >= 2 &&
        m.points.length <= 64 &&
        m.points.every(
          (p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite),
        ))) &&
    (m.crossing === undefined || typeof m.crossing === "boolean") &&
    (m.rescue === undefined || typeof m.rescue === "boolean") &&
    (m.index === undefined ||
      (Number.isInteger(m.index) && m.index >= 0 && m.index < 8)) &&
    (m.target === undefined || typeof m.target === "string") &&
    (m.duration === undefined ||
      (Number.isFinite(m.duration) &&
        m.duration >= 0.1 &&
        m.duration <= 120)) &&
    (m.angle === undefined ||
      (Number.isFinite(m.angle) && Math.abs(m.angle) <= 90)) &&
    (m.phase === undefined || Number.isFinite(m.phase)) &&
    (m.postDepth === undefined ||
      (Number.isFinite(m.postDepth) && m.postDepth >= 0 && m.postDepth <= 500)) &&
    [m.mirror, m.latched].every(
      (v) => v === undefined || typeof v === "boolean",
    )
  );
}
