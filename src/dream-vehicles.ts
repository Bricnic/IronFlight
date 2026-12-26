import * as T from "three";
import { vehicle as buildVehicle } from "./themed-vehicles";
import { ConceptVehicleKit, finish, type XYZ } from "./concept-vehicle-kit";
import {
  sides,
  door,
  cream,
  gold,
  cabin,
  fenders,
} from "./themed-vehicle-body";

/**
 * Dream cars: one aspirational showpiece per level collection, unlocked by
 * earning a gold medal AND the gold star on that collection's dream level
 * (see src/dream-cars.ts). Kit-built on the standard 4-wheel chassis like
 * every garage car; each carries named animation nodes driven through its
 * `animate` callback from the game view.
 */

export type DreamAnimate = (
  root: T.Group,
  time: number,
  speedMs: number,
) => void;

type FlameNode = { mesh: T.Mesh; phase: number };
type TwinkleNode = { mat: T.MeshStandardMaterial; phase: number; base: number };
type SpinnerNode = {
  node: T.Object3D;
  base: number;
  speed: number;
  axis: "x" | "y" | "z";
};

function flamesOf(root: T.Group): FlameNode[] {
  return (root.userData.dreamFlames ??= []) as FlameNode[];
}
function twinklesOf(root: T.Group): TwinkleNode[] {
  return (root.userData.dreamTwinkles ??= []) as TwinkleNode[];
}
function spinnersOf(root: T.Group): SpinnerNode[] {
  return (root.userData.dreamSpinners ??= []) as SpinnerNode[];
}
/** Attached flame-flicker, twinkle and shaft-centered spinner animations. */
export function animateDream(root: T.Group, time: number): void {
  for(const rod of root.userData.sideRods??[])rod.position.y=rod.userData.restY+.085*Math.sin(time*9);
  for(const fin of root.userData.ridgeFins??[])fin.rotation.x=-.42+.16*Math.sin(5*time+fin.position.z);
  for (const f of flamesOf(root)) {
    const s =
      1 +
      0.16 * Math.sin(time * 13 + f.phase) * Math.sin(time * 7.3 + f.phase * 2);
    f.mesh.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
    if (f.mesh.material instanceof T.MeshStandardMaterial)
      f.mesh.material.emissiveIntensity = 1.9 + 0.7 * Math.sin(time * 11 + f.phase);
  }
  for (const { mesh, phase, base } of root.userData.twinklingMeshes ?? [])
    mesh.material.emissiveIntensity = base * (0.55 + 0.45 * Math.sin(time * 4 + phase));
  for (const s of spinnersOf(root))
    s.node.rotation[s.axis] = s.base + time * s.speed;
}

// Both the paint shop and damage system replace shared materials. Animate
// the current material of each matching mesh, including detached pieces.
const vehicle: typeof buildVehicle = (id, name, blurb, palette, model) =>
  buildVehicle(id, name, blurb, palette, (kit) => {
    model(kit);
    const root = kit.root;
    root.userData.twinklingMeshes = twinklesOf(root).flatMap(({ mat, phase, base }) =>
      root.getObjectsByProperty("material", mat).map(mesh => ({ mesh, phase, base })),
    );
    delete root.userData.dreamTwinkles;
  });

function flameMaterial(color = 0xffb03a): T.MeshStandardMaterial {
  return new T.MeshStandardMaterial({
    color,
    emissive: 0xff7a1a,
    emissiveIntensity: 2,
    roughness: 0.4,
  });
}

const cakeCruiser = vehicle(
  "cake-cruiser",
  "Cake Cruiser",
  "Two-tier showpiece with live candlepower. Do not eat and drive.",
  [0xf267a7, 0x74dcbc, 0xfff2d7, 0.9, 8],
  (k) => {
    const icing = cream();
    const cherry = finish(0xd21f3c, 0.25, 0.1);
    const chocolate = finish(0x5a2e1a, 0.7, 0);
    // Hood: bottom-tier nose with frosting rim, drips, and a cherry.
    k.mesh(
      "hood",
      new T.CylinderGeometry(1.12, 1.22, 0.55, 36),
      [0, 0.18, 1.72],
      k.paint,
    );
    const rim = k.mesh(
      "hood",
      new T.TorusGeometry(1.14, 0.09, 14, 48),
      [0, 0.46, 1.72],
      icing,
    );
    rim.rotation.x = Math.PI / 2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      k.oval(
        "hood",
        [0.09, 0.16, 0.09],
        [Math.cos(a) * 1.16, 0.32, 1.72 + Math.sin(a) * 1.16],
        icing,
      );
    }
    k.mesh(
      "hood",
      new T.SphereGeometry(0.16, 20, 14),
      [0.35, 0.55, 1.72],
      cherry,
    );
    k.bar("hood", [0.35, 0.62, 1.72], [0.42, 0.82, 1.72], 0.02, chocolate);
    // Roof: top tier, plate, and five striped candles with live flames.
    k.mesh(
      "roof",
      new T.CylinderGeometry(1.05, 1.05, 0.08, 36),
      [0, 0.78, -0.4],
      gold(),
    );
    k.mesh(
      "roof",
      new T.CylinderGeometry(0.82, 0.9, 0.5, 36),
      [0, 1.06, -0.4],
      icing,
    );
    const rim2 = k.mesh(
      "roof",
      new T.TorusGeometry(0.84, 0.07, 12, 40),
      [0, 1.3, -0.4],
      k.paint,
    );
    rim2.rotation.x = Math.PI / 2;
    const candleSpots: XYZ[] = [
      [0, 1.31, -0.4],
      [0.4, 1.31, -0.25],
      [-0.4, 1.31, -0.25],
      [0.28, 1.31, -0.72],
      [-0.28, 1.31, -0.72],
    ];
    candleSpots.forEach(([x, y, z], i) => {
      const stripeA = i % 2 ? k.accent : k.paint;
      const stripeB = i % 2 ? k.paint : icing;
      for (let s = 0; s < 3; s++)
        k.mesh(
          "roof",
          new T.CylinderGeometry(0.055, 0.055, 0.16, 16),
          [x, y + 0.08 + s * 0.16, z],
          s % 2 ? stripeB : stripeA,
        );
      const mat = flameMaterial();
      const flame = k.mesh(
        "roof",
        new T.ConeGeometry(0.075, 0.26, 14),
        [x, y + 0.62, z],
        mat,
      );
      flamesOf(k.root).push({ mesh: flame, phase: i * 1.7 });
    });
    // Doors: frosting panels with candy dots and wafer sticks.
    for (const side of sides) {
      k.panel(door(side), [0.1, 0.62, 2.0], [side * 1.2, 0.28, -0.2], icing);
      for (let i = 0; i < 5; i++)
        k.oval(
          door(side),
          [0.06, 0.09, 0.09],
          [side * 1.27, 0.3, -0.95 + i * 0.38],
          [k.paint, k.accent, cherry, chocolate, gold()][i],
        );
      k.bar(
        door(side),
        [side * 1.24, 0.62, 0.5],
        [side * 1.24, 0.62, -0.9],
        0.045,
        chocolate,
      );
    }
    // Bed: gift box with lid and ribbon cross.
    k.mesh(
      "bed",
      new T.BoxGeometry(1.7, 0.72, 1.5),
      [0, 0.28, -1.85],
      k.accent,
    );
    k.mesh(
      "bed",
      new T.BoxGeometry(1.82, 0.14, 1.62),
      [0, 0.68, -1.85],
      k.paint,
    );
    k.mesh("bed", new T.BoxGeometry(0.22, 0.78, 1.56), [0, 0.3, -1.85], icing);
    k.mesh("bed", new T.BoxGeometry(1.76, 0.78, 0.22), [0, 0.3, -1.85], icing);
    k.oval("bed", [0.16, 0.12, 0.16], [0, 0.82, -1.85], cherry);
    // Bumpers: candy-cane striped crash bars.
    for (const [part, z] of [
      ["bumper-front", 2.72],
      ["bumper-rear", -2.72],
    ] as const) {
      for (let i = 0; i < 7; i++)
        k.mesh(
          part,
          new T.CylinderGeometry(0.09, 0.09, 0.3, 14),
          [-0.9 + i * 0.3, 0.1, z],
          i % 2 ? k.paint : icing,
        ).rotateZ(Math.PI / 2);
      k.bar(part, [-1.05, 0.1, z], [1.05, 0.1, z], 0.03, chocolate);
    }
    k.lamp("hood", [0.62, 0.32, 2.28], 0.11);
    k.lamp("hood", [-0.62, 0.32, 2.28], 0.11);
    k.tailLights(-2.66, 0.24);
  },
);

/** A continuous lower shell, enclosed cabin and mounted wheel arches.
 * All coordinates are vehicle-local; kit.mesh converts to damage-part space.
 * Decorations must intersect their mounting surface, including when animated.
 */
function coachwork(k: ConceptVehicleKit, height = 1.35, back = -1.15) {
  k.panel("chassis-front", [2.38, 0.38, 2.7], [0, 0.02, 0.65], k.paint);
  k.panel("chassis-rear", [2.38, 0.38, 2.1], [0, 0.02, -1.55], k.paint);
  k.panel("hood", [2.25, 0.6, 1.85], [0, 0.34, 1.68], k.paint);
  k.panel("bed", [2.25, 0.46, 1.55], [0, 0.27, -1.85], k.paint);
  for (const side of sides) {
    k.panel(door(side), [0.17, 0.65, 2.3], [side * 1.13, 0.3, -0.2], k.paint);
    k.panel(door(side), [0.22, 0.15, 2.5], [side * 1.17, -0.02, -0.2], k.dark);
    for (const z of [-1.65, 1.65]) {
      const part = z > 0 ? "chassis-front" : "chassis-rear";
      k.bar(
        part,
        [side * 0.8, -0.25, z],
        [side * 1.65, -0.85, z],
        0.11,
        k.steel,
      );
      k.panel(part, [0.7, 0.15, 0.7], [side * 1.13, 0.52, z], k.paint);
    }
  }
  cabin(k, { front: 0.85, back, height, width: 1.06, slant: 0.22 });
  fenders(k, k.paint);
  for (const [part, z] of [
    ["bumper-front", 2.67],
    ["bumper-rear", -2.67],
  ] as const) {
    k.panel(part, [2.55, 0.23, 0.32], [0, 0.12, z], k.dark);
    for (const x of [-0.75, 0.75])
      k.bar(part, [x, -0.08, Math.sign(z) * 2.35], [x, 0.12, z], 0.1, k.steel);
  }
  for (const x of [-0.74, 0.74]) k.lamp("hood", [x, 0.4, 2.61], 0.14);
  k.tailLights(-2.84, 0.16);
}

function mountedBeacon(k: ConceptVehicleKit, at: XYZ, color: number) {
  const [x, y, z] = at;
  k.mesh(
    "roof",
    new T.CylinderGeometry(0.15, 0.17, 0.1, 24),
    [x, y, z],
    k.dark,
  );
  const mat = new T.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.8,
    roughness: 0.3,
  });
  k.mesh(
    "roof",
    new T.CapsuleGeometry(0.11, 0.12, 8, 20),
    [x, y + 0.12, z],
    mat,
  );
  twinklesOf(k.root).push({ mat, phase: x + z, base: 0.85 });
}

const gingerbreadGlider = vehicle(
  "gingerbread-glider",
  "Gingerbread Glider",
  "An icing-trimmed gingerbread wagon with a snow-covered cabin and strapped cookie cargo.",
  [0x99572f, 0xf4f6f8, 0xc22e2e, 0.86, 8],
  (k) => {
    coachwork(k, 1.35);
    const icing = cream();
    const chocolate = finish(0x422316, 0.8, 0);
    k.panel("hood", [2.26, 0.09, 1.86], [0, 0.66, 1.68], icing);
    // Snow sits directly on a solid cabin roof; the chimney passes through it.
    k.panel("roof", [2.19, 0.12, 1.68], [0, 1.45, -0.18], icing);
    for (const x of [-0.7, 0, 0.7])
      k.oval("roof", [0.37, 0.16, 0.5], [x, 1.49, -0.25], icing);
    k.panel("roof", [0.28, 0.58, 0.28], [-0.65, 1.66, -0.66], k.paint);
    k.panel("roof", [0.39, 0.09, 0.39], [-0.65, 1.96, -0.66], icing);
    k.mesh(
      "roof",
      new T.CylinderGeometry(0.08, 0.1, 0.15, 16),
      [0.61, 1.56, -0.6],
      chocolate,
    );
    k.mesh(
      "roof",
      new T.ConeGeometry(0.28, 0.6, 24),
      [0.61, 1.89, -0.6],
      finish(0x296346, 0.8, 0),
    );
    k.mesh(
      "roof",
      new T.ConeGeometry(0.19, 0.38, 24),
      [0.61, 2.02, -0.6],
      icing,
    );
    for (const side of sides) {
      k.bar(
        door(side),
        [side * 1.23, 0.58, 0.83],
        [side * 1.23, 0.58, -1.2],
        0.04,
        icing,
      );
      for (let i = 0; i < 4; i++)
        k.oval(
          door(side),
          [0.065, 0.095, 0.095],
          [side * 1.235, 0.28, -0.85 + i * 0.43],
          finish([0xde3155, 0x299565, 0x337de2, 0xf2a007][i], 0.3, 0),
        );
    }
    k.panel("bed", [1.9, 0.13, 1.35], [0, 0.56, -1.85], icing);
    for (const x of [-0.46, 0.46])
      for (const z of [-1.57, -2.14]) {
        k.mesh(
          "bed",
          new T.CylinderGeometry(0.24, 0.24, 0.28, 24),
          [x, 0.75, z],
          k.paint,
        );
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5;
          k.oval(
            "bed",
            [0.035, 0.026, 0.035],
            [x + Math.cos(a) * 0.14, 0.895, z + Math.sin(a) * 0.14],
            chocolate,
          );
        }
      }
    // Straps cross the cookie tray and turn down to its frame.
    for (const x of [-0.46, 0.46]) {
      const strap: XYZ[] = [
        [x, 0.54, -1.2],
        [x, 0.9, -1.38],
        [x, 0.9, -2.33],
        [x, 0.54, -2.5],
      ];
      for (let i = 1; i < strap.length; i++)
        k.bar("bed", strap[i - 1], strap[i], 0.035, k.accent);
    }
    for (let i = 0; i < 9; i++)
      k.panel(
        "bumper-front",
        [0.27, 0.23, 0.08],
        [-1.08 + i * 0.27, 0.12, 2.85],
        i % 2 ? k.rim : icing,
        0.02,
      );
  },
);

const hauntedHearse = vehicle(
  "haunted-hearse",
  "Haunted Hearse",
  "A complete gothic coach with coffin cargo and a ghost lantern bolted to its roof.",
  [0x382447, 0x9566b6, 0xc0b6a4, 0.9, 8],
  (k) => {
    coachwork(k, 1.43, -2.35);
    const bone = cream();
    // Long rear cabin, opaque glass inserts and supported landau trim.
    for (const side of sides) {
      k.panel("bed", [0.05, 0.55, 0.76], [side * 1.1, 0.96, -1.76], k.glass);
      for (const z of [-1.4, -2.1])
        k.bar(
          "bed",
          [side * 1.14, 0.62, z],
          [side * 1.14, 1.34, z],
          0.035,
          bone,
        );
      k.bar(
        "bed",
        [side * 1.145, 0.7, -2.08],
        [side * 1.145, 1.27, -1.43],
        0.035,
        k.accent,
      );
      k.bar(
        door(side),
        [side * 1.24, 0.17, 0.78],
        [side * 1.24, 0.17, -1.25],
        0.035,
        k.accent,
      );
    }
    k.panel("roof", [2.18, 0.13, 2.82], [0, 1.5, -0.88], k.paint);
    // Ghost is an inset relief inside a roof-mounted glass lantern, not a floating passenger.
    k.panel("roof", [0.7, 0.12, 0.65], [0, 1.62, -0.55], k.steel);
    for (const x of [-0.3, 0.3])
      for (const z of [-0.82, -0.28])
        k.bar("roof", [x, 1.62, z], [x, 2.31, z], 0.035, k.steel);
    k.panel("roof", [0.76, 0.12, 0.71], [0, 2.32, -0.55], k.paint);
    const ghost = finish(0xd5ece0, 0.45, 0);
    k.mesh(
      "roof",
      new T.CylinderGeometry(0.19, 0.24, 0.4, 24),
      [0, 1.88, -0.55],
      ghost,
    );
    k.oval("roof", [0.2, 0.23, 0.18], [0, 2.11, -0.55], ghost);
    for (const x of [-0.075, 0.075])
      k.oval("roof", [0.035, 0.05, 0.025], [x, 2.14, -0.38], k.dark);
    k.mesh(
      "roof",
      new T.ConeGeometry(0.12, 0.22, 16),
      [0, 2.45, -0.55],
      k.accent,
    );
    // Hood skull on a pedestal: the jaw touches the plinth.
    k.panel("hood", [0.32, 0.12, 0.32], [0, 0.7, 1.75], k.steel);
    k.oval("hood", [0.17, 0.18, 0.15], [0, 0.9, 1.75], bone);
    k.panel("hood", [0.18, 0.12, 0.17], [0, 0.78, 1.8], bone);
    for (const x of [-0.06, 0.06])
      k.oval("hood", [0.047, 0.05, 0.025], [x, 0.92, 1.885], k.dark);
    for (const side of sides)
      mountedBeacon(k, [side * 0.77, 1.59, -1.7], 0xe08a30);
  },
);

const windupWonder = vehicle(
  "windup-wonder",
  "Windup Wonder",
  "A glossy clockwork toy truck with an enclosed blue cab and a seated brass winding key.",
  [0xdf4137, 0xffc738, 0x2d79c9, 0.8, 6],
  (k) => {
    coachwork(k, 1.35);
    k.panel("roof", [2.19, 0.14, 1.67], [0, 1.44, -0.17], k.accent);
    for (let x = -0.7; x < 0.8; x += 0.46)
      for (let z = 1.1; z < 2.4; z += 0.45)
        k.mesh(
          "hood",
          new T.CylinderGeometry(0.1, 0.1, 0.09, 20),
          [x, 0.68, z],
          k.accent,
        );
    for (const side of sides) {
      k.panel(door(side), [0.05, 0.46, 1.95], [side * 1.235, 0.3, -0.2], k.rim);
      k.mesh(
        door(side),
        new T.CylinderGeometry(0.19, 0.19, 0.055, 32),
        [side * 1.28, 0.32, -0.2],
        k.accent,
      ).rotateZ(Math.PI / 2);
    }
    // The spindle runs continuously from the roof bearing into the rotating key hub.
    const brass = gold();
    k.mesh(
      "roof",
      new T.CylinderGeometry(0.2, 0.23, 0.12, 24),
      [0, 1.55, -0.45],
      k.dark,
    );
    k.bar("roof", [0, 1.5, -0.45], [0, 2.09, -0.45], 0.09, brass);
    const key = new T.Group();
    key.position.set(0, 2.09, -0.45);
    const cross = new T.Mesh(
      new T.CylinderGeometry(0.075, 0.075, 0.61, 20),
      brass,
    );
    cross.rotation.z = Math.PI / 2;
    key.add(cross);
    for (const x of [-0.25, 0.25]) {
      const bow = new T.Mesh(new T.TorusGeometry(0.24, 0.065, 16, 40), brass);
      bow.position.set(x, 0.18, 0);
      key.add(bow);
    }
    key.traverse((o) => {
      if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true;
    });
    k.groups.roof.add(key);
    key.position.sub(k.groups.roof.position);
    spinnersOf(k.root).push({ node: key, base: 0, speed: 1.3, axis: "y" });
    k.panel("bed", [2.05, 0.12, 1.35], [0, 0.55, -1.85], k.accent);
    for (const [i, c] of [0x347ece, 0x36a568, 0xffc738, 0xe14940].entries()) {
      const x = i % 2 ? 0.46 : -0.46,
        z = i < 2 ? -1.56 : -2.15;
      const mat = finish(c, 0.32, 0.05);
      k.panel("bed", [0.83, 0.48, 0.52], [x, 0.83, z], mat);
      k.mesh(
        "bed",
        new T.CylinderGeometry(0.085, 0.085, 0.08, 16),
        [x, 1.1, z],
        mat,
      );
    }
    for (const side of sides) {
      k.bar(
        door(side),
        [side * 1.08, 0.86, 0.56],
        [side * 1.43, 0.94, 0.56],
        0.045,
        k.dark,
      );
      k.panel(door(side), [0.2, 0.23, 0.2], [side * 1.43, 1.02, 0.56], cream());
      k.oval(
        door(side),
        [0.025, 0.04, 0.04],
        [side * 1.54, 1.02, 0.56],
        k.dark,
      );
    }
  },
);

const loopLauncher = vehicle(
  "loop-launcher",
  "Loop Launcher",
  "A streamliner stunt truck with a braced loop spoiler and a bank of mounted rocket nozzles.",
  [0x255ac7, 0xdd4034, 0xd4ad58, 0.95, 8],
  (k) => {
    coachwork(k, 1.18, -0.95);
    const ivory = cream();
    k.panel("hood", [0.26, 0.035, 1.78], [0, 0.655, 1.67], ivory, 0.012);
    // Loop sits in the transverse plane; two triangular braces meet the ring itself.
    const ringZ = -1.72,
      ringY = 1.87;
    k.mesh(
      "bed",
      new T.TorusGeometry(0.72, 0.105, 20, 64),
      [0, ringY, ringZ],
      k.accent,
    );
    for (const x of [-0.51, 0.51]) {
      k.bar("bed", [x, 0.5, -1.2], [x, 1.4, ringZ], 0.07, k.steel);
      k.bar("bed", [x, 0.5, -2.35], [x, 1.4, ringZ], 0.07, k.steel);
      k.panel("bed", [0.27, 0.12, 1.23], [x, 0.55, -1.77], k.dark);
    }
    for (const x of [-0.53, 0, 0.53]) {
      k.mesh(
        "bed",
        new T.CylinderGeometry(0.2, 0.2, 0.95, 28),
        [x, 0.73, -2.03],
        k.steel,
      ).rotateX(Math.PI / 2);
      k.mesh(
        "bed",
        new T.TorusGeometry(0.19, 0.04, 12, 32),
        [x, 0.73, -2.5],
        k.rim,
      );
      k.panel("bed", [0.39, 0.23, 0.6], [x, 0.51, -1.98], k.dark);
      const mat = flameMaterial();
      // Translate the cone so its base is the animation origin and stays in the nozzle.
      const flame = k.mesh(
        "bed",
        new T.ConeGeometry(0.145, 0.55, 20).translate(0, 0.275, 0),
        [x, 0.73, -2.48],
        mat,
      );
      flame.rotation.x = -Math.PI / 2;
      flamesOf(k.root).push({ mesh: flame, phase: x * 4 });
    }
    for (const side of sides) {
      k.panel(
        door(side),
        [0.035, 0.14, 2.17],
        [side * 1.235, 0.26, -0.2],
        ivory,
        0.01,
      );
      for (let i = 0; i < 8; i++)
        k.panel(
          door(side),
          [0.04, 0.14, 0.135],
          [side * 1.255, 0.26, -1.2 + i * 0.27],
          k.dark,
          0.005,
        );
    }
  },
);

const slagHauler = vehicle(
  "slag-hauler",
  "Slag Hauler",
  "An armored foundry truck with a seated crucible, reinforced crane and connected chain hoist.",
  [0xb34a25, 0xeabf23, 0x49515a, 1, 8],
  (k) => {
    coachwork(k, 1.4, -0.85);
    const steel = finish(0x626c72, 0.4, 0.65);
    for (const side of sides) {
      k.panel(
        door(side),
        [0.06, 0.22, 2.1],
        [side * 1.24, 0.24, -0.2],
        k.accent,
      );
      for (let i = 0; i < 6; i++)
        k.panel(
          door(side),
          [0.07, 0.22, 0.16],
          [side * 1.25, 0.24, -1.1 + i * 0.35],
          k.dark,
          0.01,
        ).rotation.x = -0.4;
      // Exhausts start on the side sill, with clamps to the cab all the way up.
      k.bar(
        "roof",
        [side * 0.91, 0.42, -0.66],
        [side * 0.91, 1.98, -0.66],
        0.11,
        k.dark,
      );
      for (const y of [0.65, 1.28])
        k.bar(
          "roof",
          [side * 0.74, y, -0.66],
          [side * 1.04, y, -0.66],
          0.045,
          steel,
        );
      k.mesh(
        "roof",
        new T.CylinderGeometry(0.15, 0.15, 0.07, 24),
        [side * 0.91, 1.98, -0.66],
        steel,
      );
    }
    mountedBeacon(k, [0, 1.51, -0.05], 0xffbc35);
    k.panel("bed", [2.1, 0.17, 1.54], [0, 0.57, -1.85], steel);
    // Open lathed vessel: a closed cylinder cap would overlap the molten surface.
    const vesselProfile = [
      [0, 0.61],
      [0.55, 0.61],
      [0.73, 1.48],
      [0.65, 1.48],
      [0.48, 0.72],
      [0, 0.72],
    ];
    k.mesh(
      "bed",
      new T.LatheGeometry(
        vesselProfile.map(([r, y]) => new T.Vector2(r, y)),
        48,
      ),
      [0, 0, -1.86],
      steel,
    );
    k.mesh(
      "bed",
      new T.TorusGeometry(0.72, 0.075, 16, 48),
      [0, 1.48, -1.86],
      k.dark,
    ).rotation.x = Math.PI / 2;
    const molten = new T.MeshStandardMaterial({
      color: 0xe86a14,
      emissive: 0xff4400,
      emissiveIntensity: 1.15,
      roughness: 0.5,
    });
    k.mesh(
      "bed",
      new T.CylinderGeometry(0.64, 0.64, 0.07, 48),
      [0, 1.37, -1.86],
      molten,
    );
    twinklesOf(k.root).push({ mat: molten, phase: 1.2, base: 1.2 });
    // Crane bolted to bed, gusseted at its elbow, with a continuous cable and alternating links.
    k.panel("bed", [0.42, 0.14, 0.44], [-0.85, 0.7, -1.34], k.dark);
    k.bar("bed", [-0.85, 0.65, -1.34], [-0.85, 2.25, -1.34], 0.105, k.accent);
    k.bar("bed", [-0.85, 2.25, -1.34], [0.15, 2.25, -1.85], 0.095, k.accent);
    k.bar("bed", [-0.85, 1.8, -1.34], [-0.35, 2.25, -1.595], 0.065, steel);
    k.bar("bed", [0.15, 2.25, -1.85], [0.15, 1.72, -1.85], 0.025, k.dark);
    for (let i = 0; i < 5; i++) {
      const link = k.mesh(
        "bed",
        new T.TorusGeometry(0.058, 0.022, 10, 20),
        [0.15, 2.18 - i * 0.1, -1.85],
        steel,
      );
      link.rotation.y = i % 2 ? Math.PI / 2 : 0;
    }
    k.mesh(
      "bed",
      new T.TorusGeometry(0.1, 0.035, 12, 28, Math.PI * 1.65),
      [0.15, 1.64, -1.85],
      steel,
    ).rotation.z = Math.PI / 2;
  },
);

const canyonCamper = vehicle(
  "canyon-camper",
  "Canyon Camper",
  "A trail-ready expedition camper with a supported pop-top, strapped canoe and rear spare carrier.",
  [0xb69061, 0x3f694b, 0x857561, 0.95, 8],
  (k) => {
    coachwork(k, 1.4, -1.05);
    const canvas = finish(0xdfd2b6, 0.85, 0);
    k.panel("bed", [2.12, 1.05, 1.55], [0, 0.94, -1.85], canvas);
    k.panel("bed", [2.24, 0.12, 1.65], [0, 1.5, -1.85], k.accent);
    for (const side of sides) {
      k.panel("bed", [0.055, 0.43, 0.84], [side * 1.08, 1.03, -1.85], k.dark);
      k.panel("bed", [0.04, 0.34, 0.73], [side * 1.115, 1.03, -1.85], k.glass);
      k.bar(
        "bed",
        [side * 1.14, 0.83, -1.85],
        [side * 1.14, 1.22, -1.85],
        0.025,
        k.steel,
      );
      k.panel(
        door(side),
        [0.25, 0.12, 1.9],
        [side * 1.24, -0.08, -0.2],
        k.dark,
      );
    }
    // Pop-top is a closed triangular canvas prism on a solid mounting tray.
    k.panel("roof", [2.12, 0.12, 1.52], [0, 1.5, -0.14], k.dark);
    k.profile(
      "roof",
      [
        [-0.88, 1.55],
        [0.58, 1.55],
        [0.58, 1.72],
        [-0.88, 2.03],
      ],
      1.92,
      0,
      canvas,
    );
    k.bar("roof", [-0.98, 2.03, -0.88], [0.98, 2.03, -0.88], 0.045, k.accent);
    k.panel("roof", [1.98, 0.07, 1.52], [0, 1.89, -0.15], k.accent).rotation.x =
      0.21;
    // Inverted canoe rides on crossbars; feet and taut straps touch its hull.
    for (const z of [-1.38, -2.3]) {
      for (const x of [-0.72, 0.72])
        k.bar("bed", [x, 1.5, z], [x, 1.72, z], 0.055, k.steel);
      k.bar("bed", [-0.92, 1.72, z], [0.92, 1.72, z], 0.055, k.dark);
    }
    k.hull(
      "bed",
      [
        [-2.75, 1.7, 1.94, 0.02, 0.03],
        [-2.36, 1.65, 1.98, 0.25, 0.39],
        [-1.45, 1.65, 1.98, 0.25, 0.39],
        [-1.04, 1.7, 1.94, 0.02, 0.03],
      ],
      k.accent,
    );
    for (const z of [-1.4, -2.3]) {
      const strap: XYZ[] = [
        [-0.72, 1.5, z],
        [-0.34, 1.99, z],
        [0.34, 1.99, z],
        [0.72, 1.5, z],
      ];
      for (let i = 1; i < strap.length; i++)
        k.bar("bed", strap[i - 1], strap[i], 0.035, k.dark);
    }
    // Spare tire backed by a carrier attached to rear bulkhead and bumper.
    k.bar("bed", [0, 0.3, -2.55], [0, 1.07, -2.77], 0.09, k.steel);
    k.bar("bed", [-0.5, 0.45, -2.6], [0.5, 0.45, -2.6], 0.065, k.dark);
    k.mesh(
      "bed",
      new T.CylinderGeometry(0.27, 0.27, 0.27, 32),
      [0, 0.93, -2.77],
      k.rim,
    ).rotateX(Math.PI / 2);
    k.mesh(
      "bed",
      new T.TorusGeometry(0.34, 0.13, 16, 40),
      [0, 0.93, -2.78],
      k.rubber,
    );
    // Work lantern on a roof bracket, with a visible lens instead of a hidden inner cube.
    k.bar("roof", [0.91, 1.35, 0.35], [1.18, 1.6, 0.35], 0.045, k.dark);
    k.panel("roof", [0.2, 0.28, 0.2], [1.18, 1.69, 0.35], k.dark);
    k.panel("roof", [0.13, 0.17, 0.035], [1.18, 1.7, 0.46], k.white);
  },
);

const meteorProspector = vehicle(
  "meteor-prospector",
  "Meteor Prospector",
  "A lunar mining rover with a pressure cabin, sample drill, gold-foil cargo and deployable solar equipment.",
  [0xd7dedf, 0xd28b35, 0x74818a, 0.9, 8],
  (k) => {
    coachwork(k, 1.5, -1.02);
    const foil = finish(0xd3a745, 0.47, 0.65);
    const blue = finish(0x183b69, 0.3, 0.45);
    const white = finish(0xe1e6e5, 0.5, 0.3);
    // Pressure cabin glazing is opaque coated glass with structural corner posts.
    for (const side of sides) {
      k.bar(
        "roof",
        [side * 0.98, 0.56, 0.75],
        [side * 0.98, 1.48, 0.61],
        0.055,
        white,
      );
      k.panel(door(side), [0.07, 0.42, 1.55], [side * 1.24, 0.29, -0.17], foil);
      for (const z of [-0.65, 0.25])
        k.mesh(
          door(side),
          new T.CylinderGeometry(0.07, 0.07, 0.045, 16),
          [side * 1.3, 0.29, z],
          k.steel,
        ).rotateZ(Math.PI / 2);
    }
    // Articulated sampling drill: flange -> shoulder -> arm -> drill housing -> bit.
    k.mesh(
      "hood",
      new T.CylinderGeometry(0.25, 0.28, 0.17, 28),
      [0, 0.72, 1.43],
      k.dark,
    );
    k.bar("hood", [0, 0.73, 1.43], [0, 1.04, 1.43], 0.12, k.accent);
    k.bar("hood", [0, 1.04, 1.43], [0, 1.04, 2.45], 0.105, k.accent);
    for (const z of [1.43, 2.45])
      k.mesh(
        "hood",
        new T.CylinderGeometry(0.17, 0.17, 0.28, 24),
        [0, 1.04, z],
        k.steel,
      ).rotateZ(Math.PI / 2);
    // Forward-pointing bit clears the hood and bumper instead of drilling into its own bodywork.
    k.bar("hood", [0, 1.04, 2.43], [0, 1.04, 2.82], 0.13, k.dark);
    k.mesh(
      "hood",
      new T.ConeGeometry(0.12, 0.28, 24),
      [0, 1.04, 2.95],
      k.steel,
    ).rotation.x = Math.PI / 2;
    k.panel("bed", [1.9, 0.72, 1.25], [0, 0.86, -1.86], foil);
    // Foil ribs are fixed to the cargo housing, not separate floating boxes.
    for (let i = 0; i < 7; i++)
      k.panel(
        "bed",
        [1.96, 0.045, 0.045],
        [0, 0.62 + i * 0.085, -2.51],
        k.accent,
        0.01,
      );
    // A solar table on four feet, bolted through the cargo lid.
    for (const x of [-0.72, 0.72])
      for (const z of [-1.4, -2.3])
        k.bar("bed", [x, 1.17, z], [x, 1.56, z], 0.055, k.steel);
    k.panel("bed", [2.05, 0.1, 1.47], [0, 1.58, -1.85], k.steel);
    k.panel("bed", [1.94, 0.035, 1.36], [0, 1.645, -1.85], blue, 0.01);
    for (let i = 0; i < 7; i++)
      k.panel(
        "bed",
        [0.018, 0.018, 1.36],
        [-0.84 + i * 0.28, 1.67, -1.85],
        k.steel,
        0.003,
      );
    for (let i = 0; i < 4; i++)
      k.panel(
        "bed",
        [1.94, 0.018, 0.018],
        [0, 1.67, -2.38 + i * 0.35],
        k.steel,
        0.003,
      );
    // Roof antenna has a continuous mast, hub and rim: no hovering satellite dish.
    k.mesh(
      "roof",
      new T.CylinderGeometry(0.17, 0.2, 0.12, 24),
      [-0.55, 1.62, -0.4],
      k.dark,
    );
    k.bar("roof", [-0.55, 1.6, -0.4], [-0.55, 2.1, -0.4], 0.055, k.steel);
    k.oval("roof", [0.33, 0.11, 0.33], [-0.55, 2.1, -0.4], white);
    k.bar("roof", [-0.55, 2.1, -0.4], [-0.55, 2.32, -0.4], 0.025, k.accent);
    mountedBeacon(k, [0.55, 1.61, -0.35], 0x55c8dc);
    for (const x of [-0.7, 0.7])
      k.panel("bumper-front", [0.3, 0.14, 0.05], [x, 0.12, 2.86], k.accent);
  },
);

const magmaHauler = vehicle(
  "magma-hauler",
  "Magma Hauler",
  "An obsidian-armored hauler with a live crucible bed and twin stack flames. Erupts on arrival.",
  [0x23262b, 0xff6a1a, 0x3a3f45, 1, 8],
  (k) => {
    coachwork(k, 1.4, -0.85);
    const magma = new T.MeshStandardMaterial({
      color: 0xff7a1a,
      emissive: 0xff4400,
      emissiveIntensity: 1.6,
      roughness: 0.5,
    });
    // Hood: armored cowl sunk into the nose, with a glowing grille.
    k.panel("hood", [2.0, 0.18, 1.4], [0, 0.68, 1.68], k.dark);
    for (let i = 0; i < 5; i++)
      k.mesh(
        "hood",
        new T.BoxGeometry(0.18, 0.3, 0.08),
        [-0.6 + i * 0.3, 0.35, 2.6],
        magma,
      );
    twinklesOf(k.root).push({ mat: magma, phase: 0.6, base: 1.6 });
    // Roof: twin exhaust stacks with live flames, clamped to the cab.
    for (const x of [-0.55, 0.55]) {
      k.bar("roof", [x, 1.3, -0.5], [x, 2.15, -0.5], 0.12, k.dark);
      for (const y of [1.55, 1.9])
        k.bar("roof", [x * 0.35, y, -0.5], [x * 1.05, y, -0.5], 0.04, k.steel);
      k.mesh(
        "roof",
        new T.CylinderGeometry(0.15, 0.15, 0.08, 24),
        [x, 2.15, -0.5],
        k.steel,
      );
      const mat = flameMaterial();
      const flame = k.mesh(
        "roof",
        new T.ConeGeometry(0.11, 0.34, 16),
        [x, 2.27, -0.5],
        mat,
      );
      flamesOf(k.root).push({ mesh: flame, phase: x * 4 });
    }
    mountedBeacon(k, [0, 1.51, -0.05], 0xff4400);
    // Bed: crucible tank with bands, hazard bars and a molten surface.
    const tank = finish(0x2c3138, 0.45, 0.6);
    k.mesh(
      "bed",
      new T.CylinderGeometry(0.85, 0.95, 0.7, 32),
      [0, 0.83, -1.85],
      tank,
    );
    for (const y of [0.68, 1.0]) {
      const band = k.mesh(
        "bed",
        new T.TorusGeometry(0.92, 0.05, 12, 40),
        [0, y, -1.85],
        k.dark,
      );
      band.rotation.x = Math.PI / 2;
    }
    const molten = new T.MeshStandardMaterial({
      color: 0xe86a14,
      emissive: 0xff4400,
      emissiveIntensity: 1.4,
      roughness: 0.5,
    });
    k.mesh(
      "bed",
      new T.CylinderGeometry(0.78, 0.78, 0.06, 32),
      [0, 1.17, -1.85],
      molten,
    );
    twinklesOf(k.root).push({ mat: molten, phase: 2.1, base: 1.4 });
    for (const a of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4])
      k.bar(
        "bed",
        [Math.cos(a) * 0.9, 0.6, -1.85 + Math.sin(a) * 0.9],
        [Math.cos(a) * 0.9, 1.1, -1.85 + Math.sin(a) * 0.9],
        0.04,
        k.accent,
      );
    // Doors: magma pinstripes fused to the armor.
    for (const side of sides)
      k.panel(
        door(side),
        [0.05, 0.08, 2.0],
        [side * 1.23, 0.35, -0.2],
        magma,
      );
    // Bumpers: glowing tow hooks on the nose.
    for (const x of [-0.6, 0.6])
      k.mesh(
        "bumper-front",
        new T.TorusGeometry(0.09, 0.03, 10, 20),
        [x, 0.12, 2.85],
        k.accent,
      );
  },
);

const relicRunner = vehicle(
  "relic-runner",
  "Relic Runner",
  "A vine-draped expedition rig with a golden idol hood ornament and torch beacons. The jungle provides.",
  [0x3f6b34, 0xd8a833, 0x5a4128, 1, 8],
  (k) => {
    coachwork(k, 1.4, -0.85);
    const goldTrim = finish(0xd8a833, 0.3, 0.8);
    const vine = finish(0x3a6b2a, 0.85, 0);
    const wood = finish(0x5a4128, 0.8, 0);
    // Hood: golden idol head with twinkling eyes.
    k.mesh("hood", new T.SphereGeometry(0.5, 32, 24), [0, 0.95, 1.7], goldTrim);
    k.mesh("hood", new T.BoxGeometry(0.6, 0.35, 0.4), [0, 0.62, 1.85], goldTrim);
    const eyeMat = new T.MeshStandardMaterial({
      color: 0xffe9a8,
      emissive: 0xa86a00,
      emissiveIntensity: 1.4,
      roughness: 0.3,
    });
    for (const x of [-0.18, 0.18])
      k.mesh("hood", new T.SphereGeometry(0.09, 16, 12), [x, 1.0, 2.16], eyeMat);
    twinklesOf(k.root).push({ mat: eyeMat, phase: 1.2, base: 1.4 });
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (0.2 + (i / 5) * 0.6);
      const spike = k.mesh(
        "hood",
        new T.ConeGeometry(0.07, 0.3, 12),
        [Math.cos(a) * 0.52, 0.95 + Math.sin(a) * 0.52, 1.7],
        goldTrim,
      );
      spike.rotation.z = a - Math.PI / 2;
    }
    // Roof: expedition rack with rolled canvas and twin torches.
    for (const x of [-0.7, 0.7])
      k.bar("roof", [x, 1.42, -1.3], [x, 1.42, 0.3], 0.05, wood);
    for (const z of [-1.2, -0.5, 0.2])
      k.bar("roof", [-0.7, 1.42, z], [0.7, 1.42, z], 0.05, wood);
    const roll = k.mesh(
      "roof",
      new T.CylinderGeometry(0.22, 0.22, 1.3, 24),
      [0, 1.68, -0.5],
      cream(),
    );
    roll.rotation.z = Math.PI / 2;
    for (const x of [-0.85, 0.85]) {
      k.bar("roof", [x, 1.35, 0.35], [x, 1.95, 0.35], 0.06, wood);
      const mat = flameMaterial();
      const flame = k.mesh(
        "roof",
        new T.ConeGeometry(0.1, 0.32, 16),
        [x, 2.06, 0.35],
        mat,
      );
      flamesOf(k.root).push({ mesh: flame, phase: x * 4 });
    }
    mountedBeacon(k, [0, 1.51, -0.05], 0xffb03a);
    // Bed: relic vault crate with gold bands and a vine latch.
    k.mesh("bed", new T.BoxGeometry(1.7, 0.9, 1.5), [0, 0.95, -1.85], wood);
    for (const y of [0.65, 1.25])
      k.panel("bed", [1.78, 0.09, 1.58], [0, y, -1.85], goldTrim);
    k.bar("bed", [-0.5, 1.4, -1.85], [0.5, 1.4, -1.85], 0.05, vine);
    k.mesh("bed", new T.SphereGeometry(0.14, 16, 12), [0, 1.4, -1.1], goldTrim);
    // Doors: climbing vines with gold-leaf studs.
    for (const side of sides) {
      k.bar(
        door(side),
        [side * 1.24, 0.1, -1.1],
        [side * 1.24, 0.6, 0.7],
        0.045,
        vine,
      );
      for (const z of [-0.7, -0.1, 0.5])
        k.mesh(
          door(side),
          new T.IcosahedronGeometry(0.09, 0),
          [side * 1.26, 0.35 + (z + 0.7) * 0.12, z],
          vine,
        );
    }
    // Bumpers: brush guard with a centered gold disc.
    for (const x of [-0.7, 0, 0.7])
      k.bar("bumper-front", [x, 0.1, 2.75], [x, 0.75, 2.75], 0.05, k.dark);
    k.bar("bumper-front", [-0.7, 0.75, 2.75], [0.7, 0.75, 2.75], 0.05, k.dark);
    const disc = k.mesh(
      "bumper-front",
      new T.CylinderGeometry(0.16, 0.16, 0.06, 24),
      [0, 0.42, 2.78],
      goldTrim,
    );
    disc.rotation.x = Math.PI / 2;
  },
);

const goldRushRig = vehicle(
  "gold-rush-rig",
  "Gold Rush Rig",
  "A boiler-stoked gold hauler with a cowcatcher, brass stack and twinkling bullion bed. All aboard.",
  [0x7a1f1f, 0xd8a833, 0x1d2126, 1, 8],
  (k) => {
    coachwork(k, 1.4, -0.85);
    const brass = finish(0xc9973f, 0.3, 0.85);
    const iron = finish(0x1d2126, 0.45, 0.6);
    // Hood: brass boiler with bands and a glowing headlamp.
    const boiler = k.mesh(
      "hood",
      new T.CylinderGeometry(0.55, 0.55, 1.6, 32),
      [0, 0.85, 1.7],
      iron,
    );
    boiler.rotation.x = Math.PI / 2;
    for (const z of [1.2, 1.7, 2.2]) {
      const band = k.mesh(
        "hood",
        new T.TorusGeometry(0.56, 0.05, 10, 40),
        [0, 0.85, z],
        brass,
      );
      band.rotation.x = 0;
    }
    const lampMat = new T.MeshStandardMaterial({
      color: 0xffe9a8,
      emissive: 0xa86a00,
      emissiveIntensity: 1.8,
      roughness: 0.3,
    });
    k.mesh("hood", new T.SphereGeometry(0.18, 20, 14), [0, 1.0, 2.58], lampMat);
    twinklesOf(k.root).push({ mat: lampMat, phase: 0.4, base: 1.8 });
    k.mesh("hood", new T.CylinderGeometry(0.12, 0.16, 0.5, 20), [0, 1.5, 1.3], iron);
    k.mesh("hood", new T.CylinderGeometry(0.26, 0.14, 0.3, 24), [0, 1.85, 1.3], brass);
    // Roof: brass-trimmed cab with a bell.
    k.panel("roof", [1.7, 0.12, 1.6], [0, 2.02, -0.5], iron);
    for (const x of [-0.75, 0.75])
      k.bar("roof", [x, 1.4, -1.2], [x, 2.0, -1.2], 0.05, brass);
    const bell = k.mesh(
      "roof",
      new T.ConeGeometry(0.16, 0.3, 20),
      [0, 1.85, 0.2],
      brass,
    );
    bell.rotation.x = Math.PI;
    mountedBeacon(k, [0, 1.51, -0.05], 0xffb03a);
    // Bed: open bullion wagon with twinkling gold bars.
    k.mesh("bed", new T.BoxGeometry(1.8, 0.7, 1.6), [0, 0.85, -1.85], iron);
    const bullion = new T.MeshStandardMaterial({
      color: 0xd8a833,
      emissive: 0x6a4a00,
      emissiveIntensity: 0.8,
      roughness: 0.3,
      metalness: 0.8,
    });
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++)
        k.mesh(
          "bed",
          new T.BoxGeometry(0.5, 0.18, 0.3),
          [-0.55 + i * 0.55, 1.28 + j * 0.19, -1.85],
          bullion,
        );
    twinklesOf(k.root).push({ mat: bullion, phase: 2.4, base: 0.8 });
    // Doors: brass boiler bands along the flanks.
    for (const side of sides)
      for (const z of [-0.6, 0.1, 0.8])
        k.mesh(
          door(side),
          new T.TorusGeometry(0.3, 0.045, 8, 24),
          [side * 1.24, 0.45, z],
          brass,
        );
    // Bumpers: cowcatcher wedge on the nose.
    for (let i = 0; i < 5; i++) {
      const bar = k.mesh(
        "bumper-front",
        new T.BoxGeometry(0.08, 0.08, 1.1),
        [-0.5 + i * 0.25, 0.3, 2.9],
        iron,
      );
      bar.rotation.x = -0.5;
    }
    k.bar("bumper-front", [-0.6, 0.55, 2.7], [0.6, 0.55, 2.7], 0.04, brass);
  },
);

const jollyRoger = vehicle(
  "jolly-roger",
  "Jolly Roger",
  "A black-sailed raider with a skull figurehead, deck guns and a twinkling treasure hold. No prey, no pay.",
  [0x14161a, 0xf2ede0, 0x6b4a26, 1, 8],
  (k) => {
    coachwork(k, 1.4, -0.85);
    const bone = finish(0xf2ede0, 0.6, 0);
    const oak = finish(0x6b4a26, 0.8, 0);
    const iron = finish(0x2b2f34, 0.4, 0.8);
    // Hood: skull figurehead with twinkling doubloon eyes.
    k.mesh("hood", new T.SphereGeometry(0.45, 32, 24), [0, 0.9, 1.75], bone);
    k.mesh("hood", new T.BoxGeometry(0.5, 0.3, 0.35), [0, 0.55, 1.9], bone);
    const eyeMat = new T.MeshStandardMaterial({
      color: 0xd8a833,
      emissive: 0x6a4a00,
      emissiveIntensity: 1.5,
      roughness: 0.3,
      metalness: 0.8,
    });
    for (const x of [-0.16, 0.16])
      k.mesh("hood", new T.SphereGeometry(0.09, 16, 12), [x, 0.95, 2.16], eyeMat);
    twinklesOf(k.root).push({ mat: eyeMat, phase: 0.8, base: 1.5 });
    for (const side of [-1, 1]) {
      const boneBar = k.mesh(
        "hood",
        new T.CylinderGeometry(0.05, 0.05, 0.7, 10),
        [side * 0.55, 0.75, 1.75],
        bone,
      );
      boneBar.rotation.z = side * 0.7;
    }
    // Roof: black sail mast with rigging.
    k.bar("roof", [0, 1.4, -0.5], [0, 2.6, -0.5], 0.06, oak);
    k.panel("roof", [1.3, 0.9, 0.06], [0, 2.1, -0.5], iron);
    k.mesh("roof", new T.SphereGeometry(0.16, 16, 12), [0, 2.1, -0.45], bone);
    for (const x of [-0.6, 0.6])
      k.bar("roof", [x, 1.4, -0.5], [0, 2.55, -0.5], 0.02, oak);
    mountedBeacon(k, [0, 1.51, -0.05], 0xff3b3b);
    // Bed: treasure hold with twinkling doubloon mound.
    k.mesh("bed", new T.BoxGeometry(1.8, 0.7, 1.6), [0, 0.85, -1.85], oak);
    const doubloon = new T.MeshStandardMaterial({
      color: 0xd8a833,
      emissive: 0x6a4a00,
      emissiveIntensity: 0.9,
      roughness: 0.3,
      metalness: 0.85,
    });
    // Seat each stack on the hold and step upward by one coin thickness.
    const coin = new T.CylinderGeometry(0.14, 0.14, 0.05, 20);
    for (const [x, z, count] of [[-0.6, -1.85, 2], [0, -1.55, 3], [0.6, -1.85, 2]])
      for (let i = 0; i < count; i++)
        k.mesh("bed", coin, [x, 1.2 + (i + 0.5) * 0.05, z], doubloon);
    twinklesOf(k.root).push({ mat: doubloon, phase: 1.9, base: 0.9 });
    // Doors: deck guns bristling from both flanks.
    for (const side of sides)
      for (const z of [-0.5, 0.3]) {
        const gun = k.mesh(
          door(side),
          new T.CylinderGeometry(0.09, 0.12, 0.7, 16),
          [side * 1.35, 0.4, z],
          iron,
        );
        gun.rotation.z = Math.PI / 2;
      }
    // Bumpers: anchor stock on the nose.
    k.bar("bumper-front", [0, 0.15, 2.8], [0, 0.8, 2.8], 0.05, iron);
    k.bar("bumper-front", [-0.35, 0.62, 2.8], [0.35, 0.62, 2.8], 0.04, iron);
    for (const x of [-0.22, 0.22]) {
      const fluke = k.mesh(
        "bumper-front",
        new T.ConeGeometry(0.09, 0.25, 12),
        [x, 0.18, 2.8],
        iron,
      );
      fluke.rotation.x = Math.PI;
    }
  },
);

const stormChaser = vehicle(
  "storm-chaser",
  "Storm Chaser",
  "A lightning-rod roadster with a crackling roof array and twinkling storm lamps. Into the gale.",
  [0x2b3245, 0x9ac8ff, 0xe8ecf5, 1, 8],
  (k) => {
    coachwork(k, 1.4, -0.85);
    const bolt = finish(0x9ac8ff, 0.25, 0.4);
    const cloud = finish(0xe8ecf5, 0.8, 0);
    // Hood: cloud bank with an embedded lightning shard.
    k.mesh("hood", new T.SphereGeometry(0.55, 32, 24), [-0.4, 0.8, 1.7], cloud);
    k.mesh("hood", new T.SphereGeometry(0.45, 28, 20), [0.4, 0.75, 1.8], cloud);
    const shardMat = new T.MeshStandardMaterial({
      color: 0xcfe8ff,
      emissive: 0x9ac8ff,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    });
    const shard = k.mesh(
      "hood",
      new T.ConeGeometry(0.12, 0.7, 4),
      [0, 1.1, 1.75],
      shardMat,
    );
    shard.rotation.y = Math.PI / 4;
    twinklesOf(k.root).push({ mat: shardMat, phase: 1.1, base: 1.8 });
    // Roof: lightning-rod array with crackling tips.
    for (const x of [-0.5, 0, 0.5]) {
      k.bar("roof", [x, 1.4, -0.5], [x, 2.2, -0.5], 0.04, k.steel);
      const tip = k.mesh(
        "roof",
        new T.SphereGeometry(0.08, 14, 10),
        [x, 2.26, -0.5],
        shardMat,
      );
      tip.scale.setScalar(1);
    }
    mountedBeacon(k, [0, 1.51, -0.05], 0x9ac8ff);
    // Bed: rain barrel with overflow arcs.
    k.mesh(
      "bed",
      new T.CylinderGeometry(0.7, 0.6, 0.9, 28),
      [0, 0.95, -1.85],
      cloud,
    );
    for (const a of [0, 2.1, 4.2]) {
      const arc = k.mesh(
        "bed",
        new T.TorusGeometry(0.72, 0.04, 8, 32),
        [0, 0.95, -1.85],
        bolt,
      );
      arc.rotation.x = Math.PI / 2;
      arc.rotation.z = a;
    }
    const lampMat = new T.MeshStandardMaterial({
      color: 0xffe9a8,
      emissive: 0xa8822a,
      emissiveIntensity: 1.4,
      roughness: 0.3,
    });
    k.mesh("bed", new T.SphereGeometry(0.16, 18, 12), [0, 1.55, -1.85], lampMat);
    twinklesOf(k.root).push({ mat: lampMat, phase: 2.7, base: 1.4 });
    // Doors: rainbow pinstripes arcing over the flanks.
    for (const side of sides)
      for (let i = 0; i < 3; i++) {
        const stripe = k.mesh(
          door(side),
          new T.TorusGeometry(0.45 - i * 0.1, 0.035, 8, 24, Math.PI),
          [side * 1.24, 0.35, -0.2],
          finish([0xff3b5c, 0xf2c200, 0x2b7de2][i], 0.4, 0.2),
        );
        stripe.rotation.y = Math.PI / 2;
      }
    // Bumpers: gust splitter with twin fog lamps.
    k.panel("bumper-front", [1.6, 0.1, 0.5], [0, 0.18, 2.8], k.dark);
    for (const x of [-0.5, 0.5])
      k.mesh(
        "bumper-front",
        new T.SphereGeometry(0.12, 16, 12),
        [x, 0.3, 2.95],
        lampMat,
      );
  },
);

const siegeBreaker = vehicle(
  "siege-breaker",
  "Siege Breaker",
  "A battering-ram war rig with tower shields, a ballista rack and a twinkling dragon-eye crest. For the keep.",
  [0x6e6f75, 0x9a1f2e, 0x2b2f34, 1, 8],
  (k) => {
    coachwork(k, 1.4, -0.85);
    const crimson = finish(0x9a1f2e, 0.6, 0.1);
    const steel = finish(0x6e6f75, 0.4, 0.7);
    // Hood: battering ram with iron bands and a twinkling dragon eye.
    const ram = k.mesh(
      "hood",
      new T.CylinderGeometry(0.35, 0.35, 1.8, 24),
      [0, 0.85, 1.9],
      k.dark,
    );
    ram.rotation.x = Math.PI / 2;
    for (const z of [1.3, 1.9, 2.5])
      k.mesh("hood", new T.TorusGeometry(0.36, 0.05, 8, 28), [0, 0.85, z], steel);
    const eyeMat = new T.MeshStandardMaterial({
      color: 0xffd34d,
      emissive: 0xa86a00,
      emissiveIntensity: 1.6,
      roughness: 0.3,
    });
    k.mesh("hood", new T.SphereGeometry(0.2, 20, 14), [0, 1.25, 1.55], eyeMat);
    twinklesOf(k.root).push({ mat: eyeMat, phase: 0.6, base: 1.6 });
    for (const side of [-1, 1])
      k.bar("hood", [side * 0.7, 0.5, 1.2], [side * 0.7, 0.85, 1.2], 0.05, k.dark);
    // Roof: crenellated fighting top with a war horn.
    for (let i = 0; i < 4; i++)
      for (const z of [-1.15, 0.15])
        k.mesh("roof", new T.BoxGeometry(0.3, 0.3, 0.15), [-0.75 + i * 0.5, 1.65, z], steel);
    k.panel("roof", [1.9, 0.12, 1.7], [0, 1.45, -0.5], k.dark);
    const horn = k.mesh(
      "roof",
      new T.ConeGeometry(0.14, 0.7, 16),
      [0.6, 1.85, -0.5],
      finish(0xd8a833, 0.35, 0.8),
    );
    horn.rotation.z = -Math.PI / 2;
    k.panel("roof", [0.56, 0.08, 0.32], [0.54, 1.52, -0.5], steel, 0.025);
    for (const x of [0.38, 0.7])
      k.bar("roof", [x, 1.54, -0.5], [x, 1.85, -0.5], 0.05, steel);
    mountedBeacon(k, [0, 1.51, -0.05], 0xffd34d);
    // Two timber supports span the bed beneath all three bolt shafts.
    for (const z of [-2.2, -1.48])
      k.panel("bed", [1.64, 0.4, 0.15], [0, 0.68, z], k.dark, 0.025);
    for (const x of [-0.6, 0, 0.6]) {
      k.bar("bed", [x, 0.9, -2.4], [x, 0.9, -1.3], 0.05, k.dark);
      k.mesh("bed", new T.ConeGeometry(0.07, 0.3, 12), [x, 0.9, -1.15], steel).rotation.x = Math.PI / 2;
    }
    k.bar("bed", [-0.8, 0.9, -1.8], [0.8, 0.9, -1.8], 0.04, steel);
    const rackMat = new T.MeshStandardMaterial({
      color: 0x9a1f2e,
      emissive: 0x5a0f1c,
      emissiveIntensity: 0.9,
      roughness: 0.5,
    });
    k.panel("bed", [1.7, 0.5, 0.08], [0, 0.7, -2.55], rackMat);
    twinklesOf(k.root).push({ mat: rackMat, phase: 2.2, base: 0.9 });
    // Doors: tower shields with gold bosses.
    for (const side of sides) {
      k.panel(door(side), [0.08, 1.1, 1.4], [side * 1.24, 0.45, -0.2], crimson);
      k.mesh(
        door(side),
        new T.SphereGeometry(0.14, 18, 12),
        [side * 1.3, 0.45, -0.2],
        finish(0xd8a833, 0.3, 0.8),
      );
    }
    // Bumpers: portcullis grille on the nose.
    for (let i = 0; i < 5; i++)
      k.bar("bumper-front", [-0.5 + i * 0.25, 0.1, 2.8], [-0.5 + i * 0.25, 0.7, 2.8], 0.035, steel);
    k.bar("bumper-front", [-0.6, 0.7, 2.8], [0.6, 0.7, 2.8], 0.04, steel);
  },
);

const gridRunner = vehicle(
  "grid-runner",
  "Grid Runner",
  "A light-cycle-inspired interceptor with underglow, a holo canopy and twinkling trace lines. On the grid.",
  [0x0a0c14, 0x29e6ff, 0xff2a7a, 1, 8],
  (k) => {
    coachwork(k, 1.4, -0.85);
    const cyan = finish(0x29e6ff, 0.25, 0.3);
    const pink = finish(0xff2a7a, 0.25, 0.3);
    // Hood: faceted nose with a twinkling light strip.
    k.panel("hood", [1.6, 0.14, 1.2], [0, 0.7, 1.8], k.dark);
    const stripMat = new T.MeshStandardMaterial({
      color: 0x29e6ff,
      emissive: 0x29e6ff,
      emissiveIntensity: 2,
      roughness: 0.3,
    });
    k.mesh("hood", new T.BoxGeometry(0.12, 0.06, 1.1), [0, 0.78, 1.8], stripMat);
    twinklesOf(k.root).push({ mat: stripMat, phase: 0.3, base: 2 });
    for (const x of [-0.7, 0.7])
      k.mesh("hood", new T.BoxGeometry(0.5, 0.1, 0.9), [x, 0.72, 1.8], pink);
    // Roof: holo canopy with a glowing frame.
    const canopy = k.mesh(
      "roof",
      new T.SphereGeometry(0.75, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2),
      [0, 1.35, -0.5],
      new T.MeshStandardMaterial({
        color: 0x29e6ff,
        emissive: 0x1899bb,
        emissiveIntensity: 0.9,
        roughness: 0.15,
        metalness: 0.4,
        transparent: true,
        opacity: 0.85,
      }),
    );
    canopy.scale.set(1, 0.7, 1.3);
    for (const x of [-0.7, 0.7])
      k.bar("roof", [x, 1.35, -1.2], [x, 1.35, 0.2], 0.04, cyan);
    mountedBeacon(k, [0, 1.51, -0.05], 0x29e6ff);
    // Raise the exhaust deck on a vented engine housing bolted to the bed.
    k.panel("bed", [1.52, 0.44, 1.38], [0, 0.69, -1.85], k.dark);
    for (const side of sides)
      for (const y of [0.61, 0.76])
        k.panel("bed", [0.08, 0.045, 1.1], [side * 0.76, y, -1.85], cyan, 0.012);
    k.panel("bed", [1.7, 0.14, 1.5], [0, 0.95, -1.85], k.dark);
    const exhaustMat = new T.MeshStandardMaterial({
      color: 0xff2a7a,
      emissive: 0xff2a7a,
      emissiveIntensity: 2,
      roughness: 0.3,
    });
    const exhaust = k.mesh(
      "bed",
      new T.TorusGeometry(0.35, 0.08, 12, 32),
      [0, 1.1, -2.3],
      exhaustMat,
    );
    exhaust.rotation.x = 0;
    twinklesOf(k.root).push({ mat: exhaustMat, phase: 1.7, base: 2 });
    for (const x of [-0.5, 0.5])
      k.mesh("bed", new T.BoxGeometry(0.3, 0.12, 1.2), [x, 1.0, -1.85], cyan);
    // Doors: full-length light traces.
    for (const side of sides) {
      k.mesh(
        door(side),
        new T.BoxGeometry(0.06, 0.1, 2.2),
        [side * 1.24, 0.5, -0.2],
        side < 0 ? cyan : pink,
      );
      k.mesh(
        door(side),
        new T.CylinderGeometry(0.09, 0.09, 0.5, 16),
        [side * 1.24, 0.25, 0.7],
        k.dark,
      );
    }
    // Bumpers: underglow blades front and rear.
    k.mesh(
      "bumper-front",
      new T.BoxGeometry(1.8, 0.08, 0.3),
      [0, 0.12, 2.75],
      stripMat,
    );
    k.mesh(
      "bumper-rear",
      new T.BoxGeometry(1.8, 0.08, 0.3),
      [0, 0.12, -2.75],
      exhaustMat,
    );
  },
);

const petalDrifter = vehicle(
  "petal-drifter",
  "Petal Drifter",
  "A cherry-blossom festival roadster with a torii roof rack, lantern beacons and koi door crests. Catch the wind.",
  [0xf4a7c3, 0xc73e1d, 0xf2ede0, 1, 8],
  (k) => {
    coachwork(k, 1.4, -0.85);
    const blossom = finish(0xf4a7c3, 0.45, 0.2);
    const cream = finish(0xf2ede0, 0.5, 0.1);
    const vermilion = finish(0xc73e1d, 0.5, 0.2);
    const goldTrim = finish(0xd8a833, 0.3, 0.8);
    // Hood: five-petal blossom inlay with a gold heart.
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const petal = k.mesh(
        "hood",
        new T.SphereGeometry(0.3, 20, 14),
        [Math.cos(a) * 0.42, 0.68, 1.8 + Math.sin(a) * 0.42],
        blossom,
      );
      petal.scale.set(1, 0.35, 1);
    }
    k.mesh("hood", new T.SphereGeometry(0.14, 18, 12), [0, 0.7, 1.8], goldTrim);
    // Roof: mini torii rack with hanging lantern beacons.
    for (const side of [-1, 1]) {
      k.bar("roof", [side * 0.8, 1.4, -0.3], [side * 0.8, 2.2, -0.3], 0.07, vermilion);
      const lampMat = new T.MeshStandardMaterial({
        color: 0xf2ede0,
        emissive: 0xffb03a,
        emissiveIntensity: 1.6,
        roughness: 0.4,
      });
      const lamp = k.mesh(
        "roof",
        new T.SphereGeometry(0.2, 20, 14),
        [side * 0.8, 1.85, 0.25],
        lampMat,
      );
      lamp.scale.set(1, 1.25, 1);
      twinklesOf(k.root).push({ mat: lampMat, phase: side * 1.4, base: 1.6 });
      k.bar("roof", [side * 0.8, 2.0, 0.25], [side * 0.8, 2.2, -0.3], 0.03, k.dark);
    }
    k.bar("roof", [-1.1, 2.25, -0.3], [1.1, 2.25, -0.3], 0.08, vermilion);
    k.bar("roof", [-0.8, 2.0, -0.3], [0.8, 2.0, -0.3], 0.05, vermilion);
    mountedBeacon(k, [0, 1.51, -0.05], 0xffb03a);
    // Bed: picnic hamper with a blossom cloth and sake barrels.
    k.mesh("bed", new T.BoxGeometry(1.6, 0.7, 1.2), [0, 0.85, -1.85], cream);
    k.panel("bed", [1.7, 0.08, 1.3], [0, 1.24, -1.85], blossom);
    for (const x of [-0.45, 0.45]) {
      const barrel = k.mesh(
        "bed",
        new T.CylinderGeometry(0.22, 0.22, 0.6, 20),
        [x, 1.41, -1.85],
        finish(0x6b4a26, 0.8, 0),
      );
      barrel.rotation.x = Math.PI / 2;
    }
    // Doors: leaping-koi crests with gold fins.
    for (const side of sides) {
      const fish = k.mesh(
        door(side),
        new T.SphereGeometry(0.32, 24, 16),
        [side * 1.26, 0.45, -0.2],
        finish(0xe86a1d, 0.45, 0.2),
      );
      fish.scale.set(0.5, 1, 1.6);
      const fin = k.mesh(
        door(side),
        new T.ConeGeometry(0.12, 0.4, 12),
        [side * 1.28, 0.45, -0.85],
        goldTrim,
      );
      fin.rotation.x = -Math.PI / 2;
    }
    // Bumpers: bamboo brush guard with a blossom crest.
    for (const x of [-0.7, 0, 0.7])
      k.bar("bumper-front", [x, 0.1, 2.75], [x, 0.75, 2.75], 0.055, finish(0x4d7a35, 0.7, 0));
    k.bar("bumper-front", [-0.7, 0.75, 2.75], [0.7, 0.75, 2.75], 0.055, finish(0x4d7a35, 0.7, 0));
    k.mesh("bumper-front", new T.SphereGeometry(0.16, 18, 12), [0, 0.42, 2.78], blossom);
  },
);

const barnstormer = vehicle(
  "barnstormer",
  "Barnstormer",
  "A barn-red farm pickup with a spinning windmill rack, hay-bale bed and corn door decals. Storm the barnyard.",
  [0xb03028, 0xf2ede0, 0xd8a833, 1, 8],
  (k) => {
    coachwork(k, 1.4, -0.85);
    const barn = finish(0xb03028, 0.45, 0.2);
    const cream = finish(0xf2ede0, 0.5, 0.1);
    const straw = finish(0xd8a833, 0.75, 0);
    const leaf = finish(0x4d7a35, 0.7, 0);
    const steel = finish(0x9aa0a8, 0.35, 0.8);
    // Hood: wheat-sheaf emblem with a cream roundel.
    k.mesh("hood", new T.CylinderGeometry(0.42, 0.42, 0.06, 28), [0, 0.66, 1.8], cream);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const grain = k.mesh(
        "hood",
        new T.ConeGeometry(0.09, 0.42, 10),
        [Math.cos(a) * 0.22, 0.82, 1.8 + Math.sin(a) * 0.22],
        straw,
      );
      grain.rotation.x = -Math.sin(a) * 0.5;
      grain.rotation.z = Math.cos(a) * 0.5;
    }
    // Roof: mini windmill tower with a spinning four-blade rotor facing back.
    for (const sx of [-1, 1])
      k.bar("roof", [sx * 0.55, 1.4, -0.5], [sx * 0.3, 2.3, -0.5], 0.06, steel);
    k.bar("roof", [-0.55, 1.85, -0.5], [0.55, 1.85, -0.5], 0.04, steel);
    k.mesh("roof", new T.SphereGeometry(0.12, 16, 12), [0, 2.35, -0.5], barn);
    const rotor = new T.Group();
    for (let i = 0; i < 4; i++) {
      const blade = new T.Mesh(new T.BoxGeometry(0.22, 1.1, 0.05), cream);
      blade.position.set(0, 0.62, 0);
      const arm = new T.Group();
      arm.rotation.z = (i / 4) * Math.PI * 2;
      arm.add(blade);
      rotor.add(arm);
    }
    rotor.traverse((o) => {
      if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true;
    });
    k.groups.roof.add(rotor);
    rotor.position.set(0, 2.35, -0.62).sub(k.groups.roof.position);
    spinnersOf(k.root).push({ node: rotor, base: 0, speed: 2.2, axis: "z" });
    const beaconMat = new T.MeshStandardMaterial({
      color: 0xf2ede0,
      emissive: 0xffb03a,
      emissiveIntensity: 1.6,
      roughness: 0.4,
    });
    k.mesh("roof", new T.SphereGeometry(0.14, 18, 12), [0, 1.52, -0.05], beaconMat);
    twinklesOf(k.root).push({ mat: beaconMat, phase: 0.7, base: 1.6 });
    mountedBeacon(k, [0, 1.51, 0.35], 0xffb03a);
    // Bed: hay bales with twine bands and a milk churn.
    for (const x of [-0.45, 0.45]) {
      const bale = k.mesh(
        "bed",
        new T.CylinderGeometry(0.34, 0.34, 0.9, 24),
        [x, 0.95, -1.85],
        straw,
      );
      bale.rotation.x = Math.PI / 2;
      for (const z of [-2.05, -1.65]) {
        const band = k.mesh(
          "bed",
          new T.TorusGeometry(0.34, 0.03, 8, 28),
          [x, 0.95, z],
          finish(0x6b4a26, 0.8, 0),
        );
        band.rotation.x = 0;
      }
    }
    k.mesh("bed", new T.CylinderGeometry(0.16, 0.2, 0.55, 18), [0, 0.9, -1.85], steel);
    // Doors: corn-stalk decals with golden ears.
    for (const side of sides) {
      k.bar(door(side), [side * 1.26, 0.15, -0.2], [side * 1.26, 0.75, -0.2], 0.05, leaf);
      const ear = k.mesh(
        door(side),
        new T.ConeGeometry(0.11, 0.42, 12),
        [side * 1.28, 0.55, -0.2],
        straw,
      );
      ear.rotation.x = Math.PI;
    }
    // Bumpers: ranch cow-catcher with a barn-red crest.
    for (const x of [-0.6, -0.2, 0.2, 0.6])
      k.bar("bumper-front", [x, 0.05, 2.75], [x * 0.4, 0.8, 2.6], 0.05, steel);
    k.bar("bumper-front", [-0.6, 0.05, 2.75], [0.6, 0.05, 2.75], 0.05, steel);
    k.mesh("bumper-front", new T.BoxGeometry(0.5, 0.3, 0.08), [0, 0.42, 2.72], barn);
  },
);

const abyssDiver = vehicle(
  "abyss-diver",
  "Abyss Diver",
  "A deep-teal submersible pickup with a spinning sonar dome, periscope, porthole doors and a treasure bed. Dive the trench.",
  [0x1a5a7a, 0xbfe8ff, 0xd8a833, 1, 8],
  (k) => {
    coachwork(k, 1.4, -0.85);
    const teal = finish(0x1a5a7a, 0.4, 0.3);
    const brass = finish(0xd8a833, 0.35, 0.8);
    const glass = finish(0x9fd4e8, 0.15, 0.4);
    const steel = finish(0x9aa0a8, 0.35, 0.8);
    // Hood: brass diving-helmet emblem with a glass faceplate.
    k.mesh("hood", new T.SphereGeometry(0.42, 28, 20), [0, 0.72, 1.8], brass);
    k.mesh("hood", new T.CylinderGeometry(0.26, 0.26, 0.1, 24), [0, 0.72, 2.14], glass)
      .rotation.x = Math.PI / 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      k.mesh("hood", new T.SphereGeometry(0.06, 12, 8),
        [Math.cos(a) * 0.42, 0.72 + Math.sin(a) * 0.42, 1.8], brass);
    }
    // Roof: periscope with a spinning sonar dome facing back.
    k.bar("roof", [0.45, 1.4, -0.5], [0.45, 2.3, -0.5], 0.09, brass);
    k.bar("roof", [0.45, 2.3, -0.5], [0.45, 2.3, -0.1], 0.09, brass);
    k.mesh("roof", new T.BoxGeometry(0.22, 0.22, 0.3), [0.45, 2.3, 0.02], glass);
    for (const sx of [-1, 1])
      k.bar("roof", [sx * 0.55 - 0.45, 1.4, -0.9], [sx * 0.3 - 0.45, 2.1, -0.9], 0.05, steel);
    const sonar = new T.Group();
    const dome = new T.Mesh(new T.SphereGeometry(0.45, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2), glass);
    dome.castShadow = dome.receiveShadow = true;
    sonar.add(dome);
    for (let i = 0; i < 3; i++) {
      const fin = new T.Mesh(new T.BoxGeometry(0.06, 0.5, 0.9), brass);
      fin.position.y = 0.25;
      const arm = new T.Group();
      arm.rotation.y = (i / 3) * Math.PI * 2;
      arm.add(fin);
      sonar.add(arm);
    }
    sonar.traverse((o) => {
      if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true;
    });
    k.groups.roof.add(sonar);
    sonar.position.set(-0.45, 2.1, -0.9).sub(k.groups.roof.position);
    spinnersOf(k.root).push({ node: sonar, base: 0, speed: 1.8, axis: "y" });
    const beaconMat = new T.MeshStandardMaterial({
      color: 0xbfe8ff,
      emissive: 0x4de8ff,
      emissiveIntensity: 1.6,
      roughness: 0.4,
    });
    k.mesh("roof", new T.SphereGeometry(0.14, 18, 12), [0, 1.52, -0.05], beaconMat);
    twinklesOf(k.root).push({ mat: beaconMat, phase: 0.7, base: 1.6 });
    mountedBeacon(k, [0, 1.51, 0.35], 0x4de8ff);
    // Bed: treasure chest with a pearl hoard and oxygen tanks.
    k.mesh("bed", new T.BoxGeometry(1.1, 0.6, 0.7), [-0.5, 0.85, -1.85], finish(0x5a4028, 0.8, 0));
    k.mesh("bed", new T.CylinderGeometry(0.35, 0.35, 1.1, 20, 1, false, 0, Math.PI),
      [-0.5, 1.15, -1.85], brass).rotation.z = Math.PI / 2;
    k.mesh("bed", new T.SphereGeometry(0.2, 20, 14), [-0.5, 1.2, -1.85],
      finish(0xf2ede8, 0.2, 0.35));
    for (const x of [0.35, 0.75]) {
      const tank = k.mesh("bed", new T.CapsuleGeometry(0.16, 0.6, 8, 18), [x, 0.95, -1.85], teal);
      void tank;
      k.mesh("bed", new T.TorusGeometry(0.16, 0.03, 8, 20), [x, 0.95, -1.85], brass)
        .rotation.x = 0;
    }
    // Doors: brass portholes with glass centers and kelp decals.
    for (const side of sides) {
      k.mesh(door(side), new T.TorusGeometry(0.3, 0.07, 12, 28),
        [side * 1.24, 0.45, -0.2], brass).rotation.y = Math.PI / 2;
      k.mesh(door(side), new T.CircleGeometry(0.28, 24),
        [side * 1.245, 0.45, -0.2], glass).rotation.y = side * Math.PI / 2;
      k.bar(door(side), [side * 1.26, 0.05, 0.7], [side * 1.26, 0.55, 0.7], 0.045,
        finish(0x2e7a4a, 0.7, 0));
      k.mesh(door(side), new T.SphereGeometry(0.09, 12, 8), [side * 1.27, 0.62, 0.7],
        finish(0xc9d46a, 0.5, 0));
    }
    // Bumpers: harpoon rack with three brass-tipped shafts.
    for (const x of [-0.6, 0, 0.6]) {
      k.bar("bumper-front", [x, 0.2, 2.75], [x, 0.2, 3.3], 0.045, steel);
      k.mesh("bumper-front", new T.ConeGeometry(0.07, 0.3, 12), [x, 0.2, 3.42], brass)
        .rotation.x = Math.PI / 2;
    }
    k.bar("bumper-front", [-0.6, 0.2, 2.9], [0.6, 0.2, 2.9], 0.05, brass);
    k.mesh("bumper-front", new T.BoxGeometry(0.5, 0.3, 0.08), [0, 0.28, 2.72], teal);
  },
);

const fireflyRoadster = vehicle(
  "firefly-roadster",
  "Firefly Roadster",
  "A leaf-green garden pickup with a ladybug hood, honeycomb roof rack, glowing firefly lanterns and a flower bed. Light up the backyard.",
  [0x3f8a2a, 0xe8c53a, 0xd82a2a, 1, 8],
  (k) => {
    coachwork(k, 1.4, -0.85);
    const leaf = finish(0x3f8a2a, 0.4, 0.3);
    const shell = finish(0xd82a2a, 0.35, 0.4);
    const honey = finish(0xe8a833, 0.35, 0.5);
    const twig = finish(0x6a4a28, 0.8, 0);
    const glass = finish(0x9fd4e8, 0.15, 0.4);
    // Hood: ladybug-shell emblem with dots and sweeping antennae.
    k.mesh("hood", new T.SphereGeometry(0.42, 28, 20), [0, 0.72, 1.8], shell).scale.set(1.2, 0.7, 1);
    k.mesh("hood", new T.SphereGeometry(0.2, 20, 14), [0.5, 0.72, 1.8], finish(0x1a1a1a, 0.5, 0));
    for (const [dx, dz] of [[-0.2, 0.25], [-0.2, -0.25], [0.15, 0.3], [0.15, -0.3]] as const)
      k.mesh("hood", new T.SphereGeometry(0.07, 12, 8), [dx, 0.98, 1.8 + dz], finish(0x1a1a1a, 0.5, 0));
    for (const side of [-1, 1]) {
      k.bar("hood", [side * 0.45, 0.75, 2], [side * 0.7, 1.05, 2.35], 0.03, twig);
      k.mesh("hood", new T.SphereGeometry(0.06, 10, 8), [side * 0.7, 1.08, 2.35], honey);
    }
    // Roof: honeycomb cargo rack with glowing honey pots.
    for (const x of [-0.5, 0.5]) {
      k.bar("roof", [x - 0.45, 1.45, -1.3], [x - 0.45, 1.45, 0.1], 0.05, twig);
      k.bar("roof", [x + 0.45, 1.45, -1.3], [x + 0.45, 1.45, 0.1], 0.05, twig);
    }
    for (const z of [-1.2, -0.6, 0]) {
      k.bar("roof", [-0.95, 1.45, z], [0.95, 1.45, z], 0.05, twig);
      k.mesh("roof", new T.CylinderGeometry(0.22, 0.22, 0.3, 6), [-0.45, 1.62, z], honey);
      k.mesh("roof", new T.CylinderGeometry(0.22, 0.22, 0.3, 6), [0.45, 1.62, z], honey);
    }
    const lanternMat = new T.MeshStandardMaterial({
      color: 0xe8c53a,
      emissive: 0xd8f24a,
      emissiveIntensity: 1.6,
      roughness: 0.4,
    });
    for (const x of [-0.45, 0.45])
      k.mesh("roof", new T.SphereGeometry(0.16, 18, 12), [x, 1.82, -0.6], lanternMat);
    twinklesOf(k.root).push({ mat: lanternMat, phase: 0.4, base: 1.6 });
    mountedBeacon(k, [0, 1.51, 0.35], 0xd8f24a);
    // Spinning dragonfly-wing sunshade over the cab.
    const shade = new T.Group();
    const hub = new T.Mesh(new T.SphereGeometry(0.16, 16, 12), twig);
    hub.castShadow = hub.receiveShadow = true;
    shade.add(hub);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const wing = new T.Mesh(new T.CircleGeometry(0.55, 20),
        new T.MeshStandardMaterial({ color: 0xd8ecf2, roughness: 0.2, transparent: true, opacity: 0.6, side: T.DoubleSide }));
      wing.position.set(Math.cos(a) * 0.65, 0, Math.sin(a) * 0.65);
      wing.rotation.x = -Math.PI / 2;
      wing.castShadow = true;
      shade.add(wing);
    }
    k.groups.roof.add(shade);
    shade.position.set(0, 2.1, -0.6).sub(k.groups.roof.position);
    k.bar("roof", [0, 1.45, -0.6], [0, 2.1, -0.6], 0.05, twig);
    spinnersOf(k.root).push({ node: shade, base: 0, speed: 1.5, axis: "y" });
    // Bed: flower planter with blooms and a dew tank.
    k.mesh("bed", new T.BoxGeometry(1.5, 0.5, 1), [-0.35, 0.8, -1.85], twig);
    for (const [dx, dz, c] of [[-0.7, -2.1, 0xe85a9a], [-0.35, -1.7, 0xf2ede0], [0, -2, 0xe87a1d]] as const) {
      k.bar("bed", [dx, 1.05, dz], [dx, 1.5, dz], 0.04, leaf);
      k.mesh("bed", new T.SphereGeometry(0.2, 16, 12), [dx, 1.6, dz], finish(c, 0.5, 0));
    }
    const tank = k.mesh("bed", new T.CapsuleGeometry(0.22, 0.7, 8, 18), [0.7, 1, -1.85], glass);
    void tank;
    k.mesh("bed", new T.TorusGeometry(0.22, 0.04, 8, 20), [0.7, 1, -1.85], honey).rotation.x = 0;
    // Doors: leaf decals with glowing firefly-abdomen strips.
    for (const side of sides) {
      k.mesh(door(side), new T.SphereGeometry(0.32, 20, 12),
        [side * 1.24, 0.45, -0.2], leaf).scale.set(0.25, 1, 1.4);
      k.mesh(door(side), new T.BoxGeometry(0.06, 0.14, 0.9),
        [side * 1.26, 0.15, -0.2], lanternMat);
      k.bar(door(side), [side * 1.26, 0.05, 0.7], [side * 1.26, 0.55, 0.7], 0.045, leaf);
      k.mesh(door(side), new T.SphereGeometry(0.09, 12, 8), [side * 1.27, 0.62, 0.7],
        finish(0xe85a9a, 0.5, 0));
    }
    // Bumpers: twig brush-guard with lashed rails.
    for (const x of [-0.6, 0, 0.6])
      k.bar("bumper-front", [x, 0.05, 2.75], [x, 0.85, 2.6], 0.05, twig);
    k.bar("bumper-front", [-0.6, 0.45, 2.68], [0.6, 0.45, 2.68], 0.05, twig);
    k.bar("bumper-front", [-0.6, 0.85, 2.6], [0.6, 0.85, 2.6], 0.05, twig);
    k.mesh("bumper-front", new T.BoxGeometry(0.5, 0.3, 0.08), [0, 0.28, 2.72], leaf);
  },
);

const clockworkCoupe = vehicle(
  "clockwork-coupe",
  "Clockwork Coupe",
  "A brass-and-steel coupe with a gear hood emblem, a roof wind-up key, glowing dial lamps and a crate of spare cogs. Always on time.",
  [0xc9a24a, 0x8a8fa0, 0xb86a3c, 1, 8],
  (k) => {
    coachwork(k, 1.4, -0.85);
    const brass = finish(0xc9a24a, 0.3, 0.8);
    const steel = finish(0x8a8fa0, 0.3, 0.85);
    const copper = finish(0xb86a3c, 0.4, 0.75);
    const iron = finish(0x3a3f45, 0.6, 0.6);
    // Hood: toothed gear emblem with hub and winding stems.
    k.mesh("hood", new T.SphereGeometry(0.42, 28, 20), [0, 0.72, 1.8], brass).scale.set(1.2, 0.7, 1);
    k.mesh("hood", new T.CylinderGeometry(0.42, 0.42, 0.14, 28), [0, 0.72, 2.2], brass).rotation.x = Math.PI / 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tooth = k.mesh("hood", new T.BoxGeometry(0.14, 0.14, 0.14),
        [Math.cos(a) * 0.47, 0.72 + Math.sin(a) * 0.47, 2.2], brass);
      tooth.rotation.z = a;
    }
    k.mesh("hood", new T.CylinderGeometry(0.12, 0.12, 0.2, 16), [0, 0.72, 2.2], iron).rotation.x = Math.PI / 2;
    for (const side of [-1, 1])
      k.bar("hood", [side * 0.4, 0.72, 1.95], [side * 0.62, 0.72, 2.3], 0.03, copper);
    // Roof: brass rails with a dial spare and a spinning wind-up key.
    for (const x of [-0.5, 0.5]) {
      k.bar("roof", [x - 0.45, 1.45, -1.3], [x - 0.45, 1.45, 0.1], 0.05, brass);
      k.bar("roof", [x + 0.45, 1.45, -1.3], [x + 0.45, 1.45, 0.1], 0.05, brass);
    }
    for (const z of [-1.2, -0.6, 0])
      k.bar("roof", [-0.95, 1.45, z], [0.95, 1.45, z], 0.05, brass);
    const dialMat = new T.MeshStandardMaterial({
      color: 0xf2ede0,
      emissive: 0xffd24a,
      emissiveIntensity: 1.2,
      roughness: 0.4,
    });
    k.mesh("roof", new T.CylinderGeometry(0.4, 0.4, 0.1, 28), [-0.45, 1.55, -0.9], dialMat);
    k.mesh("roof", new T.TorusGeometry(0.4, 0.05, 8, 28), [-0.45, 1.55, -0.9], brass).rotation.x = Math.PI / 2;
    k.mesh("roof", new T.BoxGeometry(0.06, 0.02, 0.3), [-0.45, 1.61, -0.85], iron);
    twinklesOf(k.root).push({ mat: dialMat, phase: 0.2, base: 1.2 });
    mountedBeacon(k, [0, 1.51, 0.35], 0xffd24a);
    const key = new T.Group();
    const bow = new T.Mesh(new T.TorusGeometry(0.3, 0.07, 10, 24), steel);
    bow.castShadow = true;
    key.add(bow);
    const grip = new T.Mesh(new T.BoxGeometry(0.12, 0.55, 0.12), steel);
    grip.castShadow = true;
    key.add(grip);
    k.groups.roof.add(key);
    key.position.set(0.45, 1.95, -0.6).sub(k.groups.roof.position);
    k.bar("roof", [0.45, 1.45, -0.6], [0.45, 1.95, -0.6], 0.06, steel);
    spinnersOf(k.root).push({ node: key, base: 0, speed: 1.5, axis: "y" });
    // Bed: cog crate with spare gears and a coil spring.
    k.mesh("bed", new T.BoxGeometry(1.5, 0.5, 1), [-0.35, 0.8, -1.85], copper);
    for (const [dx, dz] of [[-0.7, -2.1], [-0.35, -1.7], [0, -2]] as const) {
      k.mesh("bed", new T.CylinderGeometry(0.2, 0.2, 0.1, 16), [dx, 1.15, dz], brass).rotation.x = Math.PI / 2;
      k.bar("bed", [dx, 1.05, dz], [dx, 1.15, dz], 0.03, iron);
    }
    for (let i = 0; i < 3; i++)
      k.mesh("bed", new T.TorusGeometry(0.2, 0.045, 8, 20), [0.7, 0.9 + i * 0.14, -1.85], steel).rotation.x = Math.PI / 2;
    k.mesh("bed", new T.CylinderGeometry(0.14, 0.18, 1, 14), [0.7, 0.7, -1.85], copper);
    // Doors: gear decals with glowing dial strips.
    for (const side of sides) {
      k.mesh(door(side), new T.CylinderGeometry(0.3, 0.3, 0.08, 20),
        [side * 1.24, 0.45, -0.2], brass).rotation.z = Math.PI / 2;
      k.mesh(door(side), new T.BoxGeometry(0.06, 0.14, 0.9),
        [side * 1.26, 0.15, -0.2], dialMat);
      k.bar(door(side), [side * 1.26, 0.05, 0.7], [side * 1.26, 0.55, 0.7], 0.045, copper);
      k.mesh(door(side), new T.SphereGeometry(0.09, 12, 8), [side * 1.27, 0.62, 0.7], brass);
    }
    // Bumpers: piston exhaust pipes with a brass crossbar.
    for (const x of [-0.6, 0, 0.6]) {
      k.mesh("bumper-front", new T.CylinderGeometry(0.09, 0.11, 0.7, 14), [x, 0.35, 2.68], steel).rotation.x = Math.PI / 2;
      k.mesh("bumper-front", new T.TorusGeometry(0.1, 0.03, 8, 14), [x, 0.35, 3.03], brass);
    }
    k.bar("bumper-front", [-0.6, 0.35, 2.68], [0.6, 0.35, 2.68], 0.05, brass);
    k.mesh("bumper-front", new T.BoxGeometry(0.5, 0.3, 0.08), [0, 0.62, 2.62], copper);
  },
);

const turboToaster = vehicle(
  "turbo-toaster",
  "Turbo Toaster",
  "A chrome pop-up toaster on wheels with glowing slots, a butter-dish spoiler, spinning heat dials and a roof rack of fresh toast. Always pops up.",
  [0xc23a2a, 0xb8bec8, 0xc98a4a, 1, 8],
  (k) => {
    coachwork(k, 1.4, -0.85);
    const chrome = finish(0xb8bec8, 0.25, 0.9);
    const red = finish(0xc23a2a, 0.4, 0.2);
    const toast = finish(0xc98a4a, 0.6, 0.0);
    const dark = finish(0x2a2d33, 0.6, 0.6);
    // Hood: toaster slots with heating glow and a half-popped slice.
    k.mesh("hood", new T.BoxGeometry(1.6, 0.3, 1.2), [0, 0.72, 1.8], chrome);
    for (const sx of [-0.4, 0.4]) {
      k.mesh("hood", new T.BoxGeometry(0.5, 0.12, 0.9), [sx, 0.88, 1.8], dark);
      k.mesh("hood", new T.BoxGeometry(0.56, 0.06, 0.96), [sx, 0.86, 1.8],
        new T.MeshStandardMaterial({ color: 0xe8641d, emissive: 0xe8641d, emissiveIntensity: 1.4 }));
    }
    const sliceMat = new T.MeshStandardMaterial({ color: 0xc98a4a, roughness: 0.6 });
    k.mesh("hood", new T.BoxGeometry(0.44, 0.7, 0.8), [-0.4, 1.2, 1.8], sliceMat);
    k.mesh("hood", new T.BoxGeometry(0.44, 0.5, 0.8), [0.4, 1.05, 1.8], sliceMat);
    k.mesh("hood", new T.BoxGeometry(0.2, 0.2, 0.1), [-0.4, 1.3, 2.22],
      new T.MeshStandardMaterial({ color: 0xffd24a, roughness: 0.4 }));
    // Roof: toast rack with fresh slices and a spinning heat dial.
    for (const x of [-0.6, 0.6]) {
      k.bar("roof", [x, 1.45, -1.2], [x, 1.45, 0.1], 0.05, chrome);
      k.bar("roof", [x, 1.45, -1.2], [x, 1.85, -1.2], 0.05, chrome);
      k.bar("roof", [x, 1.45, 0.1], [x, 1.85, 0.1], 0.05, chrome);
    }
    for (const z of [-0.9, -0.5, -0.1])
      k.mesh("roof", new T.BoxGeometry(1.3, 0.5, 0.08), [0, 1.7, z], toast);
    const dialMat = new T.MeshStandardMaterial({
      color: 0xf2ede0,
      emissive: 0xe8641d,
      emissiveIntensity: 1.2,
      roughness: 0.4,
    });
    k.mesh("roof", new T.CylinderGeometry(0.4, 0.4, 0.12, 28), [0, 1.52, 0.45], dialMat);
    k.mesh("roof", new T.TorusGeometry(0.4, 0.05, 8, 28), [0, 1.52, 0.45], chrome).rotation.x = Math.PI / 2;
    twinklesOf(k.root).push({ mat: dialMat, phase: 0.2, base: 1.2 });
    mountedBeacon(k, [0.8, 1.6, -2.2], 0xe8641d);
    const dial = new T.Group();
    const needle = new T.Mesh(new T.BoxGeometry(0.08, 0.02, 0.6), dark);
    needle.castShadow = true;
    dial.add(needle);
    k.groups.roof.add(dial);
    dial.position.set(0, 1.6, 0.45).sub(k.groups.roof.position);
    spinnersOf(k.root).push({ node: dial, base: 0, speed: 1.5, axis: "y" });
    // Bed: butter-dish spoiler with syrup jug and crumb tray.
    k.mesh("bed", new T.BoxGeometry(1.8, 0.18, 0.8), [0, 1.5, -2.2], chrome);
    for (const side of [-1, 1])
      k.bar("bed", [side * 0.8, 0.55, -2.2], [side * 0.8, 1.5, -2.2], 0.06, dark);
    k.mesh("bed", new T.BoxGeometry(0.5, 0.3, 0.3), [0, 1.7, -2.2],
      new T.MeshStandardMaterial({ color: 0xffd24a, roughness: 0.4 }));
    k.mesh("bed", new T.CylinderGeometry(0.18, 0.24, 0.5, 14), [-0.6, 0.78, -1.7], red);
    k.mesh("bed", new T.BoxGeometry(1.2, 0.25, 0.7), [0.2, 0.64, -1.8], dark);
    // Doors: toast-slice decals with glowing slot strips.
    for (const side of sides) {
      k.mesh(door(side), new T.BoxGeometry(0.08, 0.5, 0.4),
        [side * 1.24, 0.45, -0.2], toast);
      k.mesh(door(side), new T.BoxGeometry(0.06, 0.14, 0.9),
        [side * 1.26, 0.15, -0.2], dialMat);
      k.bar(door(side), [side * 1.26, 0.05, 0.7], [side * 1.26, 0.55, 0.7], 0.045, chrome);
      k.mesh(door(side), new T.SphereGeometry(0.09, 12, 8), [side * 1.27, 0.62, 0.7], red);
    }
    // Bumpers: oven-mitt guards with a chrome crossbar.
    for (const x of [-0.6, 0.6])
      k.mesh("bumper-front", new T.BoxGeometry(0.4, 0.5, 0.25), [x, 0.35, 2.68], red);
    k.bar("bumper-front", [-0.6, 0.35, 2.68], [0.6, 0.35, 2.68], 0.05, chrome);
    k.mesh("bumper-front", new T.BoxGeometry(0.5, 0.3, 0.08), [0, 0.62, 2.62], dark);
  },
);

const dataRunner = vehicle(
  "data-runner",
  "Data Runner",
  "A circuit-board street machine with glowing traces, a server-rack bed, a spinning drive platter and a holographic roof fin. Overclocks everything.",
  [0x0a5a2a, 0x22d8ff, 0xff2ad8, 1, 8],
  (k) => {
    coachwork(k, 1.4, -0.85);
    const pcb = finish(0x0a5a2a, 0.45, 0.3);
    const dark = finish(0x14161c, 0.5, 0.6);
    const cyan = new T.MeshStandardMaterial({
      color: 0x22d8ff, emissive: 0x22d8ff, emissiveIntensity: 1.4, roughness: 0.4,
    });
    const magenta = new T.MeshStandardMaterial({
      color: 0xff2ad8, emissive: 0xff2ad8, emissiveIntensity: 1.4, roughness: 0.4,
    });
    // Hood: server faceplate with glowing vents and a sensor dish.
    k.mesh("hood", new T.BoxGeometry(1.7, 0.3, 1.3), [0, 0.72, 1.8], dark);
    for (const sx of [-0.45, 0.45]) {
      k.mesh("hood", new T.BoxGeometry(0.55, 0.12, 0.95), [sx, 0.88, 1.8], cyan);
      k.mesh("hood", new T.BoxGeometry(0.61, 0.06, 1.0), [sx, 0.86, 1.8], dark);
    }
    k.mesh("hood", new T.CylinderGeometry(0.45, 0.55, 0.25, 28), [0, 0.95, 1.8], pcb);
    k.mesh("hood", new T.SphereGeometry(0.3, 20, 14), [0, 1.12, 1.8], magenta);
    // Roof: spinning drive platter on a mast with a holographic fin.
    k.mesh("roof", new T.CylinderGeometry(0.12, 0.16, 0.9, 16), [0, 1.85, -0.6], dark);
    k.mesh("roof", new T.CylinderGeometry(0.7, 0.7, 0.1, 36), [0, 2.32, -0.6], cyan);
    const platter = new T.Group();
    const arm = new T.Mesh(new T.BoxGeometry(0.1, 0.06, 1.1), dark);
    arm.castShadow = true;
    platter.add(arm);
    k.groups.roof.add(platter);
    platter.position.set(0, 2.4, -0.6).sub(k.groups.roof.position);
    spinnersOf(k.root).push({ node: platter, base: 0, speed: 2.5, axis: "y" });
    k.mesh("roof", new T.BoxGeometry(0.12, 0.9, 1.2), [0, 1.9, -1.7], magenta);
    k.mesh("roof", new T.BoxGeometry(0.2, 0.14, 1.3), [0, 1.42, -1.7], dark);
    twinklesOf(k.root).push({ mat: magenta, phase: 0.4, base: 1.4 });
    mountedBeacon(k, [0.8, 1.6, -2.2], 0x22d8ff);
    // Bed: server rack with drive bays and blinking LEDs.
    k.mesh("bed", new T.BoxGeometry(1.9, 1.1, 0.9), [0, 1.05, -2.1], dark);
    for (let i = 0; i < 3; i++) {
      k.mesh("bed", new T.BoxGeometry(1.6, 0.22, 0.1), [0, 0.75 + i * 0.32, -1.62], pcb);
      k.mesh("bed", new T.SphereGeometry(0.06, 10, 8), [-0.6 + i * 0.6, 0.75 + i * 0.32, -1.55],
        i % 2 ? cyan : magenta);
    }
    k.mesh("bed", new T.BoxGeometry(2.0, 0.14, 1.0), [0, 1.68, -2.1], cyan);
    for (const side of [-1, 1])
      k.bar("bed", [side * 0.85, 0.55, -2.1], [side * 0.85, 1.68, -2.1], 0.06, dark);
    // Doors: circuit-trace inlays with glowing vias.
    for (const side of sides) {
      k.mesh(door(side), new T.BoxGeometry(0.08, 0.5, 1.2),
        [side * 1.24, 0.45, -0.2], pcb);
      k.mesh(door(side), new T.BoxGeometry(0.06, 0.1, 1.0),
        [side * 1.27, 0.45, -0.2], cyan);
      for (const vz of [-0.5, -0.2, 0.1])
        k.mesh(door(side), new T.SphereGeometry(0.07, 10, 8), [side * 1.28, 0.52, vz], magenta);
      k.bar(door(side), [side * 1.26, 0.05, 0.7], [side * 1.26, 0.55, 0.7], 0.045, dark);
    }
    // Bumpers: crash bars with neon underglow strips.
    for (const x of [-0.6, 0.6])
      k.mesh("bumper-front", new T.BoxGeometry(0.4, 0.5, 0.25), [x, 0.35, 2.68], dark);
    k.bar("bumper-front", [-0.6, 0.35, 2.68], [0.6, 0.35, 2.68], 0.05, cyan);
    k.mesh("bumper-front", new T.BoxGeometry(1.4, 0.12, 0.08), [0, 0.14, 2.68], magenta);
  },
);

const sunChariot = vehicle(
  "sun-chariot",
  "Sun Chariot",
  "A gilded pharaoh's war-chariot with a sphinx prow, a spinning sun disc, a treasure-laden bed and hieroglyph door inlays. Rides like buried treasure.",
  [0xd8a428, 0x1c4ae8, 0x8a5a2a, 1, 8],
  (k) => {
    coachwork(k, 1.4, -0.85);
    const gold = finish(0xd8a428, 0.35, 0.8);
    const bronze = finish(0x8a5a2a, 0.45, 0.7);
    const lapis = new T.MeshStandardMaterial({
      color: 0x1c4ae8, emissive: 0x1c4ae8, emissiveIntensity: 0.8, roughness: 0.4,
    });
    const sun = new T.MeshStandardMaterial({
      color: 0xffc83a, emissive: 0xffc83a, emissiveIntensity: 1.4, roughness: 0.4,
    });
    // Hood: sphinx prow with a sun disc and gilded claws.
    k.mesh("hood", new T.BoxGeometry(1.7, 0.3, 1.3), [0, 0.72, 1.8], bronze);
    for (const sx of [-0.45, 0.45]) {
      k.mesh("hood", new T.BoxGeometry(0.55, 0.12, 0.95), [sx, 0.88, 1.8], gold);
      k.mesh("hood", new T.BoxGeometry(0.61, 0.06, 1.0), [sx, 0.86, 1.8], bronze);
    }
    k.mesh("hood", new T.CylinderGeometry(0.45, 0.55, 0.25, 28), [0, 0.95, 1.8], gold);
    k.mesh("hood", new T.SphereGeometry(0.3, 20, 14), [0, 1.12, 1.8], sun);
    // Roof: obelisk fin on a mast with a spinning sun disc.
    k.mesh("roof", new T.CylinderGeometry(0.12, 0.16, 0.9, 16), [0, 1.85, -0.6], bronze);
    k.mesh("roof", new T.CylinderGeometry(0.7, 0.7, 0.1, 36), [0, 2.32, -0.6], sun);
    const disc = new T.Group();
    const cross = new T.Mesh(new T.BoxGeometry(0.1, 0.06, 1.1), bronze);
    cross.castShadow = true;
    disc.add(cross);
    k.groups.roof.add(disc);
    disc.position.set(0, 2.4, -0.6).sub(k.groups.roof.position);
    spinnersOf(k.root).push({ node: disc, base: 0, speed: 2.5, axis: "y" });
    k.mesh("roof", new T.CylinderGeometry(0.25, 0.4, 1.2, 4), [0, 1.9, -1.7], gold);
    k.mesh("roof", new T.BoxGeometry(0.2, 0.14, 1.3), [0, 1.42, -1.7], bronze);
    twinklesOf(k.root).push({ mat: sun, phase: 0.4, base: 1.4 });
    mountedBeacon(k, [0.8, 1.6, -2.2], 0xffc83a);
    // Bed: treasure chest with amphora jars and gold ingots.
    k.mesh("bed", new T.BoxGeometry(1.9, 1.1, 0.9), [0, 1.05, -2.1], bronze);
    for (let i = 0; i < 3; i++) {
      k.mesh("bed", new T.BoxGeometry(1.6, 0.22, 0.1), [0, 0.75 + i * 0.32, -1.62], gold);
      k.mesh("bed", new T.SphereGeometry(0.06, 10, 8), [-0.6 + i * 0.6, 0.75 + i * 0.32, -1.55],
        i % 2 ? lapis : sun);
    }
    k.mesh("bed", new T.BoxGeometry(2.0, 0.14, 1.0), [0, 1.68, -2.1], gold);
    for (const side of [-1, 1])
      k.bar("bed", [side * 0.85, 0.55, -2.1], [side * 0.85, 1.68, -2.1], 0.06, bronze);
    // Doors: hieroglyph cartouches with gold seals.
    for (const side of sides) {
      k.mesh(door(side), new T.BoxGeometry(0.08, 0.5, 1.2),
        [side * 1.24, 0.45, -0.2], lapis);
      k.mesh(door(side), new T.BoxGeometry(0.06, 0.1, 1.0),
        [side * 1.27, 0.45, -0.2], gold);
      for (const vz of [-0.5, -0.2, 0.1])
        k.mesh(door(side), new T.SphereGeometry(0.07, 10, 8), [side * 1.28, 0.52, vz], sun);
      k.bar(door(side), [side * 1.26, 0.05, 0.7], [side * 1.26, 0.55, 0.7], 0.045, bronze);
    }
    // Bumpers: battering ram with a scarab boss.
    for (const x of [-0.6, 0.6])
      k.mesh("bumper-front", new T.BoxGeometry(0.4, 0.5, 0.25), [x, 0.35, 2.68], bronze);
    k.bar("bumper-front", [-0.6, 0.35, 2.68], [0.6, 0.35, 2.68], 0.05, gold);
    k.mesh("bumper-front", new T.SphereGeometry(0.28, 16, 12), [0, 0.35, 2.72], lapis);
  },
);

const brimstone = vehicle(
  "brimstone", "Brimstone",
  "A horned devil truck with molten exhausts and tire tracks that cool into black rubber.",
  [0xbf0b22,0xff6725,0x231321,0.85,9],
  (k)=>{
    coachwork(k,1.42,-.96);
    const obsidian=finish(0x210f1c,.27,.66),bone=finish(0xffce89,.36,.25);
    const lava=new T.MeshStandardMaterial({color:0xff2700,emissive:0xff1400,emissiveIntensity:2});
    for(const side of sides){
      // Taper the horns along a curved spine and keep each root on the roof.
      const spine=new T.CatmullRomCurve3([[.68,1.38,0],[.93,1.62,-.09],[1.24,1.99,-.17],[1.29,2.27,-.34],[1.12,2.68,-.61]].map(([x,y,z])=>new T.Vector3(x*side,y,z)));
      const horn=new T.TubeGeometry(spine,40,1,28,false);
      const pos=horn.attributes.position;
      for(let i=0;i<=40;i++){
        const center=spine.getPointAt(i/40);
        for(let j=0;j<=28;j++){
          const idx=i*29+j;
          const vertex=new T.Vector3().fromBufferAttribute(pos,idx).sub(center).multiplyScalar(.29*(1-i/41)).add(center);
          pos.setXYZ(idx,vertex.x,vertex.y,vertex.z);
        }
      }
      horn.computeVertexNormals();
      k.mesh("roof",horn,[0,0,0],bone);
      k.oval("roof",[.34,.18,.34],[side*.68,1.46,0],obsidian);
      k.panel("hood",[.84,.14,.19],[side*.61,.43,2.64],lava).rotation.z=side*.29;
      k.panel("hood",[.92,.21,.23],[side*.61,.62,2.65],obsidian).rotation.z=side*.29;
      k.panel("hood",[.19,.075,1.85],[side*.35,.65,1.69],obsidian);
      k.panel(door(side),[.08,.16,1.87],[side*1.225,.26,-.17],lava).rotation.x=.13;
      for(let i=0;i<3;i++){
        k.panel(door(side),[.09,.56,.15],[side*1.25,.29,i*.28-.55],obsidian).rotation.x=-.44;
      }
      k.bar("bed",[side*.73,.41,-1.52],[side*1,.95,-2.42],.12,obsidian);
      for(let i=0;i<2;i++){
        const x=side*(.52+i*.54);
        k.bar("bed",[x,.47,-1.51],[x,.48,-2.89],.25,obsidian);
        k.bar("bed",[x,.48,-2.9],[x,.48,-2.94],.188,lava);
      }
      const fin=k.panel("bed",[.13,.62,.96],[side*1.33,1.03,-2.22],k.paint);
      fin.rotation.x=.36;
    }
    for(let i=-3;i<=3;i++)k.mesh("bumper-front",new T.ConeGeometry(.115,.32,24),[i*.218,.27,2.82],bone).rotation.z=Math.PI;
    k.panel("bed",[2.64,.14,.57],[0,1.05,-2.35],obsidian).rotation.x=.16;
    k.panel("bed",[2.42,.07,.08],[0,1.075,-2.63],lava);
    for(let i=-1;i<=1;i++)k.mesh("roof",new T.ConeGeometry(.14,.43,24),[i*.32,1.65,-.48],obsidian).rotation.x=-.48;
  },
);

const bookworm = vehicle(
  "bookworm", "The Bookworm",
  "A gilt-edged paper speedster with a folding fan spoiler and a whale mascot.",
  [0x166a9e,0xf9ecbb,0xdc493d,.85,9],
  k=>{
    coachwork(k,1.32,-.98);
    const foil=finish(0xe0a638,.23,.78),stock=finish(0xffebbd,.64,.04);
    for(const side of sides){
      for(let i=0;i<4;i++){
        k.panel("hood",[.42,.066,1.75],[side*(1.09-.05*i),.39+i*.084,1.72],i===3?foil:stock);
        k.panel("bed",[.4,.066,1.55],[side*(1.09-.05*i),.4+i*.084,-1.7],i===3?foil:stock);
      }
      k.bar("hood",[.64*side,.68,1],[.64*side,.68,2.58],.045,foil);
      k.bar("bed",[side*.8,.49,-1.65],[side*1.26,1.04,-2.32],.08,foil);
      for(let i=0;i<6;i++)
        k.panel("bed",[.26,.05,.77],[side*(.11+i*.21),1.06+i*.038,-2.22],i%2?stock:k.paint).rotation.z=side*(i%2?.52:-.18);
      k.bar("hood",[0,.87,1.54],[side*.18,.98,1.5],.06,foil);
    }
    k.panel("hood",[.28,.37,.4],[0,.54,1.91],foil);
    k.mesh("hood",new T.SphereGeometry(.19,32,20),[0,.84,1.91],foil).scale.set(1,.92,1.69);
    k.bar("hood",[0,.83,1.82],[0,.88,1.54],.078,foil);
  }
);

const ridgeback=vehicle("ridgeback","Ridgeback","Bronze fins, amber headlamps and overlapping plates straight out of the fern forest.",[0x135446,0xe5ac56,0x5c2c1d,.86,9],k=>{
 coachwork(k,1.38,-.93);
 const bronze=finish(0xc87938,.29,.74),amber=new T.MeshStandardMaterial({color:0xffb535,emissive:0xe7750b,emissiveIntensity:1.1});
 for(const side of sides){
  for(let i=0;i<5;i++)k.panel("hood",[1.04,.16,.46],[side*.52,.61+i*.014,2.37-i*.36],i%2?bronze:k.paint).rotation.x=-.13;
  k.bar("bed",[side*.83,.32,-1.33],[side*1.09,.88,-2.3],.14,bronze);
  for(let j=0;j<3;j++){
    const fin=k.mesh("bed",new T.ConeGeometry(.31,.88,8),[side*1.01,.86,-1.46-j*.32],bronze);
    fin.rotation.x=-.42;(k.root.userData.ridgeFins??=[]).push(fin);
    k.oval("hood",[.3,.23,.2],[side*(.42+j*.31),.5,2.65],amber);
  }
  k.bar("bumper-front",[side*1,.14,2.62],[side*.93,.78,2.68],.065,bronze);
 }
});
const nightPorter=vehicle("night-porter","Night Porter","A black enamel streamliner with brass side rods and an illuminated pilot.",[0x152233,0xdb963e,0x993622,.84,9],k=>{
 coachwork(k,1.28,-.96);
 const gold=finish(0xeab050,.24,.76),steel=finish(0x17212f,.28,.66),light=new T.MeshStandardMaterial({color:0xffdf9a,emissive:0xffae35,emissiveIntensity:1.3});
 k.bar("hood",[0,.58,.93],[0,.68,2.51],.51,steel);
 k.bar("hood",[0,.68,2.47],[0,.68,2.65],.46,gold);
 k.bar("hood",[0,.68,2.62],[0,.68,2.72],.35,light);
 for(const side of sides){
   for(let i=0;i<6;i++){
     const x=side*(.12+i*.17);
     k.bar("bumper-front",[x,.42,2.58],[x*1.2,-.12,2.89-Math.abs(x)*.2],.046,gold);
     k.panel("hood",[.11,.19,.089],[side*1.14,.4,1.03+i*.22],light);
   }
   k.bar("bumper-front",[0,-.12,2.89],[side*1.21,-.12,2.69],.064,gold);
   k.bar("bed",[side*.85,.36,-1.2],[side*.85,.6,-2.54],.22,steel);
   k.bar("bed",[side*.8,.39,-1.8],[side*1.1,.4,-1.8],.12,gold);
   const rod=k.bar("bed",[side*1.08,.4,-1.25],[side*1.08,.4,-2.4],.088,gold);
   rod.userData.restY=rod.position.y;(k.root.userData.sideRods??=[]).push(rod);
 }
});
const downbeat=vehicle("downbeat","Downbeat","A lacquered bandleader’s roadster with polished trumpet pipes and a bass drum grille.",[0x0d6263,0xe8aa47,0xac2437,.84,9],k=>{
 coachwork(k,1.36,-.96);
 const brass=finish(0xf1b640,.28,.79),ivory=finish(0xffecbd,.34,.36);
 k.bar("hood",[0,.39,2.44],[0,.39,2.66],.54,brass);
 k.bar("hood",[0,.39,2.48],[0,.39,2.71],.46,ivory);
 for(const side of sides){
  k.bar("bed",[side*.91,.41,-1.16],[side*.91,1.04,-2.26],.14,brass);
  k.mesh("bed",new T.CylinderGeometry(.35,.13,.54,28),[side*.91,1.13,-2.44],brass).rotation.x=-1.09;
  k.oval("bed",[.296,.15,.105],[side*.91,1.26,-2.68],finish(0x5a2f19,.54,.17));
  for(let j=0;j<4;j++)k.panel("hood",[.19,.13,.94],[side*(.36+j*.196),.62,1.87],j%2?brass:ivory);
 }
});

const dewdrop=vehicle("dewdrop","Dewdrop","A spotted beetle with luminous feelers, a pearl shell and a curling vine bumper.",[0x44318b,0x29dcbe,0xe34972,.81,9],k=>{
 coachwork(k,1.34,-.93);
 const glow=new T.MeshStandardMaterial({color:0x87ffde,emissive:0x35deb3,emissiveIntensity:1.4});
 for(const side of sides){
  k.oval("bed",[.61,.64,1.02],[side*.52,.66,-1.64],k.paint);
  for(let i=0;i<3;i++)k.oval("bed",[.136,.095,.16],[side*.67,1.28-Math.abs(1-i)*.14,-1.66+(i-1)*.54],glow);
  k.bar("hood",[side*.57,.57,1.94],[side*.98,1.52,2.4],.052,k.paint);
  k.oval("hood",[.21,.25,.21],[side*.98,1.52,2.4],glow);
  k.oval("hood",[.47,.31,.77],[side*.49,.58,1.77],k.paint);
  k.oval("hood",[.28,.21,.17],[side*.64,.52,2.56],glow);
  k.bar("bumper-front",[side*.15,-.13,2.83],[side*1.16,.27,2.73],.102,k.paint);
 }
});

const matinee=vehicle("matinee","Matinee","A chrome-trimmed picture car carrying two film reels and a golden studio badge.",[0xc42631,0xffb939,0x12172b,.86,9],k=>{
 coachwork(k,1.35,-.96);
 const chrome=finish(0xeae8d1,.19,.84),ebony=finish(0x181f30,.57,.23),gold=finish(0xe3ad47,.33,.82);
 for(const side of sides){
  const x=side*.55;
  k.bar("bed",[x,.78,-1.75],[x,.78,-2.1],.515,chrome);
  k.bar("bed",[x,.78,-1.72],[x,.78,-2.13],.13,gold);
  for(let j=0;j<6;j++){
    const a=j*Math.PI/3;
    k.bar("bed",[x+.32*Math.cos(a),.78+.32*Math.sin(a),-1.69],[x+.32*Math.cos(a),.78+.32*Math.sin(a),-2.12],.105,ebony)
  }
  k.bar("hood",[side*.66,.5,1.23],[side*.91,.5,2.38],.103,chrome);
  k.oval("hood",[.23,.24,.29],[side*.87,.47,2.4],gold);
  k.bar("bumper-front",[side*.6,-.04,2.81],[side*1.46,.25,2.51],.09,chrome);
 }
 for(let i=-4;i<=4;i++)k.panel("hood",[.098,.72,.13],[i*.146,.31,2.69],chrome);
 k.oval("hood",[.21,.28,.12],[0,.79,2.42],gold);
});

const perihelion=vehicle("perihelion","Perihelion","Clockwork Observatory pursuit special. Twin orbital rings frame a luminous star core.",[0x122948,0xefb847,0x5bdfdb,.84,9],k=>{
 coachwork(k,1.1,-0.94);
 const trim=finish(0xefb847,.25,.68),glass=finish(0x5bdfdb,.2,.35),shell=finish(0xdb4842,.34,.55);
 for(const side of sides){
  k.bar("hood",[side*.73,.5,1.1],[side*.85,.41,2.43],.094,trim);
  k.oval("hood",[.24,.24,.27],[side*.89,.37,2.44],glass);
  k.bar("bumper-front",[side*.45,-.04,2.73],[side*1.39,.18,2.53],.084,trim);
  k.oval("bed",[.48,.48,.48],[side*.59,.67,-1.8],glass);
 for(let j=0;j<12;j++){const t=j*Math.PI/6,u=t+Math.PI/6;
 k.bar("bed",[side*.59+.58*Math.cos(t),.67+.58*Math.sin(t),-1.8],[side*.59+.58*Math.cos(u),.67+.58*Math.sin(u),-1.8],.073,j%2?shell:trim);}
 }
 for(let i=-3;i<=3;i++)k.panel("hood",[.07,.57,.12],[i*.14,.31,2.66],trim);
});

const nautilus=vehicle("nautilus","Nautilus","Pearlwater Reef pursuit special. Pearl lamps and a pair of swept coral fins.",[0x046087,0xff826d,0x90f6dc,.84,9],k=>{
 coachwork(k,1.1740000000000002,-0.97);
 const trim=finish(0xff826d,.25,.68),glass=finish(0x90f6dc,.2,.35),shell=finish(0xffd75c,.34,.55);
 for(const side of sides){
  k.bar("hood",[side*.73,.5,1.1],[side*.85,.41,2.43],.094,trim);
  k.oval("hood",[.24,.24,.27],[side*.89,.37,2.44],glass);
  k.bar("bumper-front",[side*.45,-.04,2.73],[side*1.39,.18,2.53],.084,trim);
  for(let j=0;j<5;j++)k.bar("bed",[side*.74,.16,-1.51],[side*(1.28-j*.085),.69+j*.12,-1.68-j*.15],.133,j%2?shell:trim);
k.oval("bed",[.41,.47,.4],[side*.42,.63,-1.79],glass);
 }
 for(let i=-3;i<=3;i++)k.panel("hood",[.07,.57,.12],[i*.14,.31,2.66],trim);
});

const caravan=vehicle("caravan","Caravan","Saffron Bazaar pursuit special. Silk canopy with gold finials.",[0x902941,0xf3aa28,0x27b1b8,.84,9],k=>{
 coachwork(k,1.248,-1);
 const trim=finish(0xf3aa28,.25,.68),glass=finish(0x27b1b8,.2,.35),shell=finish(0xffe3a5,.34,.55);
 for(const side of sides){
  k.bar("hood",[side*.73,.5,1.1],[side*.85,.41,2.43],.094,trim);
  k.oval("hood",[.24,.24,.27],[side*.89,.37,2.44],glass);
  k.bar("bumper-front",[side*.45,-.04,2.73],[side*1.39,.18,2.53],.084,trim);
  k.bar("bed",[side*.82,.13,-2.07],[side*.82,1.47,-2.07],.079,trim);
k.oval("bed",[.17,.21,.17],[side*.82,1.51,-2.07],glass);
for(let j=0;j<3;j++)k.panel("bed",[.36,.17,1.16],[side*(.185+j*.36),1.37-j*.11,-1.65],j%2?shell:trim);
 }
 for(let i=-3;i<=3;i++)k.panel("hood",[.07,.57,.12],[i*.14,.31,2.66],trim);
});

const tailwind=vehicle("tailwind","Tailwind","Windward Festival pursuit special. Twin diamond pennants and a gilded mast.",[0xb92829,0xffdc74,0x049979,.84,9],k=>{
 coachwork(k,1.322,-1.03);
 const trim=finish(0xffdc74,.25,.68),glass=finish(0x049979,.2,.35),shell=finish(0xfff5c4,.34,.55);
 for(const side of sides){
  k.bar("hood",[side*.73,.5,1.1],[side*.85,.41,2.43],.094,trim);
  k.oval("hood",[.24,.24,.27],[side*.89,.37,2.44],glass);
  k.bar("bumper-front",[side*.45,-.04,2.73],[side*1.39,.18,2.53],.084,trim);
  k.bar("bed",[side*.83,.14,-1.85],[side*.83,1.85,-1.85],.054,trim);
for(let j=-4;j<=4;j++)k.panel("bed",[.94-.19*Math.abs(j),.1,.1],[side*.83,1.27+j*.11,-1.88],j%2?glass:shell);
 }
 for(let i=-3;i<=3;i++)k.panel("hood",[.07,.57,.12],[i*.14,.31,2.66],trim);
});

const crazing=vehicle("crazing","Crazing","Porcelain Court pursuit special. A fluted ceramic tail and gold handles.",[0x163885,0xfff2d1,0xed9952,.84,9],k=>{
 coachwork(k,1.3960000000000001,-1.06);
 const trim=finish(0xfff2d1,.25,.68),glass=finish(0xed9952,.2,.35),shell=finish(0x7cbee3,.34,.55);
 for(const side of sides){
  k.bar("hood",[side*.73,.5,1.1],[side*.85,.41,2.43],.094,trim);
  k.oval("hood",[.24,.24,.27],[side*.89,.37,2.44],glass);
  k.bar("bumper-front",[side*.45,-.04,2.73],[side*1.39,.18,2.53],.084,trim);
  for(let j=0;j<5;j++)k.bar("bed",[side*(.14+j*.193),.17,-1.7],[side*(.24+j*.21),.87,-1.9],.11,j%2?glass:trim);
k.oval("hood",[.14,.27,.41],[side*.65,.68,1.76],shell);
 }
 for(let i=-3;i<=3;i++)k.panel("hood",[.07,.57,.12],[i*.14,.31,2.66],trim);
});

const solstice=vehicle("solstice","Solstice","Aurora Relay pursuit special. A dual-coil generator with polar lights.",[0x44267c,0x38eddc,0xe1f7ff,.84,9],k=>{
 coachwork(k,1.4700000000000002,-1.0899999999999999);
 const trim=finish(0x38eddc,.25,.68),glass=finish(0xe1f7ff,.2,.35),shell=finish(0xef517f,.34,.55);
 for(const side of sides){
  k.bar("hood",[side*.73,.5,1.1],[side*.85,.41,2.43],.094,trim);
  k.oval("hood",[.24,.24,.27],[side*.89,.37,2.44],glass);
  k.bar("bumper-front",[side*.45,-.04,2.73],[side*1.39,.18,2.53],.084,trim);
  k.bar("bed",[side*.55,.67,-1.18],[side*.55,.67,-2.4],.41,shell);
for(let j=0;j<6;j++)k.bar("bed",[side*.55,.67,-1.18-j*.22],[side*.55,.67,-1.26-j*.22],.48,j%2?trim:glass);
 }
 for(let i=-3;i<=3;i++)k.panel("hood",[.07,.57,.12],[i*.14,.31,2.66],trim);
});

export const DREAM_VEHICLES = [
  cakeCruiser,
  gingerbreadGlider,
  hauntedHearse,
  windupWonder,
  loopLauncher,
  slagHauler,
  canyonCamper,
  meteorProspector,
  magmaHauler,
  relicRunner,
  goldRushRig,
  jollyRoger,
  stormChaser,
  siegeBreaker,
  gridRunner,
  petalDrifter,
  barnstormer,
  abyssDiver,
  fireflyRoadster,
  clockworkCoupe,
  turboToaster,
  dataRunner,
  sunChariot,
  brimstone,
  bookworm,
  ridgeback,
  nightPorter,
  matinee,
  solstice,
  crazing,
  tailwind,
  caravan,
  nautilus,
  perihelion,
  dewdrop,
  downbeat,
];

export function dreamAnimate(root: T.Group, time: number): void {
  animateDream(root, time);
}
