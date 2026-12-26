import * as T from "three";
import type { PortalTrip } from "../magic-portals";
import { Model, type Director } from "./bosses/model";
import { Sculpt } from "./models";
import { ease } from "./chase";
import { STING, type Hornets } from "./hornets";
import type { Stage } from "./expeditions";

// Each artist supplies four articulated body pieces and two pieces of stage
// machinery. All geometry, including the destruction burst, is built at load.
export class PursuerView extends T.Group {
  private actor = new Model();
  private mechanism = new Model();
  private animate?: ReturnType<Director>;
  private sceneRig = new T.Group();
  private parts: T.Mesh[] = [];
  private devices: T.Mesh[] = [];
  private surface = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.48,
    metalness: 0.18,
  });
  private shards = new T.InstancedMesh(
    new T.OctahedronGeometry(0.5),
    new T.MeshBasicMaterial(),
    92,
  );
  private dummy = new T.Object3D();
  constructor(readonly stage: Stage) {
    super();
    this.add(this.actor, this.sceneRig);
    if (stage.direct) {
      this.sceneRig.add(this.mechanism);
      this.animate = stage.direct(this.actor, this.mechanism);
      const materials = new Map<number, T.Material>();
      this.actor.bake(materials);
      this.mechanism.bake(materials);
    } else
      for (let i = 0; i < 6; i++) {
        const g = new Sculpt();
        stage.build!(g, i);
        const mesh = new T.Mesh(g.bake(), this.surface);
        mesh.castShadow = true;
        if (i < 4) {
          this.actor.add(mesh);
          this.parts.push(mesh);
        } else {
          this.sceneRig.add(mesh);
          this.devices.push(mesh);
        }
      }
    this.shards.frustumCulled = false;
    for (let i = 0; i < this.shards.count; i++)
      this.shards.setColorAt(i, new T.Color(stage.colors[i % 4]));
    this.sceneRig.add(this.shards);
  }
  update(
    h: Hornets,
    car: T.Vector3,
    trip: PortalTrip | undefined,
    now: number,
  ) {
    const { actor, parts, devices, sceneRig, shards } = this;
    const frame = h.route.frame(h.lead);
    const u = h.sting < 0 ? 0 : ease(h.sting / h.duration);
    const f = h.feast;
    const t = h.time + (trip?.age ?? 0);
    actor.visible = now < h.release + 0.55;
    sceneRig.visible = f >= 0 || !!this.animate;
    sceneRig.position.copy(h.trap.origin);
    sceneRig.quaternion.copy(h.trap.basis);
    shards.visible = false;
    actor.position.copy(h.head);
    actor.rotation.set(0, frame.yaw, 0, "YXZ");
    actor.scale.setScalar(1);
    if (this.animate) {
      if (f >= 0) {
        // During the final shot the animation runs in trap-local space.
        actor.position.set(0, 0, 0);
        actor.rotation.set(0, 0, 0, "YXZ");
      } else actor.position.y -= 4.2;
      if (h.sting >= 0) {
        actor.position
          .set(
            0,
            -1.9 - (this.stage.lift?.(h.sting / STING) ?? 0),
            -(this.stage.range ?? 9),
          )
          .applyAxisAngle(new T.Vector3(0, 1, 0), frame.yaw)
          .add(car);
      }
      this.animate({
        time: t,
        attack: u,
        progress: Math.max(0,Math.min(1,h.sting/h.duration)),
        finale: f,
        stride: h.lead,
        rear: h.rear,
        lift: this.stage.lift?.(h.sting / STING) ?? 0,
      });
    } else this.stage.pose!(actor, parts, t, u);
    if (trip) {
      const member = trip.packMember(2);
      actor.position.lerp(trip.center, member.pull);
      actor.scale.multiplyScalar(member.size);
      actor.rotation.z += Math.PI * 2 * member.pull;
    } else if (h.sting >= 0 && !this.animate) {
      const offset = new T.Vector3(0, 0, -6 + 4 * u).applyAxisAngle(
        new T.Vector3(0, 1, 0),
        frame.yaw,
      );
      const height = actor.position.y - frame.point.y;
      actor.position.copy(car).add(offset);
      actor.position.y += height - 1;
    } else if (f >= 0) {
      if (!this.animate) {
        actor.position
          .sub(sceneRig.position)
          .applyQuaternion(sceneRig.quaternion.clone().invert());
        actor.position.x *= 1 - ease(f / 0.74);
        actor.position.z *= 1 - ease(f / 0.74);
        actor.rotation.set(0, 0, 0, "YXZ");
        this.stage.finish!(actor, devices, f);
      } else {
        actor.position.z -= 13 * (1 - ease(f / 0.83));
      }
      actor.position
        .applyQuaternion(sceneRig.quaternion)
        .add(sceneRig.position);
      actor.quaternion.premultiply(sceneRig.quaternion);
      const flight = f - 2.04;
      shards.visible = flight >= 0;
      if (shards.visible) {
        const p = this.dummy;
        for (let i = 0; i < shards.count; i++) {
          const a = i * 2.4,
            r = flight * (4 + (i % 13));
          p.position.set(
            r * Math.sin(a),
            5 + (i % 17) * flight - flight * flight * 10,
            r * Math.cos(a),
          );
          p.rotation.set(i + a * flight, i * flight, flight * 8);
          p.scale.setScalar((0.3 + (i % 4) * 0.28) * (1 - ease(flight / 1.61)));
          p.updateMatrix();
          shards.setMatrixAt(i, p.matrix);
        }
        shards.instanceMatrix.needsUpdate = true;
      }
    }
  }
  dispose() {
    this.actor.dispose();
    this.mechanism.dispose();
    this.surface.dispose();
    for (const m of [...this.parts, ...this.devices]) m.geometry.dispose();
    this.shards.geometry.dispose();
    this.shards.material.dispose();
    this.shards.dispose();
  }
}
