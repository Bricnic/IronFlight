import { it, expect, beforeAll } from "vitest";
import { initPhysics, Simulation } from "../src/simulation";
import { officialFileTracks } from "../src/official-levels";
import { registerCustomTrack } from "../src/custom-level";
import { driver, seedBrushes } from "./journey-driver";
beforeAll(initPhysics);
for (const [name, prize] of [
  ["First Edition", "bookworm"],
  ["Puddle Jumper", "ridgeback"],
  ["Last Departure", "night-porter"],
]) {
  for (const vehicle of [prize, "school-bus"]) {
    it(
      "drives " + name + " in " + vehicle,
      () => {
        const track = officialFileTracks.find((t) => t.name === name)!;
        registerCustomTrack(track);
        const sim = new Simulation();
        sim.setVehicle(vehicle);
        sim.startTrack(track.id, "easy", 1);
        sim.magicPortals = false;
        seedBrushes(sim, vehicle.length);
        const drive = driver(track.custom!, false, false),
          run = sim.trackRun!;
        for (
          let i = 0;
          i < 220 * 120 && run.status === "running" && sim.status === "driving";
          i++
        )
          sim.step(drive(sim));
        const log = [
          name,
          vehicle,
          run.elapsed,
          run.checkpoint,
          sim.integrity,
          run.status,
          sim.damageEvents.slice(-3).map((e) => e.source),
        ].join(" ");
        sim.dispose();
        expect(run.status, log).toBe("completed");
      },
      180000,
    );
  }
}
