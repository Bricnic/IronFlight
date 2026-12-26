import * as T from "three";
import { PursuerView } from "./pursuer-view";
import { HornetView } from "./hornet-view";
import { MarshLights } from "./marsh-lights";
import { ChaseView } from "./chase-view";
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
  private chase?: ChaseView;
  private hornets?: HornetView;
  private pursuer?: PursuerView;
  private lights?: MarshLights;
  private source?: Rig[];
  private meshes = new Map<string, T.BufferGeometry>();
  private roots = new Map<Rig, T.Group>();
  private railClocks = new Map<T.Group, T.MeshStandardMaterial>();
  private mat = surface();
  private edging?: T.InstancedMesh;
  private scrap = new T.PlaneGeometry(0.35, 0.58);
  private confetti = new T.MeshBasicMaterial({
    color: 0xffdc8d,
    side: T.DoubleSide,
  });
  private pieces = new T.InstancedMesh(this.scrap, this.confetti, 160);
  private bags = new T.InstancedMesh(
    new T.BoxGeometry(1.68, 0.84, 1.08),
    new T.MeshStandardMaterial({ color: 0xb05021 }),
    36,
  );
  private stamp = new T.Object3D();
  private pad = new T.InstancedMesh(
    new T.CircleGeometry(1, 24),
    new T.MeshBasicMaterial({
      color: 0x35190f,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    }),
    116,
  );
  private prints: { at: T.Vector3; yaw: number; born: number }[] = [];
  private init(s: Simulation) {
    this.chase?.dispose();
    this.clear();
    const stage = s.journey.hornets?.stage;
    if(this.pursuer?.stage!==stage){
      this.pursuer?.dispose();
      this.pursuer=stage?new PursuerView(stage):undefined;
    }
    if(this.pursuer)this.add(this.pursuer);
    if (s.journey.hornets && !stage) this.add(this.hornets ??= new HornetView());
    else {
      this.hornets?.dispose();
      this.hornets = undefined;
    }
    if(s.journey.rigs.some(r=>r.p.kind==="lantern-cap"||r.p.kind==="dew-lantern"||r.p.kind==="spore-puff")){
      this.lights??=new MarshLights();
      this.add(this.lights);
    }else{
      this.lights?.dispose();
      this.lights=undefined;
    }
    this.chase = s.journey.chase ? new ChaseView(s.journey.chase) : undefined;
    if (this.chase) this.add(this.chase);
    this.roots.clear();
    for (const material of this.railClocks.values()) material.dispose();
    this.railClocks.clear();
    if (this.edging) {
      this.edging.dispose();
      this.edging = undefined;
    }
    // Reuse uploaded model geometry on restart. Rebuild per-run state and
    // retire anything that isn't used by the incoming course.
    const previous = this.meshes;
    this.meshes = new Map();
    this.source = s.journey.rigs;
    this.pieces.frustumCulled = false;
    this.prints = [];
    this.pad.frustumCulled = false;
    this.bags.frustumCulled = false;
    this.add(this.pieces, this.pad, this.bags);
    for (const r of this.source) {
      if (r.p.invisible || (s.journey.hornets?.stage?.direct && s.journey.hornets.trap === r)) continue;
      const group = new T.Group();
      group.name = r.p.id;
      group.position.copy(r.origin);
      group.quaternion.copy(r.basis);
      group.scale.setScalar(r.scale);
      if (s.journey.chase?.rail && r.p.kind === "station-clock") {
        const fade = lit.clone();
        fade.transparent = true;
        fade.depthWrite = false;
        this.railClocks.set(group, fade);
      }
      for (const v of r.pieces) {
        const key = [v.style, v.w, v.h, v.d].join("/");
        if (!this.meshes.has(key)) {
          this.meshes.set(key, previous.get(key) ?? model(v));
          previous.delete(key);
        }
        const mesh = new T.Mesh(
          this.meshes.get(key),
          v.style === "studio-star" ? silver : [
            "odeon", "klieg", "clapper",
            "parasol", "dewdrop", "snap-leaf", "spotted", "bulb",
            "arcade",
            "engine",
            "sleeper",
            "coach",
            "signal",
            "transfer",
          ].includes(v.style)
            ? lit
            : this.mat,
        );
        mesh.receiveShadow = true;
        mesh.castShadow = v.style !== "studio-star";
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
      if (r.p.kind === "transfer-ramp") {
        for (const k of [-1, 1]) {
          const bulb = new T.Mesh(bulbGeo, lamp);
          bulb.position.x = 5 * k;
          group.add(bulb);
        }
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
    for (const geo of previous.values()) geo.dispose();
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
  // The elevated pursuit camera passes through each clock header after the
  // truck clears the arch. Fade only the intervening arch, leaving the next
  // signal, the other clocks and the physical posts intact.
  fadeClocks(eye: T.Vector3, car: T.Vector3, following: boolean) {
    for (const [group, fade] of this.railClocks) {
      if (!group.visible) continue;
      const behind = car.z - group.position.z;
      const sight = car.z - eye.z;
      const height = car.y + (eye.y - car.y) * behind / Math.max(1, sight);
      fade.opacity =
        following && sight > 0 && behind > 0 && behind < sight + 5
          ? 1 - T.MathUtils.smoothstep(height - group.position.y, 7, 12)
          : 1;
      if (fade.opacity === 0) {
        group.visible = false;
        continue;
      }
      for (const child of group.children) {
        if (child instanceof T.Mesh)
          child.material = fade.opacity < 1
            ? fade
            : child === group.children[0] ? lit : this.mat;
      }
    }
  }
  update(s: Simulation, car: T.Vector3) {
    if (this.source !== s.journey.rigs) this.init(s);
    this.chase?.update(s.portals.trip);
    if (s.journey.hornets) this.pursuer?.update(s.journey.hornets, car, s.portals.trip, s.time);
    if (s.journey.hornets) this.hornets?.update(s.journey.hornets, car, s.portals.trip, s.time);
    const time = s.journey.time + s.journey.sceneTime;
    this.lights?.update(s.journey.rigs,car,time);
    let count = 0,
      pads = 0;
    const mark = (
      pos: T.Vector3,
      x: number,
      z: number,
      w: number,
      d: number,
      a: number,
    ) => {
      if (pads >= 116) return;
      this.stamp.scale.set(w, d, 1);
      this.stamp.rotation.set(-Math.PI / 2, a, 0, "YXZ");
      this.stamp.position.set(
        pos.x + x * Math.cos(a) + z * Math.sin(a),
        pos.y + 0.033,
        pos.z + z * Math.cos(a) - x * Math.sin(a),
      );
      this.stamp.updateMatrix();
      this.pad.setMatrixAt(pads++, this.stamp.matrix);
      this.stamp.scale.setScalar(1);
    };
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
      if (r.mount) {
        g.position.copy(r.origin);
        g.quaternion.copy(r.basis);
      }
      g.visible = r.active && time < r.broken;
      if (!r.active) continue;
      if (time >= r.broken) {
        if (time - r.broken < 1.2) spray(r.origin, time - r.broken, 32);
        continue;
      }
      r.pieces.forEach((v, i) => transform(g.children[i], v));
      if (r.p.kind === "silver-star")
        (g.children[0] as T.Mesh).material = time - r.lastHit < .45 ? flash : silver;
      if (
        r.warning &&
        [
          "semaphore",
          "steam-valve",
          "mail-crane",
          "book-press",
          "herd-crossing",
          "runner-flock",
          "mud-print",
          "falling-basalt",
        ].includes(r.p.kind)
      )
        spray(r.origin, r.warning, 16);
      if (r.p.kind==="spore-puff" && r.warning) {
        for(let i=0;i<62&&count<160;i++){
          const v=(time*.82+i/62)%1;
          this.stamp.position.set(7*v*Math.cos(i*11),5.9-v*v*4.8,7*v*Math.sin(i*11)).multiplyScalar(r.scale).add(r.origin);
          this.stamp.rotation.set(4*v,i,7*v);
          this.stamp.scale.setScalar((.65+1.24*Math.sin(v*Math.PI))*r.scale);
          this.stamp.updateMatrix();
          this.pieces.setMatrixAt(count++,this.stamp.matrix);
        }
        this.stamp.scale.setScalar(1);
      }
      if (r.p.kind === "transfer-ramp") {
        for (const k of [-1, 1])
          g.children[k < 0 ? 1 : 2].position
            .set(k * (5 - 4.55 * r.warning), 0.5, 12.5)
            .applyQuaternion(r.pieces[0].rot)
            .add(r.pieces[0].pos);
      }
      if (
        r.p.motion?.rescue &&
        s.journey.scene?.id === "divert" &&
        s.journey.sceneTime > 2.1
      ) {
        spray(r.pieces[0].world, (s.journey.sceneTime - 2.1) / 2, 84);
      }
      if (r.p.kind === "herd-crossing") {
        for (const v of r.pieces)
          if (v.style === "ankle") {
            const spot = v.world.clone();
            spot.y = r.origin.y;
            mark(spot, 0, 0, 5 * r.scale, 5 * r.scale, 0);
          }
      }
      if (r.p.kind === "compass-cutter")
        g.children[3].scale.x = Math.max(0.02, r.warning);
    }
    if (
      s.vehicleId === "night-porter" &&
      s.skidStrokes.some(
        (st) =>
          st.points.length && st.points.at(-1)!.distanceToSquared(car) < 15,
      )
    )
      spray(car, (s.time * 4) % 1, 9);
    if (s.vehicleId === "bookworm" && Math.abs(s.body.angvel().y) > 0.34)
      spray(car, (s.time * 2) % 1, 10);
    if (s.vehicleId === "ridgeback") {
      const last = this.prints.at(-1);
      if (!last || last.at.distanceToSquared(car) > 16) {
        const p = car.clone();
        p.y -= 1.86;
        const yaw = new T.Euler().setFromQuaternion(
          new T.Quaternion().copy(s.body.rotation()),
          "YXZ",
        ).y;
        this.prints.push({ at: p, yaw, born: s.time });
      }
      while (
        this.prints.length > 12 ||
        (this.prints.length && s.time - this.prints[0].born > 1.65)
      )
        this.prints.shift();
      for (const { at, yaw, born } of this.prints)
        for (const k of [-1, 1]) {
          const r = 1 - (s.time - born) / 1.65;
          mark(at, k * 1.1, 0, 0.36 * r, 0.52 * r, yaw);
          for (const i of [-1, 0, 1])
            mark(
              at,
              k * 1.1 + i * 0.31,
              0.62 - i * i * 0.13,
              0.15 * r,
              0.32 * r,
              yaw,
            );
        }
    }
    this.bags.count = Math.min(36, s.journey.looseCargo.length);
    for (let i = 0; i < this.bags.count; i++) {
      const bag = s.journey.looseCargo[i].body;
      this.stamp.position.copy(bag.translation());
      this.stamp.quaternion.copy(bag.rotation());
      this.stamp.updateMatrix();
      this.bags.setMatrixAt(i, this.stamp.matrix);
    }
    this.bags.instanceMatrix.needsUpdate = true;
    this.pad.count = pads;
    this.pad.instanceMatrix.needsUpdate = true;
    this.pieces.count = count;
    this.pieces.instanceMatrix.needsUpdate = true;
  }
}
const silver = new T.MeshBasicMaterial({vertexColors:true});
const flash = new T.MeshBasicMaterial({color:0x53edff});
const lit = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.4,
  emissive: 0x152035,
});
const bulbGeo = new T.SphereGeometry(0.24, 12, 9);
const lamp = new T.MeshBasicMaterial({ color: 0xffdc68 });
const cord = new T.MeshStandardMaterial({ color: 0xda3021 });
