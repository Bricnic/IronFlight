import { beforeAll, expect, it } from "vitest";
import { Quaternion, Vector3 } from "three";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import { officialFileTracks } from "../src/official-levels";
import { Simulation, initPhysics } from "../src/simulation";

beforeAll(initPhysics);

/** Full-speed straight run over a ramp must stay upright and cross the gap. */
const tracks = officialFileTracks.filter((t) =>
  /underwater-kingdom|insect-kingdom|clockwork-kingdom/.test(
    t.sourceFile ?? "",
  ),
);

type RampSolid = {
  id: string;
  x: number;
  z: number;
  d: number;
  yaw?: number;
  angle?: number;
};

for (const track of tracks) {
  const ramps = (
    (track.custom!.solids as unknown as (RampSolid & {
      kind: string;
    })[]) ?? []
  ).filter((s) => s.kind === "ramp");
  for (const lip of ramps) {
    it(`full speed over ${track.id} ${lip.id} stays upright and crosses`, () => {
      registerCustomTrack(track);
      const sim = new Simulation();
      try {
        sim.startTrack(track.id as `custom:${string}`);
        // A bridge exit faces downhill. Start at its foot, on solid ground.
        const yaw = (lip.yaw ?? 0) + ((lip.angle ?? 0) > 0 ? Math.PI : 0);
        const fx = Math.sin(yaw);
        const fz = Math.cos(yaw);
        const d = lip.d;
        const px = lip.x - fx * (d / 2 + 16);
        const pz = lip.z - fz * (d / 2 + 16);
        sim.body.setTranslation({ x: px, y: 2, z: pz }, true);
        sim.body.setRotation(
          new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw),
          true,
        );
        sim.body.setLinvel({ x: fx * 20, y: 0, z: fz * 20 }, true);
        const startS = px * fx + pz * fz;
        let minUp = 1;
        let crossed = false;
        for (
          let i = 0;
          i < Math.ceil(8 / DT) && sim.trackRun!.status === "running";
          i++
        ) {
          sim.step({ steer: 0, throttle: 1, brake: 0 });
          const q = sim.body.rotation();
          minUp = Math.min(minUp, 1 - 2 * (q.x * q.x + q.z * q.z));
          const p = sim.body.translation();
          if (p.x * fx + p.z * fz - startS > d / 2 + 16 + 30) {
            crossed = true;
            break;
          }
        }
        const damage = sim.damageEvents.map((e) => e.source).join(",");
        expect(
          minUp,
          `${track.id} ${lip.id} min up (damage: ${damage || "none"})`,
        ).toBeGreaterThan(0.35);
        expect(
          crossed,
          `${track.id} ${lip.id} crossed (damage: ${damage || "none"})`,
        ).toBe(true);
      } finally {
        sim.dispose();
      }
    });
  }
}
