import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { applyPrefabTextures, textureKey } from "../prefab-textures";
import type { PrefabTextures } from "../custom-level";
import { diffuseMap } from "../materials";
import type { Frame } from "./tour";
import type { CollisionMode } from "../custom-level";
const pi = Math.PI;
export const geometries = {
  footprint: new T.PlaneGeometry(),
  slab: new T.BoxGeometry(),
  block: new RoundedBoxGeometry(1, 1, 1, 2, 0.09),
  orb: new T.SphereGeometry(0.5, 18, 12),
  tube: new T.CylinderGeometry(0.5, 0.5, 1, 20),
  taper: new T.CylinderGeometry(0.38, 0.5, 1, 14),
  cone: new T.CylinderGeometry(0.025, 0.5, 1, 16),
  stone: new T.DodecahedronGeometry(0.5, 1),
  gem: new T.OctahedronGeometry(0.5, 0),
  hoop: new T.TorusGeometry(0.5, 0.04, 9, 44),
  wire: new T.TorusGeometry(0.5, 0.012, 6, 40),
};
export type Shape = keyof typeof geometries;
export type Stamp = {
  skin?: PrefabTextures;
  shape: Shape;
  texture: string;
  local: T.Matrix4;
  color: T.Color;
  parent: T.Object3D;
  b?: Batch;
};
type Batch = { mesh: T.InstancedMesh; items: Stamp[] };
type Site = {
  node: T.Object3D;
  attack?: T.Object3D;
  collider?: SceneryProp;
  items: Stamp[];
  animate?: (time: number, node: T.Object3D) => void;
  distance: number;
};
// Lethal is reserved for moving hazards, outside the ordinary scenery overrides.
type SceneryMode = CollisionMode | "lethal";
export interface SceneryProp {
  id: string;
  label: string;
  /** Must remain aligned with the road or mechanism it belongs to. */
  anchored?: boolean;
  defaultMode: SceneryMode;
  mode: SceneryMode;
  pose: Frame;
  node: T.Object3D;
  parts: Stamp[];
  attack?: T.Object3D;
  animate?: Site["animate"];
  brokenAt?: number;
}
const dummy = new T.Object3D(),
  world = new T.Matrix4();
const glow = new T.MeshBasicMaterial({ toneMapped: false });
const enamel = new T.MeshStandardMaterial({ roughness: 0.64, metalness: 0.09 });
function contact() {
  const surface = document.createElement("canvas");
  surface.width = surface.height = 64;
  const g = surface.getContext("2d")!;
  const fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, "rgba(255,255,255,0.62)");
  fade.addColorStop(0.45, "rgba(255,255,255,0.35)");
  fade.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = fade;
  g.fillRect(0, 0, 64, 64);
  return new T.MeshBasicMaterial({
    map: new T.CanvasTexture(surface),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
}
const materials = new Map<string, T.Material>();
function finish(texture: string) {
  if (!texture) return enamel;
  if (texture === "lit") return glow;
  if (texture === "contact" && !materials.has(texture))
    materials.set(texture, contact());
  if (!materials.has(texture))
    materials.set(
      texture,
      new T.MeshStandardMaterial({
        map: diffuseMap(texture, 2),
        roughness: 0.8,
      }),
    );
  return materials.get(texture)!;
}

/** Only matrices change during play. All sites share geometry and materials. */
export class Kit extends T.Group {
  skin?: PrefabTextures;
  readonly props: SceneryProp[] = [];
  constructor(private readonly overrides: Record<string, CollisionMode> = {}) {
    super();
  }
  private sites: Site[] = [];
  private batch = new Map<string, Stamp[]>();
  private draws: Batch[] = [];
  private site!: Site;
  private anchor!: T.Object3D;
  at(a: Frame, build: () => void, distance = 210) {
    const node = new T.Object3D();
    node.position.copy(a);
    node.rotation.y = a.yaw;
    this.site = { node, items: [], distance };
    this.sites.push(this.site);
    this.anchor = node;
    build();
    return node;
  }
  prop(
    a: Frame,
    label: string,
    defaultMode: SceneryMode,
    build: () => void,
    distance = 210,
    anchored = false,
    placement?: { id: string; collisionMode?: CollisionMode },
  ) {
    const node = this.at(a, build, distance);
    // Only the moving object hurts. Leave out warning lights, impact
    // decals, clouds and the static frame the mechanism is hung from.
    const attack = this.site.attack;
    const geometry = attack
      ? this.site.items.filter(part => {
          for (let n: T.Object3D | null = part.parent; n; n = n.parent)
            if (n === attack) return true;
          return false;
        })
      : this.site.items;
    // A footprint is a flat contact shadow. Its nominal depth and width can
    // dwarf the actual object. Light strips, halos and ripples are decals too.
    let parts = geometry.filter(
      ({ shape, texture }) =>
        (defaultMode === "lethal" && shape === "hoop") ||
        (shape !== "footprint" &&
          shape !== "wire" &&
          shape !== "hoop" &&
          texture !== "lit"),
    );
    // Flames and electric arcs are made entirely of luminous geometry.
    if (attack && !parts.length) parts = geometry;
    if (parts.length) {
      const id =
        placement?.id ??
        [label, ...[a.x, a.y, a.z, a.yaw].map((n) => n.toFixed(3))].join("/");
      const prop: SceneryProp = {
        id,
        label,
        pose: a,
        defaultMode,
        anchored,
        mode: defaultMode === "lethal"
          ? defaultMode
          : placement?.collisionMode ?? this.overrides[id] ?? defaultMode,
        node,
        parts,
        attack,
        animate: this.site.animate,
      };
      this.site.collider = prop;
      this.props.push(prop);
    }
    return node;
  }
  markAttack(node: T.Object3D) {
    this.site.attack = node;
  }
  group(
    x: number,
    y: number,
    z: number,
    turn: number,
    build: () => void,
    size = 1,
  ) {
    const prev = this.anchor,
      obj = new T.Object3D();
    obj.position.set(x, y, z);
    obj.rotation.y = turn;
    obj.scale.setScalar(size);
    prev.add(obj);
    this.anchor = obj;
    build();
    this.anchor = prev;
    return obj;
  }
  animate(fn: NonNullable<Site["animate"]>) {
    const prev = this.site.animate;
    this.site.animate = prev
      ? (t, n) => {
          prev(t, n);
          fn(t, n);
        }
      : fn;
  }
  part(
    shape: Shape,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
    texture = "",
  ) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz, "YXZ");
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    const item = {
      skin: this.skin,
      shape,
      texture,
      local: dummy.matrix.clone(),
      color: new T.Color(color),
      parent: this.anchor,
    };
    const key = shape + "/" + texture + (this.skin ? "/" + textureKey(this.skin) : "");
    let list = this.batch.get(key);
    if (!list) this.batch.set(key, (list = []));
    list.push(item);
    this.site.items.push(item);
  }
  box = (
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    tex = "",
  ) => this.part("slab", c, x, y, z, w, h, d, 0, 0, rz, tex);
  ball = (
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    lit = false,
  ) => this.part("orb", c, x, y, z, w, h, d, 0, 0, 0, lit ? "lit" : "");
  rod = (
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rz = 0,
  ) => this.part("tube", c, x, y, z, w, h, w, 0, 0, rz);
  ring = (
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    flat = false,
    lit = true,
    thin = false,
  ) =>
    this.part(
      thin ? "wire" : "hoop",
      c,
      x,
      y,
      z,
      w,
      h,
      w,
      flat ? pi / 2 : 0,
      0,
      0,
      lit ? "lit" : "",
    );
  light = (
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
  ) => this.part("slab", c, x, y, z, w, h, d, 0, 0, rz, "lit");
  build() {
    for (const [key, items] of this.batch) {
      const [shape, tex] = key.split("/");
      const mesh = new T.InstancedMesh(
        geometries[shape as Shape],
        finish(tex),
        items.length,
      );
      if (items[0].skin) applyPrefabTextures(mesh, items[0].skin);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.receiveShadow = tex !== "lit";
      const b = { mesh, items };
      this.draws.push(b);
      this.add(mesh);
      for (const i of items) i.b = b;
    }
    this.batch.clear();
  }
  /** Without a chase camera, bake the entire course for the editor's free orbit. */
  update(
    t: number,
    focus: PositionLike,
    camera: T.Vector3 | undefined,
    low: boolean,
  ) {
    for (const { mesh } of this.draws) mesh.count = 0;
    const far = low ? 0.72 : 1;
    for (const s of this.sites) {
      const n = s.node,
        p = n.position,
        dx = p.x - focus.x,
        dz = p.z - focus.z;
      if (
        camera &&
        dx * dx + dz * dz > (s.distance * far) ** 2 &&
        (p.x - camera.x) ** 2 + (p.z - camera.z) ** 2 > (s.distance * far) ** 2
      )
        continue;
      const forwardX = camera ? focus.x - camera.x : 0,
        forwardZ = camera ? focus.z - camera.z : 0;
      // Omit sites fully behind the chase camera, retaining a margin for wide landmarks.
      if (
        camera &&
        forwardX * forwardX + forwardZ * forwardZ > 4 &&
        (p.x - camera.x) * forwardX + (p.z - camera.z) * forwardZ <
          -(s.distance > 300 ? 64 : 32) * Math.hypot(forwardX, forwardZ)
      )
        continue;
      const age = t - (s.collider?.brokenAt ?? Infinity);
      if (age >= 1.3) continue;
      s.animate?.(t, n);
      if (!n.visible) continue;
      n.updateMatrixWorld();
      let piece = 0;
      for (const { b, local, color, parent } of s.items) {
        if (!parent.visible) continue;
        world.multiplyMatrices(parent.matrixWorld, local);
        const m = world.elements;
        if (age >= 0) {
          const a = piece++ * 2.4,
            v = 5 + (piece % 8);
          world.multiply(dummy.matrix.makeRotationX(age * v));
          const scale = Math.max(0, 1 - age / 1.3);
          world.scale(dummy.scale.setScalar(scale));
          m[12] += Math.sin(a) * age * v;
          m[13] += age * (v + 3 - age * 12);
          m[14] += Math.cos(a) * age * v;
        }
        if (
          camera &&
          (m[12] - camera.x) ** 2 +
            (m[13] - camera.y) ** 2 +
            (m[14] - camera.z) ** 2 <
            4
        )
          continue;
        const obj = b!.mesh;
        obj.setMatrixAt(obj.count, world);
        obj.setColorAt(obj.count++, color);
      }
    }
    for (const { mesh } of this.draws) {
      mesh.visible = mesh.count !== 0;
      if (!mesh.visible) continue;
      mesh.instanceMatrix.clearUpdateRanges();
      mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16);
      mesh.instanceColor!.clearUpdateRanges();
      mesh.instanceColor!.addUpdateRange(0, mesh.count * 3);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
  }
  dispose() {
    for (const { mesh, items } of this.draws) {
      if (items[0].skin && !Array.isArray(mesh.material)) mesh.material.dispose();
      mesh.dispose();
    }
    this.clear();
  }
}
type PositionLike = { x: number; z: number };
