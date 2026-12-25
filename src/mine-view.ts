import * as T from "three";
import type { Simulation } from "./simulation";
import { isMine, type CustomPrefab } from "./custom-level";
import { MineLighting } from "./prefab-lights";
import { mineModel } from "./mine-models";
import { moleRise, type Burst } from "./mine-hazards";
import { buildGoldStar } from "./course-view";
import { PortalEffects } from "./portal-effects";
import { sunstone } from "./level-scripts/sunstone";

const dark = new T.MeshStandardMaterial({ color: 0x120f18, roughness: 1 });
const orb = (color: number) =>
  new T.MeshBasicMaterial({
    color,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
/** Alpha-composite the hot cores so overlapping plumes retain the fuel color. */
function plume(nitro: boolean) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { nitro: { value: nitro } },
    vertexShader: `
     varying vec3 local;
     varying float facing;
     void main(){
       local=position;
       vec4 eye=modelViewMatrix*instanceMatrix*vec4(position,1.);
       facing=dot(normalize(normalMatrix*mat3(instanceMatrix)*normal),normalize(-eye.xyz));
       gl_Position=projectionMatrix*eye;
     }`,
    fragmentShader: `
     uniform bool nitro;
     varying vec3 local;
     varying float facing;
     void main(){
       float ripples=sin(local.x*7. + sin(local.z*6.))*sin(local.y*8.+local.x*5.);
       float fine=cos(local.y*18. + local.z*13.)*sin(local.x*21. + local.y*9.);
       float heat=clamp(facing+.17*ripples+.07*fine,0.,1.);
       vec3 edge=nitro?vec3(.01,.44,.08):vec3(.84,.036,.004);
       vec3 fuel=nitro?vec3(.15,1.,.12):vec3(1.,.38,.014);
       vec3 core=nitro?vec3(.85,1.,.31):vec3(1.,.92,.48);
       vec3 color=mix(edge,fuel,smoothstep(.16,.7,heat));
       color=mix(color,core,smoothstep(.72,1.,heat));
       gl_FragColor=vec4(color,.88*smoothstep(.1,.8,heat));
     }`,
  });
}
// Allocate on level entry and reuse across impacts. The flash is a light
// source for the existing lighting budget, never a new light in the scene.
class Explosion extends T.Group {
  readonly light: T.PointLight;
  private readonly particle = new T.Object3D();
  private readonly cores: T.InstancedMesh;
  private readonly streaks: T.InstancedMesh;
  constructor(readonly nitro: boolean, sphere: T.BufferGeometry, pebble: T.BufferGeometry,
              fuel: T.Material, sparks: T.Material) {
    super();
    this.light = new T.PointLight(nitro ? 0x44ff33 : 0xff7221, 0, 28);
    this.cores = new T.InstancedMesh(sphere, fuel, 44);
    this.streaks = new T.InstancedMesh(pebble, sparks, 44);
    for (const mesh of [this.cores, this.streaks]) {
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.add(mesh);
    }
    this.name = nitro ? "nitro-explosion" : "tnt-explosion";
    this.visible = false;
  }

  prime() {
    // A zero-area triangle batch exercises both GPU pipelines and buffers.
    if (this.visible) return;
    this.visible = true;
    for (const mesh of [this.cores, this.streaks]) {
      mesh.count = 1;
      mesh.setMatrixAt(0, new T.Matrix4().makeScale(0, 0, 0));
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  show(b: Burst, age: number, simple: boolean) {
    this.visible = true;
    this.position.set(b.x, b.y + 1, b.z);
    this.light.position.copy(this.position);
    this.light.intensity = 1800 * Math.max(0, 1 - age * 2);
    const fade = Math.max(0, 1 - age / 0.9);
    const n = simple ? 18 : 44;
    const m = this.particle;
    for (let i = 0; i < n * 2; i++) {
      const spark = i % 2;
      const r = (this.nitro ? 22 : 13) * age * (0.23 + (i % 11) / 12) * (spark ? 1.68 : 1);
      m.position.set(Math.cos(i * 2.4) * r, age * (5 + i % 14 - 13 * age), Math.sin(i * 2.4) * r);
      if (spark) {
        m.lookAt(0, 0, 0);
        m.scale.set(0.085, 0.077, 0.88).multiplyScalar(fade);
      } else {
        m.rotation.set(age * i, 0.7 * i, 5 * age);
        m.scale.setScalar((this.nitro ? 3.7 : 2.12) * (0.53 + (i % 7) * 0.11) * fade);
      }
      m.updateMatrix();
      (spark ? this.streaks : this.cores).setMatrixAt(i >> 1, m.matrix);
    }
    this.cores.count = this.streaks.count = n;
    this.cores.instanceMatrix.needsUpdate = this.streaks.instanceMatrix.needsUpdate = true;
  }
}
const u = new T.Vector3(0, 1, 0);

const models = new Map<string, T.Group>();
function clone(kind: string, lightColor?: number, simpleTorch = false) {
  const key = simpleTorch
    ? "torch-low"
    : kind === "ore-cluster" && lightColor !== undefined
      ? kind + "-" + lightColor
      : kind;
  let template = models.get(key);
  if (!template) {
    template = mineModel(kind, lightColor, simpleTorch);
    models.set(key, template);
  }
  return template.clone();
}
type Entry = { p: CustomPrefab; model: T.Group };
function place(model: T.Group, p: CustomPrefab) {
  model.name = p.id;
  model.position.set(p.x, p.y ?? 0, p.z);
  model.scale.setScalar((p.scale ?? 1) * (p.resizeScale ?? 1));
  model.rotation.set(p.angle ?? 0, p.yaw ?? 0, p.roll ?? 0, "YXZ");
}
type Torch = Entry & { flame: T.Object3D };
export class MineView extends T.Group {
  private source?: Simulation["mines"];
  lighting?: MineLighting;
  private entries: Entry[] = [];
  private sconces: CustomPrefab[] = [];
  private torches: Torch[] = [];
  private simpleTorches = false;
  private swarm = new Map<object, T.Group>();
  private blasts = new Map<Burst, T.Group>();
  private star?: T.Group;
  private fill = new T.PointLight(0x91bbff, 0, 29);
  private glow = new T.PointLight(0xffdb73, 0, 37);
  private beam = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 24), orb(0xffec8c));
  private flash = new T.Mesh(new T.SphereGeometry(1, 32, 24), orb(0xffbe4e));
  private chunks = new T.InstancedMesh(
    new T.DodecahedronGeometry(1, 1),
    dark,
    94,
  );
  private portalFx = new PortalEffects();
  private fade = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { amount: { value: 0 }, tint: { value: new T.Color() } },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader:
        "uniform float amount;uniform vec3 tint;void main(){gl_FragColor=vec4(tint,amount);}",
    }),
  );
  private pebble = new T.DodecahedronGeometry(1, 1);
  private dust = new T.MeshStandardMaterial({ color: 0x925537 });
  private sphere = new T.SphereGeometry(1, 22, 14);
  private plumes = [plume(false), plume(true)];
  private sparks = [orb(0xffbd25), orb(0xbfff44)];
  private splinter = new T.BoxGeometry(0.32, 0.13, 1.45);
  private timber = new T.MeshStandardMaterial({ color: 0xc67539 });
  private gravel = new T.MeshStandardMaterial({
    color: 0x625868,
    roughness: 0.91,
  });
  private readonly explosions: Explosion[] = [];
  private readonly flashLight = new T.PointLight(0xffffff, 0, 28);
  private primeBlasts = false;
  private explosion(nitro: boolean) {
    let fx = this.explosions.find(o => o.nitro === nitro && !o.visible);
    if (!fx) {
      fx = new Explosion(nitro, this.sphere, this.pebble, this.plumes[+nitro], this.sparks[+nitro]);
      this.explosions.push(fx);
    }
    if (!fx.parent) this.add(fx);
    return fx;
  }

  private trainPending = false;
  private portalPending = false;

  /** Submit shaders once with the actual scene lights, before any cutscene draws. */
  prepareCutscenes(
    portalsEnabled: boolean,
    compile: (object: T.Object3D) => void,
    prepareNight: (train: T.Group, fade: T.Mesh) => void,
  ) {
    if (this.primeBlasts) {
      for (const fx of this.explosions) if (fx.parent) fx.prime();
      this.primeBlasts = false;
    }
    if (this.portalPending && portalsEnabled) {
      // Draw a transparent frame once so the driver also uploads the dynamic
      // buffers and creates its points pipeline. Reset stale particles on retry.
      if (!this.portalFx.visible) {
        const sizes = this.portalFx.geometry.getAttribute("size");
        sizes.array.fill(0);
        sizes.needsUpdate = true;
        this.portalFx.visible = true;
        this.fade.visible = true;
      }
      for (const kind of ["magic-portal", "magic-portal-exit"]) {
        const ring = this.entries.find(({ p }) => p.kind === kind);
        if (ring) compile(ring.model);
      }
      this.portalPending = false;
    }
    if (this.trainPending) {
      const lift = this.entries.find(({ p }) => p.kind === "mine-train");
      if (lift) prepareNight(lift.model, this.fade);
      this.trainPending = false;
    }
  }

  private init(s: Simulation) {
    this.clear();
    this.entries = [];
    this.sconces = [];
    this.torches = [];
    this.blasts.clear();
    this.swarm.clear();
    this.source = s.mines;
    const level = s.courseTrack?.custom;
    this.trainPending = !!level?.solids.some((p) => p.script === "mine-train.ts");
    this.portalPending = !!s.portals.entries.length && !!s.portals.exits.length;
    this.lighting = level?.prefabs.some(
      (p) => p.kind === "mine-torch" && !p.invisible && p.lightLumens !== 0,
    )
      ? new MineLighting(level)
      : undefined;
    for (const p of s.courseTrack?.custom?.prefabs ?? []) {
      if (!isMine(p.kind) || p.invisible) continue;
      if (p.kind === "mine-torch") {
        this.sconces.push(p);
        continue;
      }
      const model = clone(p.kind, p.lightColor);
      place(model, p);
      this.entries.push({ p, model });
      this.add(model);
    }
    this.visible =
      this.entries.length > 0 ||
      this.sconces.length > 0 ||
      !!s.courseTrack?.custom?.solids.some((s) => s.script);
    if (!this.visible) return;
    for (const fx of this.explosions) fx.visible = false;
    const nitro = level?.prefabs.some(p => p.kind === "nitro-barrel");
    const tnt = level?.prefabs.some(p => p.kind === "tnt-pile");
    this.primeBlasts = !!(nitro || tnt);
    if (nitro) this.explosion(true);
    if (tnt) this.explosion(false);
    // Courses without torches also need a stable light count.
    if (this.primeBlasts && !this.lighting) this.add(this.flashLight);
    this.star ??= buildGoldStar(1);
    this.fade.frustumCulled = false;
    this.fade.renderOrder = 9999;
    this.chunks.frustumCulled = false;
    this.add(
      this.star,
      this.fill,
      ...(this.lighting ? [] : [this.glow]),
      this.beam,
      this.chunks,
      this.flash,
      this.fade,
      this.portalFx,
    );
  }
  private crawl(model: T.Group, t: number) {
    for (let i = 0; i < model.children.length; i++) {
      const segment = model.children[i];
      segment.position.x = Math.sin(i * 0.62 - t * 6) * i * 0.082;
      segment.rotation.z = 0.085 * Math.sin(t * 14 - i * 0.83);
      segment.rotation.y = 0.14 * Math.cos(i * 0.61 - t * 6);
    }
  }
  // Invisible descendants still pay for world-matrix traversal in Three.
  // Bind only fixtures within the draw distance, including after a teleport.
  private updateTorches(
    pos: { x: number; z: number },
    t: number,
    simple: boolean,
    range: number,
  ) {
    if (simple !== this.simpleTorches) {
      for (const slot of this.torches) this.remove(slot.model);
      this.torches = [];
      this.simpleTorches = simple;
    }
    let used = 0;
    for (const p of this.sconces) {
      if ((p.x - pos.x) ** 2 + (p.z - pos.z) ** 2 > range * range) continue;
      let slot = this.torches[used++];
      if (!slot) {
        const model = clone("mine-torch", undefined, simple);
        place(model, p);
        slot = { model, p, flame: model.getObjectByName("flame")! };
        this.torches.push(slot);
        this.add(model);
      } else if (slot.p !== p) {
        place(slot.model, p);
        slot.p = p;
      }
      slot.model.visible = true;
      slot.model.name = p.id;
      slot.flame.scale.y =
        1 + 0.17 * Math.sin(t * 13 + p.x) + 0.11 * Math.cos(t * 21 + p.z);
      slot.flame.rotation.z = 0.12 * Math.sin(t * 10 + p.z);
    }
    for (let i = used; i < this.torches.length; i++) {
      this.torches[i].model.visible = false;
      this.torches[i].model.name = "";
    }
  }
  update(s: Simulation, simple = false, fogFar = 245) {
    if (this.source !== s.mines) this.init(s);
    if (!this.visible) return;
    const pos = s.body.translation(),
      train = s.scripts.train,
      nm = s.scripts.nightmare;
    const trip = s.portals.trip;
    const t = s.time;
    this.portalFx.visible = !!trip;
    if (trip) this.portalFx.update(
      trip,
      new T.Vector3().copy(pos),
      nm?.head ?? s.journey.chase?.portalHead ?? s.journey.hornets?.head,
    );
    this.updateTorches(pos, t, simple, Math.min(225, fogFar + 30));
    if (this.lighting) this.lighting.flashes.length = 0;
    this.fill.position.set(pos.x, pos.y + 5, pos.z);
    this.fill.intensity = s.weather.night ? 105 : 0;
    if (nm?.frozen) {
      this.fill.position.copy(nm.head).addScaledVector(u, 10);
      this.fill.intensity = 420;
    }
    for (const { p, model } of this.entries) {
      model.visible =
        Math.abs(p.x - pos.x) < 225 &&
        Math.abs(p.z - pos.z) < 225 &&
        !s.mines.broken.has(p.id);
      if (p.kind === "magic-portal" || p.kind === "magic-portal-exit") {
        model.visible &&= s.magicPortals || !!trip;
        if (model.visible)
          model.getObjectByName("portal-orbit")!.rotation.z =
            (t + (trip?.age ?? 0)) * (p.kind === "magic-portal" ? 1.35 : -1.35);
      }
      if (p.kind === "nightmare-centipede" && nm) {
        model.visible = !nm.done && nm.cinematic < 3.24;
        const size = trip?.creatureScale ?? 1;
        model.visible &&= size > 0;
        model.position.copy(trip ? trip.creaturePosition(nm.head) : nm.head);
        model.scale.setScalar((p.scale ?? 1) * (p.resizeScale ?? 1) * size);
        model.scale.z *= size;
        model.rotation.y = nm.yaw;
        this.crawl(model, t + (trip?.age ?? 0));
      }
      if (
        p.kind === "mine-arch" &&
        nm &&
        !nm.done &&
        Math.hypot(model.position.x - nm.head.x, model.position.z - nm.head.z) <
          16
      )
        model.visible = false;
      if (!model.visible) continue;
      if (p.kind === "mine-train" && train) {
        model.position.copy(train.position);
        model.rotation.x = train.pitch;
      }
      if (p.kind === "mole-hole") {
        const mole = model.getObjectByName("mole")!,
          rise = moleRise(t, p);
        mole.visible = rise > 0;
        mole.position.y = (rise - 1) * 3.1;
      }
    }
    for (const [key, model] of this.swarm)
      if (!s.mines.bugs.some((b) => b === key)) {
        this.remove(model);
        this.swarm.delete(key);
      }
    for (const b of s.mines.bugs) {
      if (b.source.invisible) continue;
      let model = this.swarm.get(b);
      if (!model) {
        model = clone("millipede");
        this.swarm.set(b, model);
        this.add(model);
      }
      model.position.copy(b.position);
      model.rotation.set(
        b.dig < 0 ? 0 : Math.min(1.2, b.dig * 4),
        b.yaw,
        0,
        "YXZ",
      );
      model.scale.setScalar(
        Math.min(1, b.age * 4) * Math.max(0, 1 - Math.max(0, b.dig) * 1.8),
      );
      this.crawl(model, t);
    }
    for (const [b, g] of this.blasts)
      if (!s.mines.bursts.includes(b)) {
        this.remove(g);
        this.blasts.delete(b);
      }
    for (const fx of this.explosions) fx.visible = false;
    this.flashLight.intensity = 0;
    for (const b of s.mines.bursts) {
      if (b.kind === "nitro-barrel" || b.kind === "tnt-pile") {
        if (t - b.at >= 0.9) continue;
        const fx = this.explosion(b.kind === "nitro-barrel");
        fx.show(b, t - b.at, simple);
        if (fx.light.intensity > 0) {
          if (this.lighting) this.lighting.flashes.push(fx.light);
          else if (fx.light.intensity > this.flashLight.intensity) {
            this.flashLight.position.copy(fx.light.position);
            this.flashLight.color.copy(fx.light.color);
            this.flashLight.intensity = fx.light.intensity;
          }
        }
        continue;
      }
      let g = this.blasts.get(b);
      const breach = b.kind === "millipede-wall";
      if (!g) {
        g = new T.Group();
        this.add(g);
        this.blasts.set(b, g);
        g.position.set(b.x, b.y + 1, b.z);
        if (breach) {
          g.rotation.y = b.yaw;
          g.position.y = b.y + 5;
        }
        for (let i = 0; i < (breach ? 6 : 51); i++) {
          if (b.kind === "warning-sign")
            g.add(new T.Mesh(this.splinter, this.timber));
          else
            g.add(
              new T.Mesh(
                this.pebble,
                b.kind === "mole-hole" ? this.dust : this.gravel,
              ),
            );
        }
      }
      const a = t - b.at;
      g.children.forEach((m, i) => {
        if (breach) {
          // Six chunks fan out from different points across the cracked face.
          const side = (i % 3) - 1;
          const row = Math.floor(i / 3);
          const vy = 3 + row * 3 + Math.sin(i * 4) * 2;
          m.position.set(
            side * (3.1 + a * 6) + row - 0.5,
            2.7 * row - 0.9 + a * (vy - 10 * a),
            1.5 + (10 + ((i * 7) % 5)) * a,
          );
          m.rotation.set(i + a * (5 + i), 0.7 * i - 3 * a, 6 * a);
          m.scale
            .set(1.07, 0.75 + 0.09 * (i % 3), 0.86)
            .multiplyScalar(Math.min(1, Math.max(0, (1.35 - a) * 4)));
          return;
        }
        const r = 9 * a * (0.23 + (i % 11) / 12);
        const azimuth = i * 2.4;
        m.position.set(Math.cos(azimuth) * r, a * (4 + (i % 15)) - 13 * a * a, Math.sin(azimuth) * r);
        m.rotation.set(a * i, 0.7 * i, 5 * a);
        m.scale
          .set(1, 0.48 + (i % 4) * 0.18, 0.61 + (i % 5) * 0.16)
          .multiplyScalar(
            (b.kind === "warning-sign" ? 0.82 : 0.38) *
              (0.19 + (i % 7) * 0.16) * Math.max(0, 1 - a / 1.21),
          );
      });
    }
    this.fade.visible =
      !!trip || (!!train && train.fade > 0 && s.trackRun?.status === "running");
    this.fade.material.uniforms.amount.value = trip?.flash ?? train?.fade ?? 0;
    this.fade.material.uniforms.tint.value.setHex(trip ? 0xd6fffe : 0);
    this.star!.visible =
      this.beam.visible =
      this.flash.visible =
      this.chunks.visible =
      this.glow.visible =
        false;
    if (nm?.frozen)
      sunstone(nm, {
        star: this.star!,
        glow: this.glow,
        beam: this.beam,
        flash: this.flash,
        chunks: this.chunks,
      });
    if (this.glow.visible) this.lighting?.flashes.unshift(this.glow);
  }
}
