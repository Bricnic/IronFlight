import * as T from "three";
import { Destructibles, type PropState } from "./destructibles";
import { buildSkullMesh } from "./dungeon-view";
import { buildPumpkinMesh } from "./course-view";
import { buildLollipop } from "./candy-view";
import { buildMarket } from "./christmas-view";
import { isMarket } from "./winter-market";
import { flameMaterial } from "./materials";
export class PropView extends T.Group {
  private source?: Destructibles;
  /** Live editing: drop one prop model by definition id. */
  removeModel(id: string) {
    for (const [prop, model] of this.models) {
      if (prop.definition.id !== id) continue;
      for (const m of [model.root, model.fire, ...model.trash]) {
        m.traverse((o) => {
          if (o instanceof T.Mesh) {
            o.geometry.dispose();
            for (const mat of Array.isArray(o.material)
              ? o.material
              : [o.material])
              mat.dispose();
          }
        });
        m.removeFromParent();
      }
      this.models.delete(prop);
      return;
    }
  }
  private models = new Map<
    PropState,
    { root: T.Group; fire: T.Group; trash: T.Object3D[] }
  >();
  update(source: Destructibles, time: number) {
    if (source !== this.source) {
      this.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          for (const m of Array.isArray(o.material)
            ? o.material
            : [o.material]) {
            if (
              m instanceof T.MeshBasicMaterial &&
              m.map instanceof T.CanvasTexture
            )
              m.map.dispose();
            m.dispose();
          }
        }
      });
      this.clear();
      this.models.clear();
      this.source = source;
      for (const prop of source.props) this.build(prop);
    }
    for (const prop of source.props)
      if (!this.models.has(prop)) this.build(prop);
    for (const [prop, model] of this.models) {
      model.root.visible = !(
        (isMarket(prop.definition.kind) || prop.definition.kind === "snowman" ||
          prop.definition.kind === "snowball") &&
        prop.broken
      );
      model.root.position.copy(prop.body.translation());
      model.root.quaternion.copy(prop.body.rotation());
      const lid = model.root.getObjectByName("trash-lid");
      if (lid) lid.visible = !prop.spilled;
      model.fire.visible = prop.burningUntil > time;
      model.fire.position.copy(prop.body.translation());
      for (const child of model.fire.children)
        ((child as T.Mesh).material as T.ShaderMaterial).uniforms.time.value =
          time;
      while (model.trash.length < prop.pieces.length) {
        const p = prop.pieces[model.trash.length];
        if (isMarket(prop.definition.kind)) {
          const item = model.root.getObjectByName("market-part-" + model.trash.length)!;
          item.scale.setScalar(prop.definition.scale ?? 1);
          this.add(item);
          model.trash.push(item);
          continue;
        }
        const m = new T.Mesh(
          p.lid
            ? new T.CylinderGeometry(0.51, 0.51, 0.08, 24)
            : new T.BoxGeometry(...(p.size as [number, number, number])),
          new T.MeshStandardMaterial({ color: p.color, roughness: 1 }),
        );
        m.castShadow = true;
        this.add(m);
        model.trash.push(m);
      }
      prop.pieces.forEach((p, i) => {
        model.trash[i].position.copy(p.body.translation());
        model.trash[i].quaternion.copy(p.body.rotation());
      });
    }
  }
  private build(prop: PropState) {
    const { scene, root, fire } = buildPropModel(prop.definition);
    this.add(scene);
    this.models.set(prop, { root, fire, trash: [] });
  }
}
export function buildPropModel(definition: PropState["definition"]) {
  const scene = new T.Group();
  const root = new T.Group(),
    fire = new T.Group();
  root.name = definition.id;
  root.scale.setScalar(definition.scale ?? 1);
  fire.name = `${definition.id}-flames`;
  // The local collider uses this same tilt inside the yawed body.
  const tilt = new T.Group();
  tilt.name = "prop-tilt";
  tilt.rotation.set(definition.angle ?? 0, 0, definition.roll ?? 0);
  root.add(tilt);
  scene.add(root, fire);
  const material = new T.MeshStandardMaterial({
    color: definition.kind === "barrel" ? 0xa13d21 : 0x526c59,
    metalness: 0.5,
    roughness: 0.7,
  });
  const mesh = (
    geometry: T.BufferGeometry,
    mat: T.Material = material,
    parent: T.Object3D = tilt,
  ) => {
    const m = new T.Mesh(geometry, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  if (isMarket(definition.kind)) {
    buildMarket(tilt, definition.kind);
    fire.visible = false;
    return { scene, root, fire };
  }
  if (definition.kind === "snowman") {
    const snow = new T.MeshStandardMaterial({
      color: 0xf3fbff,
      roughness: 0.8,
    });
    const coal = new T.MeshStandardMaterial({ color: 0x182330 });
    for (const [radius, y] of [
      [1.15, -0.25],
      [0.85, 1],
      [0.6, 2],
    ])
      mesh(new T.SphereGeometry(radius, 18, 12), snow).position.y = y;
    for (const x of [-0.22, 0.22])
      mesh(new T.SphereGeometry(0.09, 8, 8), coal).position.set(x, 2.1, -0.55);
    for (const y of [0.7, 1.1, 1.5])
      mesh(new T.SphereGeometry(0.1, 8, 8), coal).position.set(0, y, -0.78);
    const nose = mesh(
      new T.ConeGeometry(0.13, 0.65, 10),
      new T.MeshStandardMaterial({ color: 0xff851b }),
    );
    nose.rotation.x = -Math.PI / 2;
    nose.position.set(0, 1.95, -0.8);
    mesh(new T.CylinderGeometry(0.7, 0.7, 0.12, 18), coal).position.y = 2.5;
    mesh(new T.CylinderGeometry(0.43, 0.48, 0.55, 18), coal).position.y = 2.8;
    for (const side of [-1, 1]) {
      const arm = mesh(
        new T.CylinderGeometry(0.06, 0.09, 1.5, 6),
        new T.MeshStandardMaterial({ color: 0x705039 }),
      );
      arm.rotation.z = side * 1.1;
      arm.position.set(side * 1.1, 1.1, 0);
    }
  } else if (definition.kind === "snowball") {
    const snow = new T.MeshStandardMaterial({
      color: 0xf3fbff,
      roughness: 0.75,
    });
    mesh(new T.SphereGeometry(3.6, 24, 18), snow).position.y = -0.2;
    mesh(new T.SphereGeometry(1.1, 14, 10), snow).position.set(2.2, 2.6, 1.4);
    mesh(new T.SphereGeometry(0.9, 14, 10), snow).position.set(-2.4, 2.2, -1.2);
  } else if (definition.kind === "sign") {
    const pole = mesh(
      new T.BoxGeometry(0.13, 3.2, 0.13),
      new T.MeshStandardMaterial({
        color: 0x8b9697,
        metalness: 0.65,
        roughness: 0.5,
      }),
    );
    const board = mesh(
      new T.BoxGeometry(1.8, 0.9, 0.16),
      new T.MeshStandardMaterial({ color: 0xe2b746 }),
    );
    board.position.y = 1;
    if (typeof document !== "undefined") {
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 128;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#edc45e";
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = "#22292b";
      ctx.font = "900 42px Arial";
      ctx.textAlign = "center";
      ctx.fillText("STUNTS", 128, 56);
      ctx.font = "bold 25px Arial";
      ctx.fillText("SLOW DOWN", 128, 99);
      const map = new T.CanvasTexture(canvas);
      map.colorSpace = T.SRGBColorSpace;
      const label = new T.MeshBasicMaterial({ map, side: T.DoubleSide });
      for (const side of [-1, 1]) {
        const face = mesh(new T.PlaneGeometry(1.75, 0.85), label);
        face.position.set(0, 1, side * 0.085);
        if (side < 0) face.rotation.y = Math.PI;
      }
    }
    const base = mesh(
      new T.BoxGeometry(0.6, 0.2, 0.6),
      new T.MeshStandardMaterial({ color: 0x6f716b, roughness: 1 }),
      scene,
    );
    base.position.set(definition.x, definition.ground + 0.05, definition.z);
    // A short stump stays in the concrete socket after the post snaps.
    const stump = mesh(
      new T.BoxGeometry(0.14, 0.22, 0.14),
      new T.MeshStandardMaterial({ color: 0x717b7c }),
      scene,
    );
    stump.position.set(definition.x, definition.ground + 0.2, definition.z);
  } else if (definition.kind === "gravestone") {
    const seed = definition.id
      .split("")
      .reduce((n, c) => n + c.charCodeAt(0), 0);
    tilt.add(buildGravestoneMesh(seed));
  } else if (definition.kind === "pumpkin") {
    tilt.add(buildPumpkinMesh());
  } else if (definition.kind === "candy-apple") {
    tilt.add(buildCandyAppleMesh());
  } else if (definition.kind === "gumdrop-boulder") {
    tilt.add(buildGumdropBoulderMesh());
  } else if (definition.kind === "peppermint-barrel") {
    tilt.add(buildPeppermintBarrelMesh());
  } else if (definition.kind === "chocolate-crate") {
    tilt.add(buildChocolateCrateMesh());
  } else if (definition.kind === "cotton-candy-cart") {
    tilt.add(buildCottonCandyCartMesh());
  } else if (definition.kind === "lollipop-stand") {
    const pop = buildLollipopStandMesh();
    pop.position.y = -1.5;
    tilt.add(pop);
    const base = mesh(
      new T.BoxGeometry(0.6, 0.2, 0.6),
      new T.MeshStandardMaterial({ color: 0x6f716b, roughness: 1 }),
      scene,
    );
    base.position.set(definition.x, definition.ground + 0.05, definition.z);
    const stump = mesh(
      new T.CylinderGeometry(0.35, 0.35, 0.3, 12),
      new T.MeshStandardMaterial({ color: 0xf6f2ea, roughness: 0.5 }),
      scene,
    );
    stump.position.set(definition.x, definition.ground + 0.2, definition.z);
  } else if (definition.kind === "christmas-ornament") {
    tilt.add(buildChristmasOrnamentMesh());
  } else if (definition.kind === "christmas-snow-boulder") {
    tilt.add(buildChristmasSnowBoulderMesh());
  } else if (definition.kind === "christmas-cracker-barrel") {
    tilt.add(buildChristmasCrackerBarrelMesh());
  } else if (definition.kind === "christmas-gift-crate") {
    tilt.add(buildChristmasGiftCrateMesh());
  } else if (definition.kind === "christmas-cocoa-cart") {
    tilt.add(buildChristmasCocoaCartMesh());
  } else if (definition.kind === "cookie") {
    tilt.add(buildCookieMesh());
  } else if (definition.kind === "cracker") {
    tilt.add(buildCrackerMesh());
  } else if (definition.kind === "fruit") {
    tilt.add(buildFruitMesh());
  } else if (definition.kind === "skull") {
    tilt.add(buildSkullMesh(1));
  } else if (definition.kind === "supply-crate") {
    mesh(
      new T.BoxGeometry(1.5, 1.8, 1.5),
      new T.MeshStandardMaterial({ color: 0x3a6ea5, roughness: 0.6, metalness: 0.3 }),
    );
    const stripe = new T.MeshStandardMaterial({ color: 0xf2c200, roughness: 0.5 });
    for (const y of [-0.6, 0.6])
      mesh(new T.BoxGeometry(1.54, 0.16, 1.54), stripe).position.y = y;
    mesh(
      new T.BoxGeometry(0.5, 0.5, 0.06),
      new T.MeshStandardMaterial({
        color: 0x4ff5e0, roughness: 0.3,
        emissive: 0x2a9a8a, emissiveIntensity: 1.2,
      }),
    ).position.set(0, 0.2, 0.78);
  } else if (definition.kind === "oxygen-tank") {
    const tankMat = new T.MeshStandardMaterial({ color: 0x2a9a8a, roughness: 0.35, metalness: 0.7 });
    mesh(new T.CylinderGeometry(0.55, 0.55, 1.6, 20), tankMat);
    mesh(new T.SphereGeometry(0.55, 20, 12), tankMat).position.y = 0.8;
    const valveMat = new T.MeshStandardMaterial({ color: 0xd8dce5, roughness: 0.3, metalness: 0.8 });
    mesh(new T.CylinderGeometry(0.12, 0.12, 0.5, 10), valveMat).position.y = 1.4;
    const wheel = mesh(new T.TorusGeometry(0.22, 0.05, 8, 16), valveMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.y = 1.65;
  } else if (definition.kind === "idol-totem") {
    const stone = new T.MeshStandardMaterial({ color: 0x9a917f, roughness: 0.8 });
    mesh(new T.BoxGeometry(1.1, 0.4, 1.1), stone).position.y = -0.7;
    mesh(new T.CylinderGeometry(0.45, 0.55, 1.4, 16), stone);
    mesh(new T.SphereGeometry(0.5, 20, 14), stone).position.y = 0.9;
    const gold = new T.MeshStandardMaterial({ color: 0xd8a833, roughness: 0.3, metalness: 0.8 });
    for (const x of [-0.18, 0.18])
      mesh(new T.SphereGeometry(0.09, 12, 8), gold).position.set(x, 0.95, 0.44);
  } else if (definition.kind === "torch-post") {
    const wood = new T.MeshStandardMaterial({ color: 0x5a4128, roughness: 0.85 });
    mesh(new T.CylinderGeometry(0.12, 0.16, 1.8, 12), wood);
    mesh(new T.CylinderGeometry(0.3, 0.2, 0.35, 14), wood).position.y = 1.0;
    mesh(
      new T.ConeGeometry(0.22, 0.55, 14),
      new T.MeshStandardMaterial({ color: 0xffb03a, emissive: 0xff7a1a, emissiveIntensity: 1.6, roughness: 0.4 }),
    ).position.y = 1.4;
  } else if (definition.kind === "tnt-crate") {
    const red = new T.MeshStandardMaterial({ color: 0x8a2a1e, roughness: 0.7 });
    mesh(new T.BoxGeometry(1.2, 1.2, 1.2), red);
    const cream = new T.MeshStandardMaterial({ color: 0xf2ede0, roughness: 0.7 });
    mesh(new T.BoxGeometry(1.24, 0.28, 1.24), cream);
    for (const z of [-0.62, 0.62])
      mesh(new T.BoxGeometry(0.5, 0.5, 0.06), cream).position.set(0, 0.1, z);
  } else if (definition.kind === "wanted-sign") {
    const wood = new T.MeshStandardMaterial({ color: 0x6b4a26, roughness: 0.85 });
    mesh(new T.CylinderGeometry(0.1, 0.12, 2.0, 10), wood).position.y = -0.2;
    mesh(new T.BoxGeometry(1.4, 1.0, 0.1), new T.MeshStandardMaterial({ color: 0xe8dcc2, roughness: 0.8 })).position.y = 0.7;
    mesh(new T.BoxGeometry(0.9, 0.16, 0.12), wood).position.y = 0.95;
    mesh(new T.CircleGeometry(0.28, 20), new T.MeshStandardMaterial({ color: 0x4a3018, roughness: 0.8 })).position.set(0, 0.55, 0.06);
  } else if (definition.kind === "powder-keg") {
    const oak = new T.MeshStandardMaterial({ color: 0x4a3018, roughness: 0.85 });
    mesh(new T.CylinderGeometry(0.6, 0.6, 1.3, 20), oak);
    const iron = new T.MeshStandardMaterial({ color: 0x2b2f34, roughness: 0.5, metalness: 0.7 });
    for (const y of [-0.4, 0.4]) {
      const hoop = mesh(new T.TorusGeometry(0.61, 0.05, 8, 28), iron);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = y;
    }
    mesh(new T.SphereGeometry(0.12, 12, 8), iron).position.y = 0.75;
  } else if (definition.kind === "ball-stack") {
    const iron = new T.MeshStandardMaterial({ color: 0x2b2f34, roughness: 0.45, metalness: 0.75 });
    mesh(new T.BoxGeometry(1.6, 0.25, 1.6), new T.MeshStandardMaterial({ color: 0x6b4a26, roughness: 0.85 })).position.y = -0.75;
    for (const [x, z] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]] as const)
      mesh(new T.SphereGeometry(0.34, 20, 14), iron).position.set(x, -0.3, z);
    mesh(new T.SphereGeometry(0.34, 20, 14), iron).position.y = 0.32;
  } else if (definition.kind === "kite") {
    mesh(new T.CylinderGeometry(0.08, 0.1, 1.8, 10), new T.MeshStandardMaterial({ color: 0x8a8fa0, roughness: 0.6 })).position.y = -0.3;
    const cloth = new T.MeshStandardMaterial({ color: 0xff3b5c, roughness: 0.5, side: T.DoubleSide });
    const diamond = mesh(new T.PlaneGeometry(1.3, 1.3), cloth);
    diamond.position.y = 1.1;
    diamond.rotation.z = Math.PI / 4;
    const stripe = mesh(
      new T.BoxGeometry(0.18, 1.1, 0.04),
      new T.MeshStandardMaterial({ color: 0x2b7de2, roughness: 0.5 }),
    );
    stripe.position.y = 1.1;
    stripe.rotation.z = Math.PI / 4;
  } else if (definition.kind === "wind-chime") {
    const steel = new T.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.4, metalness: 0.7 });
    mesh(new T.CylinderGeometry(0.08, 0.1, 2.0, 10), steel);
    mesh(new T.CylinderGeometry(0.4, 0.4, 0.12, 20), steel).position.y = 0.7;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      mesh(new T.CylinderGeometry(0.05, 0.05, 0.7, 8), steel).position.set(Math.cos(a) * 0.3, 0.25, Math.sin(a) * 0.3);
    }
    mesh(
      new T.SphereGeometry(0.12, 14, 10),
      new T.MeshStandardMaterial({ color: 0xd8a833, roughness: 0.3, metalness: 0.8 }),
    ).position.y = -0.2;
  } else if (definition.kind === "quintain") {
    const wood = new T.MeshStandardMaterial({ color: 0x6b4a26, roughness: 0.85 });
    mesh(new T.CylinderGeometry(0.14, 0.18, 2.0, 12), wood);
    const arm = mesh(new T.BoxGeometry(1.6, 0.14, 0.14), wood);
    arm.position.y = 0.7;
    mesh(new T.BoxGeometry(0.5, 0.7, 0.1), new T.MeshStandardMaterial({ color: 0x9a1f2e, roughness: 0.6 })).position.set(0.7, 0.7, 0);
    mesh(new T.SphereGeometry(0.16, 14, 10), new T.MeshStandardMaterial({ color: 0xd8a833, roughness: 0.3, metalness: 0.8 })).position.set(-0.7, 0.7, 0);
  } else if (definition.kind === "hay-bale") {
    mesh(
      new T.CylinderGeometry(0.65, 0.65, 1.2, 24),
      new T.MeshStandardMaterial({ color: 0xc9a84a, roughness: 0.95 }),
    );
    const twine = new T.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.9 });
    for (const y of [-0.35, 0.35]) {
      const band = mesh(new T.TorusGeometry(0.66, 0.04, 8, 32), twine);
      band.rotation.x = Math.PI / 2;
      band.position.y = y;
    }
  } else if (definition.kind === "holo-sign") {
    const dark = new T.MeshStandardMaterial({ color: 0x14161c, roughness: 0.6 });
    mesh(new T.CylinderGeometry(0.12, 0.16, 1.6, 12), dark).position.y = -0.4;
    mesh(
      new T.BoxGeometry(1.5, 0.9, 0.08),
      new T.MeshStandardMaterial({ color: 0x29e6ff, emissive: 0x29e6ff, emissiveIntensity: 1.8, roughness: 0.3 }),
    ).position.y = 0.7;
    mesh(new T.BoxGeometry(0.9, 0.12, 0.1),
      new T.MeshStandardMaterial({ color: 0xff2a7a, emissive: 0xff2a7a, emissiveIntensity: 1.8, roughness: 0.3 })).position.y = 0.7;
  } else if (definition.kind === "parking-meter") {
    mesh(new T.CylinderGeometry(0.09, 0.11, 1.2, 12), new T.MeshStandardMaterial({ color: 0x3a3f45, roughness: 0.5, metalness: 0.7 })).position.y = -0.3;
    mesh(new T.BoxGeometry(0.45, 0.6, 0.3), new T.MeshStandardMaterial({ color: 0x8a8fa0, roughness: 0.4, metalness: 0.7 })).position.y = 0.6;
    mesh(
      new T.SphereGeometry(0.1, 14, 10),
      new T.MeshStandardMaterial({ color: 0x2b7de2, emissive: 0x2b7de2, emissiveIntensity: 2, roughness: 0.3 }),
    ).position.set(0, 0.75, 0.16);
  } else if (definition.kind === "paper-lantern") {
    const wood = new T.MeshStandardMaterial({ color: 0x4a3428, roughness: 0.85 });
    mesh(new T.CylinderGeometry(0.09, 0.12, 1.9, 12), wood).position.y = -0.25;
    const shade = mesh(
      new T.SphereGeometry(0.55, 24, 18),
      new T.MeshStandardMaterial({ color: 0xf2ede0, emissive: 0xffb03a, emissiveIntensity: 0.9, roughness: 0.6 }),
    );
    shade.position.y = 0.85;
    shade.scale.set(1, 1.25, 1);
    mesh(new T.CylinderGeometry(0.2, 0.28, 0.18, 16), wood).position.y = 1.6;
    mesh(new T.CylinderGeometry(0.2, 0.28, 0.18, 16), wood).position.y = 0.1;
    for (const y of [0.45, 0.85, 1.25]) {
      const rib = mesh(new T.TorusGeometry(0.56, 0.025, 8, 28), wood);
      rib.rotation.x = Math.PI / 2;
      rib.position.y = y;
    }
  } else if (definition.kind === "koi-nobori") {
    const wood = new T.MeshStandardMaterial({ color: 0x4a3428, roughness: 0.85 });
    mesh(new T.CylinderGeometry(0.1, 0.13, 3.4, 12), wood).position.y = 0.4;
    mesh(new T.SphereGeometry(0.16, 16, 12), wood).position.y = 2.15;
    const sock = mesh(
      new T.CylinderGeometry(0.42, 0.3, 1.5, 20, 1, true),
      new T.MeshStandardMaterial({ color: 0xe86a1d, roughness: 0.6, side: T.DoubleSide }),
    );
    sock.rotation.z = Math.PI / 2 - 0.12;
    sock.position.set(0.85, 1.7, 0);
    const mouth = mesh(new T.TorusGeometry(0.42, 0.05, 8, 24), wood);
    mouth.rotation.y = Math.PI / 2;
    mouth.position.set(0.12, 1.79, 0);
    const tail = mesh(
      new T.ConeGeometry(0.3, 0.7, 4),
      new T.MeshStandardMaterial({ color: 0xf2ede0, roughness: 0.6, side: T.DoubleSide }),
    );
    tail.rotation.z = -Math.PI / 2;
    tail.position.set(1.9, 1.63, 0);
    for (const z of [-0.3, 0.3]) {
      mesh(new T.SphereGeometry(0.07, 12, 8), new T.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.4 })).position.set(
        0.45, 1.85, z,
      );
    }
  } else if (definition.kind === "corn-stalk") {
    const leaf = new T.MeshStandardMaterial({ color: 0x3f7a2a, roughness: 0.8, side: T.DoubleSide });
    mesh(new T.CylinderGeometry(0.07, 0.1, 2.6, 10), leaf).position.y = 0.4;
    for (let i = 0; i < 4; i++) {
      const leaflet = mesh(new T.PlaneGeometry(0.45, 1.3), leaf);
      const a = (i / 4) * Math.PI * 2;
      leaflet.position.set(Math.cos(a) * 0.35, 1 + (i % 2) * 0.5, Math.sin(a) * 0.35);
      leaflet.rotation.set(0.5, a, 0.3);
    }
    mesh(new T.CapsuleGeometry(0.16, 0.5, 6, 12), new T.MeshStandardMaterial({ color: 0xc9a84a, roughness: 0.7 })).position.set(
      0.2, 1.3, 0,
    );
    const tassel = mesh(new T.ConeGeometry(0.2, 0.6, 10), new T.MeshStandardMaterial({ color: 0xc9a84a, roughness: 0.8 }));
    tassel.rotation.x = Math.PI;
    tassel.position.y = 1.95;
  } else if (definition.kind === "milk-churn") {
    const tin = new T.MeshStandardMaterial({ color: 0xb9c2c9, roughness: 0.35, metalness: 0.75 });
    mesh(new T.CylinderGeometry(0.34, 0.42, 1.1, 20), tin).position.y = -0.15;
    mesh(new T.CylinderGeometry(0.2, 0.3, 0.35, 20), tin).position.y = 0.55;
    mesh(new T.CylinderGeometry(0.24, 0.24, 0.12, 20), tin).position.y = 0.78;
    for (const y of [-0.3, 0.15]) {
      const hoop = mesh(new T.TorusGeometry(0.4, 0.035, 8, 28), new T.MeshStandardMaterial({ color: 0x3a3f45, roughness: 0.5, metalness: 0.7 }));
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = y;
    }
  } else if (definition.kind === "pearl-orb") {
    const dish = new T.MeshStandardMaterial({ color: 0xb87a9a, roughness: 0.6 });
    const cup = mesh(new T.SphereGeometry(0.75, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), dish);
    cup.rotation.x = Math.PI;
    cup.position.y = 0.45;
    mesh(new T.CylinderGeometry(0.3, 0.45, 0.3, 16), dish).position.y = -0.35;
    mesh(
      new T.SphereGeometry(0.45, 28, 20),
      new T.MeshStandardMaterial({ color: 0xf2ede8, roughness: 0.2, metalness: 0.35, emissive: 0x6ac8ff, emissiveIntensity: 0.35 }),
    ).position.y = 0.35;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      mesh(new T.SphereGeometry(0.09, 10, 8), new T.MeshStandardMaterial({ color: 0xbfe8ff, roughness: 0.2 })).position.set(
        Math.cos(a) * 0.7, 0.5, Math.sin(a) * 0.7,
      );
    }
  } else if (definition.kind === "kelp-bundle") {
    const kelp = new T.MeshStandardMaterial({ color: 0x2e7a4a, roughness: 0.75, side: T.DoubleSide });
    mesh(new T.CylinderGeometry(0.3, 0.4, 0.4, 12), new T.MeshStandardMaterial({ color: 0x5a5e63, roughness: 0.9 })).position.y = -0.7;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const stalk = mesh(new T.CylinderGeometry(0.06, 0.09, 2.4, 8), kelp);
      stalk.position.set(Math.cos(a) * 0.22, 0.5, Math.sin(a) * 0.22);
      stalk.rotation.set(Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18);
      const blade = mesh(new T.PlaneGeometry(0.4, 1.2), kelp);
      blade.position.set(Math.cos(a) * 0.45, 1.3 + (i % 2) * 0.4, Math.sin(a) * 0.45);
      blade.rotation.set(0.4, a, 0.25);
      mesh(new T.SphereGeometry(0.11, 12, 8), new T.MeshStandardMaterial({ color: 0xc9d46a, roughness: 0.5 })).position.set(
        Math.cos(a) * 0.3, 1.9, Math.sin(a) * 0.3,
      );
    }
  } else if (definition.kind === "dew-drop") {
    const leaf = new T.MeshStandardMaterial({ color: 0x3f8a2a, roughness: 0.7, side: T.DoubleSide });
    const pad = mesh(new T.SphereGeometry(0.8, 20, 12), leaf);
    pad.scale.set(1.2, 0.25, 1);
    pad.position.y = -0.2;
    mesh(new T.CylinderGeometry(0.12, 0.2, 0.5, 10), leaf).position.y = -0.55;
    const drop = mesh(
      new T.SphereGeometry(0.5, 28, 20),
      new T.MeshStandardMaterial({ color: 0x9fd4e8, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.85, emissive: 0x2a7ab8, emissiveIntensity: 0.3 }),
    );
    drop.scale.set(1, 1.3, 1);
    drop.position.y = 0.45;
    mesh(new T.SphereGeometry(0.12, 12, 8), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1 })).position.set(
      -0.18, 0.7, 0.3,
    );
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      mesh(new T.SphereGeometry(0.08, 10, 8), new T.MeshStandardMaterial({ color: 0xbfe8ff, roughness: 0.15 })).position.set(
        Math.cos(a) * 0.85, -0.05, Math.sin(a) * 0.85,
      );
    }
  } else if (definition.kind === "pollen-puff") {
    const stem = new T.MeshStandardMaterial({ color: 0x4da63a, roughness: 0.75, side: T.DoubleSide });
    mesh(new T.CylinderGeometry(0.25, 0.35, 0.4, 12), new T.MeshStandardMaterial({ color: 0x4a3018, roughness: 0.9 })).position.y = -0.7;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const stalk = mesh(new T.CylinderGeometry(0.05, 0.08, 2.2, 8), stem);
      stalk.position.set(Math.cos(a) * 0.2, 0.4, Math.sin(a) * 0.2);
      stalk.rotation.set(Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2);
      mesh(new T.SphereGeometry(0.28, 16, 12), new T.MeshStandardMaterial({ color: 0xe8c53a, roughness: 0.5, emissive: 0xa87818, emissiveIntensity: 0.4 })).position.set(
        Math.cos(a) * 0.42, 1.5 + (i % 2) * 0.35, Math.sin(a) * 0.42,
      );
      const blade = mesh(new T.PlaneGeometry(0.35, 1), stem);
      blade.position.set(Math.cos(a) * 0.4, 0.9 + (i % 2) * 0.3, Math.sin(a) * 0.4);
      blade.rotation.set(0.4, a, 0.25);
    }
  } else if (definition.kind === "loose-cog") {
    const brass = new T.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.35, metalness: 0.8 });
    const dark = new T.MeshStandardMaterial({ color: 0x5a5e63, roughness: 0.6, metalness: 0.6 });
    mesh(new T.CylinderGeometry(0.3, 0.4, 0.3, 12), dark).position.y = -0.65;
    const wheel = mesh(new T.CylinderGeometry(0.62, 0.62, 0.22, 24), brass);
    wheel.rotation.x = Math.PI / 2 - 0.25;
    wheel.position.y = 0.35;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const tooth = mesh(new T.BoxGeometry(0.16, 0.16, 0.22), brass);
      tooth.position.set(Math.cos(a) * 0.68, 0.35 + Math.sin(a) * 0.68 * 0.97, Math.sin(a) * 0.17);
      tooth.rotation.z = a;
    }
    const hub = mesh(new T.CylinderGeometry(0.16, 0.16, 0.3, 16), dark);
    hub.rotation.x = Math.PI / 2 - 0.25;
    hub.position.y = 0.35;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const bolt = mesh(new T.SphereGeometry(0.06, 10, 8), dark);
      bolt.position.set(Math.cos(a) * 0.36, 0.35 + Math.sin(a) * 0.35, 0.14);
    }
  } else if (definition.kind === "mainspring-coil") {
    const steel = new T.MeshStandardMaterial({ color: 0x8a8fa0, roughness: 0.3, metalness: 0.85 });
    const brass = new T.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.4, metalness: 0.7 });
    mesh(new T.CylinderGeometry(0.35, 0.45, 0.3, 14), brass).position.y = -0.75;
    mesh(new T.CylinderGeometry(0.12, 0.12, 2.2, 10), new T.MeshStandardMaterial({ color: 0x3a3f45, roughness: 0.5, metalness: 0.7 })).position.y = 0.4;
    for (let i = 0; i < 7; i++) {
      const ring = mesh(new T.TorusGeometry(0.42 - i * 0.015, 0.06, 8, 28), steel);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -0.45 + i * 0.28;
    }
    const cap = mesh(new T.CylinderGeometry(0.2, 0.2, 0.18, 14), brass);
    cap.position.y = 1.6;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      mesh(new T.SphereGeometry(0.07, 10, 8), steel).position.set(
        Math.cos(a) * 0.42, 1.1, Math.sin(a) * 0.42,
      );
    }
  } else if (definition.kind === "wall-piece") {
    // Toy-brick wall panel: studs along the top edge, color cycled by id so
    // long walls read as mixed bricks. Matches the 3x3x0.6 collider.
    const palette = [0xd23b3b, 0x2f6fd6, 0xf2c200, 0x35a852];
    const hash = [...definition.id].reduce((a, c) => a + c.charCodeAt(0), 0);
    const brick = new T.MeshStandardMaterial({
      color: palette[hash % palette.length],
      roughness: 0.45,
      metalness: 0.05,
    });
    mesh(new T.BoxGeometry(3, 3, 0.6), brick);
    for (const x of [-1, 0, 1]) {
      const stud = mesh(new T.CylinderGeometry(0.28, 0.28, 0.3, 16), brick);
      stud.position.set(x, 1.65, 0);
    }
    const stripe = mesh(
      new T.BoxGeometry(3.02, 0.3, 0.62),
      new T.MeshStandardMaterial({ color: 0xf4f1e6, roughness: 0.5 }),
    );
    stripe.position.y = -0.8;
  } else if (definition.kind === "cookie-crumb") {
    const dough = new T.MeshStandardMaterial({ color: 0xc98a4a, roughness: 0.7 });
    const chip = new T.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.5 });
    const cookie = mesh(new T.CylinderGeometry(0.55, 0.6, 0.28, 18), dough);
    cookie.rotation.x = 0.2;
    cookie.position.y = 0.1;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      mesh(new T.SphereGeometry(0.09, 10, 8), chip).position.set(
        Math.cos(a) * 0.35, 0.26, Math.sin(a) * 0.35,
      );
    }
    mesh(new T.SphereGeometry(0.16, 10, 8), dough).position.set(0.7, -0.5, 0.3);
    mesh(new T.SphereGeometry(0.12, 10, 8), dough).position.set(-0.6, -0.55, -0.2);
  } else if (definition.kind === "sugar-cube") {
    const sugar = new T.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.85 });
    const sparkle = new T.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.2, metalness: 0.1,
      emissive: 0xd8ecff, emissiveIntensity: 0.5,
    });
    mesh(new T.BoxGeometry(0.9, 0.9, 0.9), sugar).position.y = 0.2;
    mesh(new T.BoxGeometry(0.92, 0.15, 0.92), sparkle).position.y = 0.55;
    mesh(new T.BoxGeometry(0.5, 0.5, 0.5), sugar).position.set(0.65, -0.45, 0.4);
    mesh(new T.BoxGeometry(0.35, 0.35, 0.35), sugar).position.set(-0.6, -0.55, -0.3);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      mesh(new T.SphereGeometry(0.06, 8, 6), sparkle).position.set(
        Math.cos(a) * 0.3, 0.68, Math.sin(a) * 0.3,
      );
    }
  } else if (definition.kind === "data-chip") {
    const die = new T.MeshStandardMaterial({ color: 0x101418, roughness: 0.4, metalness: 0.5 });
    const pin = new T.MeshStandardMaterial({ color: 0xd8a428, roughness: 0.3, metalness: 0.85 });
    const glow = new T.MeshStandardMaterial({
      color: 0x39f26a, roughness: 0.3, emissive: 0x39f26a, emissiveIntensity: 1.4,
    });
    mesh(new T.BoxGeometry(0.9, 0.25, 0.9), die).position.y = 0.1;
    mesh(new T.BoxGeometry(0.4, 0.28, 0.4), glow).position.y = 0.12;
    for (const side of [-1, 1])
      for (let i = 0; i < 4; i++) {
        mesh(new T.BoxGeometry(0.12, 0.12, 0.3), pin).position.set(
          side * 0.5, 0.02, -0.3 + i * 0.2,
        );
        mesh(new T.BoxGeometry(0.3, 0.12, 0.12), pin).position.set(
          -0.3 + i * 0.2, 0.02, side * 0.5,
        );
      }
    mesh(new T.SphereGeometry(0.14, 10, 8), die).position.set(0.6, -0.5, 0.3);
    mesh(new T.SphereGeometry(0.1, 10, 8), die).position.set(-0.55, -0.55, -0.25);
  } else if (definition.kind === "pixel-cube") {
    const voxel = new T.MeshStandardMaterial({
      color: 0x22d8ff, roughness: 0.35, emissive: 0x22d8ff, emissiveIntensity: 0.9,
    });
    const glitch = new T.MeshStandardMaterial({
      color: 0xff2ad8, roughness: 0.35, emissive: 0xff2ad8, emissiveIntensity: 0.9,
    });
    mesh(new T.BoxGeometry(0.9, 0.9, 0.9), voxel).position.y = 0.2;
    mesh(new T.BoxGeometry(0.92, 0.2, 0.92), glitch).position.y = 0.55;
    mesh(new T.BoxGeometry(0.45, 0.45, 0.45), glitch).position.set(0.65, -0.45, 0.4);
    mesh(new T.BoxGeometry(0.3, 0.3, 0.3), voxel).position.set(-0.6, -0.55, -0.3);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      mesh(new T.BoxGeometry(0.12, 0.12, 0.12), i % 2 ? voxel : glitch).position.set(
        Math.cos(a) * 0.62, 0.2, Math.sin(a) * 0.62,
      );
    }
  } else if (definition.kind === "canopic-jar") {
    const clay = new T.MeshStandardMaterial({ color: 0xd8b878, roughness: 0.7 });
    const dark = new T.MeshStandardMaterial({ color: 0xa8824e, roughness: 0.75 });
    const lapis = new T.MeshStandardMaterial({ color: 0x1c4ae8, roughness: 0.5 });
    const gold = new T.MeshStandardMaterial({ color: 0xd8a428, roughness: 0.35, metalness: 0.8 });
    mesh(new T.CylinderGeometry(0.55, 0.4, 1.1, 20), clay).position.y = 0.1;
    mesh(new T.CylinderGeometry(0.62, 0.62, 0.18, 20), dark).position.y = -0.35;
    mesh(new T.CylinderGeometry(0.45, 0.55, 0.25, 20), dark).position.y = 0.75;
    mesh(new T.SphereGeometry(0.42, 20, 14), clay).position.y = 1.05;
    mesh(new T.BoxGeometry(0.5, 0.3, 0.1), lapis).position.set(0, 1.05, 0.36);
    const bandHigh = mesh(new T.TorusGeometry(0.56, 0.07, 10, 28), gold);
    bandHigh.position.y = 0.35;
    bandHigh.rotation.x = Math.PI / 2;
    const bandLow = mesh(new T.TorusGeometry(0.5, 0.06, 10, 28), gold);
    bandLow.position.y = -0.1;
    bandLow.rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      mesh(new T.SphereGeometry(0.12, 12, 8), lapis).position.set(
        Math.cos(a) * 0.56, 0.0, Math.sin(a) * 0.56,
      );
    }
    mesh(new T.SphereGeometry(0.16, 12, 8), clay).position.set(0.7, -0.5, 0.3);
    mesh(new T.SphereGeometry(0.12, 12, 8), clay).position.set(-0.65, -0.55, -0.25);
  } else if (definition.kind === "scarab-idol") {
    const shell = new T.MeshStandardMaterial({ color: 0x1a8a5a, roughness: 0.35, metalness: 0.6 });
    const gold = new T.MeshStandardMaterial({ color: 0xd8a428, roughness: 0.3, metalness: 0.85 });
    const dark = new T.MeshStandardMaterial({ color: 0x0a4a32, roughness: 0.5 });
    mesh(new T.BoxGeometry(1.1, 0.25, 1.1), dark).position.y = -0.35;
    const body = mesh(new T.SphereGeometry(0.5, 20, 14), shell);
    body.position.y = 0.15;
    body.scale.set(1, 0.7, 1.3);
    mesh(new T.SphereGeometry(0.24, 16, 12), shell).position.set(0, 0.1, 0.7);
    for (const side of [-1, 1]) {
      const wing = mesh(new T.BoxGeometry(0.1, 0.35, 0.9), gold);
      wing.position.set(side * 0.5, 0.3, 0);
      wing.rotation.z = side * 0.5;
      for (let l = 0; l < 3; l++) {
        const leg = mesh(new T.CylinderGeometry(0.05, 0.07, 0.6, 8), dark);
        leg.position.set(side * 0.6, -0.1, -0.3 + l * 0.3);
        leg.rotation.z = side * 0.9;
      }
    }
    mesh(new T.SphereGeometry(0.16, 14, 10), gold).position.set(0, 0.55, -0.2);
    mesh(new T.SphereGeometry(0.1, 10, 8), shell).position.set(0.55, -0.45, 0.35);
    mesh(new T.SphereGeometry(0.08, 10, 8), gold).position.set(-0.5, -0.5, -0.3);
  } else {
    const h = definition.kind === "trash" ? 1.3 : 1.4,
      r = definition.kind === "trash" ? 0.48 : 0.5;
    mesh(new T.CylinderGeometry(r, r, h, 24));
    const dark = new T.MeshStandardMaterial({
      color: 0x293431,
      metalness: 0.65,
      roughness: 0.6,
    });
    for (const y of [-h * 0.35, h * 0.35]) {
      const ring = mesh(new T.TorusGeometry(r + 0.015, 0.035, 8, 24), dark);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
    }
    if (definition.kind === "trash") {
      const lid = mesh(new T.CylinderGeometry(0.51, 0.51, 0.08, 24), dark);
      lid.position.y = h / 2;
      lid.name = "trash-lid";
    } else {
      const band = mesh(
        new T.CylinderGeometry(r + 0.005, r + 0.005, 0.23, 24),
        new T.MeshStandardMaterial({ color: 0xd5b869 }),
      );
      band.position.y = 0;
    }
  }
  const flame = flameMaterial();
  for (let i = 0; i < 5; i++) {
    const f = mesh(new T.PlaneGeometry(1.9, 4.6), flame, fire);
    f.position.y = 1.6;
    f.castShadow = false;
    f.receiveShadow = false;
    f.rotation.y = (i * Math.PI) / 5;
  }
  fire.visible = false;
  return { scene, root, fire };
}

export function buildGravestoneMesh(seed = 0) {
  const group = new T.Group();
  group.rotation.y =
    (((seed * 0.7) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const stone = new T.MeshStandardMaterial({
    color: [0x9aa0a3, 0x8f979b, 0xa5abae, 0x7d8478, 0x99a092][seed % 5],
    roughness: 0.95,
  });
  const moss = new T.MeshStandardMaterial({ color: 0x4a5d33, roughness: 1 });
  const dark = new T.MeshStandardMaterial({ color: 0x3a4043, roughness: 1 });
  const slab = (
    geometry: T.BufferGeometry,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
  ) => {
    const m = new T.Mesh(geometry, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };
  slab(new T.BoxGeometry(1.6, 0.25, 0.8), dark, 0, -0.775, 0);
  slab(new T.BoxGeometry(1.15, 1.05, 0.45), stone, 0, -0.125, 0);
  slab(
    new T.SphereGeometry(0.55, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    stone,
    0,
    0.4,
    0,
  );
  slab(new T.BoxGeometry(0.7, 0.5, 0.06), dark, 0, 0, 0.24);
  for (let i = 0; i < 3; i++)
    slab(
      new T.BoxGeometry(0.5 - i * 0.08, 0.05, 0.02),
      stone,
      0,
      0.1 - i * 0.14,
      0.28,
    );
  if (seed % 3 === 0)
    slab(new T.BoxGeometry(0.5, 0.3, 0.06), moss, 0.3, -0.45, 0.22);
  return group;
}
function candyPart(
  group: T.Group,
  geometry: T.BufferGeometry,
  material: T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const m = new T.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  group.add(m);
  return m;
}

/** Glossy red apple on a stick (pumpkin precedent: light roller). */
export function buildCandyAppleMesh() {
  const group = new T.Group();
  candyPart(
    group,
    new T.SphereGeometry(0.7, 24, 18),
    new T.MeshStandardMaterial({ color: 0xc81f2e, roughness: 0.25 }),
  );
  candyPart(
    group,
    new T.CylinderGeometry(0.06, 0.06, 0.9, 10),
    new T.MeshStandardMaterial({ color: 0x7a5230, roughness: 0.9 }),
    0,
    0.85,
    0,
  );
  const leaf = candyPart(
    group,
    new T.SphereGeometry(0.16, 10, 8),
    new T.MeshStandardMaterial({ color: 0x3fa34d, roughness: 0.7 }),
    0.16,
    1.15,
    0,
  );
  leaf.scale.set(1.4, 0.4, 0.7);
  const drizzle = candyPart(
    group,
    new T.TorusGeometry(0.45, 0.05, 8, 24),
    new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }),
    0,
    0.35,
    0,
  );
  drizzle.rotation.x = Math.PI / 2 - 0.3;
  const sprinkleColors = [0xffd94d, 0x4fb8ff, 0xffffff, 0x9ae06a, 0xc86ae0];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const s = candyPart(
      group,
      new T.BoxGeometry(0.12, 0.05, 0.05),
      new T.MeshStandardMaterial({
        color: sprinkleColors[i % sprinkleColors.length],
        roughness: 0.4,
      }),
      Math.cos(a) * 0.62,
      0.1 + (i % 3) * 0.2,
      Math.sin(a) * 0.62,
    );
    s.rotation.y = a;
  }
  return group;
}

/** Sugar-crusted gumdrop boulder (skull precedent: bouncy roller). */
export function buildGumdropBoulderMesh() {
  const group = new T.Group();
  const gum = new T.MeshStandardMaterial({
    color: 0x2fae5f,
    roughness: 0.35,
  });
  candyPart(group, new T.CylinderGeometry(0.55, 0.8, 0.9, 20), gum, 0, -0.2, 0);
  candyPart(
    group,
    new T.SphereGeometry(0.55, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    gum,
    0,
    0.25,
    0,
  );
  const sugar = new T.MeshStandardMaterial({
    color: 0xf2fbff,
    roughness: 0.2,
  });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const dome = i % 2 === 0;
    candyPart(
      group,
      new T.BoxGeometry(0.12, 0.12, 0.12),
      sugar,
      Math.cos(a) * (dome ? 0.35 : 0.72),
      dome ? 0.55 + (i % 3) * 0.08 : -0.35 + (i % 3) * 0.25,
      Math.sin(a) * (dome ? 0.35 : 0.72),
    );
  }
  return group;
}

/** Wooden barrel with peppermint hoops (barrel precedent: heavy, ignites). */
export function buildPeppermintBarrelMesh() {
  const group = new T.Group();
  candyPart(
    group,
    new T.CylinderGeometry(0.5, 0.5, 1.4, 24),
    new T.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.8 }),
  );
  const red = new T.MeshStandardMaterial({ color: 0xd42a2a, roughness: 0.4 });
  const white = new T.MeshStandardMaterial({ color: 0xf6f2ea, roughness: 0.4 });
  for (const y of [-0.45, 0, 0.45]) {
    for (const [dy, m] of [[-0.05, red], [0.05, white]] as const) {
      const hoop = candyPart(
        group,
        new T.TorusGeometry(0.51, 0.045, 8, 28),
        m,
        0,
        y + dy,
        0,
      );
      hoop.rotation.x = Math.PI / 2;
    }
  }
  candyPart(
    group,
    new T.CylinderGeometry(0.5, 0.5, 0.08, 24),
    new T.MeshStandardMaterial({ color: 0xf6f2ea, roughness: 0.5 }),
    0,
    0.74,
    0,
  );
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    candyPart(
      group,
      new T.BoxGeometry(0.18, 0.04, 0.1),
      red,
      Math.cos(a) * 0.28,
      0.78,
      Math.sin(a) * 0.28,
    );
  }
  candyPart(
    group,
    new T.CylinderGeometry(0.05, 0.05, 0.5, 10),
    white,
    0.2,
    1.05,
    0,
  );
  const hook = candyPart(
    group,
    new T.TorusGeometry(0.12, 0.05, 8, 16, Math.PI),
    red,
    0.2,
    1.3,
    0,
  );
  hook.rotation.z = Math.PI / 2;
  return group;
}

/** Slatted crate of chocolate bars (gravestone precedent: breaks, rubble). */
export function buildChocolateCrateMesh() {
  const group = new T.Group();
  const wood = new T.MeshStandardMaterial({ color: 0x6e4a26, roughness: 0.85 });
  const darkWood = new T.MeshStandardMaterial({
    color: 0x4e3319,
    roughness: 0.9,
  });
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      candyPart(
        group,
        new T.BoxGeometry(0.18, 1.8, 0.18),
        darkWood,
        sx * 0.61,
        0,
        sz * 0.61,
      );
  for (const y of [-0.45, 0.45]) {
    for (const sz of [-1, 1])
      candyPart(
        group,
        new T.BoxGeometry(1.4, 0.3, 0.1),
        wood,
        0,
        y,
        sz * 0.65,
      );
    for (const sx of [-1, 1])
      candyPart(
        group,
        new T.BoxGeometry(0.1, 0.3, 1.4),
        wood,
        sx * 0.65,
        y,
        0,
      );
  }
  candyPart(group, new T.BoxGeometry(1.4, 0.15, 1.4), darkWood, 0, -0.82, 0);
  const choco = new T.MeshStandardMaterial({ color: 0x3d2312, roughness: 0.5 });
  const foil = new T.MeshStandardMaterial({
    color: 0xd5a869,
    roughness: 0.35,
    metalness: 0.5,
  });
  const bars: Array<[number, number, T.Material]> = [
    [-0.32, -0.32, choco],
    [0.32, -0.32, foil],
    [-0.32, 0.32, foil],
    [0.32, 0.32, choco],
  ];
  for (const [x, z, m] of bars) {
    candyPart(group, new T.BoxGeometry(0.5, 0.25, 0.5), m, x, 0.55, z);
    candyPart(group, new T.BoxGeometry(0.2, 0.1, 0.2), m, x, 0.72, z);
  }
  return group;
}

/** Pink vending cart with striped awning (trash precedent: spills puffs). */
export function buildCottonCandyCartMesh() {
  const group = new T.Group();
  const pink = new T.MeshStandardMaterial({ color: 0xf2a6c8, roughness: 0.6 });
  const white = new T.MeshStandardMaterial({
    color: 0xfdf3f7,
    roughness: 0.6,
  });
  candyPart(group, new T.BoxGeometry(2.0, 0.9, 1.2), pink, 0, -0.2, 0);
  const wheel = new T.MeshStandardMaterial({ color: 0x7a5230, roughness: 0.8 });
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const w = candyPart(
        group,
        new T.CylinderGeometry(0.3, 0.3, 0.12, 16),
        wheel,
        sx * 0.7,
        -0.6,
        sz * 0.65,
      );
      w.rotation.x = Math.PI / 2;
    }
  const pole = new T.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.8 });
  for (const sx of [-1, 1])
    candyPart(
      group,
      new T.CylinderGeometry(0.06, 0.06, 0.7, 10),
      pole,
      sx * 0.8,
      0.55,
      -0.3,
    );
  for (let i = 0; i < 6; i++)
    candyPart(
      group,
      new T.BoxGeometry(0.35, 0.08, 1.0),
      i % 2 ? white : pink,
      -0.875 + i * 0.35,
      0.92,
      -0.3,
    );
  const cone = new T.MeshStandardMaterial({ color: 0xd9a066, roughness: 0.8 });
  const puff = new T.MeshStandardMaterial({ color: 0xff9ecb, roughness: 0.9 });
  for (const sx of [-1, 1]) {
    candyPart(
      group,
      new T.ConeGeometry(0.12, 0.35, 12),
      cone,
      sx * 0.4,
      0.42,
      0.4,
    ).rotation.x = Math.PI;
    candyPart(
      group,
      new T.SphereGeometry(0.22, 12, 10),
      puff,
      sx * 0.4,
      0.72,
      0.4,
    );
  }
  return group;
}

/** Glossy red bauble with gold cap (apple precedent: light roller). */
export function buildChristmasOrnamentMesh() {
  const group = new T.Group();
  candyPart(
    group,
    new T.SphereGeometry(0.7, 24, 18),
    new T.MeshStandardMaterial({ color: 0xc81f2e, roughness: 0.25 }),
  );
  candyPart(
    group,
    new T.CylinderGeometry(0.16, 0.2, 0.25, 12),
    new T.MeshStandardMaterial({ color: 0xd8a83a, roughness: 0.35, metalness: 0.5 }),
    0,
    0.78,
    0,
  );
  const loop = candyPart(
    group,
    new T.TorusGeometry(0.12, 0.04, 8, 16),
    new T.MeshStandardMaterial({ color: 0xd8a83a, roughness: 0.35, metalness: 0.5 }),
    0,
    1.0,
    0,
  );
  loop.rotation.y = Math.PI / 2;
  const band = candyPart(
    group,
    new T.TorusGeometry(0.62, 0.05, 8, 28),
    new T.MeshStandardMaterial({ color: 0xd8a83a, roughness: 0.35, metalness: 0.5 }),
    0,
    0.1,
    0,
  );
  band.rotation.x = Math.PI / 2;
  const snow = new T.MeshStandardMaterial({ color: 0xf2f7fb, roughness: 0.4 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    candyPart(
      group,
      new T.BoxGeometry(0.3, 0.06, 0.06),
      snow,
      Math.cos(a) * 0.6,
      -0.25 + (i % 2) * 0.5,
      Math.sin(a) * 0.6,
    ).rotation.y = a;
  }
  return group;
}

/** Packed snowball with ice crystals and pine sprigs (boulder precedent: bouncy roller). */
export function buildChristmasSnowBoulderMesh() {
  const group = new T.Group();
  candyPart(
    group,
    new T.SphereGeometry(0.8, 22, 16),
    new T.MeshStandardMaterial({ color: 0xe8eef4, roughness: 0.85 }),
  );
  const ice = new T.MeshStandardMaterial({ color: 0x9ad6ff, roughness: 0.2 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const shard = candyPart(
      group,
      new T.ConeGeometry(0.14, 0.55, 6),
      ice,
      Math.cos(a) * 0.72,
      0.15 + (i % 3) * 0.2,
      Math.sin(a) * 0.72,
    );
    shard.rotation.z = -Math.cos(a) * 0.7;
    shard.rotation.x = Math.sin(a) * 0.7;
  }
  const pine = new T.MeshStandardMaterial({ color: 0x1f6b3a, roughness: 0.8 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    candyPart(
      group,
      new T.ConeGeometry(0.16, 0.5, 8),
      pine,
      Math.cos(a) * 0.6,
      0.62,
      Math.sin(a) * 0.6,
    );
  }
  const lump = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 1.0;
    candyPart(
      group,
      new T.SphereGeometry(0.18, 10, 8),
      lump,
      Math.cos(a) * 0.68,
      -0.35,
      Math.sin(a) * 0.68,
    );
  }
  return group;
}

/** Wooden barrel stuffed with party crackers (barrel precedent: heavy, ignites). */
export function buildChristmasCrackerBarrelMesh() {
  const group = new T.Group();
  candyPart(
    group,
    new T.CylinderGeometry(0.5, 0.5, 1.4, 24),
    new T.MeshStandardMaterial({ color: 0x7a5230, roughness: 0.8 }),
  );
  const gold = new T.MeshStandardMaterial({ color: 0xd8a83a, roughness: 0.35, metalness: 0.5 });
  for (const y of [-0.45, 0.45]) {
    const hoop = candyPart(
      group,
      new T.TorusGeometry(0.51, 0.045, 8, 28),
      gold,
      0,
      y,
      0,
    );
    hoop.rotation.x = Math.PI / 2;
  }
  const paper = [
    new T.MeshStandardMaterial({ color: 0xc81f2e, roughness: 0.5 }),
    new T.MeshStandardMaterial({ color: 0x1f6b3a, roughness: 0.5 }),
    new T.MeshStandardMaterial({ color: 0xd8a83a, roughness: 0.5 }),
    new T.MeshStandardMaterial({ color: 0x3fa7ff, roughness: 0.5 }),
  ];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const tilt = new T.Group();
    tilt.position.set(Math.cos(a) * 0.2, 0.7, Math.sin(a) * 0.2);
    tilt.rotation.z = 0.35 * (i % 2 ? 1 : -1);
    tilt.rotation.x = 0.25 * (i < 2 ? 1 : -1);
    group.add(tilt);
    candyPart(tilt, new T.CylinderGeometry(0.11, 0.11, 0.4, 12), paper[i], 0, 0.35, 0);
    candyPart(tilt, new T.ConeGeometry(0.11, 0.22, 12), paper[i], 0, 0.66, 0);
    const tail = candyPart(tilt, new T.ConeGeometry(0.11, 0.22, 12), paper[i], 0, 0.04, 0);
    tail.rotation.x = Math.PI;
  }
  return group;
}

/** Slatted crate of wrapped presents (gravestone precedent: breaks, rubble). */
export function buildChristmasGiftCrateMesh() {
  const group = new T.Group();
  const wood = new T.MeshStandardMaterial({ color: 0x6e4a26, roughness: 0.85 });
  const darkWood = new T.MeshStandardMaterial({
    color: 0x4e3319,
    roughness: 0.9,
  });
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      candyPart(
        group,
        new T.BoxGeometry(0.18, 1.8, 0.18),
        darkWood,
        sx * 0.61,
        0,
        sz * 0.61,
      );
  for (const y of [-0.45, 0.45]) {
    for (const sz of [-1, 1])
      candyPart(
        group,
        new T.BoxGeometry(1.4, 0.3, 0.1),
        wood,
        0,
        y,
        sz * 0.65,
      );
    for (const sx of [-1, 1])
      candyPart(
        group,
        new T.BoxGeometry(0.1, 0.3, 1.4),
        wood,
        sx * 0.65,
        y,
        0,
      );
  }
  candyPart(group, new T.BoxGeometry(1.4, 0.15, 1.4), darkWood, 0, -0.82, 0);
  const papers = [0xc81f2e, 0x1f6b3a, 0x3fa7ff, 0xd8a83a];
  const ribbon = new T.MeshStandardMaterial({ color: 0xf2f7fb, roughness: 0.4 });
  const gifts: Array<[number, number, number]> = [
    [-0.32, -0.32, 0],
    [0.32, -0.32, 1],
    [-0.32, 0.32, 2],
    [0.32, 0.32, 3],
  ];
  for (const [x, z, ci] of gifts) {
    candyPart(
      group,
      new T.BoxGeometry(0.5, 0.5, 0.5),
      new T.MeshStandardMaterial({ color: papers[ci], roughness: 0.5 }),
      x,
      0.35,
      z,
    );
    candyPart(group, new T.BoxGeometry(0.54, 0.12, 0.14), ribbon, x, 0.35, z);
  }
  return group;
}

/** Wooden cocoa cart with striped awning (trash precedent: spills litter). */
export function buildChristmasCocoaCartMesh() {
  const group = new T.Group();
  const wood = new T.MeshStandardMaterial({ color: 0x7a5230, roughness: 0.8 });
  const green = new T.MeshStandardMaterial({ color: 0x1f6b3a, roughness: 0.6 });
  const white = new T.MeshStandardMaterial({ color: 0xfdf3f7, roughness: 0.6 });
  candyPart(group, new T.BoxGeometry(2.0, 0.9, 1.2), wood, 0, -0.2, 0);
  const wheel = new T.MeshStandardMaterial({ color: 0x4e3319, roughness: 0.8 });
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const w = candyPart(
        group,
        new T.CylinderGeometry(0.3, 0.3, 0.12, 16),
        wheel,
        sx * 0.7,
        -0.6,
        sz * 0.65,
      );
      w.rotation.x = Math.PI / 2;
    }
  const pole = new T.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.8 });
  for (const sx of [-1, 1])
    candyPart(
      group,
      new T.CylinderGeometry(0.06, 0.06, 0.7, 10),
      pole,
      sx * 0.8,
      0.55,
      -0.3,
    );
  for (let i = 0; i < 6; i++)
    candyPart(
      group,
      new T.BoxGeometry(0.35, 0.08, 1.0),
      i % 2 ? white : green,
      -0.875 + i * 0.35,
      0.92,
      -0.3,
    );
  const mug = new T.MeshStandardMaterial({ color: 0xc81f2e, roughness: 0.5 });
  const cocoa = new T.MeshStandardMaterial({ color: 0x4a2c14, roughness: 0.7 });
  for (const sx of [-1, 1]) {
    candyPart(
      group,
      new T.CylinderGeometry(0.14, 0.12, 0.3, 12),
      mug,
      sx * 0.5,
      0.4,
      0.4,
    );
    candyPart(
      group,
      new T.SphereGeometry(0.08, 10, 8),
      cocoa,
      sx * 0.5,
      0.56,
      0.4,
    );
  }
  candyPart(
    group,
    new T.CylinderGeometry(0.18, 0.18, 0.4, 12),
    new T.MeshStandardMaterial({ color: 0xcfe8ff, roughness: 0.2, transparent: true, opacity: 0.6 }),
    0,
    0.45,
    0.4,
  );
  candyPart(
    group,
    new T.SphereGeometry(0.1, 10, 8),
    new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }),
    0,
    0.5,
    0.4,
  );
  return group;
}

/** Chocolate-chip cookie (gravestone precedent: breaks, rubble). */
export function buildCookieMesh() {
  const group = new T.Group();
  candyPart(
    group,
    new T.CylinderGeometry(0.45, 0.45, 0.36, 20),
    new T.MeshStandardMaterial({ color: 0xd9a066, roughness: 0.85 }),
  );
  const chip = new T.MeshStandardMaterial({ color: 0x3d2312, roughness: 0.5 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    candyPart(
      group,
      new T.SphereGeometry(0.07, 8, 6),
      chip,
      Math.cos(a) * 0.28,
      0.18,
      Math.sin(a) * 0.28,
    );
  }
  candyPart(group, new T.SphereGeometry(0.08, 8, 6), chip, 0, 0.18, 0);
  return group;
}

/** Salted cracker with docked holes (gravestone precedent: breaks, rubble). */
export function buildCrackerMesh() {
  const group = new T.Group();
  candyPart(
    group,
    new T.BoxGeometry(0.9, 0.24, 0.9),
    new T.MeshStandardMaterial({ color: 0xe2c98a, roughness: 0.85 }),
  );
  const hole = new T.MeshStandardMaterial({ color: 0xb08a4a, roughness: 1 });
  for (let ix = -1; ix <= 1; ix++)
    for (let iz = -1; iz <= 1; iz++)
      candyPart(
        group,
        new T.CylinderGeometry(0.05, 0.05, 0.03, 8),
        hole,
        ix * 0.25,
        0.12,
        iz * 0.25,
      );
  const salt = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    candyPart(
      group,
      new T.BoxGeometry(0.06, 0.04, 0.06),
      salt,
      Math.cos(a) * 0.32,
      0.13,
      Math.sin(a) * 0.32,
    );
  }
  return group;
}

/** Shiny red apple (candy-apple precedent: light roller). */
export function buildFruitMesh() {
  const group = new T.Group();
  candyPart(
    group,
    new T.SphereGeometry(0.55, 22, 16),
    new T.MeshStandardMaterial({ color: 0xc81f2e, roughness: 0.3 }),
  );
  candyPart(
    group,
    new T.CylinderGeometry(0.05, 0.06, 0.4, 8),
    new T.MeshStandardMaterial({ color: 0x7a5230, roughness: 0.9 }),
    0,
    0.65,
    0,
  );
  const leaf = candyPart(
    group,
    new T.SphereGeometry(0.14, 10, 8),
    new T.MeshStandardMaterial({ color: 0x3fa34d, roughness: 0.7 }),
    0.16,
    0.78,
    0,
  );
  leaf.scale.set(1.4, 0.4, 0.7);
  candyPart(
    group,
    new T.CylinderGeometry(0.09, 0.11, 0.08, 8),
    new T.MeshStandardMaterial({ color: 0x5a1a20, roughness: 0.8 }),
    0,
    -0.52,
    0,
  );
  const shine = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15 });
  candyPart(
    group,
    new T.SphereGeometry(0.1, 8, 6),
    shine,
    -0.3,
    0.25,
    -0.38,
  );
  const blush = new T.MeshStandardMaterial({ color: 0xe86a5a, roughness: 0.5 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.2;
    candyPart(
      group,
      new T.SphereGeometry(0.06, 8, 6),
      blush,
      Math.cos(a) * 0.5,
      -0.1 + (i % 2) * 0.25,
      Math.sin(a) * 0.5,
    );
  }
  return group;
}

/** Rainbow swirl lollipop on a striped pole (sign precedent: snaps off its base). */
export function buildLollipopStandMesh() {
  const group = new T.Group();
  buildLollipop(group);
  return group;
}

export function gravestoneStats(group: T.Group) {
  let meshes = 0,
    triangles = 0;
  group.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    meshes++;
    triangles += o.geometry.index
      ? o.geometry.index.count / 3
      : o.geometry.attributes.position.count / 3;
  });
  return { meshes, triangles: Math.round(triangles) };
}
