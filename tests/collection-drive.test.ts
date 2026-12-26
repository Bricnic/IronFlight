import { it, beforeAll, expect } from "vitest";
import { initPhysics, Simulation } from "../src/simulation";
import { registerCustomTrack } from "../src/custom-level";
import { officialFileTracks } from "../src/official-levels";
import { driver } from "./journey-driver";
import { requireSteering } from "./journey-forward";
beforeAll(initPhysics);
for (const folder of ["glowcap-hollow", "silver-screen-studios", "clockwork-observatory", "pearlwater-reef", "saffron-bazaar", "windward-festival", "porcelain-court", "aurora-relay", "brass-crescendo"])
  for (const [n, t] of officialFileTracks
    .filter((t) => t.sourceFile.includes("/" + folder + "/"))
    .entries()) {
    requireSteering(t);
    for (const shortcuts of [false, true])
      it(
        (shortcuts ? "shortcut " : "drive ") + t.name,
        () => {
          registerCustomTrack(t);
          const sim = new Simulation();
          sim.magicPortals = shortcuts;
          sim.startTrack(t.id, "easy", 1);
          const follow = driver(t.custom!, shortcuts);
          const run = sim.trackRun!;
          let trail: string[] = [];
          // The reward route leaves the silver line at the narrow plank and
          // the star jump. Allow for the unboosted approaches to those detours.
          const base = n === 7 ? 90 : 60 + 15 * n;
          const ideal = folder === "silver-screen-studios" ? base / 1.2 + 3 : base;
          for (
            let i = 0;
            i < (ideal + 25) * 120 &&
            run.status === "running" &&
            sim.status === "driving";
            i++
          ) {
            const input = follow(sim);
            if (i % 120 === 0) {
              const p = sim.body.translation(),
                v = sim.body.linvel();
              trail.push(
                [
                  Math.round(sim.time),
                  input.id,
                  Math.round(Math.hypot(v.x, v.z)),
                  input.error.toFixed(1),
                  p.y.toFixed(1),
                ].join("/"),
              );
              if (trail.length > 4) trail.shift();
            }
            sim.step(input);
            if (sim.body.translation().y < -45) break;
          }
          const log = [
            t.name,
            run.status,
            run.elapsed.toFixed(2),
            run.checkpoint,
            run.stars.size,
            run.gifts.bonus?.taken,
            sim.integrity.toFixed(2),
            trail.join(" "),
            sim.damageEvents.slice(-2).map((e) => e.source),
          ].join(" ");
          console.log("ROAD", log);
          sim.dispose();
          expect(run.status, log).toBe("completed");
          expect(run.stars.size, log).toBe(1);
          if (!shortcuts) expect(run.gifts.boxes[0].taken, log).toBe(true);
          expect(run.gifts.bonus?.taken, log).toBe(true);
          if (shortcuts) expect(run.elapsed, log).toBeLessThan(ideal - 5);
          if (!shortcuts)
            expect(Math.abs(run.elapsed - ideal), log).toBeLessThan(2);
        },
        180000,
      );
  }
