import * as T from "three";
import { brushModel, figure, limbs } from "./ink-models";
import {
  paintings,
  type Ink,
  type Brush,
  type Drawing,
  type Painting,
  type Slick,
} from "./ink";
const { sin, cos, PI, min, max } = Math;
const ease = (t: number) => T.MathUtils.smoothstep(t, 0, 1);
const silhouettes: Record<Painting, string> = {
  plane:
    "M6 76 L96 9 65 92 46 73 27 94 29 67Z M29 65 L82 24 37 68 30 88Z M45 69 L83 24 39 68 63 84Z",
  ghost:
    "M10 90 Q7 8 48 8 Q95 8 91 90 Q78 74 68 92 Q55 75 46 94 Q30 72 22 93Z M27 44 a7 11 0 1 0 14 0 a7 11 0 1 0 -14 0 M58 44 a7 11 0 1 0 14 0 a7 11 0 1 0 -14 0 M44 66 Q51 51 58 66 L56 77 Q49 83 44 77Z",
  tortoise:
    "M5 63 Q13 28 42 27 Q65 25 76 54 L80 42 Q99 34 98 53 Q93 64 75 66 L78 77 65 77 59 69 35 70 28 78 17 77 20 66Z M16 57 L62 55 69 58 16 61Z M87 47 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0 M30 39 L42 32 56 39 53 49 34 50Z",
  hare: "M19 78 Q-4 71 14 62 Q23 61 22 66 Q32 43 52 49 L57 37 Q18 14 31 7 Q40 4 62 27 Q52 0 67 4 Q75 7 73 32 Q91 38 88 53 Q86 64 71 61 L64 76 Q91 76 84 84 L25 84Z M72 44 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0 M34 75 Q31 50 50 58 Q39 59 40 73Z",
  bomb: "M40 26 L39 19 46 18 Q47 4 66 10 L68 2 71 10 81 6 75 14 84 18 73 17 68 26 68 15 Q53 8 51 18 L57 18 58 26 A34 34 0 1 1 40 26Z M23 52 Q22 36 39 34 Q28 43 29 54Z M39 53 a4 6 0 1 0 8 0 a4 6 0 1 0 -8 0 M57 53 a4 6 0 1 0 8 0 a4 6 0 1 0 -8 0",
  gift: "M9 30 L30 30 C0 0 43 4 50 24 C62 0 99 4 70 30 L91 30 91 47 85 47 85 91 15 91 15 47 9 47Z M46 32 L54 32 54 89 46 89Z M24 15 Q36 9 46 29 Q28 28 24 15Z M54 28 Q74 5 76 18 Q72 27 54 28Z M16 44 H43 V48 H16Z M57 44 H84 V48 H57Z",
};
function texture(kind: Painting | "splat") {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(5.12, 5.12);
  ctx.fillStyle = "#070510";
  if (kind === "splat") {
    for (let j = 0; j < 67; j++) {
      const a = j * 2.3999,
        r = 20 + 18 * sin(j * 19) ** 2;
      ctx.save();
      ctx.translate(50, 50);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(
        r,
        0,
        j % 4 === 0 ? 9 : 1.9 + 0.9 * sin(j),
        j % 4 === 0 ? 4 : 0.85 + 0.62 * cos(j * 3),
        0,
        0,
        2 * PI,
      );
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    for (let j = 0; j <= 180; j++) {
      const a = (j * PI) / 90,
        r = 29 + 3 * cos(8 * a) + 3 * sin(5 * a) + 4 * cos(15 * a) ** 7;
      ctx.lineTo(50 + r * cos(a), 50 + r * sin(a));
    }
    ctx.fill();
  } else ctx.fill(new Path2D(silhouettes[kind]), "evenodd");
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
const black = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.52,
  side: T.DoubleSide,
});
function model(kind: Painting) {
  const root = new T.Group();
  const shape = new T.Mesh(
    figure(kind),
    kind === "plane"
      ? new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
      : black,
  );
  root.add(shape);
  if (kind === "tortoise" || kind === "gift") {
    for (const k of [-1, 1]) root.add(new T.Mesh(limbs(kind, k), black));
  }
  root.children.forEach((n) => (n.castShadow = true));
  return root;
}
type ImagePair = {
  body: T.Group;
  drawing: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>;
};
export class InkView extends T.Group {
  private markers = new Map<Brush, T.Mesh>();
  private images = new Map<Drawing, ImagePair>();
  private spots = new Map<Slick, T.Mesh>();
  private templates = new Map<Painting, T.Group>();
  private stamps = new Map<Painting, T.MeshBasicMaterial>();
  private pens: T.Mesh[] = [];
  private spot?: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>;
  private screen?: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>;
  private drops = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshStandardMaterial({ color: 0x06050c, roughness: 0.19 }),
    480,
  );
  private stamp = new T.Object3D();
  constructor() {
    super();
    this.drops.frustumCulled = false;
    this.drops.count = 0;
    this.add(this.drops);
  }
  private prepare() {
    this.pens = [brushModel(), brushModel(true)];
    for (const kind of paintings) {
      this.templates.set(kind, model(kind));
      this.stamps.set(
        kind,
        new T.MeshBasicMaterial({
          map: texture(kind),
          alphaTest: 0.4,
          side: T.DoubleSide,
        }),
      );
    }
    const map = texture("splat");
    this.spot = new T.Mesh(
      new T.PlaneGeometry(14, 14),
      new T.MeshBasicMaterial({ map, alphaTest: 0.45, side: T.DoubleSide }),
    );
    this.screen = new T.Mesh(
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({
        map,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
        depthTest: false,
        fog: false,
        toneMapped: false,
      }),
    );
    this.screen.renderOrder = 10000;
  }
  update(ink: Ink | undefined, camera: T.PerspectiveCamera) {
    if (!this.screen && !ink) return;
    if (!this.screen) this.prepare();
    const overlay = this.screen!;
    overlay.visible = !!ink?.stained;
    if (overlay.visible) {
      if (overlay.parent !== camera) camera.add(overlay);
      const h = 2 * Math.tan((camera.fov * PI) / 360) * 0.35;
      overlay.position.set(0, 0, -0.35);
      overlay.scale.set(h * max(1.3, camera.aspect * 1.18), h * 1.33, 1);
    }
    this.visible = !!ink;
    for (const [k, g] of this.markers)
      if (!ink?.brushes.includes(k)) {
        this.remove(g);
        this.markers.delete(k);
      }
    for (const [k, g] of this.images)
      if (!ink?.drawings.includes(k)) {
        this.remove(g.body, g.drawing);
        g.drawing.geometry.dispose();
        if (k.kind === "ghost")
          ((g.body.children[0] as T.Mesh).material as T.Material).dispose();
        this.images.delete(k);
      }
    for (const [k, g] of this.spots)
      if (!ink?.slicks.includes(k)) {
        this.remove(g);
        this.spots.delete(k);
      }
    if (!ink) return;
    for (const b of ink.brushes) {
      let g = this.markers.get(b);
      if (!g) {
        g = this.pens[b.zone.side === 1 ? 0 : 1].clone();
        this.add(g);
        this.markers.set(b, g);
      }
      g.position.copy(b.tip);
      g.rotation.set(
        -0.32 + 0.14 * sin(ink.time * 3.5),
        b.yaw,
        -b.zone.side * (0.42 + 0.14 * sin(ink.time * 4)),
        "YXZ",
      );
      g.scale.setScalar(
        (1 - ease((b.departing - 0.28) / 1.4)) * ease(b.age / 0.45),
      );
    }
    for (const a of ink.drawings) this.draw(a);
    for (const spot of ink.slicks) {
      if (this.spots.has(spot)) continue;
      const g = this.spot!.clone();
      this.spots.set(spot, g);
      this.add(g);
      g.position.copy(spot.point);
      g.position.y += 0.09;
      g.rotation.set(spot.pitch - PI / 2, spot.yaw, 0, "YXZ");
    }
    let n = 0;
    const stamp = this.stamp;
    const drop = (x: number, y: number, z: number, r: number, stretch = 1) => {
      if (n >= this.drops.instanceMatrix.count) return;
      stamp.position.set(x, y, z);
      stamp.scale.set(r, r * stretch, r);
      stamp.updateMatrix();
      this.drops.setMatrixAt(n++, stamp.matrix);
    };
    for (const splash of ink.splashes) {
      const t = splash.age,
        k = splash.size;
      for (let i = 0; i < 60; i++) {
        const angle = i * 2.4,
          speed = (2 + 11 * sin(i * 11) ** 2) * k;
        const y = (7 + 11 * cos(i * 7) ** 2) * t * k - 21 * t * t;
        if (y < 0) continue;
        const { x, y: base, z } = splash.point;
        drop(
          x + cos(angle) * speed * t,
          base + y + 0.3,
          z + sin(angle) * speed * t,
          (0.1 + 0.26 * cos(i * 3) ** 2) * k * (1 - t / 0.86),
          1 + 1.4 * sin(i) ** 2,
        );
      }
    }
    for (const b of ink.brushes)
      if (!b.departing && b.tip.y > 2) {
        for (let i = 0; i < 5; i++) {
          const t = (b.age * 1.55 + i / 5) % 1;
          drop(
            b.tip.x,
            b.tip.y - t * t * 5,
            b.tip.z - 6 * t,
            0.24 * (1 - t),
            1.9,
          );
        }
      }
    this.drops.count = n;
    this.drops.instanceMatrix.needsUpdate = true;
  }
  private draw(a: Drawing) {
    let pair = this.images.get(a);
    if (!pair) {
      const body = this.templates.get(a.kind)!.clone();
      if (a.kind === "ghost") {
        const mat = black.clone();
        mat.transparent = true;
        (body.children[0] as T.Mesh).material = mat;
      }
      const drawing = new T.Mesh(
        new T.PlaneGeometry(9, 8).translate(0, 4, 0),
        this.stamps.get(a.kind)!,
      );
      this.add(body, drawing);
      pair = { body, drawing };
      this.images.set(a, pair);
    }
    const { body, drawing } = pair;
    const t = a.age;
    const { pitch, yaw } = a.frame;
    drawing.visible = t < 0.095;
    if (drawing.visible) {
      const rise = ease((a.progress - 0.94) / 0.33);
      drawing.position.copy(a.origin);
      const shift = 4 * (1 - rise);
      drawing.position.x += sin(yaw) * shift;
      drawing.position.z += cos(yaw) * shift;
      drawing.position.y += 0.105 - Math.tan(pitch) * shift;
      drawing.rotation.set(pitch - ((1 - rise) * PI) / 2, yaw, 0, "YXZ");
      const stroke = ease((a.progress - 0.26) / 0.67);
      const { position, uv } = drawing.geometry.attributes;
      for (const i of [1, 3]) {
        position.setX(i, stroke * 9 - 4.5);
        uv.setX(i, stroke);
      }
      position.needsUpdate = uv.needsUpdate = true;
      drawing.frustumCulled = false;
      drawing.scale.setScalar(1 - ease(t / 0.095));
    }
    body.visible = t >= 0;
    if (t < 0) return;
    body.position.copy(a.point);
    body.rotation.set(a.pitch, a.yaw, 0, "YXZ");
    const pop = ease(t / 0.13) + 0.22 * sin(PI * ease((t - 0.05) / 0.28));
    body.scale.setScalar(pop);
    if (a.kind === "gift" || a.kind === "tortoise") {
      const grow = a.kind === "gift" ? ease(a.action / 0.31) : 1;
      const beat = sin(t * (a.kind === "gift" ? 24 : 8));
      body.position.y +=
        a.kind === "gift" ? grow * (1.49 + 0.25 * beat) : 0.1 * beat;
      for (let i = 1; i <= 2; i++) {
        const limb = body.children[i];
        limb.scale.setScalar(grow);
        const swing = (i === 1 ? 1 : -1) * beat;
        if (a.kind === "gift") limb.position.y = Math.max(0, swing) * 0.28;
        else limb.position.z = swing * 0.4;
      }
      if (a.kind === "gift" && a.action > 0) body.rotation.y += PI;
    } else if (a.kind === "ghost") {
      const mat = (body.children[0] as T.Mesh).material as T.Material;
      mat.opacity = 1 - ease(a.action / 0.42);
      body.position.y += 0.34 * sin(t * 5);
      body.rotation.y += PI;
      body.rotation.z = 0.18 * cos(t * 4);
    } else if (a.kind === "hare") body.rotation.x += 0.28 * cos(t * PI * 6);
    else if (a.kind === "plane") body.rotation.z = 0.19 * sin(5 * t);
  }
}
