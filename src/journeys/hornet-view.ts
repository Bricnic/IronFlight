import * as T from "three";
import type { PortalTrip } from "../magic-portals";
import { Sculpt } from "./models";
import { ease } from "./chase";
import { FEED, SNAP, STING, type Hornets } from "./hornets";

const COUNT = 32;
const { sin, cos, PI } = Math;
const honey = 0xffbd13,
  ink = 0x291731;
function hornet() {
  const b = new Sculpt();
  b.oval(ink, 0.36, 0.37, 0.48, 0, 0, 0.15, 0, 10);
  b.oval(honey, 0.42, 0.38, 0.35, 0, 0.04, 0.63, 0, 10);
  b.oval(honey, 0.4, 0.38, 0.66, 0, -0.05, -0.62, 0, 12);
  for (const j of [-1, 1]) {
    b.oval(ink, 0.19, 0.23, 0.17, j * 0.27, 0.1, 0.84, j * 0.24, 9);
    b.oval(0xff5332, 0.11, 0.14, 0.09, j * 0.27, 0.13, 0.945, 0, 7);
    b.drum(ink, 0.035, 0.57, j * 0.24, 0.52, 0.61, 0, -j * 0.36, 0.018, 6);
    b.oval(honey, 0.065, 0.065, 0.065, j * 0.34, 0.8, 0.61, 0, 6);
    for (let k = -1; k <= 1; k++)
      b.drum(
        ink,
        0.048,
        0.67,
        j * 0.29,
        -0.33,
        0.16 + 0.24 * k,
        -0.38,
        j * 0.55,
        0.043,
        5,
      );
  }
  for (const z of [-0.94, -0.55, -0.24]) {
    const r = 0.411 * Math.sqrt(1 - ((z + 0.62) / 0.69) ** 2);
    b.drum(ink, r, 0.16, 0, -0.05, z, PI / 2, 0, r, 12);
  }
  b.drum(0xffe2a6, 0.01, 0.71, 0, -0.05, -1.52, PI / 2, 0, 0.155, 8);
  return b.bake();
}

// One batch each for striped bodies, independently beating wings and nectar.
export class HornetView extends T.Group {
  private bugs = new T.InstancedMesh(
    hornet(),
    new T.MeshStandardMaterial({
      vertexColors: true,
      emissive: 0x65280a,
      emissiveIntensity: 0.28,
      roughness: 0.51,
    }),
    COUNT,
  );
  private wings = new T.InstancedMesh(
    new T.SphereGeometry(1, 10, 5),
    new T.MeshBasicMaterial({
      color: 0xc1ffff,
      transparent: true,
      opacity: 0.57,
      depthWrite: false,
    }),
    COUNT * 2,
  );
  private scent = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.21, 0),
    new T.MeshBasicMaterial({
      color: 0xffd732,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
    70,
  );
  private bug = new T.Object3D();
  private wing = new T.Object3D();
  constructor() {
    super();
    for (const mesh of [this.bugs, this.wings, this.scent]) {
      this.add(mesh);
      mesh.frustumCulled = false;
    }
  }
  update(
    h: Hornets,
    car: T.Vector3,
    trip: PortalTrip | undefined,
    now: number,
  ) {
    const retreat = Math.max(0, now - h.release);
    const t = h.time + retreat,
      frame = h.route.frame(h.lead, h.side);
    const turn = ease(h.sting / 0.62),
      sting = ease((h.sting - 0.79) / (STING - 0.79));
    const draw = ease(h.jump / 0.8),
      feed = ease(h.feast / FEED),
      bite = ease((h.feast - SNAP) / 0.22);
    const center = h.head;
    const portal = trip?.center;
    // Physics pauses in transit. Complete whole wing beats before it resumes.
    const transit = trip ? (2 * PI * trip.age) / trip.duration : 0;
    const bug = this.bug,
      wing = this.wing;
    const axis = new T.Vector3(0, 1, 0),
      target = new T.Vector3();
    this.bugs.count = this.wings.count = bite >= 1 || retreat > 1.3 ? 0 : COUNT;
    this.wings.count *= 2;
    for (let i = 0; i < this.bugs.count; i++) {
      const a = 2.4 * i,
        phase = t * 4 + i * 5.3;
      const member = trip?.packMember(i);
      const x = sin(a) * (0.25 + (i % 7) / 9);
      const scale =
        (0.8 + (i % 4) * 0.1) *
        (member?.size ?? 1) *
        (1 - bite) *
        (1 - ease(retreat / 1.3));
      bug.position
        .set(
          10 * x + sin(phase + 2 * transit),
          1.3 * cos(phase * 0.72 + transit) + (i % 3),
          -1 - (i % 5) * 1.48 + cos(phase + 2 * transit),
        )
        .applyAxisAngle(axis, frame.yaw)
        .add(center);
      bug.rotation.set(
        0.23 * sin(phase),
        frame.yaw + 0.22 * cos(phase),
        0.24 * sin(phase * 0.71),
        "YXZ",
      );
      if (portal && member) {
        const swoop = sin(PI * member.pull);
        const toward = target
          .copy(portal)
          .sub(bug.position)
          .applyAxisAngle(axis, -frame.yaw);
        bug.rotation.y += Math.atan2(toward.x, Math.max(1, toward.z)) * swoop;
        bug.position.lerp(portal, member.pull);
        bug.position.y += swoop * (1 + (i % 4) * 0.68);
      } else if (h.sting >= 0) {
        // Fan out, reverse in flight, then drive every stinger in on one beat.
        const radius = 8 - 4.45 * sting + 7 * retreat;
        target
          .set(
            sin(a) * radius,
            (i % 4) * 1.3 + 0.6 + retreat * 5 - sting * (i % 4) * 0.82,
            cos(a) * radius,
          )
          .applyAxisAngle(axis, frame.yaw)
          .add(car);
        bug.position.lerp(target, turn);
        bug.lookAt(target.copy(bug.position).multiplyScalar(2).sub(car));
      } else if (h.jump >= 0) {
        target
          .set(
            (10 - 4 * feed) * x,
            7 + sin(phase) * 1.45 - 2.6 * feed + 5 * bite,
            cos(a) * (6 - 2 * feed),
          )
          .applyQuaternion(h.trap.basis)
          .add(h.trap.origin);
        bug.position.lerp(target, draw);
        bug.lookAt(target.copy(h.trap.origin).add(new T.Vector3(0, 3, 0)));
      }
      bug.scale.setScalar(scale);
      bug.updateMatrix();
      this.bugs.setMatrixAt(i, bug.matrix);
      for (let j = 0; j < 2; j++) {
        const k = 2 * j - 1,
          flap = 0.41 + 0.82 * sin(63 * t + 3 * i + 37 * transit);
        wing.position.set(
          k * (0.26 + 0.58 * cos(flap)),
          0.25 + 0.58 * sin(flap),
          -0.05,
        );
        wing.rotation.set(0, k * 0.29, k * flap, "ZXY");
        wing.scale.set(0.79, 0.044, 0.26);
        wing.updateMatrix();
        this.wings.setMatrixAt(2 * i + j, wing.matrix.premultiply(bug.matrix));
      }
    }
    this.bugs.instanceMatrix.needsUpdate =
      this.wings.instanceMatrix.needsUpdate = true;
    this.scent.visible = h.trap.active && h.feast < SNAP + 1;
    if (!this.scent.visible) return;
    for (let j = 0; j < this.scent.count; j++) {
      const f = (t * 0.53 + j * 0.618) % 1;
      const r = 3 + 3 * f + 8 * bite,
        a = j * 2.4 + 3 * f;
      wing.position
        .set(r * cos(a), 3.4 + 10 * f + 5 * bite, r * sin(a))
        .applyQuaternion(h.trap.basis)
        .add(h.trap.origin);
      wing.scale.setScalar((0.35 + sin(PI * f)) * (1 - ease(h.feast - SNAP)));
      wing.updateMatrix();
      this.scent.setMatrixAt(j, wing.matrix);
    }
    this.scent.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    for (const mesh of [this.wings, this.bugs, this.scent]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose();
    }
  }
}
