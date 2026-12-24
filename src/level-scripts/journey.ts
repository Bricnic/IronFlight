import { model } from "../journeys/models";
import R from "@dimforge/rapier3d-compat";
import { Vector3, type Camera } from "three";
import { DT } from "../clock";
import { allowsDamage } from "../contacts";
import type { Simulation } from "../simulation";
import type { CustomSolid } from "../custom-level";
import { buildRigs, type Rig, type Piece } from "../journeys/rig";

export class Journey {
  rigs: Rig[];
  hasPlatforms = false;
  time = 0;
  cue = 0;
  scene?: CustomSolid;
  sceneTime = 0;
  private gate = 0;
  private refuge = 0;
  private saved?: { time: number; states: number[][] };
  constructor(s: Simulation) {
    const meshes = new Map<string, R.ColliderDesc>();
    this.rigs = buildRigs(s.courseTrack?.custom?.prefabs ?? []);
    for (const r of this.rigs) {
      r.pose(0);
      for (const v of r.pieces) {
        if (v.contact === "decal") continue;
        const half = r.scale / 2;
        v.shape = new R.Cuboid(v.w * half, v.h * half + 0.035, v.d * half);
        if (v.contact === "break" || r.p.enableHitbox === false) continue;
        if (v.contact === "pod") {
          v.body = s.world.createRigidBody(
            R.RigidBodyDesc.dynamic()
              .setTranslation(v.world.x, v.world.y, v.world.z)
              .setLinearDamping(0.24)
              .setSleeping(true),
          );
          s.world.createCollider(
            R.ColliderDesc.ball(0.8 * r.scale)
              .setRestitution(0.5)
              .setMass(11),
            v.body,
          );
          continue;
        }
        if (v.contact === "deck") this.hasPlatforms = true;
        const b = (v.body = s.world.createRigidBody(
          R.RigidBodyDesc.kinematicPositionBased()
            .setTranslation(v.world.x, v.world.y, v.world.z)
            .setRotation(v.rotation),
        ));
        // Concave silhouettes need a separate collision mesh per moving piece.
        // Reuse the baked vertices, so flukes, fins and tapered edges match exactly.
        let desc: R.ColliderDesc;
        if (
          [
            "tree-fern",
            "herd-crossing",
            "valley-calf",
            "fossil-arch",
            "club-tail",
            "runner-flock",
            "fallen-redwood",
            "falling-basalt",
            "mud-print",
            "paper-whale",
            "paper-sloop",
            "paper-cape",
            "atlas-beacon",
            "brass-spool",
            "popup-port",
          ].includes(r.p.kind)
        ) {
          const key = [v.style, v.w, v.h, v.d, r.scale].join("/");
          if (!meshes.has(key)) {
            const geo = model(v).scale(r.scale, r.scale, r.scale);
            const vertices = geo.attributes.position.array as Float32Array;
            const faces = Uint32Array.from(
              { length: vertices.length / 3 },
              (_, i) => i,
            );
            meshes.set(key, R.ColliderDesc.trimesh(vertices, faces));
            geo.dispose();
          }
          desc = meshes.get(key)!;
        } else desc = R.ColliderDesc.cuboid(v.w * half, v.h * half, v.d * half);
        s.world.createCollider(desc.setFriction(0.85), b);
        b.setEnabled(v.solid);
      }
    }
  }
  startScene(trigger: CustomSolid) {
    this.scene = trigger;
    this.sceneTime = 0;
    for (const r of this.rigs)
      if (r.p.motion?.target === (trigger.name || trigger.id))
        r.started = this.time;
  }
  advanceScene() {
    if (!this.scene) return false;
    this.sceneTime += DT;
    for (const r of this.rigs) if (r.active) r.pose(this.time + this.sceneTime);
    if (this.sceneTime + 1e-8 >= 2) {
      this.scene = undefined;
      this.time += this.sceneTime;
      this.sceneTime = 0;
      for (const r of this.rigs) r.active = false;
    }
    return true;
  }
  camera(camera: Camera, car: Vector3) {
    if (!this.scene) return;
    const a = this.scene.yaw ?? 0,
      u = this.sceneTime / 2;
    const offset = new Vector3(
      14 * Math.sin(u * Math.PI),
      7 + 6 * Math.sin(u * Math.PI),
      -14 + 28 * Math.sin(u * Math.PI),
    );
    camera.position
      .copy(car)
      .add(offset.applyAxisAngle(new Vector3(0, 1, 0), a));
    if (this.scene.id === "rescue") {
      const turn = new Vector3(0, 1, 0);
      const target = new Vector3(-34 + 21 * u, 3, -31)
        .applyAxisAngle(turn, a)
        .add(car);
      camera.position
        .copy(car)
        .add(new Vector3(-4, 17, -4).applyAxisAngle(turn, a));
      camera.lookAt(target);
    } else
      camera.lookAt(
        car.x,
        car.y +
          2 +
          (this.scene.id === "herd-reveal" ? 11 * Math.sin(Math.PI * u) : 0),
        car.z,
      );
  }
  restore() {
    this.time = this.saved?.time ?? 0;
    this.refuge = this.time + 3;
    this.rigs.forEach((r, i) => {
      [r.started, r.side, r.broken] = this.saved?.states[i] ?? [
        r.p.motion?.latched ? -Infinity : Infinity,
        r.p.motion?.mirror ? -1 : 1,
        Infinity,
      ];
      r.active = false;
      r.lastHit = -Infinity;
      r.pose(this.time);
    });
  }
  before(s: Simulation) {
    if (!this.rigs.length) return;
    const checkpoint = s.trackRun?.checkpoint ?? 0;
    if (checkpoint !== this.gate) {
      this.gate = checkpoint;
      this.saved = {
        time: this.time,
        states: this.rigs.map((r) => [r.started, r.side, r.broken]),
      };
    }
    this.time += DT;
    const car = s.body.translation();
    for (const r of this.rigs) {
      const x = r.origin.x - car.x,
        z = r.origin.z - car.z;
      if (x * x + z * z > (r.near * Math.max(1, r.scale)) ** 2) {
        r.active = false;
        continue;
      }
      const snap = !r.active;
      r.active = true;
      if (r.p.kind === "runner-flock") {
        const local = r.local(car);
        r.dodge = Math.max(0, 1 - Math.abs(local.z - 6) / 20) * 6;
        for (const p of r.pieces)
          for (const tree of this.rigs)
            if (
              tree.p.kind === "cycad" &&
              tree.broken === Infinity &&
              p.world.distanceToSquared(tree.origin) < 12
            )
              tree.broken = this.time;
      }
      if (r.p.kind === "footprint-ramp") {
        const p = r.local(car);
        r.occupied = Math.abs(p.x) < 7 && Math.abs(p.z) < 16;
      }
      const previous = r.progress;
      r.pose(this.time);
      if (r.p.kind === "accordion-bridge" && previous < 1 && r.progress === 1)
        this.cue++;
      for (const v of r.pieces) {
        if (!v.body) continue;
        if (v.contact === "pod") {
          v.world.copy(v.body.translation());
          v.rotation.copy(v.body.rotation());
          v.pos.copy(r.local(v.world));
          v.rot.copy(r.basis).invert().multiply(v.rotation);
          v.live = true;
          continue;
        }
        if (v.body.isEnabled() !== v.solid) v.body.setEnabled(v.solid);
        if (!v.solid) continue;
        if (snap) {
          v.body.setTranslation(v.world, true);
          v.body.setRotation(v.rotation, true);
        }
        v.body.setNextKinematicTranslation(v.world);
        v.body.setNextKinematicRotation(v.rotation);
      }
    }
  }
  private touches(s: Simulation, v: Piece) {
    for (let i = 0; i < s.body.numColliders(); i++)
      if (s.body.collider(i).intersectsShape(v.shape!, v.world, v.rotation))
        return true;
    return false;
  }
  after(s: Simulation) {
    if (
      !this.rigs.length ||
      s.status !== "driving" ||
      s.trackRun?.awaitingRespawn
    )
      return;
    const car = s.body.translation();
    for (const r of this.rigs) {
      if (!r.active || r.broken <= this.time || this.time - r.lastHit < 1.4)
        continue;
      for (const v of r.pieces) {
        if (
          !v.shape ||
          (!v.live &&
            v.contact !== "mud" &&
            v.contact !== "switch" &&
            v.contact !== "break")
        )
          continue;
        if (
          Math.abs(v.world.x - car.x) + Math.abs(v.world.z - car.z) >
          10 + (v.w + v.d) * r.scale
        )
          continue;
        if (v.contact === "mud") {
          const p = r.local(car);
          if (
            p.y > -1 &&
            p.y < 2.4 &&
            (p.x / 5.5) ** 2 + (p.z / 7.5) ** 2 < 1
          ) {
            const vel = s.body.linvel();
            s.body.setLinvel(
              { x: vel.x * 0.989, y: vel.y, z: vel.z * 0.989 },
              true,
            );
            r.warning = this.time % 1;
          } else r.warning = 0;
          continue;
        }
        if (v.contact === "switch") {
          const p = r.local(car);
          if (
            Math.abs(p.x) > v.w / 2 + 0.8 ||
            Math.abs(p.z) > v.d / 2 + 1.7 ||
            p.y < 0 ||
            p.y > 2.8 ||
            r.p.enableHitbox === false
          )
            continue;
          if (
            r.started === Infinity &&
            r.target &&
            r.target.started === Infinity
          ) {
            // A late or reverse approach must never open the deck under a wheel.
            if (r.target.local(car).z > -25 && r.target.p.kind !== "popup-port")
              continue;
            r.target.started = r.started = this.time;
            r.target.side = r.side;
            this.cue++;
          }
          continue;
        }
        if (!this.touches(s, v)) continue;
        if (v.contact === "break") {
          if (r.p.enableHitbox === false) continue;
          r.broken = this.time;
          const vel = s.body.linvel();
          s.body.setLinvel({ x: vel.x * 0.8, y: vel.y, z: vel.z * 0.8 }, true);
        } else if (allowsDamage(r.p, car) && this.time >= this.refuge) {
          if (
            v.contact === "pod" &&
            s.body.linvel().x ** 2 + s.body.linvel().z ** 2 > 144
          )
            s.applyHazardDamage(r.p.kind, 0.05);
          if (v.contact === "club") {
            s.applyHazardDamage(r.p.kind, 0.4, { random: 2 });
            const vel = s.body.linvel(),
              push = new Vector3(15 * r.side, 0, 0).applyQuaternion(r.basis);
            s.body.setLinvel(push.add(vel), true);
            s.launchVehicle(1);
            s.body.setAngvel(
              new Vector3(0, 1, 4 * r.side).applyQuaternion(r.basis),
              true,
            );
          }
          r.lastHit = this.time;
          if (v.contact === "crush") s.applyHazardDamage(r.p.kind, 1);
          if (v.contact === "bump")
            s.applyHazardDamage(r.p.kind, 0.2, { random: 1 });
        }
      }
    }
  }
}
