import { spiceDust } from "./journeys/souk";
import { InkView } from "./journeys/ink-view";
import {GiftView} from "./gift-view";
import { PrizeTrapView } from "./prize-trap-view";
import { GiftTwinkles } from "./gift-twinkles";
import { BrimstoneTrail } from "./brimstone";
import { TourView } from "./tours/view";
import { MineView } from "./mine-view";
import { setObjectHelpVisibility, objectHelpStats } from "./object-help";
import { activeCustomization, applyCustomization } from "./customizations";
import { ComicView } from "./comic-view";
import { ResizedPrefabView } from "./resized-prefab-view";
import { basePrefabSimulation } from "./prefab-space";
import { DungeonView } from "./dungeon-view";
import { FairgroundView } from "./fairground-view";
import { potionScale } from "./comic-hazards";
import { CourseView } from "./course-view";
import { LavaPartEffects } from "./lava-effects";
import { PropView } from "./prop-view";
import { LooseBlocksView } from "./loose-blocks-view";
import { BurningCoalsView } from "./burning-coals-view";
import { FragileIceView } from "./fragile-ice-view";
import * as T from "three";
import { applyPrefabTextures } from "./prefab-textures";
import { JourneyView } from "./journeys/view";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { deformGeometry } from "./damage";
import { ROUTES, routeSolids } from "./routes";
import { Simulation } from "./simulation";
import { getVehicle, lightBarState } from "./vehicles";
import { HAZARDS, hammerAngle, hammerRotation } from "./hazards";
import { truckStats } from "./truck";
import { pbr, flameMaterial, lavaMaterial, lavaMaterialLow, setLowMaps, applyLavaTier } from "./materials";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { buildSkyEnvScene } from "./sky-env";
import { arenaSolids } from "./arena";
import { ChaseCamera } from "./camera";
import { portalCamera } from "./portal-effects";
import { CameraCollision } from "./camera-collision";
import { XRHud } from "./xr-hud";
import type { CourseSolid } from "./course";
import type { Checkpoint } from "./tracks";
import { DT } from "./clock";
import { QUALITY, XR_QUALITY, loadSettings, type QualitySpec, type VideoQuality } from "./settings";
import { TruckFireView } from "./truck-fire";
import { buildWings, poseWings } from "./wings-view";
import { SkidView } from "./skids";
import { LoopView } from "./loop-view";
import { BackgroundView } from "./background-view";
import { getBackgroundTemplate, resolveMood } from "./backgrounds";
import { bodyBounds, buildHeadlightRig, MYSTIC_HEADLIGHT_DIM, setHeadlightDim, setHeadlightRig } from "./headlights";
import { isPermanentNight } from "./weather";
import { PrefabLights } from "./prefab-lights";
import { configureShadowSurfaces } from "./shadow-surfaces";
import { buildWheelSpray, updateWheelSpray } from "./wheel-spray";
/** Beyond this camera distance a gold star is unrecognizable: spawn-hidden by definition. */
export const STAR_RECOGNITION_RANGE = 150;
/** Spawn-visibility verdict for one gold star; see GameView.starVisibility. */
export type StarVisibility = {
  hidden: boolean;
  inFrustum: boolean;
  occluded: boolean;
  distance: number;
  reason: "outside-frustum" | "occluded" | "beyond-range" | "visible";
};
export class GameView {
  readonly scene = new T.Scene();
  readonly camera = new T.PerspectiveCamera(55, 1, 0.1, 650);
  readonly renderer: T.WebGLRenderer;
  readonly chase = new ChaseCamera(this.camera);
  private readonly cameraCollision = new CameraCollision();
  /**
   * XR camera rig. The headset owns the camera's local pose while presenting,
   * so the chase follow runs against the rig instead (same math, same feel).
   * The rig sits at identity outside XR, leaving the desktop path untouched.
   */
  readonly xrRig = new T.Group();
  readonly xrChase = new ChaseCamera(this.xrRig);
  readonly xrHud = new XRHud();
  private props = new PropView();
  private looseBlocks = new LooseBlocksView();
  private burningCoals = new BurningCoalsView();
  private fragileIce = new FragileIceView();
  private comic = new ComicView();
  private embers=new BrimstoneTrail();
  private giftView = new GiftView();
  private prizeTraps = new PrizeTrapView();
  private giftTwinkles = new GiftTwinkles();
  private shoulderUntil=-1;
  private shoulderYaw=0;
  private journeyView = new JourneyView();
  private readonly induction = new T.Mesh(
    new T.TorusGeometry(2.6, .063, 6, 48),
    new T.MeshBasicMaterial({color:0x51fff7, transparent:true,depthWrite:false})
  );
  private dust = spiceDust();
  private inkView = new InkView();
  private tourView = new TourView();
  private mineView = new MineView();
  private dungeon = new DungeonView();
  private prefabLights = new PrefabLights();
  private fairground = new FairgroundView();
  private comicInspection?: string;
  private lavaPitInspection?: { id: string; angle: number };
  private dinoInspection?: string;
  private nitro = new T.Group();
  private spray = buildWheelSpray();
  private roomEnv: T.Texture | null = null;
  private skyEnv?: { key: string; target: T.WebGLRenderTarget };
  private pmrem: T.PMREMGenerator | null = null;
  private officialCourse = new CourseView();
  private resizedPrefabs = new ResizedPrefabView();
  private background = new BackgroundView();
  private fire = new TruckFireView();
  private truckWings?: T.Group;
  /** Mouse flight deltas (px); main consumes and clears these every frame. */
  readonly flightMouse = { x: 0, y: 0 };
  private lavaEffects = new LavaPartEffects();
  private lavaInspection = false;
  private basinInspection?: number;
  private overview = false;
  private overviewFocus: "all" | "start" | "end" = "all";
  private skids = new SkidView();
  private lava: T.MeshStandardMaterial[] = [];
  private contactShadow: T.Mesh;
  private lastCameraTime = 0;
  readonly meshes = new Map<string, T.Group>();
  private dentCounts = new Map<string, number>();
  private lightbar: [T.Mesh?, T.Mesh?] = [];
  private headlightRig: T.Group | null = null;
  private truck = new T.Group();
  /** Paint counts from the last truck build (test introspection). */
  appliedPaint = { fills: 0, dabs: 0 };
  private labFloor = new T.Group();
  private texturedJourney?: object;
  private snapCamera = true;
  private lastPortalUse = -Infinity;
  private hazards = new T.Group();
  private arena = new T.Group();
  private course = new T.Group();
  private loop = new LoopView();
  private sun!: T.DirectionalLight;
  private hemi!: T.HemisphereLight;
  private videoTier: VideoQuality = "high";
  private fogScale = 1;
  private simpleMaterials = false;
  constructor(
    host: HTMLElement,
    readonly simulation: Simulation,
  ) {
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = shadowCanvas.height = 128;
    const shadowCtx = shadowCanvas.getContext("2d")!;
    const gradient = shadowCtx.createRadialGradient(64, 64, 12, 64, 64, 64);
    gradient.addColorStop(0, "rgba(0,0,0,0.85)");
    gradient.addColorStop(0.55, "rgba(0,0,0,0.55)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    shadowCtx.fillStyle = gradient;
    shadowCtx.fillRect(0, 0, 128, 128);
    this.contactShadow = new T.Mesh(
      new T.PlaneGeometry(6, 9),
      new T.MeshBasicMaterial({
        map: new T.CanvasTexture(shadowCanvas),
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.scene.add(
      this.comic,
      this.resizedPrefabs,
      this.dungeon,
      this.embers,
      this.mineView,
      this.journeyView,
      this.inkView,
      this.tourView,
      this.giftView,
      this.giftTwinkles,
      this.prizeTraps,
      this.prefabLights,
      this.fairground,
      this.nitro,
      this.spray,
      this.contactShadow,
      this.skids,
      this.fire.smoke,
      this.props,
      this.looseBlocks,
      this.burningCoals,
      this.fragileIce,
      this.lavaEffects,
      this.background,
    );
    const blue = flameMaterial();
    blue.fragmentShader = blue.fragmentShader
      .replace("vec3(1.0,.12,.015)", "vec3(.01,.14,1.0)")
      .replace("vec3(1.0,.85,.25)", "vec3(.2,.85,1.0)");
    for (const x of [-1.2, 1.2]) {
      const jet = new T.Mesh(new T.PlaneGeometry(0.9, 4), blue);
      jet.rotation.x = -Math.PI / 2;
      jet.position.set(x, 0.7, -4.4);
      this.nitro.add(jet);
    }
    this.renderer = new T.WebGLRenderer({ antialias: QUALITY[loadSettings().video].antialias });
    this.renderer.xr.enabled = true;
    this.scene.add(this.xrRig);
    this.xrRig.add(this.camera);
    this.camera.add(this.xrHud.group, this.dust);
    this.induction.visible=false;
    this.scene.add(this.induction);
    host.append(this.renderer.domElement);
    let dragging = false,
      lastX = 0,
      lastY = 0;
    const canvas = this.renderer.domElement;
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    canvas.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      // While flying, drags steer the car instead of orbiting the camera.
      if (this.simulation.flying) {
        this.flightMouse.x += dx;
        this.flightMouse.y += dy;
      } else this.chase.drag(dx, dy);
      lastX = e.clientX;
      lastY = e.clientY;
    });
    const release = () => {
      dragging = false;
    };
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", release);
    canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const units =
          e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1;
        this.chase.zoom(e.deltaY * units);
      },
      { passive: false },
    );
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.applyQuality("high");
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    this.pmrem = new T.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.roomEnv = this.pmrem.fromScene(room, 0.04, 0.1, 100, {
      size: 128,
    }).texture;
    this.scene.environment = this.roomEnv;
    this.scene.environmentIntensity = 0.7;
    room.dispose();
    this.scene.background = new T.Color(0xc5d0cf);
    this.scene.fog = new T.Fog(0xc5d0cf, 140, 430);
    this.hemi = new T.HemisphereLight(0xe5f0ff, 0x514733, 2);
    this.scene.add(this.hemi);
    const sun = new T.DirectionalLight(0xffe3af, 3.5);
    this.sun = sun;
    sun.position.set(-45, 80, -25);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {
      left: -110,
      right: 110,
      top: 110,
      bottom: -110,
      far: 250,
    });
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);
    const grass = pbr("grass_ground", 1, { color: 0xc7dfb2, roughness: 1 });
    grass.userData.tile = 3;
    for (const s of arenaSolids().filter((s) => s.kind === "grass")) {
      const m = this.box(s.w, s.h, s.d, grass, this.arena);
      m.position.set(s.x, s.y, s.z);
    }
    const stone = pbr("rock_06", 1, { color: 0x77736b, roughness: 0.95 });
    stone.userData.tile = 2;
    const supportMetal = pbr("green_metal_rust", 1, {
      color: 0x797d76,
      metalness: 0.7,
      roughness: 0.65,
    });
    supportMetal.userData.tile = 2;
    for (const solid of arenaSolids().filter(
      (s) => s.kind === "basin" || s.kind === "support",
    )) {
      const mesh = this.box(
        solid.w,
        solid.h,
        solid.d,
        solid.kind === "basin" ? stone : supportMetal,
        this.arena,
      );
      mesh.position.set(solid.x, solid.y, solid.z);
    }
    const road = pbr("asphalt_02", 1, { color: 0xc3c4c5, roughness: 0.95 });
    road.userData.tile = 3;
    const courseStart = this.scene.children.length;
    for (const s of routeSolids()) {
      const m = this.box(s.w, s.h, s.d, road);
      m.position.set(s.x, s.y, s.z);
      m.rotation.x = s.angle ?? 0;
      m.receiveShadow = true;
    }
    for (const r of ROUTES) {
      for (const side of [-1, 1]) {
        const edge = this.box(
          0.17,
          0.07,
          105,
          new T.MeshStandardMaterial({ color: r.color }),
        );
        edge.position.set(r.x + side * 6.6, 0.045, -55);
        for (let z = -105; z < -2; z += 6) {
          const dash = this.box(
            0.12,
            0.08,
            2.6,
            new T.MeshStandardMaterial({ color: 0xdbd9ca }),
          );
          dash.position.set(r.x + side * 2.8, 0.05, z);
        }
      }
      for (let row = 0; row < 3; row++)
        for (let col = 0; col < 14; col++) {
          const m = this.box(
            1,
            0.025,
            1,
            new T.MeshStandardMaterial({
              color: (row + col) % 2 ? 0x22272a : 0xf5f1d8,
            }),
          );
          m.position.set(r.x - 6.5 + col, 0.025, r.finish + row);
        }
      const gate = new T.Group();
      this.scene.add(gate);
      gate.position.set(r.x, 0, r.finish + 3);
      const mat = new T.MeshStandardMaterial({
        color: r.color,
        metalness: 0.4,
        roughness: 0.5,
      });
      for (const x of [-7, 7]) {
        const p = this.box(0.3, 8, 0.3, mat, gate);
        p.position.set(x, 4, 0);
      }
      const cross = this.box(14.4, 0.8, 0.3, mat, gate);
      cross.position.y = 8;
      const sign = this.label(
        r.name.toUpperCase(),
        "#182025",
        `#${r.color.toString(16)}`,
        1024,
        160,
      );
      sign.scale.set(10, 1.55, 1);
      sign.position.set(r.x, 7.9, r.finish + 2.8);
      sign.name = `finish-sign-${r.id}-front`;
      sign.rotation.y = Math.PI;
      (sign.material as T.MeshBasicMaterial).side = T.FrontSide;
      this.scene.add(sign);
      const reverseSign = sign.clone();
      reverseSign.name = `finish-sign-${r.id}-back`;
      reverseSign.rotation.y = 0;
      reverseSign.position.z = r.finish + 3.2;
      this.scene.add(reverseSign);
      const lava = lavaMaterial();
      this.lava.push(lava);
      const s = arenaSolids().find((s) => s.id === `lava-${r.id}`)!;
      const pit = this.box(s.w, s.h, s.d, lava);
      pit.userData.lavaHigh = lava;
      pit.userData.lavaLow = lavaMaterialLow(lava);
      pit.position.set(s.x, s.y, s.z);
    }
    for (const item of this.scene.children.slice(courseStart))
      this.course.add(item);
    this.scene.add(this.course);
    this.course.add(this.loop);
    // Arena seating and light towers give the jumps an arena scale.
    const concrete = new T.MeshStandardMaterial({
        color: 0x767c76,
        roughness: 0.9,
      }),
      seat = new T.MeshStandardMaterial({ color: 0x50626b, roughness: 0.8 });
    for (const s of arenaSolids().filter((s) => s.kind === "grandstand")) {
      const m = this.box(
        s.w,
        s.h,
        s.d,
        s.row! % 2 ? seat : concrete,
        this.arena,
      );
      m.position.set(s.x, s.y, s.z);
      m.name="practice-stand";
    }
    for (const x of [-57, 57])
      for (const z of [-90, 0, 95]) {
        const pole = this.box(0.3, 25, 0.3, concrete, this.arena);
        pole.position.set(x, 11, z);
        const lamps = this.box(
          5,
          1,
          0.7,
          new T.MeshStandardMaterial({
            color: 0xfaf8e8,
            emissive: 0xfff5cd,
            emissiveIntensity: 2,
          }),
          this.arena,
        );
        lamps.position.set(x, 24, z);
      }
    this.scene.add(this.labFloor, this.arena, this.officialCourse);
    const floor = this.box(
      400,
      0.5,
      600,
      new T.MeshStandardMaterial({
        color: 0x52616b,
        metalness: 0.2,
        roughness: 0.75,
      }),
      this.labFloor,
    );
    floor.position.set(0, -0.25, 0);
    const grid = new T.GridHelper(70, 35, 0xffbc6b, 0x83909a);
    grid.position.y = 0.01;
    this.labFloor.add(grid);
    this.resetTruck();
    window.addEventListener("resize", () => this.resize());
    this.resize();
    this.scene.add(this.hazards);
    for (const h of HAZARDS) {
      const g = new T.Group();
      g.position.set(h.x, h.y, h.z);
      g.userData.hazard = h;
      this.hazards.add(g);
      if (h.kind === "hammer") {
        const rotor = new T.Group();
        g.add(rotor);
        const metal = pbr("green_metal_rust", 1, {
          color: 0x9ba7a8,
          metalness: 0.8,
          roughness: 0.5,
        });
        this.box(7.2, 0.6, 0.9, metal, rotor);
        for (const side of [-1, 1]) {
          const head = this.box(1.6, 1.6, 1.5, metal, rotor);
          head.position.x = side * 3.6;
          const tip = new T.Mesh(new T.ConeGeometry(0.65, 1.8, 24), metal);
          tip.name = `hammer-spike-${side}`;
          tip.position.x = side * 5.1;
          tip.rotation.z = (-side * Math.PI) / 2;
          tip.castShadow = true;
          rotor.add(tip);
          for (const dir of [
            new T.Vector3(0, 1, 0),
            new T.Vector3(0, -1, 0),
            new T.Vector3(0, 0, 1),
            new T.Vector3(0, 0, -1),
          ]) {
            const spike = new T.Mesh(new T.ConeGeometry(0.45, 1.3, 20), metal);
            spike.position.set(side * 3.6, dir.y * 1.4, dir.z * 1.4);
            spike.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
            spike.castShadow = true;
            rotor.add(spike);
          }
        }
        const support = this.box(0.6, 8, 0.6, metal, g);
        support.position.set(0, -2, 1.4);
      }
      if (h.kind === "spikes") {
        const mat = pbr("green_metal_rust", 1, {
          color: 0xb7bdc0,
          metalness: 0.85,
          roughness: 0.4,
        });
        for (let x = -5; x <= 5; x += 1)
          for (let z = -1; z <= 1; z++) {
            const spike = new T.Mesh(new T.ConeGeometry(0.45, 2.4, 20), mat);
            spike.position.set(x, 0, z);
            g.add(spike);
          }
      }
      if (h.kind === "fire") {
        const mat = flameMaterial();
        for (let i = 0; i < 18; i++) {
          const flame = new T.Mesh(new T.PlaneGeometry(1.35, 3.6), mat);
          flame.position.set((i - 8.5) * 0.65, 0, Math.sin(i) * 0.4);
          flame.rotation.y = -0.6;
          g.add(flame);
        }
        const nozzle = this.box(
          12,
          0.25,
          0.6,
          pbr("green_metal_rust", 1, { metalness: 0.8 }),
          g,
        );
        nozzle.position.y = -1.2;
      }
    }
  }
  box(
    w: number,
    h: number,
    d: number,
    mat: T.Material,
    parent: T.Object3D = this.scene,
  ) {
    const geometry = new T.BoxGeometry(w, h, d);
    const tile = mat.userData.tile;
    if (tile) {
      const p = geometry.attributes.position,
        n = geometry.attributes.normal,
        uv = geometry.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        if (Math.abs(n.getY(i)) > 0.5)
          uv.setXY(i, p.getX(i) / tile, p.getZ(i) / tile);
        else if (Math.abs(n.getX(i)) > 0.5)
          uv.setXY(i, p.getZ(i) / tile, p.getY(i) / tile);
        else uv.setXY(i, p.getX(i) / tile, p.getY(i) / tile);
      }
    }
    const m = new T.Mesh(geometry, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  label(text: string, fg: string, bg: string, w = 512, h = 128) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = fg;
    ctx.font = `900 ${h * 0.56}px Arial`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, w / 2, h / 2, w * 0.93);
    const texture = new T.CanvasTexture(c);
    texture.colorSpace = T.SRGBColorSpace;
    return new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide }),
    );
  }
  resetTruck() {
    this.comicInspection = undefined;
    this.lavaPitInspection = undefined;
    this.dinoInspection = undefined;
    this.overview = false;
    this.lavaInspection = false;
    this.lavaEffects.reset();
    this.basinInspection = undefined;
    this.truck.traverse((o) => {
      if (o instanceof T.Light) o.dispose();
      if (o instanceof T.Mesh) {
        o.geometry.dispose();
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        ms.forEach((m) => {
          if (
            m instanceof T.MeshBasicMaterial &&
            m.map instanceof T.CanvasTexture
          )
            m.map.dispose();
          m.dispose();
        });
      }
    });
    this.scene.remove(this.truck);
    const metal = pbr("green_metal_rust", 1, {
      color: 0xc3c9c9,
      metalness: 0.7,
      roughness: 0.4,
    });
    const paint = new T.MeshPhysicalMaterial({
      color: 0xe65921,
      metalness: 0.3,
      roughness: 0.4,
      normalMap: metal.normalMap,
      roughnessMap: metal.roughnessMap,
      normalScale: new T.Vector2(0.18, 0.18),
      clearcoat: 0.8,
      clearcoatRoughness: 0.3,
    });
    const vehicle = getVehicle(this.simulation.vehicleId);
    this.truck = vehicle.build({
      paint,
      metal,
    });
    this.scene.add(this.truck);
    this.meshes.clear();
    this.dentCounts.clear();
    this.snapCamera = true;
    this.chase.reset();
    this.lastCameraTime = 0;
    for (const def of this.simulation.partDefs)
      this.meshes.set(def.id, this.truck.getObjectByName(def.id) as T.Group);
    const doorDef = this.simulation.partDefs.find((d) => d.id === "door-left")!;
    for (const side of [-1, 1]) {
      if (vehicle.seriesDecal === false) continue;
      const decal = this.label("IRON FLIGHT", "#fff0ce", "#ac401e", 512, 128);
      decal.scale.set(1.25, 0.31, 1);
      decal.rotation.y = (side * Math.PI) / 2;
      decal.position.set(side * (doorDef.size[0] / 2 + 0.026), 0.03, 0);
      this.meshes.get(side > 0 ? "door-left" : "door-right")!.add(decal);
    }
    this.truck.updateMatrixWorld(true);
    for (const def of this.simulation.partDefs) {
      const bounds = new T.Box3().setFromObject(this.meshes.get(def.id)!);
      const origin = new T.Vector3(...def.pos);
      this.simulation.partBounds.set(def.id, {
        min: bounds.min.sub(origin),
        max: bounds.max.sub(origin),
      });
    }
    // Record soot and heat against the painted materials, before adding
    // the headlight rig so paint cannot spill onto its effects.
    const finish = activeCustomization(this.simulation.vehicleId);
    this.appliedPaint = finish
      ? applyCustomization(this.truck, finish)
      : { fills: 0, dabs: 0 };
    this.fire.reset(this.truck);
    this.lightbar = [
      this.truck.getObjectByName("lightbar-a") as T.Mesh | undefined,
      this.truck.getObjectByName("lightbar-b") as T.Mesh | undefined,
    ];
    this.headlightRig = buildHeadlightRig();
    this.meshes.get("hood")?.add(this.headlightRig);
  }
  /** Clear day keeps the studio room; night/rain bake a matching sky dome. */
  private applyEnvironment(mood: { sky: { top: number; horizon: number } }, baked: boolean) {
    // Keep just the last bake. A daylight approach can reuse it when boarding.
    const size = this.simpleMaterials ? 128 : 256;
    const key = `${size}:${mood.sky.top}:${mood.sky.horizon}`;
    if (!baked) {
      this.scene.environment = this.roomEnv;
      return;
    }
    if (this.skyEnv?.key === key) {
      this.scene.environment = this.skyEnv.target.texture;
      return;
    }
    if (!this.pmrem || !this.roomEnv) return;
    this.skyEnv?.target.dispose();
    const scene = buildSkyEnvScene(mood.sky.top, mood.sky.horizon);
    const target = this.pmrem.fromScene(scene, 0.04, 0.1, 100, { size });
    (scene.children[0] as T.Mesh).geometry.dispose();
    const material = (scene.children[0] as T.Mesh<T.SphereGeometry, T.MeshBasicMaterial>).material;
    material.map?.dispose();
    material.dispose();
    this.skyEnv = { key, target };
    this.scene.environment = target.texture;
  }

  private lightIntensities(): [number, number] {
    return this.lightbar.map(
      (dome) =>
        (dome?.material as T.MeshStandardMaterial | undefined)
          ?.emissiveIntensity ?? 0,
    ) as [number, number];
  }
  /** Raycast the course for the placement ghost; y=0 plane fallback. */
  aimPoint(clientX: number, clientY: number): T.Vector3 | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return null;
    const ndc = new T.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    const ray = new T.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const hits = ray.intersectObjects(this.officialCourse.children, true);
    if (hits.length) return hits[0].point.clone();
    if (Math.abs(ray.ray.direction.y) < 1e-6) return null;
    const t = -ray.ray.origin.y / ray.ray.direction.y;
    return t > 0
      ? ray.ray.origin.clone().addScaledVector(ray.ray.direction, t)
      : null;
  }
  addCourseSolid(s: CourseSolid) {
    this.officialCourse.addSolidMesh(s);
  }
  addCheckpointGate(gate: Checkpoint) {
    const track = this.simulation.courseTrack;
    if (track) this.officialCourse.addCheckpointGate(track, gate);
  }
  /** Name of the top-level course/prop/comic node under the cursor. */
  pickCourseSolid(clientX: number, clientY: number): string | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return null;
    const ndc = new T.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    const ray = new T.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const groups: T.Group[] = [this.officialCourse, this.props, this.comic, this.dungeon];
    const hits = ray.intersectObjects(
      groups.flatMap((g) => g.children),
      true,
    );
    if (!hits.length) return null;
    let node = hits[0].object;
    while (node.parent && !groups.includes(node.parent as T.Group))
      node = node.parent;
    return node.name || null;
  }
  moveCourseSolid(id: string, x: number, y: number, z: number) {
    this.officialCourse.moveSolidMesh(id, x, y, z);
  }
  rotateCourseSolid(id: string, yaw: number, angle: number, roll: number) {
    this.officialCourse.rotateSolidMesh(id, yaw, angle, roll);
  }
  removeCourseSolid(id: string) {
    this.officialCourse.removeSolidMesh(id);
  }
  retextureCourseSolid(s: CourseSolid) {
    this.officialCourse.retextureSolidMesh(s);
  }
  inspectSolids() {
    return this.officialCourse.inspectSolids();
  }
  inspectDragons() {
    return this.officialCourse.inspectDragons();
  }
  moveCheckpointGate(index: number, gate: Checkpoint) {
    this.officialCourse.moveGateModel(index, gate);
  }
  rebuildCheckpointGates() {
    const track = this.simulation.courseTrack;
    if (track) this.officialCourse.rebuildCheckpointGates(track);
  }
  checkpointGateLabels(): string[] {
    return this.officialCourse.gateLabels();
  }
  moveComicModel(id: string, dx: number, dy: number, dz: number) {
    this.comic.moveModel(id, dx, dy, dz);
  }
  moveDungeonModel(id: string, dx: number, dy: number, dz: number) {
    this.dungeon.moveModel(id, dx, dy, dz);
  }
  removeDungeonModel(id: string) {
    this.dungeon.removeModel(id);
  }
  removeComicModel(id: string) {
    this.comic.removeModel(id);
  }
  removePropModel(id: string) {
    this.props.removeModel(id);
  }
  moveLooseBlockModel(id: string, dx: number, dy: number, dz: number) {
    this.looseBlocks.moveModel(id, dx, dy, dz);
  }
  removeLooseBlockModel(id: string) {
    this.looseBlocks.removeModel(id);
  }
  moveBurningCoalModel(id: string, dx: number, dy: number, dz: number) {
    this.burningCoals.moveModel(id, dx, dy, dz);
  }
  removeBurningCoalModel(id: string) {
    this.burningCoals.removeModel(id);
  }
  moveFragileIceModel(id: string, dx: number, dy: number, dz: number) {
    this.fragileIce.moveModel(id, dx, dy, dz);
  }
  removeFragileIceModel(id: string) {
    this.fragileIce.removeModel(id);
  }
  setObjectHelpVisible(show: boolean) { setObjectHelpVisibility(this.scene, show); }
  stats() {
    const [lightA, lightB] = this.lightIntensities();
    return {
      objectHelp: objectHelpStats(this.scene),
      vehicleId: this.simulation.vehicleId,
      lights: { a: lightA, b: lightB },
      headlights: { on: this.simulation.weather.night && this.headlightRig !== null },
      spray: { active: this.spray.visible },
      candleLights: this.dungeon.candleLightStats(),
      prefabLights: this.prefabLights.inspect(),
      ...truckStats(this.truck),
      potions: {
        jets: this.nitro.visible,
        filter: this.renderer.domElement.style.filter,
        hoodScale: this.meshes.get("hood")?.scale.toArray(),
      },
      comicHazards: this.comic.inspect(),
      dungeon: this.dungeon.inspect(),
      fairground: this.fairground.inspect(),
      officialCourse: this.officialCourse.inspect(),
      fire: this.fire.inspect(),
      lavaParts: this.lavaEffects.inspect(),
      shadow: {
        visible: this.contactShadow.visible,
        opacity: (this.contactShadow.material as T.MeshBasicMaterial).opacity,
        y: this.contactShadow.position.y,
      },
      lavaOffsets: this.lava.map((m) => m.map!.offset.toArray()),
      ...this.loop.stats(),
      background: this.background.stats(),
      courseVisible: this.course.visible,
      drawCalls: this.renderer.info.render.calls,
      renderTriangles: this.renderer.info.render.triangles,
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
      weather: { ...this.simulation.weather },
      video: {
        tier: this.videoTier,
        pixelRatio: this.renderer.getPixelRatio(),
        shadows: this.renderer.shadowMap.enabled,
        far: this.camera.far,
        fogScale: this.fogScale,
        simpleMaterials: this.simpleMaterials,
      },
    };
  }
  prefabBounds(id: string) {
    const root = this.scene.getObjectByName(id);
    if (!root) return null;
    const bounds = new T.Box3().setFromObject(root);
    return { min: bounds.min.toArray(), max: bounds.max.toArray() };
  }
  resize() {
    const host = this.renderer.domElement.parentElement!;
    const w = host.clientWidth,
      h = host.clientHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  /** Live video-quality tier switch: pixel ratio, shadows, far plane, fog, material detail. */
  applyQuality(tier: VideoQuality) {
    this.videoTier = tier;
    this.applySpec(QUALITY[tier]);
  }
  /** Enter immersive-vr rendering: XR spec now, user tier restored on exit. */
  enterXR() {
    this.preXRTier = this.videoTier;
    this.applySpec(XR_QUALITY);
  }
  /** Leave immersive-vr rendering: restore the user's tier and rig pose. */
  exitXR() {
    this.applyQuality(this.preXRTier ?? "high");
    this.preXRTier = undefined;
    this.xrRig.position.set(0, 0, 0);
    this.xrRig.quaternion.identity();
    this.xrChase.reset();
  }
  private preXRTier: VideoQuality | undefined;
  private applySpec(spec: QualitySpec) {
    this.fogScale = spec.fogScale;
    this.background.setSimpleMaterials(spec.lambertBackground);
    this.simpleMaterials = spec.simpleMaterials;
    setLowMaps(this.scene, spec.simpleMaterials);
    applyLavaTier(this.scene, spec.simpleMaterials);
    this.renderer.setPixelRatio(
      Math.min(devicePixelRatio || 1, spec.pixelRatio),
    );
    if (this.renderer.shadowMap.enabled !== spec.shadows) {
      this.renderer.shadowMap.enabled = spec.shadows;
      this.scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          for (const m of Array.isArray(o.material) ? o.material : [o.material])
            m.needsUpdate = true;
        }
      });
    }
    this.camera.far = spec.far;
    this.camera.updateProjectionMatrix();
    this.resize();
  }
  render(snap = false, alpha = 1, draw = true) {
    const s = this.simulation;
    const template = getBackgroundTemplate(
      s.courseTrack?.backgroundTemplate ?? s.courseTrack?.custom?.backgroundTemplate,
);
    const mood = resolveMood(template, s.weather);
    if (["clockwork-observatory", "pearlwater-reef", "saffron-bazaar", "windward-festival", "porcelain-court", "aurora-relay", "brass-crescendo", "glowcap-hollow", "silver-screen-studios"].includes(template.name) && s.weather.night) {
      mood.hemi = {sky:0xbacdef,ground:0xc26071,intensity:1.35};
      mood.sun = {color:0xffdaaa,intensity:1.65};
      mood.env=.44;
    }
    if (template.name === "glowcap-hollow") {
      mood.fog = {color:0x284571,near:25,far:205};
      mood.sun = {color:0xc8faff,intensity:1.74};
      mood.hemi = {sky:0xcddfee,ground:0x785197,intensity:1.73};
    }
    const tour = s.trackRun?.tour?.local ? undefined : s.trackRun?.tour;
    if (tour) {
      // Moonlit roads still need enough indirect light to see the next bend.
      if (s.weather.night) {
        mood.hemi = { sky: 0xbacce9, ground: 0x795e79, intensity: 1.38 };
        mood.sun = { color: 0xb2cdff, intensity: 1.75 };
        mood.env = .33;
      }
      const [top,horizon] = tour.theme.sky;
      if(tour.theme.landscape==="volcano" || tour.theme.landscape==="crypt"){
        mood.hemi={sky:0xb4c7ff,ground:0xff9f70,intensity:1.66};
        mood.sun={color:0xffcf90,intensity:2.28};
        mood.env=.45;
      }
      if (tour.theme.landscape==="reef") {
        mood.hemi={sky:0x65deff,ground:0x3fa7a3,intensity:1.9};
        mood.sun={color:0xcaf6ff,intensity:2.24};
      }
      mood.fog = { color: s.weather.night ? 0x263958 : horizon, near: 22, far: tour.theme.landscape==="reef"?105:178 };
      if (tour.tomb) {
        const z=s.body.translation().z;
        const outside=T.MathUtils.smoothstep(s.courseTrack?.id==="custom:pyramid-panic" ? 22-z : z-312, -5, 55);
        mood.fog={color:new T.Color(0x5f3c32).lerp(new T.Color(horizon),outside).getHex(),
          near:25+outside*195,far:149+outside*510};
        mood.hemi={sky:0xffdca7,ground:0xb96d42,intensity:1.1+outside*.8};
        mood.sun={color:0xffe3b8,intensity:.73+outside*1.68};
        mood.env=.33+outside*.26;
      }
    }
    (this.scene.background as T.Color).setHex(mood.fog.color);
    const fog = this.scene.fog as T.Fog;
    fog.color.setHex(mood.fog.color);
    fog.near = mood.fog.near * this.fogScale;
    fog.far = mood.fog.far * this.fogScale;
    const storm = s.journey.chase?.storms;
    if (storm?.inside && !s.journey.chase?.capture && s.status==="driving") {
      const zap=storm.playerStrike;
      const flash=zap ? Math.max(0,1-(storm.chase.elapsed-zap.at)/.25) : 0;
      fog.color.setHex(0x252e47).lerp(new T.Color(0xbcdfff),flash);
      fog.near=27;
      fog.far=62;
      (this.scene.background as T.Color).copy(fog.color);
    }
    this.hemi.color.setHex(mood.hemi.sky);
    this.hemi.groundColor.setHex(mood.hemi.ground);
    this.hemi.intensity = mood.hemi.intensity;
    this.sun.intensity = mood.sun.intensity;
    this.sun.color.setHex(mood.sun.color);
    this.scene.environmentIntensity = mood.env;
    this.applyEnvironment(mood, s.weather.night || s.weather.rain);
    if (this.headlightRig) {
      // Hiding the hood mid-transfer used to remove two spotlights, forcing
      // every lit material to switch programs. Keep their slots at zero power.
      const dissolved = s.portals.trip?.carScale === 0 && !s.parts.get("hood")?.body;
      const parent = dissolved ? this.truck : this.meshes.get("hood");
      if (parent && this.headlightRig.parent !== parent) parent.add(this.headlightRig);
      setHeadlightRig(this.headlightRig, s.weather.night, dissolved);
      setHeadlightDim(
        this.headlightRig,
        dissolved ? 0 : s.tuning.headlightDim * (isPermanentNight(s.courseTrack?.backgroundTemplate, s.courseTrack?.custom?.forceNight) ? MYSTIC_HEADLIGHT_DIM : 1),
      );
    }
    const root = s.previousPosition.clone().lerp(s.body.translation(), alpha),
      q = s.previousRotation
        .clone()
        .slerp(new T.Quaternion().copy(s.body.rotation()), alpha);
    this.labFloor.visible = s.stage === "lab";
    for(const mesh of this.arena.children)if(mesh.name==="practice-stand")mesh.visible=!s.trackRun?.track.legacy;
    this.arena.visible = s.stage !== "lab" && !s.courseTrack;
    this.course.visible = s.stage !== "lab" && !s.courseTrack;
    this.hazards.visible = s.stage !== "lab" && !s.courseTrack;
    const basePrefabs = basePrefabSimulation(s);
    this.officialCourse.update(basePrefabs, this.camera);
    this.comic.update(basePrefabs);
    this.dungeon.update(basePrefabs);
    this.mineView.update(s, this.simpleMaterials, fog.far);
    this.fairground.update(basePrefabs);
    this.resizedPrefabs.update(s, this.camera);
    this.nitro.visible = s.activeComic.effect === "nitro";
    this.spray.position.copy(root);
    this.spray.quaternion.copy(q);
    updateWheelSpray(this.spray, s.time, Math.hypot(s.body.linvel().x, s.body.linvel().z), s.weather.rain);
    this.nitro.position.copy(root);
    this.nitro.quaternion.copy(q);
    for (const jet of this.nitro.children)
      ((jet as T.Mesh).material as T.ShaderMaterial).uniforms.time.value =
        s.time;
    // Dream wings ride the chassis once equipped: folded on the ground,
    // flapping in slow flight, gliding when weightless.
    const wingsOn = !!s.trackRun?.wings;
    if (wingsOn && !this.truckWings) {
      this.truckWings = buildWings(1);
      this.scene.add(this.truckWings);
    } else if (!wingsOn && this.truckWings) {
      this.scene.remove(this.truckWings);
      this.truckWings.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          ms.forEach((m) => m.dispose());
        }
      });
      this.truckWings = undefined;
    }
    if (this.truckWings) {
      this.truckWings.position.copy(root);
      this.truckWings.quaternion.copy(q);
      const flightMph =
        Math.hypot(
          s.body.linvel().x,
          s.body.linvel().y,
          s.body.linvel().z,
        ) * 3.6;
      poseWings(
        this.truckWings,
        s.time,
        s.time - s.flapAt < 0.4 ? "flap" : !s.flying ? "fold" : flightMph < 20 ? "flap" : "glide",
      );
    }
    // Mystic venom: cloudy green filter, fading over the last 0.4s.
    const poisonMix = s.poisoned
      ? Math.min(1, (s.poisonUntil - s.time) / 0.4)
      : 0;
    // Alien confusion: pulsing violet filter plus a camera wobble.
    const confuseMix = s.confused
      ? Math.min(1, (s.confusedUntil - s.time) / 0.4)
      : 0;
    const fogFilter =
      s.activeComic.effect === "fog"
        ? `blur(${Math.min(7, s.activeComic.effectUntil - s.time) * 1.1}px) contrast(.75)`
        : "";
    const poisonFilter =
      poisonMix > 0
        ? `blur(${(3 * poisonMix).toFixed(2)}px) contrast(${(1 - 0.35 * poisonMix).toFixed(2)}) hue-rotate(${(90 * poisonMix).toFixed(0)}deg) saturate(1.4)`
        : "";
    const confuseFilter =
      confuseMix > 0
        ? `blur(${(2 * confuseMix).toFixed(2)}px) hue-rotate(${(200 * confuseMix).toFixed(0)}deg) saturate(2)`
        : "";
    this.renderer.domElement.style.filter = [fogFilter, poisonFilter, confuseFilter]
      .filter(Boolean)
      .join(" ");
    const shape = new T.Vector3(
      ...(potionScale(s.activeComic.effect) as [number, number, number]),
    );
    this.background.update(
      s.courseTrack ?? null,
      s.time,
      root.x,
      root.z,
      this.camera.far,
      s.weather,
      root.y,
    );
    if (tour) this.background.tourSky(tour.theme.sky, s.weather);
    this.loop.update(s.time);
    this.skids.update(s.skidStrokes,s.time);
    this.embers.update(s,root,q);
    this.journeyView.update(s,root);
    this.inkView.update(s.journey.ink,this.camera);
    const charge = s.journey.fluxUntil-s.journey.time;
    this.induction.visible=charge>0 && s.status==="driving" && !s.portals.trip;
    if(this.induction.visible){
      this.induction.position.copy(root);
      this.induction.rotation.set(Math.PI*.5,.32*Math.sin(s.time*7),s.time*4);
      this.induction.material.opacity=Math.min(.85,charge);
    }
    const remaining = s.journey.dustUntil-s.journey.time;
    this.dust.visible = remaining>0;
    this.dust.material.opacity = Math.min(.88,Math.max(0,remaining*.71));
    this.dust.material.rotation = remaining*.26;
    this.fire.update(
      s,
      s.parts.get("chassis-front")?.body
        ? new T.Vector3().copy(
            s.parts.get("chassis-front")!.body!.translation(),
          )
        : root,
    );
    this.props.update(s.props, s.time);
    this.looseBlocks.update(s.looseBlocks);
    this.burningCoals.update(s.burningCoals, s.time);
    this.fragileIce.update(s.fragileIce, s.time);
    this.lavaEffects.update(s);
    for (const lava of this.lava) {
      lava.userData.time.value = s.time;
      lava.map!.offset.set((s.time * 0.035) % 1, (s.time * 0.025) % 1);
      lava.map!.updateMatrix();
    }
    const surfaceY = s.groundBelow(root.x, root.y + 0.2, root.z, 12);
    this.contactShadow.visible = surfaceY !== null;
    if (surfaceY !== null) {
      this.contactShadow.position.set(root.x, surfaceY + 0.012, root.z);
      this.contactShadow.rotation.z = -new T.Euler().setFromQuaternion(q, "YXZ")
        .y;
      (this.contactShadow.material as T.MeshBasicMaterial).opacity =
        Math.min(0.95, s.tuning.shadowDarkness / 10) *
        Math.max(0, 1 - (root.y - surfaceY) / 12);
    }
    for (const g of this.hazards.children) {
      const h = g.userData.hazard;
      if (h.kind === "hammer") g.children[0].rotation.z = hammerRotation(h, s.hammerPhase);
      if (h.kind === "fire")
        g.children.forEach((f, i) => {
          if (i < 18) {
            f.scale.y = 0.8 + 0.35 * Math.sin(s.time * 13 + i * 4);
            f.position.y = 0.1 + f.scale.y * 0.4;
            ((f as T.Mesh).material as T.ShaderMaterial).uniforms.time.value =
              s.time;
          }
        });
    }
    // Deformation rebuilds are per-dent full-mesh CPU passes: cap them per
    // frame so multi-part bursts (hard landings) spread over frames instead
    // of stuttering one frame.
    this.giftView.update(s.trackRun?.gifts,s.time);
    this.giftTwinkles.update(s.trackRun,root,s.time);
    this.prizeTraps.update(s.trackRun?.traps,s.time);
    let dentBudget = 2;
    const transit = s.portals.trip;
    const portalCenter = transit?.center;
    const corrosion = s.journey.hornets?.corrosion ?? 0;
    for (const def of this.simulation.partDefs) {
      const state = s.parts.get(def.id)!,
        g = this.meshes.get(def.id)!;
      g.userData.detached = !!state.body;
      g.visible = !state.lava || state.lava.progress < 1;
      g.scale
        .copy(state.body ? new T.Vector3(1, 1, 1) : shape)
        .multiplyScalar(this.simulation.dungeon.mailboxShrink)
        .multiplyScalar(this.simulation.mailboxCorrupted ? 0.2 : 1);
      if (state.body) {
        g.position.copy(state.body.translation());
        g.quaternion.copy(state.body.rotation());
        const ink = s.journey.ink, bite=ink?.stolen.get(state.body);
        if(ink && bite){
          const swallowed = T.MathUtils.smoothstep(ink.time-bite.at,0,.32);
          g.visible &&= swallowed < 1;
          g.position.lerp(bite.thief.point,swallowed);
          g.position.y+=swallowed*2.55;
          g.scale.multiplyScalar(1-swallowed);
        }
      } else {
        const local = new T.Vector3(...def.pos);
        const wi = this.simulation.partDefs
          .slice(2, 6)
          .findIndex((p) => p.id === def.id);
        if (wi >= 0) {
          local.copy(s.wheelPositions()[wi]);
        }
        local.multiply(shape);
        if (wi >= 0)
          local.y -=
            s.vehicle.wheelSuspensionLength(wi) ??
            getVehicle(this.simulation.vehicleId).suspensionRest;
        g.position.copy(local.applyQuaternion(q).add(root));
        g.quaternion.copy(q);
        if (wi >= 0) {
          g.rotateY(s.vehicle.wheelSteering(wi) ?? 0);
          g.rotateX(s.vehicle.wheelRotation(wi) ?? 0);
        }
      }
      const delivery=s.trackRun?.gifts.restored;
      if(!state.body && delivery?.part===def.id)this.giftView.descend(g.position,s.time-delivery.at);
      if (!state.body && transit && portalCenter) {
        const size = transit.carScale;
        g.visible &&= size > 0;
        g.scale.multiplyScalar(size);
        g.position.lerp(portalCenter, 1 - size);
      }
      const escape = s.journey.chase;
      if (!state.body && escape?.escaping && !escape.rail) {
        const size = Math.max(0, 1 - escape.movie / 0.44);
        g.visible &&= size > 0;
        g.scale.multiplyScalar(size);
        g.position.lerp(escape.goal, 1 - size);
      }
      if (corrosion>0) {
        const collapse=1-.88*corrosion;
        // Sink the roof and squash detached panels around the same ground
        // plane so the shell stays melted when the final damage breaks it.
        const floor=root.y-1.79;
        g.position.y=floor+(g.position.y-floor)*collapse;
        g.scale.y*=collapse;
        g.scale.x*=1+.14*corrosion;
        g.rotateZ(Math.sin(def.pos[0]*3.8+def.pos[2])*corrosion*.22);
      }
      const old = this.dentCounts.get(def.id) ?? 0;
      const fresh = Math.min(state.dents.length - old, dentBudget);
      for (let i = old; i < old + fresh; i++) {
        const mesh = g.children[0] as T.Mesh;
        deformGeometry(
          mesh.geometry,
          state.dents[i].point,
          state.dents[i].strength,
        );
      }
      dentBudget -= fresh;
      this.dentCounts.set(def.id, old + fresh);
    }
    if (getVehicle(s.vehicleId).lights) {
      const v = s.body.linvel();
      const flash = lightBarState(Math.hypot(v.x, v.z), s.time);
      const levels = [flash.a, flash.b];
      this.lightbar.forEach((dome, i) => {
        const mat = dome?.material as T.MeshStandardMaterial | undefined;
        if (mat) mat.emissiveIntensity = levels[i];
      });
    }
    const animate = getVehicle(s.vehicleId).animate;
    if (animate && this.truck) {
      const v = s.body.linvel();
      animate(this.truck, s.time, Math.hypot(v.x, v.z));
    }
    const renderTime = Math.max(0, (s.ticks - 1 + alpha) * DT),
      elapsed = Math.max(0, renderTime - this.lastCameraTime);
    this.lastCameraTime = renderTime;
    const debris = s.parts.get("chassis-front")?.body;
    if (this.lastPortalUse !== s.portals.lastUse) {
      this.lastPortalUse = s.portals.lastUse;
      this.snapCamera = true;
    }
    const presenting = this.renderer.xr.isPresenting;
    const follow = presenting ? this.xrChase : this.chase;
    const focus = debris ? new T.Vector3().copy(debris.translation()) : root;
    const hauling = !presenting && !debris && tour?.scene === "delivery";
    if (transit || (s.journey.chase?.escaping && !s.journey.chase.rail)) {
      this.nitro.visible = this.spray.visible = this.contactShadow.visible = false;
      if (this.truckWings) this.truckWings.visible = false;
    }
    const roll = poisonMix * Math.PI + confuseMix * 0.25 * Math.sin(renderTime * 6);
    const frozen = (globalThis as Record<string, unknown>).__captureFreeze;
    if (!frozen)
      follow.update(
        hauling ? new T.Vector3(0,0,-2.5).applyQuaternion(q).add(focus) : focus,
        debris ? new T.Quaternion().copy(debris.rotation()) : q,
        elapsed,
        this.snapCamera || snap,
        // Hold above the surface while the vehicle and its debris sink.
        !!s.parts.get("chassis-front")?.lava || !!s.sinking || !!tour?.sinking,
        roll,
        // Chassis debris means the truck is wrecked: freeze the follow angles
        // so tumbling chunks can't whip the camera under the stage.
        !!debris,
      );
    // Inspection framings are desktop QA harnesses; in-headset the rig follow
    // above is the only camera authority.
    if (!presenting) {
    if (this.overview && s.skidStrokes.length) {
      const bounds = new T.Box3();
      for (const stroke of s.skidStrokes)
        for (const p of this.overviewFocus === "start"
          ? stroke.points.slice(0, 20)
          : this.overviewFocus === "end"
            ? stroke.points.slice(-20)
            : stroke.points)
          bounds.expandByPoint(p);
      const center = bounds.getCenter(new T.Vector3());
      const size = bounds.getSize(new T.Vector3());
      const distance =
        Math.max(size.z, size.x / this.camera.aspect) /
          (2 * Math.tan(T.MathUtils.degToRad(this.camera.fov / 2))) +
        12;
      this.camera.position.copy(center).add(new T.Vector3(0, distance, 0.01));
      this.camera.lookAt(center);
    }
    if (this.lavaInspection && s.courseTrack?.id === "inferno-vault") {
      this.camera.position.set(-8, 8, -1);
      this.camera.lookAt(-25, -3.4, 20);
    } else if (this.lavaInspection) {
      const r = ROUTES.find((r) => r.id === s.stage) ?? ROUTES[0],
        z = (r.gapEnd + 12) / 2;
      this.camera.position.set(r.x + 18, 10, z + 16);
      this.camera.lookAt(r.x, -5.925, z);
    }
    if (this.basinInspection !== undefined) {
      const r = ROUTES.find((r) => r.id === s.stage) ?? ROUTES[0];
      const z = (r.gapEnd + 12) / 2;
      const angle = Math.PI / 4 + this.basinInspection;
      this.camera.position.set(
        r.x - 7.5 - Math.cos(angle) * 20,
        -5.3,
        z + Math.sin(angle) * 20,
      );
      this.camera.lookAt(r.x - 7.5, -7.3, z);
    }
    if (this.comicInspection) {
      const h = (
        s.comic.mechanisms.find((m) => m.h.id === this.comicInspection) ??
        s.dungeon.mechanisms.find((m) => m.h.id === this.comicInspection)
      )?.h;
      if (h) {
        this.camera.position.set(
          h.x - (h.kind === "hydrant" ? 8 : 18),
          h.kind === "hydrant" ? 6 : 12,
          h.z - (h.kind === "hydrant" ? 10 : 24),
        );
        this.camera.lookAt(h.x, h.kind === "hydrant" ? 1.5 : 4, h.z);
      }
    }
    if (this.lavaPitInspection) {
      const pit = s.courseTrack?.custom?.solids.find((solid) => solid.id === this.lavaPitInspection!.id && solid.kind === "lava");
      if (pit) {
        const angle = this.lavaPitInspection.angle;
        this.camera.position.set(pit.x + Math.sin(angle) * 16, pit.y + 22, pit.z - Math.cos(angle) * 16);
        this.camera.lookAt(pit.x, pit.y, pit.z);
      }
    }
    if (this.dinoInspection) {
      const mech = s.dungeon.mechanisms.find((mm) => mm.h.id === this.dinoInspection);
      if (mech) {
        const h = mech.h;
        const car = s.body.translation();
        const dx = car.x - h.x, dz = car.z - h.z;
        const len = Math.hypot(dx, dz) || 1;
        const sc = h.scale ?? 1;
        const dist = Math.max(9 * sc, Math.hypot(dx, dz) * 2.0);
        // Side profile: the tail-up hunch and the diving head read against the truck.
        const midX = (h.x + car.x) / 2, midZ = (h.z + car.z) / 2;
        this.camera.position.set(midX - (dz / len) * dist, (h.y ?? 0) + 4.5 * sc, midZ + (dx / len) * dist);
        this.camera.lookAt(midX, (h.y ?? 0) + 2 * sc, midZ);
      }
    }
    }
    if (!frozen) {
      if (!presenting) {
        if (transit) portalCamera(this.camera, transit, root, !!(s.journey.chase || s.journey.hornets));
        else if (s.journey.hornets && !s.sinking && s.time < s.journey.hornets.release + 1 &&
          (s.status === "driving" || s.journey.hornets.sting >= 0)) s.journey.hornets.camera(this.camera, root, alpha);
        else if(s.journey.chase?.capture && s.time < s.journey.chase.capture.release + .85) s.journey.chase.capture.camera(this.camera);
        else if(s.journey.chase && !debris && s.status==="driving")s.journey.chase.camera(this.camera,root);
        else if(s.journey.scene)s.journey.camera(this.camera,root);
        else s.scripts.camera(this.camera, root);
      }
      if(!presenting && !this.overview && !transit && !debris && !s.journey.chase && !s.journey.hornets && !s.journey.scene && !s.scripts.shaft && !s.scripts.train && !s.scripts.nightmare && !s.guidedPipe.snapshot() && !s.ridingLoop) {
        if (s.courseTrack?.id==="custom:pyramid-panic" && root.z < -52 && s.trackRun?.checkpoint===0) {
          const reveal=1-T.MathUtils.smoothstep(root.z,-142,-52);
          const destination=this.camera.quaternion.clone();
          this.camera.position.lerp(new T.Vector3(root.x,root.y+5,root.z-19),reveal);
          this.camera.lookAt(root.x,root.y+11,root.z+105);
          this.camera.quaternion.slerp(destination,1-reveal);
        }
        if(s.time+2.01<this.shoulderUntil || this.snapCamera)this.shoulderUntil=-1;
        if(this.shoulderUntil<=s.time && s.groundSeparates(root,this.camera.position)){
          const v=s.body.linvel();
          this.shoulderYaw=Math.atan2(v.x,v.z);
          this.shoulderUntil=s.time+2;
        }
        if(s.time<this.shoulderUntil){
          const dir=new T.Vector3(0,0,1).applyQuaternion(q);
          if(dir.x*dir.x+dir.z*dir.z>.21 && new T.Vector3(0,1,0).applyQuaternion(q).y>.15)
            this.shoulderYaw=Math.atan2(dir.x,dir.z);
          const eye=this.camera.position;
          eye.set(-Math.sin(this.shoulderYaw)*11,5,-Math.cos(this.shoulderYaw)*11).add(root);
          for(let i=0;i<5 && s.groundSeparates(root,eye);i++)eye.lerp(root,.28).y+=1.4;
          this.camera.lookAt(root);
        }
      }
      this.cameraCollision.constrain(follow.camera, focus, s.courseTrack?.custom?.solids, roll);
    }
    // Object3D.lookAt faces +Z toward the car, headsets look down -Z.
    if (presenting) this.xrRig.rotateY(Math.PI);
    this.snapCamera = false;
    this.tourView.update(s.trackRun,focus,this.camera.position,this.simpleMaterials,q);
    this.officialCourse.fadeGhosts(this.camera);
    if (s.journey.chase?.rail)
      this.journeyView.fadeClocks(this.camera.position, root, !presenting && !this.overview && !transit && !s.journey.chase.capture && !s.journey.chase.escaping);
    for (const models of [this.officialCourse, this.comic, this.dungeon, this.fairground, this.resizedPrefabs, this.props, this.looseBlocks, this.fragileIce]) configureShadowSurfaces(models);
    const prefabs = s.courseTrack?.custom?.prefabs ?? (s.courseTrack?.goldStars ?? []).map(p => ({ ...p, kind: "gold-star" }));
    for (const p of s.courseTrack?.custom?.prefabs ?? []) if(p.invisible) {
      const model = this.scene.getObjectByName(p.id);
      if(model) model.visible = false;
    }
    if (this.texturedJourney !== s.journey) {
      this.texturedJourney = s.journey;
      for (const p of s.courseTrack?.custom?.prefabs ?? []) {
        if (!(p.texture || p.faceTextures) || p.kind === "rickety-plank" || p.kind === "fragile-ice") continue;
        const root = this.scene.getObjectByName(p.id);
        if (root) applyPrefabTextures(root, p);
      }
    }
    const mine = this.mineView.lighting;
    if (mine) {
      const camera = presenting ? this.xrRig : this.camera;
      camera.getWorldDirection(mine.aim);
      if (presenting) mine.aim.negate();
      mine.aim.y = 0;
    }
    this.prefabLights.update(prefabs, root,
      (id, kind) => kind === "solid" ? this.officialCourse.getObjectByName(id) : this.scene.getObjectByName(id),
      s.courseTrack?.custom?.solids, mine,
      this.simpleMaterials ? 6 : this.videoTier === "medium" ? 8 : 12,
      s.trackRun?.stars);
    if (draw) {
      this.mineView.prepareCutscenes(s.magicPortals, this.compileEffect, this.prepareLift);
      this.renderer.render(this.scene, this.camera);
    }
  }

  private compileEffect = (object: T.Object3D) => {
    this.renderer.compile(object, this.camera, this.scene);
  };

  // The lift turns day into night in one tick. Prepare the night reflections
  // and shader variants at course setup without changing the daytime frame.
  private prepareLift = (lift: T.Group, fade: T.Mesh) => {
    const s = this.simulation;
    const env = this.scene.environment;
    try {
      if (!s.weather.night) {
        // Rain already owns a bake of the right size for compilation.
        if (!s.weather.rain) {
          const template = getBackgroundTemplate(
            s.courseTrack?.backgroundTemplate ?? s.courseTrack?.custom?.backgroundTemplate,
          );
          this.applyEnvironment(resolveMood(template, { ...s.weather, night: true }), true);
        }
        if (this.headlightRig) setHeadlightRig(this.headlightRig, true);
      }
      this.compileEffect(fade);
      this.compileEffect(lift);
      // Compiling the truck directly counts its spotlights again in addition
      // to the scene lights. Use material samples without the light rig.
      const bodywork = new T.Group();
      this.truck.traverseVisible((o) => {
        if (!(o instanceof T.Mesh || o instanceof T.Sprite)) return;
        bodywork.add(o.clone(false));
      });
      this.compileEffect(bodywork);
      this.compileEffect(this.contactShadow);
      this.compileEffect(this.background);
      this.compileEffect(this.officialCourse);
    } finally {
      this.scene.environment = env;
      if (this.headlightRig) setHeadlightRig(this.headlightRig, s.weather.night);
    }
  };

  hazardOverview(id: string) {
    this.comicInspection = id;
    this.render(true);
  }
  lavaPitOverview(id: string, angle = 0) {
    this.lavaPitInspection = { id, angle };
    this.render(true);
    this.camera.updateMatrixWorld();
  }
  dinosaurOverview(id: string) {
    this.dinoInspection = id;
    this.render(true);
    this.camera.updateMatrixWorld();
  }
  dinosaurStrike(id: string) {
    return this.dungeon.inspectDinosaur(id);
  }
  /** Probe fixed points on the outer basin wall while slightly orbiting below the road. */
  basinProbe(angle: number) {
    this.basinInspection = angle;
    this.render();
    this.camera.updateMatrixWorld();
    const size = this.renderer.getDrawingBufferSize(new T.Vector2());
    const target = new T.WebGLRenderTarget(size.x, size.y);
    const pixels = new Uint8Array(size.x * size.y * 4);
    const previous = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.scene, this.camera);
    this.renderer.readRenderTargetPixels(target, 0, 0, size.x, size.y, pixels);
    this.renderer.setRenderTarget(previous);
    target.dispose();
    const r = ROUTES.find((r) => r.id === this.simulation.stage) ?? ROUTES[0];
    const colors: number[][] = [];
    for (let row = 0; row < 8; row++)
      for (let column = 0; column < 24; column++) {
        const p = new T.Vector3(
          r.x - 7.5,
          -8.1 + row * 0.2,
          (r.gapEnd + 12) / 2 - 5 + column * 0.4,
        ).project(this.camera);
        // Reproject each world point and interpolate pixel centers, avoiding
        // false jumps caused by rounding to a neighboring textured pixel.
        const x = (p.x + 1) * 0.5 * size.x - 0.5;
        const y = (p.y + 1) * 0.5 * size.y - 0.5;
        const ix = Math.floor(x),
          iy = Math.floor(y);
        const fx = x - ix,
          fy = y - iy;
        const sample = (dx: number, dy: number, channel: number) =>
          pixels[((iy + dy) * size.x + ix + dx) * 4 + channel];
        colors.push(
          [0, 1, 2].map(
            (c) =>
              sample(0, 0, c) * (1 - fx) * (1 - fy) +
              sample(1, 0, c) * fx * (1 - fy) +
              sample(0, 1, c) * (1 - fx) * fy +
              sample(1, 1, c) * fx * fy,
          ),
        );
      }
    return colors;
  }
  lavaOverview() {
    this.lavaInspection = true;
    this.render();
  }
  environmentProbe() {
    const r = ROUTES.find((r) => r.id === this.simulation.stage) ?? ROUTES[0];
    this.camera.updateMatrixWorld();
    const point = new T.Vector3(
      r.x - 2,
      -5.925,
      (r.gapEnd + 12) / 2 + 2.5,
    ).project(this.camera);
    const rect = this.renderer.domElement.getBoundingClientRect();
    return {
      x: rect.x + ((point.x + 1) * rect.width) / 2,
      y: rect.y + ((1 - point.y) * rect.height) / 2,
    };
  }
  burnoutOverview(focus: "all" | "start" | "end" = "all") {
    this.overview = true;
    this.overviewFocus = focus;
    this.render();
  }
  /** Frame the actual in-game vehicle and course for reproducible garage screenshots. */
    vehiclePreview(azimuth = Math.PI / 4) {
    this.render(true);
    const bounds = bodyBounds(this.truck, this.headlightRig);
    const center = bounds.getCenter(new T.Vector3());
    const radius = bounds.getSize(new T.Vector3()).length() / 2;
    const distance =
      (radius / Math.sin(T.MathUtils.degToRad(this.camera.fov / 2))) * 1.03;
    this.camera.position
      .copy(center)
        .add(new T.Vector3(Math.cos(azimuth), 0.5 / Math.sqrt(2), Math.sin(azimuth)).normalize().multiplyScalar(distance));
    this.camera.lookAt(center);
    this.camera.updateMatrixWorld();
    this.renderer.render(this.scene, this.camera);
  }
  /** Angled inspection framing for QA screenshots; caller freezes rAF first. */
  frameSpot(x: number, y: number, z: number, dist = 60, azimuth = 0.6, elevation = 0.5) {
    this.render(true);
    this.camera.position.set(
      x + Math.cos(azimuth) * Math.cos(elevation) * dist,
      y + Math.sin(elevation) * dist,
      z + Math.sin(azimuth) * Math.cos(elevation) * dist,
    );
    this.camera.lookAt(x, y, z);
    this.camera.updateMatrixWorld();
    this.renderer.render(this.scene, this.camera);
  }
  /** Top-down inspection framing for QA screenshots; caller freezes rAF first. */
  overhead(x: number, z: number, height = 150) {
    this.render(true);
    this.camera.position.set(x, height, z + 0.5);
    this.camera.lookAt(x, 0, z);
    this.camera.updateMatrixWorld();
    this.renderer.render(this.scene, this.camera);
  }
  inspectCamera() {
    const p = this.camera.position;
    return {
      position: { x: p.x, y: p.y, z: p.z },
      orbit: { yaw: this.chase.yaw, pitch: this.chase.pitch },
      distance: this.chase.distance,
      landmarks: [-57, 57].flatMap((x) =>
        [-90, 0, 95].map((z) => {
          const p = new T.Vector3(x, 11, z).project(this.camera);
          return { id: `pole-${x}-${z}`, x: p.x, y: p.y, z: p.z };
        }),
      ),
    };
  }
  /**
   * Spawn-visibility probe for one gold star.
   *
   * EXACT RULE: hidden = (!inFrustum) || occluded || (distance > STAR_RECOGNITION_RANGE).
   * - inFrustum: the star center is inside the current spawn-camera frustum.
   * - occluded: a three.js raycast from the camera to the star center hits
   *   solid level geometry (course solids, lamps, grandstands; arena/course
   *   meshes on the legacy lane stage) more than 1u short of the star.
   *   Stars, labels, ghosts, effects, the truck, and the background are
   *   never occluders.
   * - distance: camera-to-star distance; beyond 150u the star is
   *   unrecognizable and counts as hidden.
   * reason names the first satisfied hidden-term in the order
   * outside-frustum, occluded, beyond-range, else "visible".
   */
  starVisibility(star: { x: number; y: number; z: number }): StarVisibility {
    const target = new T.Vector3(star.x, star.y, star.z);
    this.camera.updateMatrixWorld();
    const distance = this.camera.position.distanceTo(target);
    const frustum = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(
        this.camera.projectionMatrix,
        this.camera.matrixWorldInverse,
      ),
    );
    const inFrustum = frustum.containsPoint(target);
    this.scene.updateMatrixWorld(true);
    const offset = target.clone().sub(this.camera.position);
    const range = offset.length();
    const ray = new T.Raycaster(
      this.camera.position.clone(),
      range > 0 ? offset.multiplyScalar(1 / range) : new T.Vector3(0, 0, 1),
      0,
      range,
    );
    const roots = this.simulation.courseTrack
      ? this.officialCourse.occluderMeshes()
      : [this.arena, this.course];
    const occluded = ray
      .intersectObjects(roots, true)
      .some((hit) => hit.object instanceof T.Mesh && hit.distance < range - 1);
    const hidden =
      !inFrustum || occluded || distance > STAR_RECOGNITION_RANGE;
    return {
      hidden,
      inFrustum,
      occluded,
      distance,
      reason: !inFrustum
        ? "outside-frustum"
        : occluded
          ? "occluded"
          : distance > STAR_RECOGNITION_RANGE
            ? "beyond-range"
            : "visible",
    };
  }
  inspectSigns() {
    return ROUTES.map((r) => {
      const sign = this.scene.getObjectByName(`finish-sign-${r.id}-front`)!;
      sign.updateWorldMatrix(true, false);
      const camera = new T.PerspectiveCamera(55, 1, 0.1, 100);
      camera.position.set(r.x, 5, r.finish - 15);
      camera.lookAt(sign.position);
      camera.updateMatrixWorld();
      const a = sign.localToWorld(new T.Vector3(-0.5, 0, 0)).project(camera),
        b = sign.localToWorld(new T.Vector3(0.5, 0, 0)).project(camera);
      const normal = new T.Vector3(0, 0, 1).applyQuaternion(sign.quaternion);
      return {
        name: r.name,
        facingApproach:
          normal.dot(camera.position.clone().sub(sign.position)) > 0,
        textRunsLeftToRight: b.x > a.x,
      };
    });
  }
}
