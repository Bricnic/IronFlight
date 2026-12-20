import { beforeAll, expect, it } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import { officialFileTracks } from "../src/official-levels";
import { Simulation, initPhysics } from "../src/simulation";
import { driveTempleDreamToCompletion, driveTempleLevelToCompletion } from "./temple-drive";
import { driveWestDreamToCompletion, driveWestLevelToCompletion } from "./west-drive";
import { driveBayDreamToCompletion, driveBayLevelToCompletion } from "./bay-drive";
import { driveCloudDreamToCompletion, driveCloudLevelToCompletion } from "./cloud-drive";
import { driveMedievalDreamToCompletion, driveMedievalLevelToCompletion } from "./medieval-drive";
import { driveNeonDreamToCompletion, driveNeonLevelToCompletion } from "./neon-drive";

beforeAll(initPhysics);

type Collection =
  | "temple"
  | "west"
  | "bay"
  | "cloud"
  | "medieval"
  | "neon";

const NOVEL_PROPS: Record<Collection, string[]> = {
  temple: ["idol-totem", "torch-post"],
  west: ["tnt-crate", "wanted-sign"],
  bay: ["powder-keg", "ball-stack"],
  cloud: ["kite", "wind-chime"],
  medieval: ["quintain", "hay-bale"],
  neon: ["holo-sign", "parking-meter"],
};

const LEVELS: { collection: Collection; id: `custom:${string}`; dream?: boolean }[] = [
  { collection: "temple", id: "custom:jungle-gate-run" },
  { collection: "temple", id: "custom:boulder-alley" },
  { collection: "temple", id: "custom:quicksand-crossing" },
  { collection: "temple", id: "custom:sunken-shrine" },
  { collection: "temple", id: "custom:lost-temple-expedition-dream", dream: true },
  { collection: "west", id: "custom:canyon-dust-run" },
  { collection: "west", id: "custom:gold-mine-gauntlet" },
  { collection: "west", id: "custom:train-crossing" },
  { collection: "west", id: "custom:desperado-ridge" },
  { collection: "west", id: "custom:wild-west-frontier-dream", dream: true },
  { collection: "bay", id: "custom:palm-shore-sprint" },
  { collection: "bay", id: "custom:cannon-cove" },
  { collection: "bay", id: "custom:kraken-wharf" },
  { collection: "bay", id: "custom:dead-mans-cay" },
  { collection: "bay", id: "custom:buccaneer-bay-dream", dream: true },
  { collection: "cloud", id: "custom:cirrus-sprint" },
  { collection: "cloud", id: "custom:rainbow-span" },
  { collection: "cloud", id: "custom:thunderhead-alley" },
  { collection: "cloud", id: "custom:tempest-spire" },
  { collection: "cloud", id: "custom:cloud-kingdom-dream", dream: true },
  { collection: "medieval", id: "custom:castle-gate-sprint" },
  { collection: "medieval", id: "custom:catapult-field" },
  { collection: "medieval", id: "custom:dragon-pass" },
  { collection: "medieval", id: "custom:drawbridge-keep" },
  { collection: "medieval", id: "custom:medieval-kingdom-dream", dream: true },
  { collection: "neon", id: "custom:synthwave-strip" },
  { collection: "neon", id: "custom:laser-grid-lockdown" },
  { collection: "neon", id: "custom:rooftop-run" },
  { collection: "neon", id: "custom:midnight-overdrive" },
  { collection: "neon", id: "custom:neon-city-dream", dream: true },
];

function driveSkilled(entry: (typeof LEVELS)[number]): { destroyed: string[] } {
  const { collection, id, dream } = entry;
  if (collection === "temple")
    return dream ? driveTempleDreamToCompletion() : driveTempleLevelToCompletion(id);
  if (collection === "west")
    return dream ? driveWestDreamToCompletion() : driveWestLevelToCompletion(id, "demolition");
  if (collection === "bay")
    return dream ? driveBayDreamToCompletion() : driveBayLevelToCompletion(id);
  if (collection === "cloud")
    return dream ? driveCloudDreamToCompletion() : driveCloudLevelToCompletion(id);
  if (collection === "medieval")
    return dream ? driveMedievalDreamToCompletion() : driveMedievalLevelToCompletion(id);
  return dream ? driveNeonDreamToCompletion() : driveNeonLevelToCompletion(id);
}

/** Hold a fixed throttle with zero steering for one life. */
function driveStraight(id: `custom:${string}`, throttle = 1) {
  registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
  const sim = new Simulation();
  try {
    sim.startTrack(id, "easy", 1);
    for (let i = 0; i < 120 / DT && sim.trackRun!.status === "running"; i++)
      sim.step({ throttle });
    return { status: sim.trackRun!.status, hits: sim.damageEvents.map((e) => e.source) };
  } finally {
    sim.dispose();
  }
}

for (const entry of LEVELS) {
  it(`QA(b): ${entry.id} smashes 3+ props incl. a collection novelty`, () => {
    const { destroyed } = driveSkilled(entry);
    expect(destroyed.length, `${entry.id} demolished count`).toBeGreaterThanOrEqual(3);
    const track = officialFileTracks.find((t) => t.id === entry.id)!;
    const kinds = new Map(
      (track.custom?.prefabs ?? []).map((p) => [p.id, p.kind]),
    );
    const novels = NOVEL_PROPS[entry.collection];
    expect(
      destroyed.some((id) => novels.includes(kinds.get(id) ?? "")),
      `${entry.id} smashes a novel prop (${destroyed.join(",")})`,
    ).toBe(true);
  });

  if (entry.id === "custom:catapult-field") {
    it(`QA(a): ${entry.id} rewards clearing the straight ahead of the first volley`, () => {
      // Full throttle beats the east engine's first stone and carries over the pit.
      expect(driveStraight(entry.id)).toEqual({ status: "completed", hits: [] });
      const slower = driveStraight(entry.id, 0.5);
      expect(slower.status).toBe("failed");
      expect(slower.hits).toContain("catapult");
    });
    continue;
  }

  it(`QA(a): ${entry.id} punishes the naive full-speed line`, () => {
    const { status, hits } = driveStraight(entry.id);
    expect(
      status !== "completed" || hits.length > 0,
      `${entry.id} naive line must meet interference (status=${status}, hits=${hits.join(",")})`,
    ).toBe(true);
  });
}
