import { beforeAll, beforeEach, expect, it, vi } from "vitest";
import { Simulation, initPhysics } from "../src/simulation";
import {
  blankLevel,
  registerCustomTrack,
  toTrack,
  validateCustomLevel,
  type CustomPrefab,
} from "../src/custom-level";

beforeAll(initPhysics);

beforeEach(() => {
  const ctx = {
    fillRect: () => {},
    strokeRect: () => {},
    fillText: () => {},
    measureText: () => ({ width: 10 }),
  };
  vi.stubGlobal("document", {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ctx,
    }),
    createElementNS: () => ({
      addEventListener: () => {},
      removeEventListener: () => {},
      src: "",
    }),
  });
});

function fixture(name: string, prefabs: CustomPrefab[], lives = 3) {
  const level = blankLevel(name);
  level.prefabs = prefabs;
  // Respawn far from the mailbox sensor so one death stays one death.
  level.checkpoints = [{ x: 0, z: 40 }];
  const track = toTrack(validateCustomLevel(level));
  registerCustomTrack(track);
  const sim = new Simulation();
  sim.startTrack(track.id, "easy", lives);
  return sim;
}

/** Run until the sim has spent `respawns` lives and is driving again. */
function awaitRespawn(sim: Simulation, respawns: number) {
  for (
    let i = 0;
    i < 60 && (sim.trackRun!.respawns < respawns || sim.status !== "driving");
    i++
  )
    sim.run(0.5);
  expect(sim.trackRun!.respawns).toBe(respawns);
  expect(sim.status).toBe("driving");
}

/** Let the mailbox at the spawn grab the truck and finish the show. */
function dieByMailbox(sim: Simulation) {
  sim.body.setTranslation({ x: 5, y: 2, z: 0 }, true);
  sim.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
  for (let i = 0; i < 120 && !sim.dungeon.mailboxHolding; i++)
    sim.step({ brake: 1 });
  expect(sim.dungeon.mailboxHolding).toBe(true);
  const spent = sim.trackRun!.respawns + 1;
  awaitRespawn(sim, spent);
  expect(
    sim.damageEvents.some((e) => e.source === "mailbox"),
    "mailbox makes the kill",
  ).toBe(true);
}

it("defaults the corruption toggle to off", () => {
  const sim = fixture("Corruption Default", []);
  expect(sim.mailboxCorruptionEnabled).toBe(false);
  expect(sim.mailboxCorrupted).toBe(false);
});

it("shrinks the respawned truck after a mailbox death", () => {
  const sim = fixture("Corruption On", [
    { id: "mb", kind: "mailbox", x: 0, z: 0 },
  ]);
  sim.mailboxCorruptionEnabled = true;
  dieByMailbox(sim);
  expect(sim.mailboxCorrupted).toBe(true);
});

it("restores the model after the next natural death", () => {
  const sim = fixture("Corruption Clears", [
    { id: "mb", kind: "mailbox", x: 0, z: 0 },
  ]);
  sim.mailboxCorruptionEnabled = true;
  dieByMailbox(sim);
  expect(sim.mailboxCorrupted).toBe(true);
  sim.damage("chassis-front", 10000);
  awaitRespawn(sim, sim.trackRun!.respawns + 1);
  expect(sim.mailboxCorrupted).toBe(false);
});

it("leaves the truck full-size when the toggle is off", () => {
  const sim = fixture("Corruption Off", [
    { id: "mb", kind: "mailbox", x: 0, z: 0 },
  ]);
  dieByMailbox(sim);
  expect(sim.mailboxCorrupted).toBe(false);
});
