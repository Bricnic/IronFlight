import { Euler, Quaternion, Vector3 } from "three";
import type R from "@dimforge/rapier3d-compat";
import { prefabY, type CustomPrefab } from "../custom-level";
import { railSetup, railPose } from "./rail";
import { orchestraSetup, orchestraPose } from "./orchestra";
import { glowcapSetup, glowcapPose } from "./glowcap";
import { cinemaSetup, cinemaPose } from "./cinema";
import { exhibitSetup, exhibitPose } from "./expeditions";
import { herdSetup, herdPose } from "./herd";
import { isJourney } from "./types";

export type Contact =
  | "wall"
  | "boost"
  | "deck"
  | "crush"
  | "break"
  | "bump"
  | "switch"
  | "club"
  | "pod"
  | "steam"
  | "lever"
  | "mud"
  | "decal";
export const clamp = (t: number) => Math.max(0, Math.min(1, t));
export const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
export class Piece {
  pos = new Vector3();
  rot = new Quaternion();
  world = new Vector3();
  rotation = new Quaternion();
  body?: R.RigidBody;
  shape?: R.Cuboid;
  live = false;
  visible = true;
  solid = true;
  constructor(
    public style: string,
    public contact: Contact,
    public w: number,
    public h: number,
    public d: number,
  ) {}
  move(x: number, y: number, z: number, pitch = 0, yaw = 0, roll = 0) {
    this.pos.set(x, y, z);
    this.rot.setFromEuler(new Euler(pitch, yaw, roll, "YXZ"));
    return this;
  }
}
export class Rig {
  pieces: Piece[] = [];
  origin = new Vector3();
  basis = new Quaternion();
  scale: number;
  target?: Rig;
  mount?: { coach: Piece; offset: Vector3; relative: Quaternion };
  released = Infinity;
  started = Infinity;
  side = 1;
  broken = Infinity;
  lastHit = -Infinity;
  active = false;
  warning = 0;
  progress = 0;
  near = 110;
  path?: import("three").CatmullRomCurve3;
  dodge = 0;
  occupied = false;
  constructor(public p: CustomPrefab) {
    this.origin.set(p.x, prefabY(p), p.z);
    this.basis.setFromEuler(
      new Euler(p.angle ?? 0, p.yaw ?? 0, p.roll ?? 0, "YXZ"),
    );
    this.scale = p.resizeScale ?? 1;
    this.side = p.motion?.mirror ? -1 : 1;
    if (p.motion?.latched) this.started = -Infinity;
    this.setup();
  }
  add(style: string, contact: Contact, w: number, h: number, d: number) {
    const piece = new Piece(style, contact, w, h, d);
    this.pieces.push(piece);
    return piece;
  }
  local(v: { x: number; y: number; z: number }) {
    return new Vector3(v.x, v.y, v.z)
      .sub(this.origin)
      .applyQuaternion(this.basis.clone().invert())
      .divideScalar(this.scale);
  }
  setup() {
    exhibitSetup(this);
    herdSetup(this);
    cinemaSetup(this);
    glowcapSetup(this);
    orchestraSetup(this);
    railSetup(this);
    switch (this.p.kind) {
      case "pull-tab":
        this.add("tab", "switch", 9, 0.16, 3.2);
        break;
      case "accordion-bridge":
        for (let i = 0; i < 6; i++) this.add("fold", "deck", 11, 0.42, 6);
        break;
      case "valley-fold":
        for (const i of [-1, 1])
          this.add("bank", "deck", 14, 0.48, 42).move(i * 7, -0.24, 0);
        break;
      case "book-press":
        this.add("press", "crush", 7.6, 2.8, 6);
        for (const x of [-4.2, 4.2])
          this.add("pin", "wall", 0.7, 12, 0.7).move(x, 6, 0);
        this.add("cap", "wall", 10, 1.5, 6.5).move(0, 12, 0);
        break;
      case "compass-cutter":
        this.add("knife", "crush", 0.65, 3, 2.2);
        this.add("pivot", "wall", 2, 7, 2).move(0, 3.5, 0);
        this.add("radius", "wall", 0.35, 0.6, 9);
        this.add("score", "decal", 1, 0.02, 1);
        this.add("strip", "deck", 4, 0.35, 12);
        break;
      case "type-block":
        this.add("type", "bump", 4, 4, 4);
        break;
      case "paper-house":
        this.add("cottage", "break", 6, 6, 5).move(0, 3, 0);
        break;
      case "blotter":
        this.add("stack", "break", 4, 2.6, 3).move(0, 1.3, 0);
        break;
      case "brass-spool":
        this.add("spool", "wall", 5, 7, 5).move(0, 3.5, 0);
        break;
      case "atlas-beacon":
        for (const x of [-10, 10])
          this.add("tower", "wall", 5, 22, 10).move(x, 11, 0);
        this.add("light", "wall", 18, 31, 18).move(0, 37, 0);
        this.near = 480;
        break;
      case "paper-cape":
        this.add("cape", "wall", 26, 14, 26).move(0, 7, 0);
        this.near = 300;
        break;
      case "paper-sloop":
        this.add("sloop", "wall", 8, 10, 16).move(0, 5, 0);
        break;
      case "closing-atlas":
        this.add("cover", "wall", 40, 2, 55);
        this.near = 200;
        break;
      case "paper-whale":
        for (let i = 0; i < 8; i++)
          this.add(
            i === 0 ? "head" : i === 7 ? "tail" : "fin",
            "wall",
            11 - i,
            10 - i,
            5,
          );
        this.near = 240;
        break;
      case "popup-port":
        this.add("port", "wall", 30, 12, 12);
        this.near = 240;
        break;
    }
  }
  pose(t: number) {
    if (this.mount) {
      const { coach, offset, relative } = this.mount;
      this.origin.copy(offset).applyQuaternion(coach.rotation).add(coach.world);
      this.basis.copy(coach.rotation).multiply(relative);
    }
    const { p, pieces: b } = this,
      m = p.motion;
    const time = t + (m?.phase ?? 0);
    const cycle = (d: number) => ((time % d) + d) % d;
    const u = (this.progress = smooth(
      (t - this.started) / (m?.duration ?? 1.2),
    ));
    exhibitPose(this,t);
    herdPose(this, t);
    cinemaPose(this, t);
    glowcapPose(this, t);
    orchestraPose(this, t);
    railPose(this, t);
    switch (p.kind) {
      case "pull-tab":
        b[0].move(0, 0.09 - 0.08 * u, 0);
        break;
      case "accordion-bridge": {
        const a = (1 - u) * 1.43;
        for (let i = 0; i < b.length; i++) {
          b[i].move(
            0,
            -0.21 + 3 * Math.sin(a),
            -18 + (i + 0.5) * 6 * Math.cos(a),
            i % 2 ? a : -a,
          );
        }
        break;
      }
      case "valley-fold":
        for (const i of [-1, 1]) {
          const a =
            i === this.side ? (i * u * (m?.angle ?? 12) * Math.PI) / 180 : 0;
          b[(i + 1) / 2].move(
            i * 7 * Math.cos(a) + 0.24 * Math.sin(a),
            7 * Math.abs(Math.sin(a)) - 0.24 * Math.cos(a),
            0,
            0,
            0,
            a,
          );
        }
        break;
      case "book-press": {
        const f = cycle(m?.duration ?? 5);
        this.warning = f < 1 ? f : 0;
        b[0].move(
          0.09 * Math.sin(f * 75) * this.warning,
          1.4 + 7 * (1 - smooth((f - 1) / 0.42) + smooth((f - 2.6) / 1.2)),
          0,
        );
        b[0].live = f >= 1 && f < 1.43;
        break;
      }
      case "compass-cutter": {
        const f = cycle(m?.duration ?? 8);
        const a =
          this.side * (Math.PI / 2 + 1.45 * (smooth((f - 1.2) / 1.35) - 0.5));
        this.warning = clamp(f / 1.2);
        b[0].move(
          9 * Math.sin(a),
          1.55 + 8 * smooth((f - 2.55) / 0.5),
          9 * Math.cos(a),
          0,
          a - Math.PI / 2,
        );
        b[0].live = f >= 1.2 && f < 2.55;

        b[2].move(
          b[0].pos.x / 2,
          5,
          b[0].pos.z / 2,
          Math.atan2(5 - b[0].pos.y, 9),
          a,
        );
        b[3].move(0, 0.045, 0, 0, (this.side * Math.PI) / 2);
        b[3].visible = f < 2.55;
        b[4].move(
          8 * this.side,
          -0.175 -
            24 * smooth((f - 2.55) / 0.8) * (1 - smooth((f - 6.55) / 0.8)),
          0,
        );

        break;
      }
      case "type-block":
        b[0].move(5 * Math.sin(time * 1.4), 2, 0);
        b[0].live = true;
        break;
      case "closing-atlas": {
        const a = (u * Math.PI) / 2;
        b[0].move(0, 27.5 * Math.sin(a) - 1, -27.5 * Math.cos(a), a);
        break;
      }
      case "popup-port": {
        const a = ((1 - u) * Math.PI) / 2;
        b[0].move(0, 6 * Math.cos(a), 6 * Math.sin(a), a);
        break;
      }
      case "paper-whale":
        b.forEach((v, i) => {
          const a = time * 1.05 + i * 0.31;
          v.move(0, 7 + 5 * Math.sin(a), 15 - i * 4.2, -0.35 * Math.cos(a));
        });
        break;
    }
    for (const v of b) {
      v.world
        .copy(v.pos)
        .multiplyScalar(this.scale)
        .applyQuaternion(this.basis)
        .add(this.origin);
      v.rotation.copy(this.basis).multiply(v.rot);
    }
  }
}
export function buildRigs(prefabs: CustomPrefab[]) {
  const rigs = prefabs.filter((p) => isJourney(p.kind)).map((p) => new Rig(p));
  const names = new Map(rigs.map((r) => [r.p.name || r.p.id, r]));
  for (const r of rigs)
    if (r.p.motion?.target) r.target = names.get(r.p.motion.target);
  return rigs.sort(
    (a, b) =>
      Number(b.p.kind === "express-train") -
      Number(a.p.kind === "express-train"),
  );
}
