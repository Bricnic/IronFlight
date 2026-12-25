import * as T from "three";
import { Sculpt } from "./models";
import { Chase, DROP_TIME, ERUPTION, PORTAL_SCALE, ease } from "./chase";
import { FLOCK_SIZE } from "./storms";
import { StormView } from "./storm-view";
import type { PortalTrip } from "../magic-portals";
const { PI, sin, cos, max, min } = Math;
const lanes = [2.25, 6.5, 10.75, 14, 18, 22, 26, 38, 42, 47, 52, 4, 9, 13, 24];
const black = 0x121827,
  iron = 0x24344c,
  red = 0xb92824,
  gold = 0xf6b74e,
  ivory = 0xffefbc;
const surface = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.56,
  emissive: 0x181320,
  side: T.DoubleSide,
});
const scorched = new T.MeshStandardMaterial({
  color: 0x36191a,
  emissive: 0xa82e0d,
  side: T.DoubleSide,
});
const hot = new T.MeshBasicMaterial({ color: 0xffda6c });
const blue = new T.MeshBasicMaterial({ color: 0x54f9ff });
const rock = new T.MeshStandardMaterial({ color: 0x211e2b });
function mesh(b: Sculpt) {
  return new T.Mesh(b.bake(), surface);
}
function locomotive() {
  const b = new Sculpt();
  b.box(red, 10, 1.55, 27, 0, -1.25, 0);
  // Axles, cross braces and the underside of the firebox are visible from below.
  b.box(iron, 5.8, 0.83, 25, 0, -2.03, 0);
  for (let i = -2; i <= 2; i++) {
    b.drum(black, 0.48, 8.2, 0, -2.38, i * 5.1, 0, PI / 2);
    b.box(0x676c78, 7, 0.48, 0.86, 0, -2.43, i * 5.1 + 1.4);
    for (const k of [-1, 1])
      b.drum(gold, 0.28, 0.26, k * 2.59, -2.74, i * 5.1 + 1.4);
  }
  b.box(black, 10.5, 0.45, 27.3, 0, -0.35, 0);
  b.drum(iron, 3.95, 18, 0, 3, 3, PI / 2);
  for (let i = 0; i <= 6; i++)
    b.drum(i === 6 ? gold : black, 4.09, 0.36, 0, 3, -5.8 + 3 * i, PI / 2);
  b.drum(black, 3.5, 0.4, 0, 3, 12.27, PI / 2);
  b.drum(gold, 2.8, 0.54, 0, 3, 12.52, PI / 2);
  b.drum(iron, 2.49, 0.34, 0, 3, 12.86, PI / 2);
  for (let j = 0; j < 16; j++)
    b.oval(
      gold,
      0.14,
      0.14,
      0.16,
      2.18 * sin((j * PI) / 8),
      3 + 2.18 * cos((j * PI) / 8),
      13.05,
      0,
      9,
    );
  b.drum(black, 1.13, 3.45, 0, 7.85, 7.9, 0, 0, 1.72);
  b.drum(gold, 1.87, 0.45, 0, 9.65, 7.9);
  b.drum(red, 1.85, 2.4, 0, 6.98, -1.2);
  b.oval(gold, 1.89, 0.89, 1.89, 0, 8.17, -1.2);
  b.box(red, 9.8, 8, 8.5, 0, 3.6, -9);
  b.box(black, 11, 0.68, 9.6, 0, 7.85, -9);
  for (const k of [-1, 1]) {
    for (let i = -1; i <= 1; i++)
      b.box(ivory, 0.28, 2.68, 2.05, k * 4.91, 5.48, -9 + i * 2.57);

    b.box(iron, 0.34, 0.43, 16.2, k * 4.95, -2.28, 1.4);
    b.box(gold, 0.25, 0.42, 26, k * 5.08, -1, 0);
    for (let i = -2; i <= 2; i++) {
      b.drum(black, 2.04, 1.1, k * 4.02, -1.65, i * 5.1, 0, PI / 2);
      b.drum(red, 1.72, 1.2, k * 4.02, -1.65, i * 5.1, 0, PI / 2);
      b.drum(gold, 0.59, 1.42, k * 4.02, -1.65, i * 5.1, 0, PI / 2);
    }
  }
  b.box(gold, 10.16, 0.28, 0.35, 0, 0.24, 13.39);
  for (let j = -6; j <= 6; j++)
    b.box(
      j % 2 === 0 ? red : gold,
      0.64,
      3,
      0.38,
      j * 0.78,
      -2.02,
      13.66,
      -0.36,
    );
  const g = mesh(b);
  for (let i = -1; i <= 1; i++) {
    const lamp = new T.Mesh(new T.SphereGeometry(i ? 0.48 : 1.24, 16, 12), hot);
    lamp.position.set(i * 4.35, i ? 0.4 : 3, 13.14);
    g.add(lamp);
  }
  return g;
}
function raptor() {
  const b = new Sculpt(),
    jade = 0x167267,
    leaf = 0x83b535;
  b.oval(jade, 0.84, 0.94, 2.1);
  b.oval(0xe3c980, 0.67, 0.69, 1.8, 0, -0.33, 0.2);
  b.drum(jade, 0.7, 2, 0, 0.77, 1.65, 0.59, 0, 0.49);
  b.oval(jade, 0.69, 0.68, 1.03, 0, 1.66, 2.37);
  b.oval(leaf, 0.61, 0.41, 0.96, 0, 1.57, 3);
  b.oval(0x5c1624, 0.54, 0.22, 0.9, 0, 1.23, 3);
  b.oval(jade, 0.54, 0.19, 1, 0, 1.06, 2.96);
  for (let i = 0; i < 9; i++)
    b.drum(
      i % 2 ? 0xd54a1f : gold,
      0.25,
      0.62 - i * 0.026,
      0,
      i < 3 ? 2.23 : 0.99,
      2.35 - i * 0.54,
      0,
      0,
      0.02,
      5,
    );
  for (let i = 0; i < 6; i++)
    b.oval(
      i % 2 ? 0x134755 : jade,
      0.67 - 0.095 * i,
      0.64 - 0.094 * i,
      0.8,
      0,
      0.18 + 0.08 * i,
      -1.45 - i * 0.64,
    );
  for (const k of [-1, 1]) {
    b.oval(gold, 0.15, 0.19, 0.2, k * 0.6, 1.79, 2.62);
    b.oval(black, 0.06, 0.145, 0.095, k * 0.73, 1.79, 2.64);
    for (let j = 0; j < 6; j++)
      b.drum(
        ivory,
        0.012,
        0.21,
        k * 0.41,
        1.27,
        2.59 + j * 0.18,
        0,
        0,
        0.075,
        6,
      );
    b.drum(leaf, 0.16, 1.36, 0.74 * k, -0.18, 1.51, -0.9, 0, 0.28);
    for (let j = 0; j < 3; j++)
      b.oval(black, 0.05, 0.12, 0.27, 0.74 * k + j * 0.1 - 0.11, -0.64, 2.14);
    for (let i = -1; i <= 1; i++)
      b.oval(leaf, 0.09, 0.48, 0.16, k * 0.81, 0.22, i * 0.54, 0.2);
  }
  const g = mesh(b);
  for (const k of [-1, 1]) {
    const leg = new Sculpt();
    leg.oval(jade, 0.47, 0.93, 0.53, 0, -0.49, 0.2);
    leg.drum(leaf, 0.2, 1.17, 0, -1.42, 0.07, 0.55, 0, 0.3);
    leg.drum(jade, 0.18, 0.94, 0, -2.18, -0.03, -0.38, 0, 0.19);
    for (let i = -1; i <= 1; i++)
      leg.oval(black, 0.12, 0.13, 0.53, 0.24 * i, -2.56, 0.48);
    const foot = mesh(leg);
    foot.position.x = k * 0.68;
    g.add(foot);
  }
  return g;
}
function glider() {
  const b = new Sculpt();
  b.oval(0x992f41, 0.78, 0.72, 2.02);
  b.oval(0xffb135, 0.51, 0.64, 1.06, 0, 0.48, 1.73);
  b.drum(gold, 0.49, 2.62, 0, 0.4, 3, PI / 2, 0, 0.018);
  b.drum(0xb22931, 0.54, 2, 0, 1.26, 0.9, -0.97, 0, 0.01);
  for (const k of [-1, 1]) {
    b.oval(black, 0.13, 0.18, 0.22, k * 0.45, 0.7, 2.04);
    b.drum(0xd27321, 0.2, 1.7, k * 0.33, -0.12, -1.76, 1.36, 0, 0.13);
  }
  const g = mesh(b);
  for (const k of [-1, 1]) {
    const sail = new Sculpt();
    const corners = [
      [0, 0.1, 1.27],
      [2.8, 0.63, 2.01],
      [7.65, 0.52, -1.9],
      [3.24, -0.14, -1.25],
      [0.06, -0.22, -1.74],
    ];
    for (let j = 0; j < 5; j++) {
      const geo = new T.BufferGeometry();
      const pts = [corners[j], corners[(j + 1) % 5], [2, 0.3, 0.24]].flatMap(
        ([x, y, z]) => [k * x, y, z],
      );
      geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
      geo.computeVertexNormals();
      sail.add(geo, [0xffae31, 0xfa7021, 0xce3821, 0xd94818, 0xf99f24][j]);
    }
    sail.box(
      0x9c3135,
      3.12,
      0.29,
      0.28,
      1.4 * k,
      0.4,
      1.64,
      0,
      -k * 0.26,
      k * 0.16,
    );
    sail.box(0x80243d, 6.35, 0.19, 0.18, k * 5.21, 0.56, 0.06, 0, k * 0.68);
    const wing = mesh(sail);
    wing.position.x = k * 0.34;
    g.add(wing);
  }
  return g;
}

// The same rock and ember batches carry sparks from the rails and the eruption.
export class ChaseView extends T.Group {
  private stamp = new T.Object3D();
  private particles = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshBasicMaterial(),
    360,
  );
  private smoke = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    rock,
    54,
  );
  private pack: T.Mesh[] = [];
  private flyers: T.Mesh[] = [];
  private weather?: StormView;
  private engine?: T.Mesh;
  private points?: T.Group;
  private vortex?: T.Group;
  private ties?: T.Mesh;
  private n = 0;
  private m = 0;
  private tint = new T.Color();
  constructor(public chase: Chase) {
    super();
    this.smoke.frustumCulled = this.particles.frustumCulled = false;
    this.add(this.particles, this.smoke);
    if (chase.rail) {
      this.engine = locomotive();
      this.add(this.engine);
      const bed = new Sculpt();
      for (let i = -30; i < 62; i++)
        bed.box(0x664331, 10, 0.085, 0.86, 0, 0.014, 3 * i);
      for (const k of [-1, 1])
        bed.box(0xacb5cd, 0.26, 0.14, 276, k * 4, 0.042, 46.5);
      this.ties = mesh(bed);
      this.add(this.ties);
      const switchyard = new Sculpt(),
        y = chase.goal.z;
      for (let j = 0; j < 23; j++) {
        const u = (j * 3) / 68;
        const yaw = Math.atan((u * 44) / 34);
        switchyard.box(
          0x9c532e,
          10,
          0.42,
          0.95,
          44 * u * u,
          -0.04,
          y - 31 + j * 3,
          0,
          yaw,
        );
        for (const k of [-1, 1])
          switchyard.box(
            gold,
            0.35,
            0.36,
            3.1 * Math.hypot(1, (u * 44) / 34),
            44 * u * u + k * 4 * cos(yaw),
            0.17,
            y - 31 + j * 3 - k * 4 * sin(yaw),
            0,
            yaw,
          );
      }
      const lever = new T.Group();
      const arm = new Sculpt();
      arm.drum(iron, 0.3, 5.8, 0, 2.9, 0);
      arm.drum(gold, 1.61, 0.47, 0, 5.8, 0, PI / 2);
      arm.drum(red, 1.37, 0.51, 0, 5.8, 0, PI / 2);
      arm.box(ivory, 2.35, 0.49, 0.57, 0, 5.8);
      lever.add(mesh(arm));
      lever.position.set(-9, 1.1, y);
      switchyard.box(iron, 3, 1.1, 2.7, -9, 0.55, y);
      this.points = lever;
      this.add(mesh(switchyard), lever);
    } else {
      this.weather = new StormView(chase.storms!);
      this.add(this.weather);
      const bird = glider(),
        dino = raptor();
      for (let i = 0; i < lanes.length * 2; i++) {
        const g = dino.clone();
        this.pack.push(g);
        this.add(g);
      }
      for (let i = 0; i < FLOCK_SIZE; i++) {
        const g = bird.clone();
        this.flyers.push(g);
        this.add(g);
      }
      const portal = (this.vortex = new T.Group());
      for (const k of [-1, 1]) {
        const hoop = new T.Mesh(
          new T.TorusGeometry(10.7 + k * 0.65, 0.17, 8, 96),
          k === 1 ? blue : hot,
        );
        portal.add(hoop);
      }
      const interior = new T.Mesh(
        new T.CircleGeometry(10.32, 64),
        new T.MeshBasicMaterial({
          color: 0x6225fc,
          transparent: true,
          opacity: 0.43,
          side: T.DoubleSide,
          depthWrite: false,
        }),
      );
      const ring = new Sculpt();
      for (let j = 0; j < 32; j++) {
        const a = (j * PI) / 16;
        ring.box(
          j % 4 ? iron : gold,
          1.33,
          2.18,
          0.9,
          11 * cos(a),
          11 * sin(a),
          0,
          0,
          0,
          a,
        );
        ring.oval(
          0x65fbf6,
          0.44,
          0.44,
          0.41,
          11 * cos(a),
          11 * sin(a),
          -0.6,
          0,
          10,
        );
      }
      portal.add(interior, mesh(ring));
      portal.position.copy(chase.goal);
      this.add(portal);
    }
  }
  dispose() {
    this.weather?.dispose();
    const geo = new Set<T.BufferGeometry>();
    this.traverse((o) => {
      if (o instanceof T.Mesh) geo.add(o.geometry);
    });
    geo.forEach((g) => g.dispose());
    this.smoke.dispose();
    this.particles.dispose();
    this.particles.material.dispose();
    if (this.vortex)
      (
        this.vortex.children[2] as T.Mesh<T.BufferGeometry, T.Material>
      ).material.dispose();
  }
  private spark(
    x: number,
    y: number,
    z: number,
    r: number,
    color?: number,
    elongate = 1,
  ) {
    const target = color === undefined ? this.smoke : this.particles;
    const index = color === undefined ? this.m++ : this.n++;
    this.stamp.position.set(x, y, z);
    this.stamp.scale.set(r, r * elongate, r);
    this.stamp.updateMatrix();
    target.setMatrixAt(index, this.stamp.matrix);
    if (color !== undefined) target.setColorAt(index, this.tint.setHex(color));
  }
  private blast(at: T.Vector3, t: number, vertical: boolean) {
    if (t < 0) return;
    for (let i = 0; i < 195; i++) {
      const age = t - (i % 17) * 0.037,
        a = i * 2.4;
      if (age <= 0 || age > 3.2) continue;
      const speed = vertical ? 5 + (i % 16) : 9 + (i % 29);
      const radius = speed * age;
      const h = (vertical ? 75 : 31) + 30 * sin(i * 3.33);
      const y = age * (h - age * 16);
      if (y < 0) continue;
      this.spark(
        at.x + radius * cos(a),
        at.y + y,
        at.z + radius * sin(a),
        (0.33 + (i % 8) * 0.35) * (1 - age / 3.4),
        [0xff2806, 0xff7d15, 0xffda53, 0xfff6ad][i % 4],
        vertical ? 1.6 : 1,
      );
    }
    for (let i = 0; i < 42; i++) {
      const age = t - (i % 8) * 0.11 - (vertical ? 0.55 : 0);
      if (age <= 0) continue;
      const r = (5 + (i % 11)) * Math.sqrt(age);
      this.spark(
        at.x + r * sin(i * 13),
        at.y + age * (vertical ? 14 : 10) + (i % 9),
        at.z + r * cos(i * 13),
        min(vertical ? 5 : 11, age * 4.6),
      );
    }
  }
  update(trip?: PortalTrip) {
    const c = this.chase,
      t = c.movie,
      attack = c.capture,
      time = c.elapsed + max(0, t) + (attack?.age ?? trip?.age ?? 0);
    this.n = this.m = 0;
    if (this.engine) {
      const pose = c.engine(max(0, min(DROP_TIME, t)));
      const engine = this.engine;
      if (t < 0) engine.position.set(0, 3.85, c.lead - 14);
      else engine.position.copy(pose.position);
      if (attack) engine.position.copy(attack.engine);
      engine.scale.setScalar(trip?.creatureScale ?? 1);
      if (trip) {
        engine.position.lerp(
          trip.center,
          trip.arrived
            ? 1 - trip.creatureScale
            : ease((trip.age - 0.44) / 1.17),
        );
        // Keep the cowcatcher flush with the aperture while the boiler
        // dissolves. The engine is longer than the shortcut is wide.
        engine.position.z = min(
          engine.position.z,
          trip.center.z - 14 * engine.scale.x,
        );
      }
      engine.rotation.set(pose.pitch, t >= 0 ? pose.yaw : 0, pose.roll, "YXZ");
      engine.visible = t < DROP_TIME && engine.scale.x > 0;
      this.ties!.position.z = min(c.goal.z - 177, 3 * Math.floor(c.lead / 3));
      this.points!.rotation.x = -0.94 + 1.88 * ease((t + 0.08) / 0.51);
      if (engine.visible && !trip) {
        const stack = new T.Vector3(0, 10, 8)
          .applyQuaternion(engine.quaternion)
          .add(engine.position);
        for (let i = 0; i < 18; i++) {
          const a = (time + i / 18) % 1;
          this.spark(
            stack.x + 1.3 * sin(i) * a,
            stack.y + 11 * a,
            stack.z - 28 * a,
            0.84 + 2 * a,
          );
        }
        for (let i = 0; i < 64; i++) {
          const u = (i / 64 + time * 3) % 1;
          const p = new T.Vector3(
            (i % 2 ? 1 : -1) * (4 + u * 3),
            -3.6 + 6 * u * (1 - u),
            11 - 22 * u,
          )
            .applyQuaternion(engine.quaternion)
            .add(engine.position);
          this.spark(
            p.x,
            p.y,
            p.z,
            0.17 * (1 - u),
            i % 3 ? 0xff6424 : 0xffe372,
          );
        }
      }
      this.blast(pose.position, t - DROP_TIME, false);
    } else {
      this.weather!.update(time, c.lead + c.gap);
      const end = c.goal;
      const vanish = 1 - ease((t - 0.39) / 0.66);
      this.vortex!.scale.setScalar(vanish * PORTAL_SCALE);
      this.vortex!.rotation.z = time * 0.8;
      for (let i = 0; i < 76 && vanish > 0; i++) {
        const u = (i / 76 + time * 0.47) % 1,
          a = time * 3.4 + 2.4 * i;
        const r = 10 * vanish * Math.sqrt(1 - u);
        this.spark(
          PORTAL_SCALE * r * cos(a),
          end.y + PORTAL_SCALE * r * sin(a),
          end.z - (1 - u) * 4,
          0.25 * vanish,
          i % 2 ? 0x7affff : 0xe6a8ff,
        );
      }
      this.pack.forEach((g, i) => {
        const k = i % 2 ? 1 : -1,
          s = Math.floor(i / 2),
          phase = time * 13 + i * 2.4;
        const behind =
          4 + (s % 3) * 2 + (s > 10 ? 9 : 0) + 0.55 * (1 - cos(i * 9));
        const front =
          c.flight < 0
            ? c.lead - behind
            : c.cliff + 30 * c.flight - c.gap - behind;
        const bank = c.verge(k, front);
        const lane = lanes[s];
        const z = front - (1 - bank) * Math.floor(s / 4) * 10;
        const drop = max(0, (z - c.cliff) / 30);
        const x =
          k * (min(14, 2.25 + (s % 4) * 3.75) * (1 - bank) + lane * bank) +
          0.58 * sin(time * 2 + i);
        const rise = min(11, max(0, ((z - c.cliff + 81) * 11) / 81));
        g.visible = drop < 2.75;
        g.position.set(
          x,
          0.28 * Math.abs(cos(phase)) +
            2.77 +
            rise +
            3 * drop -
            14 * drop * drop,
          z,
        );
        g.rotation.set(
          0.07 * cos(phase) + drop * 2.65,
          0.1 * sin(time * 2 + i),
          drop * k * 2.3,
        );
        g.children.forEach(
          (leg, j) => (leg.rotation.x = (j === 0 ? 1 : -1) * 0.66 * sin(phase)),
        );
        g.scale.setScalar(1);
        if (trip) {
          const delay = (i % 7) * 0.056;
          const size = trip.arrived
            ? ease((trip.exitTime - 0.76 - delay) / 0.63)
            : 1 - ease((trip.age - 0.62 - delay) / 0.78);
          const pull = trip.arrived
            ? 1 - size
            : ease((trip.age - 0.21 - delay) / 1.18);
          g.position.lerp(trip.center, pull);
          g.rotation.y =
            Math.atan2(
              trip.center.x - g.position.x,
              Math.max(1, trip.center.z - g.position.z),
            ) *
            (trip.arrived ? -1 : 1) *
            sin(PI * pull);
          g.scale.setScalar(size);
          g.visible &&= size > 0;
        }
        if (attack && !attack.air && i < 4) {
          const a = attack.attacker(i);
          g.position.copy(a.pos);
          g.rotation.set(a.pitch, a.yaw, 0, "YXZ");
        }
      });
      this.flyers.forEach((g, i) => {
        const side = i % 2 ? 1 : -1;
        g.visible = c.flight >= 0;
        if (!g.visible) return;
        const fall = max(0, t - ERUPTION - 0.35 - 0.062 * i);
        const { x, y, z } = c.storms!.formation(i, g.position, time);
        g.position.set(
          x + fall * side * 6,
          y + 8 * fall - 14 * fall * fall,
          z - ease(t / 0.85) * 10 + fall * 9,
        );
        g.rotation.set(fall * 2.2, 0.17 * sin(i + time), side * fall * 2.6);
        const struck = c.storms!.fallen.get(i);
        const down = struck ? time - struck.at : Infinity;
        if (struck && down < 1.65) {
          g.position.copy(struck.start);
          g.position.z += 10 * down;
          g.position.y -= 23 * down * down;
          g.rotation.set(down * 3.14, 0, side * down * 5);
        } else if (down < 3.75) {
          const join = 1 - ease((down - 1.65) / 2.1);
          g.position.x += side * 24 * join;
          g.position.y += 16 * join;
          g.position.z -= 48 * join;
        }
        if (attack?.air && i < 4) {
          const a = attack.attacker(i);
          g.position.copy(a.pos);
          g.rotation.set(a.pitch, a.yaw, 0, "YXZ");
        }
        g.children.forEach((wing, j) => {
          wing.rotation.z =
            (j === 0 ? 1 : -1) * (0.54 * sin(time * 7 + i) - fall * 0.87);
          wing.scale.x = max(0.27, 1 - fall * 0.57);
          (wing as T.Mesh).material =
            fall > 0 || down < 1.65 ? scorched : surface;
          if (fall > 0 && fall < 1.55)
            for (let n = 0; n < 5; n++) {
              const f = (time * 2 + n * 0.2) % 1;
              const pos = wing.localToWorld(
                new T.Vector3((j ? 1 : -1) * (1 + 1.45 * n), 0, 0),
              );
              this.spark(
                pos.x,
                pos.y + f * 4,
                pos.z - 3 * f,
                1.07 - f * 0.75,
                n % 2 ? 0xff590f : 0xffc640,
                1.7,
              );
            }
        });
      });
      this.blast(new T.Vector3(0, -3, c.eruptionZ), t - ERUPTION, true);
    }
    this.smoke.count = this.m;
    this.particles.count = this.n;
    this.particles.instanceMatrix.needsUpdate =
      this.smoke.instanceMatrix.needsUpdate = true;
    if (this.particles.instanceColor)
      this.particles.instanceColor.needsUpdate = true;
  }
}
