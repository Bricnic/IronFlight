import * as T from "three";
import { Rig, type Piece } from "./rig";
import { model } from "./models";
import type { CustomPrefab } from "../custom-level";
import type { Simulation } from "../simulation";

function transform(node: T.Object3D, piece: Piece) {
  node.position.copy(piece.pos);
  node.quaternion.copy(piece.rot);
  node.visible = piece.visible;
}
const surface = () =>
  new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 });
export function editorRig(p: CustomPrefab, preview: boolean) {
  const r = new Rig(p),
    root = new T.Group();
  for (const t of preview ? [0] : [0, 1, 1.5, 2.4]) {
    if (!preview) r.started = 0;
    else if (
      p.motion?.phase &&
      [
        "accordion-bridge",
        "valley-fold",
        "popup-port",
        "closing-atlas",
      ].includes(p.kind)
    )
      r.started = -p.motion.phase;
    r.pose(t);
    for (const v of r.pieces) {
      const mesh = new T.Mesh(
        preview ? model(v) : new T.BoxGeometry(v.w, v.h, v.d),
        surface(),
      );
      transform(mesh, v);
      root.add(mesh);
    }
  }
  return root;
}
export class JourneyView extends T.Group {
  private source?: Rig[];
  private meshes = new Map<string, T.BufferGeometry>();
  private roots = new Map<Rig, T.Group>();
  private mat = surface();
  private edging?: T.InstancedMesh;
  private scrap = new T.PlaneGeometry(0.35, 0.58);
  private confetti = new T.MeshBasicMaterial({
    color: 0xffdc8d,
    side: T.DoubleSide,
  });
  private pieces = new T.InstancedMesh(this.scrap, this.confetti, 160);
  private stamp = new T.Object3D();
  private init(s: Simulation) {
    this.clear();
    this.roots.clear();
    if (this.edging) {
      this.edging.dispose();
      this.edging = undefined;
    }
    for (const geo of this.meshes.values()) geo.dispose();
    this.meshes.clear();
    this.source = s.journey.rigs;
    this.pieces.frustumCulled = false;
    this.add(this.pieces);
    for (const r of this.source) {
      if (r.p.invisible) continue;
      const group = new T.Group();
      group.position.copy(r.origin);
      group.quaternion.copy(r.basis);
      group.scale.setScalar(r.scale);
      for (const v of r.pieces) {
        const key = [v.style, v.w, v.h, v.d].join("/");
        if (!this.meshes.has(key)) this.meshes.set(key, model(v));
        const mesh = new T.Mesh(this.meshes.get(key), this.mat);
        mesh.receiveShadow = true;
        mesh.castShadow = true;
        group.add(mesh);
      }
      if (r.p.kind === "pull-tab" && r.target) {
        const end = r.local(r.target.origin);
        end.y = 0.07;
        const geo = new T.TubeGeometry(
          new T.LineCurve3(new T.Vector3(0, 0.06, 0), end),
          1,
          0.045,
          5,
        );
        this.meshes.set(r.p.id + "/cord", geo);
        group.add(new T.Mesh(geo, cord));
      }
      if (r.p.kind === "atlas-beacon") {
        const lens = new T.Mesh(
          new T.CylinderGeometry(6.12, 6.12, 5.4, 36),
          lamp,
        );
        lens.position.y = 45.5;
        group.add(lens);
      }
      this.add(group);
      this.roots.set(r, group);
    }
    const level = s.courseTrack?.custom;
    this.mat.emissive.setHex(level?.forceNight ? 0x203657 : 0);
    if (level?.backgroundTemplate === "paperbound-seas") {
      const line = level.solids.filter(
        (v) => v.kind === "road" || v.kind === "ramp",
      );
      const count = line.reduce((n, v) => n + 2 * Math.ceil(v.d / 3), 0);
      const geo = new T.BoxGeometry(0.24, 0.045, 1.85);
      this.meshes.set("hem", geo);
      const hem = (this.edging = new T.InstancedMesh(geo, cord, count));
      let index = 0;
      for (const v of line) {
        const q = new T.Quaternion().setFromEuler(
          new T.Euler(v.angle ?? 0, v.yaw ?? 0, 0, "YXZ"),
        );
        for (let d = 1.5; d < v.d; d += 3)
          for (const side of [-1, 1]) {
            this.stamp.position
              .set(side * (v.w / 2 - 0.7), v.h / 2 + 0.03, d - v.d / 2)
              .applyQuaternion(q)
              .add(new T.Vector3(v.x, v.y, v.z));
            this.stamp.quaternion.copy(q);
            this.stamp.updateMatrix();
            hem.setMatrixAt(index++, this.stamp.matrix);
          }
      }
      hem.count = index;
      this.add(hem);
    }
  }
  update(s: Simulation, car: T.Vector3) {
    if (this.source !== s.journey.rigs) this.init(s);
    const time = s.journey.time + s.journey.sceneTime;
    let count = 0;
    const spray = (origin: T.Vector3, u: number, amount: number) => {
      for (let i = 0; i < amount && count < 160; i++) {
        this.stamp.position
          .set(
            6 * u * Math.sin(i * 7),
            Math.max(0.06, 1 + u * (6 + (i % 7)) - 12 * u * u),
            6 * u * Math.cos(i * 7),
          )
          .add(origin);
        this.stamp.rotation.set(i * u, i + u * 8, u * 7);
        this.stamp.updateMatrix();
        this.pieces.setMatrixAt(count++, this.stamp.matrix);
      }
    };
    for (const [r, g] of this.roots) {
      g.visible = r.active && time < r.broken;
      if (!r.active) continue;
      if (time >= r.broken) {
        if (time - r.broken < 1.2) spray(r.origin, time - r.broken, 32);
        continue;
      }
      r.pieces.forEach((v, i) => transform(g.children[i], v));
      if (r.warning && r.p.kind === "book-press")
        spray(r.origin, r.warning, 16);
      if (r.p.kind === "compass-cutter")
        g.children[3].scale.x = Math.max(0.02, r.warning);
    }
    if (s.vehicleId === "bookworm" && Math.abs(s.body.angvel().y) > 0.34)
      spray(car, (s.time * 2) % 1, 10);
    this.pieces.count = count;
    this.pieces.instanceMatrix.needsUpdate = true;
  }
}
const lamp = new T.MeshBasicMaterial({ color: 0xffdc68 });
const cord = new T.MeshStandardMaterial({ color: 0xda3021 });
