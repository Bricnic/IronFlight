import { exhibit, pad } from "../journeys/expeditions";
import { StarBoost } from "../journeys/silver-star";
import { Hornets } from "../journeys/hornets";
import { Ink } from "../journeys/ink";
import { Chase } from "../journeys/chase";
import { model } from "../journeys/models";
import R from "@dimforge/rapier3d-compat";
import { Vector3, type Camera } from "three";
import { DT } from "../clock";
import { allowsDamage } from "../contacts";
import type { Simulation } from "../simulation";
import type { CustomSolid } from "../custom-level";
import { buildRigs, type Rig, type Piece } from "../journeys/rig";

// The same articulated part can appear at dozens of distinct editor scales.
// Keep only unit-scale data across restarts, never bodies or world handles.
const templates = new Map<
  string,
  { vertices: Float32Array; faces: Uint32Array }
>();
function collisionMesh(v: Piece, scale: number) {
  const key = [v.style, v.w, v.h, v.d].join("/");
  let template = templates.get(key);
  if (!template) {
    const geo = model(v, true);
    const vertices = geo.attributes.position.array as Float32Array;
    const faces = new Uint32Array(vertices.length / 3);
    for (let i = 0; i < faces.length; i++) faces[i] = i;
    template = { vertices, faces };
    templates.set(key, template);
    geo.dispose();
  }
  const { vertices, faces } = template;
  if (scale === 1) return R.ColliderDesc.trimesh(vertices, faces);
  const scaled = new Float32Array(vertices.length);
  for (let i = 0; i < scaled.length; i++) scaled[i] = vertices[i] * scale;
  return R.ColliderDesc.trimesh(scaled, faces);
}

export class Journey {
  rigs: Rig[];
  hasPlatforms = false;
  time = 0;
  cue = 0;
  pitch = 0;
  fanfare = false;
  scene?: CustomSolid;
  sceneTime = 0;
  dustUntil = 0;
  fluxUntil = 0;
  private gate = 0;
  private trains = new Set<number>();
  deck = new Vector3();
  chase?: Chase;
  readonly hornets?: Hornets;
  readonly boost: StarBoost;
  readonly ink?: Ink;
  private parcels: { coach: Piece; offset: Vector3; index: number }[] = [];
  private uncoupled = false;
  private diverted = false;
  private readonly cargo: { body: R.RigidBody; born: number }[] = [];
  get looseCargo() {
    return this.cargo;
  }
  private spill(s: Simulation, rig: Rig) {
    for (const i of [-1, 0, 1]) {
      const at = new Vector3(i * 1.25, 1.4 + Math.abs(i), 0)
        .applyQuaternion(rig.basis)
        .add(rig.origin);
      const speed = new Vector3(i * 5, 4, 8).applyQuaternion(rig.basis);
      const body = s.world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(at.x, at.y, at.z)
          .setLinvel(speed.x, speed.y, speed.z)
          .setAngvel({ x: i * 2, y: 1, z: 3 }),
      );
      s.world.createCollider(
        R.ColliderDesc.cuboid(0.84, 0.42, 0.54)
          .setMass(14)
          .setRestitution(0.42),
        body,
      );
      this.cargo.push({ body, born: s.time });
    }
  }
  get duration() {
    return this.scene?.id === "divert" ? 4 : 2;
  }
  groundSpeed(s: Simulation) {
    this.deck.set(0, 0, 0);
    if (!this.trains.size) return this.deck;
    let wheels = 0;
    for (let i = 0; i < 4; i++) {
      const floor = s.vehicle.wheelGroundObject(i);
      if (!floor || !this.trains.has(floor.handle)) continue;
      const body = floor.parent();
      if (body) {
        this.deck.add(body.velocityAtPoint(s.body.translation()));
        wheels++;
      }
    }
    return wheels ? this.deck.divideScalar(wheels) : this.deck;
  }

  private refuge = 0;
  private saved?: { time: number; states: number[][] };
  constructor(s: Simulation) {
    const meshes = new Map<string, R.ColliderDesc>();
    this.chase = Chase.from(s.courseTrack?.custom);
    this.ink = Ink.from(s.courseTrack?.custom);
    this.rigs = buildRigs(s.courseTrack?.custom?.prefabs ?? []);
    this.boost = new StarBoost(this.rigs);
    this.hornets = Hornets.from(s.courseTrack?.custom, this.rigs);
    for (const train of this.rigs)
      if (train.p.kind === "express-train") train.pose(0);
    const pickups =
      s.courseTrack?.custom?.prefabs.filter((p) => p.kind === "race-gift") ??
      [];
    pickups.forEach((p, index) => {
      const train = this.rigs.find(
        (r) =>
          r.p.kind === "express-train" &&
          (r.p.name || r.p.id) === p.motion?.target,
      );
      const coach = train?.pieces[p.motion?.index ?? 0];
      if (coach)
        this.parcels.push({
          coach,
          index,
          offset: new Vector3(p.x, p.y ?? 1.9, p.z)
            .sub(coach.world)
            .applyQuaternion(coach.rotation.clone().invert()),
        });
    });
    for (const r of this.rigs) {
      if (
        r.target?.p.kind === "express-train" &&
        ["vent-cover", "luggage-cart", "semaphore"].includes(r.p.kind)
      ) {
        const coach = r.target.pieces[r.p.motion?.index ?? 0];
        const inverse = coach.rotation.clone().invert();
        r.mount = {
          coach,
          offset: r.origin.clone().sub(coach.world).applyQuaternion(inverse),
          relative: inverse.multiply(r.basis),
        };
      }
      r.pose(0);
      // The menu draws once before the first physics tick. Include nearby
      // exhibits there so their buffers and shaders are ready on acceleration.
      const spawn = s.courseTrack?.custom?.spawn;
      if (spawn && exhibit(r.p.kind))
        r.active = Math.hypot(r.origin.x-spawn.x,r.origin.z-spawn.z) < r.near*Math.max(1,r.scale);
      for (const v of r.pieces) {
        if (v.contact === "decal" || v.contact === "boost") continue;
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
        const fixed = v.contact === "wall" && !!exhibit(v.style);
        const b = (v.body = s.world.createRigidBody(
          (fixed ? R.RigidBodyDesc.fixed() : R.RigidBodyDesc.kinematicPositionBased())
            .setTranslation(v.world.x, v.world.y, v.world.z)
            .setRotation(v.rotation),
        ));
        if (fixed) {
          // Building a triangle mesh per dome during every restart cost more
          // than the rest of level setup. Use the model's radial profile.
          const {stage,index}=exhibit(v.style)!;
          let y=-v.h/2;
          for(const [height,radius] of stage.skyline[index-3]){
            s.world.createCollider(R.ColliderDesc.cylinder(height*half,radius*r.scale)
              .setTranslation(0,(y+height/2)*r.scale,0).setFriction(.85),b);
            y+=height;
          }
          continue;
        }
        // Concave silhouettes need a separate collision mesh per moving piece.
        // Keep the openings between branches, legs and arches.
        let desc: R.ColliderDesc;
        if (
          [
            "lantern-cap", "dew-lantern", "snap-bloom", "spore-puff", "spring-cap",
            "marquee-set", "klieg-light", "camera-dolly",
            "stage-arch", "organ-pipes", "concert-horn", "clash-cymbals", "baton-sweep",
            "station-clock",
            "rail-water-tower",
            "turntable",
            "tree-fern",
            "eruption-crater",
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
          if (!meshes.has(key)) meshes.set(key, collisionMesh(v, r.scale));
          desc = meshes.get(key)!;
        } else desc = R.ColliderDesc.cuboid(v.w * half, v.h * half, v.d * half);
        const collider = s.world.createCollider(desc.setFriction(0.85), b);
        if (r.p.kind === "express-train" || r.p.kind === "turntable")
          this.trains.add(collider.handle);
        b.setEnabled(v.solid);
      }
    }
  }
  startScene(trigger: CustomSolid) {
    if (trigger.id === "divert" && this.diverted) return;
    if (trigger.id === "divert") {
      this.diverted = true;
      for (const rig of this.rigs)
        if (rig.p.motion?.rescue) rig.started = this.time;
    }
    if (trigger.id === "cinema-curtain") {
      const slate = this.rigs.find(
        (r) => r.p.kind === "slate-trap" && r.p.name === "Final take",
      );
      if (slate) slate.started = this.time;
    }
    if (trigger.id === "glowcap-curtain") {
      this.cue++;
      for (const r of this.rigs)
        if (r.p.kind === "snap-bloom" && r.active)
          r.started=this.time + .014*(trigger.d + r.origin.distanceTo(new Vector3(trigger.x,trigger.y,trigger.z))) - .71;
    }
    if (trigger.id === "orchestra-curtain") {
      this.fanfare = true;
      this.cue++;
      for (const r of this.rigs) if (r.p.kind==="clash-cymbals" && r.active)
        r.started = this.time;
    }
    this.scene = trigger;
    this.sceneTime = 0;
    for (const r of this.rigs)
      if (r.p.motion?.target === (trigger.name || trigger.id))
        r.started = this.time;
  }
  advanceScene() {
    if (!this.scene) return false;
    if (
      this.scene.id === "cinema-curtain" &&
      this.sceneTime < 1.58 &&
      this.sceneTime + DT >= 1.58
    ) this.cue++;
    this.sceneTime += DT;
    for (const r of this.rigs) if (r.active) r.pose(this.time + this.sceneTime);
    if (this.sceneTime + 1e-8 >= this.duration) {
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
      u = this.sceneTime / this.duration;
    const offset = new Vector3(
      14 * Math.sin(u * Math.PI),
      7 + 6 * Math.sin(u * Math.PI),
      -14 + 28 * Math.sin(u * Math.PI),
    );
    camera.position
      .copy(car)
      .add(offset.applyAxisAngle(new Vector3(0, 1, 0), a));
    if (this.scene.id === "cinema-curtain") {
      const axis = new Vector3(0, 1, 0);
      // Keep the slate in the foreground even if the truck arrives in a side lane.
      const center = new Vector3(this.scene.x, this.scene.y, this.scene.z);
      camera.position.copy(center).add(
        new Vector3(11 - 7 * u, 14 - 4 * u, 51 - 6 * u).applyAxisAngle(axis, a),
      );
      camera.lookAt(car.clone().lerp(center, 0.4).add(
        new Vector3(0, 1.6, 9).applyAxisAngle(axis, a),
      ));
      return;
    }
    if (this.scene.id === "glowcap-curtain") {
      const axis = new Vector3(0, 1, 0);
      camera.position.copy(car).add(new Vector3(-7+12*u,8+12*u,9+7*u).applyAxisAngle(axis,a));
      camera.lookAt(car.clone().add(new Vector3(0,2,-15-19*u).applyAxisAngle(axis,a)));
      return;
    }
    if (this.scene.id === "orchestra-curtain") {
      const axis = new Vector3(0, 1, 0);
      camera.position.copy(car).add(new Vector3(13*Math.sin(u*Math.PI), 7+11*u, 16).applyAxisAngle(axis,a));
      camera.lookAt(car.clone().add(new Vector3(0,1,-14*u).applyAxisAngle(axis,a)));
      return;
    }
    if (this.scene.id === "divert") {
      const engine = this.rigs.find((r) => r.p.motion?.rescue)?.pieces[0];
      if (engine) {
        camera.position
          .copy(engine.world)
          .add(
            new Vector3(28, 12, 29 - 58 * u).applyAxisAngle(
              new Vector3(0, 1, 0),
              a,
            ),
          );
        camera.lookAt(engine.world);
      }
    } else if (this.scene.id === "departure") {
      const axis = new Vector3(0, 1, 0);
      camera.position
        .copy(car)
        .add(new Vector3(-22, 14, -17 + 24 * u).applyAxisAngle(axis, a));
      camera.lookAt(
        car
          .clone()
          .add(new Vector3(17, -2, 18 + 22 * u).applyAxisAngle(axis, a)),
      );
    } else if (this.scene.id === "rescue") {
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
  restore(s: Simulation) {
    for (const item of this.cargo) s.world.removeRigidBody(item.body);
    this.cargo.length = 0;
    this.time = this.saved?.time ?? 0;
    this.chase?.reset(s);
    this.hornets?.reset(s.body.translation());
    this.fluxUntil = 0;
    this.dustUntil = 0;
    this.boost.reset();
    this.ink?.reset();
    this.refuge = this.time + 3;
    this.rigs.forEach((r, i) => {
      [r.started, r.side, r.broken] = this.saved?.states[i] ?? [
        r.p.motion?.latched ? -Infinity : Infinity,
        r.p.motion?.mirror ? -1 : 1,
        Infinity,
      ];
      if (r.p.motion?.rescue && this.uncoupled) r.released = this.time - 3;
      r.active = false;
      r.lastHit = -Infinity;
      r.occupied = false;
      r.pose(this.time);
    });
  }
  before(s: Simulation, throttle=1) {
    if (!this.rigs.length) return;
    if (this.fluxUntil > this.time && throttle <= .05) {
      this.fluxUntil=0;
      const forward=new Vector3(0,0,1).applyQuaternion(s.body.rotation());
      s.body.setLinvel(forward.multiplyScalar(9).add(s.body.linvel()),true);
      this.cue++;
    }
    const checkpoint = s.trackRun?.checkpoint ?? 0;
    if (checkpoint !== this.gate) {
      this.gate = checkpoint;
      this.saved = {
        time: this.time,
        states: this.rigs.map((r) => [r.started, r.side, r.broken]),
      };
    }
    this.time += DT;
    while (this.cargo.length && s.time - this.cargo[0].born > 8)
      s.world.removeRigidBody(this.cargo.shift()!.body);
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
      const item = exhibit(r.p.kind);
      if (item && item.index >= 3) continue; // Static models already have their world transform.
      if (item?.index === 0) pad(s,r);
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
      if (r.p.kind === "spring-cap" && r.p.enableHitbox!==false) {
        const p=r.local(car);
        const distance=Math.hypot(p.x,p.z);
        if(distance>4.6)r.occupied=false;
        if (!r.occupied && distance<3.2 && p.y>0 && p.y<2.45 && s.body.linvel().y<1) {
          r.occupied=true;
          s.launchVehicle(1.55);
          this.cue++;
        }
      }
      if (r.p.kind === "concert-key") {
        const p=r.local(car);
        const down=Math.abs(p.x)<3.9 && Math.abs(p.z)<2.4 && p.y>0 && p.y<3;
        if(down && !r.occupied){
          this.pitch=[262,294,330,349,392,440,494,523][r.p.motion?.index??0];
          this.fanfare=false;
          this.cue++;
        }
        r.occupied=down;
      }
      if (r.p.kind === "footprint-ramp" || r.p.kind === "transfer-ramp") {
        const p = r.local(car);
        r.occupied = Math.abs(p.x) < 7 && Math.abs(p.z) < 16;
      }
      const previous = r.progress,
        ready = r.warning;
      r.pose(this.time);
      if (r.p.kind === "transfer-ramp" && ready < 1 && r.warning === 1)
        this.cue++;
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
  private updateParcels(s: Simulation) {
    for (const { coach, offset, index } of this.parcels) {
      const gift = s.trackRun?.gifts.boxes[index];
      if (gift && !gift.taken)
        Object.assign(
          gift,
          offset.clone().applyQuaternion(coach.rotation).add(coach.world),
        );
    }
  }
  private touches(s: Simulation, v: Piece) {
    for (let i = 0; i < s.body.numColliders(); i++)
      if (s.body.collider(i).intersectsShape(v.shape!, v.world, v.rotation))
        return true;
    return false;
  }
  after(s: Simulation) {
    this.ink?.step(s);
    this.updateParcels(s);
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
      if(r.p.kind==="spore-puff" && r.warning && allowsDamage(r.p,car) && this.time>=this.refuge) {
        const p=r.local(car);
        if(Math.hypot(p.x,p.z)<7 && p.y>0 && p.y<7){
          s.applyHazardDamage("spore-puff",.24,{random:1});
          const vel=s.body.linvel();
          s.body.setLinvel({x:vel.x*.55,y:vel.y,z:vel.z*.55},true);
          r.lastHit=this.time;
        }
      }
      for (const v of r.pieces) {
        if (
          !v.shape ||
          (!v.live &&
            v.contact !== "lever" &&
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
        if (v.contact === "lever" || v.contact === "steam") {
          const p = r.local(car);
          if (
            p.y >= 0 &&
            p.y < 3.5 &&
            Math.abs(p.x) < v.w / 2 + 1 &&
            Math.abs(p.z) < v.d / 2 + 1
          ) {
            if (v.contact === "steam" && v.live && allowsDamage(r.p, car)) {
              s.applyHazardDamage(r.p.kind, 0.2);
              s.launchVehicle(2);
              r.lastHit = this.time;
            } else if (v.contact === "lever" && r.started === Infinity) {
              r.started = this.time;
              if (r.target) r.target.started = this.time;
              if (r.p.name?.startsWith("Uncoupler") && !this.uncoupled) {
                this.uncoupled = true;
                for (const rig of this.rigs)
                  if (rig.p.motion?.rescue) rig.released = this.time;
              }
              this.cue++;
            }
          }
          continue;
        }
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
          if (r.p.kind === "luggage-cart") this.spill(s, r);
          if (r.p.kind === "vent-cover" && allowsDamage(r.p, car))
            s.applyHazardDamage(r.p.kind, 0.05);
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
