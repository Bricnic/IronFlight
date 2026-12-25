import { Triggers } from "../contacts";
import type { Input, Simulation } from "../simulation";
import { Nightmare } from "./nightmare";
import { MineTrain } from "./mine-train";
import { Shaft } from "./shaft";
import type { CustomSolid } from "../custom-level";
import type { Camera, Vector3 } from "three";

export class LevelScripts extends Triggers {
  train?: MineTrain;
  nightmare?: Nightmare;
  shaft?: Shaft;
  private event?: CustomSolid;
  private fire = (s: CustomSolid) => {
    switch (s.script) {
      case "journey.ts":
        this.event = s;
        break;
      case "mine-train.ts":
        this.train = new MineTrain(this);
        break;
      case "nightmare.ts":
        this.nightmare = new Nightmare(this);
        break;
      case "shaft.ts":
        this.shaft = new Shaft(s);
        break;
    }
  };
  before(s: Simulation, input: Input): Input | null {
    if (
      !s.trackRun ||
      s.trackRun.status !== "running" ||
      s.trackRun.awaitingRespawn ||
      s.status !== "driving"
    )
      return input;
    this.step(
      s.previousPosition,
      s.body.translation(),
      this.fire,
      (trigger, car) =>
        trigger.script !== "shaft.ts" || Shaft.canStart(trigger, car.y),
    );
    if (this.event) {
      s.journey.startScene(this.event);
      this.event = undefined;
    }
    const hornets = s.journey.hornets?.before(s);
    if (hornets !== undefined) return hornets;
    if (s.journey.chase?.before(s)) return null;
    if (s.journey.advanceScene()) return null;
    if (this.train?.advance(s)) return null;
    if (this.shaft) return {};
    const next = this.nightmare?.drive(s, input);
    if (this.nightmare?.frozen) {
      this.nightmare.advance();
      return null;
    }
    return next ?? input;
  }
  respawn() {
    if (this.shaft) this.rearm(this.shaft.trigger);
    this.shaft = undefined;
    this.nightmare?.reset();
  }
  camera(cam: Camera, car: Vector3) {
    if (this.shaft) this.shaft.camera(cam, car);
    else if (this.train) this.train.camera(cam);
    else if (this.nightmare && !this.nightmare.done)
      this.nightmare.camera(cam, car);
  }
}
