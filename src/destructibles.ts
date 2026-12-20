import RAPIER from "@dimforge/rapier3d-compat";
import { Euler, Quaternion, Vector3 } from "three";
import { ROUTES } from "./routes.ts";
import { PARTS, type PartState } from "./damage.ts";
import { breakMarket, isMarket, marketParts, marketShape, type MarketKind } from "./winter-market.ts";
export type PropKind =
  | MarketKind
  | "sign"
  | "trash"
  | "barrel"
  | "gravestone"
  | "snowman"
  | "snowball"
  | "skull"
  | "pumpkin"
  | "candy-apple"
  | "gumdrop-boulder"
  | "peppermint-barrel"
  | "chocolate-crate"
  | "cotton-candy-cart"
  | "lollipop-stand"
  | "christmas-ornament"
  | "christmas-snow-boulder"
  | "christmas-cracker-barrel"
  | "christmas-gift-crate"
  | "christmas-cocoa-cart"
  | "cookie"
  | "cracker"
  | "fruit"
  | "supply-crate"
  | "oxygen-tank"
  | "idol-totem"
  | "torch-post"
  | "tnt-crate"
  | "wanted-sign"
  | "powder-keg"
  | "ball-stack"
  | "kite"
  | "wind-chime"
  | "quintain"
  | "hay-bale"
  | "holo-sign"
  | "parking-meter"
  | "paper-lantern"
  | "koi-nobori"
  | "corn-stalk"
  | "milk-churn"
  | "pearl-orb"
  | "kelp-bundle"
  | "dew-drop"
  | "pollen-puff"
  | "loose-cog"
  | "mainspring-coil"
  | "wall-piece"
  | "cookie-crumb"
  | "sugar-cube"
  | "data-chip"
  | "pixel-cube"
  | "canopic-jar"
  | "scarab-idol";
export type PropDefinition = {
  enableHitbox?:boolean;
  collisionMode?: import("./custom-level").CollisionMode;
  id: string;
  kind: PropKind;
  x: number;
  z: number;
  ground: number;
  scale?: number;
  yaw?: number;
  angle?: number;
  roll?: number;
};
export type TrashPiece = {
  lid?: boolean;
  body: RAPIER.RigidBody;
  size: number[];
  color: number;
};
export type PropState = {
  definition: PropDefinition;
  body: RAPIER.RigidBody;
  colliders: RAPIER.Collider[];
  joint?: RAPIER.ImpulseJoint;
  broken: boolean;
  spilled: boolean;
  burningUntil: number;
  pieces: TrashPiece[];
  lastHit: number;
};
export function propDefinitions(lab = false): PropDefinition[] {
  const lanes = lab ? [{ id: "lab", x: 0 }] : ROUTES;
  return lanes.flatMap((r) =>
    (["sign", "trash", "barrel"] as const).map((kind, i) => ({
      id: `${r.id}-${kind}`,
      kind,
      x: r.x + 10,
      z: lab ? 10 + i * 12 : -45 + i * 12,
      ground: lab ? 0 : -0.12,
    })),
  );
}
export function propHeight(kind: string) {
  if (isMarket(kind)) return 0;
  if (kind === "sign") return 1.6;
  if (kind === "snowman") return 1.4;
  if (kind === "snowball") return 4;
  if (kind === "gravestone") return 0.9;
  if (kind === "trash") return 0.65;
  if (kind === "skull") return 0.45;
  if (kind === "pumpkin") return 0.7;
  if (kind === "candy-apple") return 0.7;
  if (kind === "gumdrop-boulder") return 0.8;
  if (kind === "peppermint-barrel") return 0.7;
  if (kind === "chocolate-crate") return 0.9;
  if (kind === "cotton-candy-cart") return 0.9;
  if (kind === "lollipop-stand") return 1.5;
  if (kind === "christmas-ornament") return 0.7;
  if (kind === "christmas-snow-boulder") return 0.8;
  if (kind === "christmas-cracker-barrel") return 0.7;
  if (kind === "christmas-gift-crate") return 0.9;
  if (kind === "christmas-cocoa-cart") return 0.9;
  if (kind === "cookie") return 0.35;
  if (kind === "cracker") return 0.35;
  if (kind === "fruit") return 0.55;
  if (kind === "supply-crate") return 0.9;
  if (kind === "oxygen-tank") return 0.8;
  if (kind === "idol-totem") return 0.8;
  if (kind === "torch-post") return 0.5;
  if (kind === "tnt-crate") return 0.8;
  if (kind === "wanted-sign") return 0.7;
  if (kind === "powder-keg") return 0.7;
  if (kind === "ball-stack") return 0.9;
  if (kind === "kite") return 0.7;
  if (kind === "wind-chime") return 0.5;
  if (kind === "quintain") return 0.8;
  if (kind === "hay-bale") return 0.9;
  if (kind === "holo-sign") return 0.8;
  if (kind === "parking-meter") return 0.5;
  if (kind === "paper-lantern") return 0.6;
  if (kind === "koi-nobori") return 0.9;
  if (kind === "corn-stalk") return 0.9;
  if (kind === "milk-churn") return 0.5;
  if (kind === "pearl-orb") return 0.6;
  if (kind === "kelp-bundle") return 0.9;
  if (kind === "dew-drop") return 0.6;
  if (kind === "pollen-puff") return 0.9;
  if (kind === "loose-cog") return 0.6;
  if (kind === "mainspring-coil") return 0.9;
  if (kind === "wall-piece") return 1.5;
  if (kind === "cookie-crumb") return 0.6;
  if (kind === "sugar-cube") return 0.9;
  if (kind === "data-chip") return 0.6;
  if (kind === "pixel-cube") return 0.9;
  if (kind === "canopic-jar") return 1.1;
  if (kind === "scarab-idol") return 0.7;
  return 0.7;
}
export class Destructibles {
  readonly props: PropState[] = [];
  private incoming = new Map<PropState, Vector3>();
  private freshlyDestroyed: string[] = [];
  takeDestroyed() {
    const ids = [...this.freshlyDestroyed];
    this.freshlyDestroyed = [];
    return ids;
  }
  captureVelocities() {
    for (const p of this.props)
      this.incoming.set(p, new Vector3().copy(p.body.linvel()));
  }
  constructor(
    readonly world: RAPIER.World,
    lab: boolean,
    definitions = propDefinitions(lab),
  ) {
    for (const definition of definitions) this.addProp(definition);
  }
  /** Live placement: add one prop without resetting the run. */
  addProp(definition: PropDefinition) {
    const world = this.world;
    {
      const { kind, x, z, ground, yaw } = definition,
        mode = definition.collisionMode ?? (definition.enableHitbox === false ? "intangible" : "destructible"),
        sign = kind === "sign",
        lollipop = kind === "lollipop-stand",
        stone = kind === "gravestone",
        scale = definition.scale ?? 1,
        height = propHeight(kind);
      const body = world.createRigidBody(
        (mode !== "destructible" || isMarket(kind) || kind === "snowman" || kind === "snowball"
          ? RAPIER.RigidBodyDesc.fixed()
          : RAPIER.RigidBodyDesc.dynamic()
        )
          .setTranslation(x, ground + height * scale, z)
          .setRotation(
            new Quaternion().setFromAxisAngle(
              new Vector3(0, 1, 0),
              yaw ?? 0,
            ),
          )
          .setLinearDamping(0.12)
          .setAngularDamping(0.3)
          .setCcdEnabled(true),
      );
      const colliders: RAPIER.Collider[] = [];
      let joint: RAPIER.ImpulseJoint | undefined;
      if (sign) {
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.cuboid(0.065, 1.6, 0.065).setMass(8),
            body,
          ),
        );
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.cuboid(0.9, 0.45, 0.08)
              .setTranslation(0, 1, 0)
              .setMass(12),
            body,
          ),
        );
        if (mode === "destructible") {
          const base = world.createRigidBody(
            RAPIER.RigidBodyDesc.fixed().setTranslation(x, ground + 0.05, z),
          );
          world.createCollider(RAPIER.ColliderDesc.cuboid(0.3, 0.1, 0.3), base);
          joint = world.createImpulseJoint(
            RAPIER.JointData.fixed(
              { x: 0, y: 0, z: 0 },
              new Quaternion(),
              { x: 0, y: -1.55, z: 0 },
              new Quaternion(),
            ),
            base,
            body,
            true,
          );
          joint.setContactsEnabled(false);
        }
      } else if (lollipop) {
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.cuboid(2, 0.75, 2)
              .setTranslation(0, -0.75, 0)
              .setMass(30),
            body,
          ),
        );
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.cylinder(3.5, 0.35)
              .setTranslation(0, 3.5, 0)
              .setMass(10),
            body,
          ),
        );
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.cuboid(3, 3, 0.3)
              .setTranslation(0, 7.6, 0)
              .setMass(20),
            body,
          ),
        );
        if (mode === "destructible") {
          const base = world.createRigidBody(
            RAPIER.RigidBodyDesc.fixed().setTranslation(x, ground + 0.05, z),
          );
          world.createCollider(RAPIER.ColliderDesc.cuboid(0.3, 0.1, 0.3), base);
          joint = world.createImpulseJoint(
            RAPIER.JointData.fixed(
              { x: 0, y: 0, z: 0 },
              new Quaternion(),
              { x: 0, y: -1.45, z: 0 },
              new Quaternion(),
            ),
            base,
            body,
            true,
          );
          joint.setContactsEnabled(false);
        }
      } else if (isMarket(kind)) {
        for (const part of marketParts(kind)) {
          const collider = marketShape(part).setTranslation(...part.pos).setSensor(mode === "destructible");
          colliders.push(world.createCollider(collider, body));
        }
      } else if (kind === "snowman")
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.ball(1.3).setSensor(true),
            body,
          ),
        );
      else if (kind === "snowball")
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.ball(4).setSensor(true),
            body,
          ),
        );
      else if (stone)
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.cuboid(0.7, 0.9, 0.25)
              .setMass(120)
              .setFriction(0.7),
            body,
          ),
        );
      else if (kind === "pumpkin")
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.ball(0.7)
              .setMass(8)
              .setFriction(0.5)
              .setRestitution(0.35),
            body,
          ),
        );
      else if (kind === "christmas-ornament" || kind === "christmas-snow-boulder")
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.ball(kind === "christmas-ornament" ? 0.7 : 0.8)
              .setMass(kind === "christmas-ornament" ? 8 : 14)
              .setFriction(0.5)
              .setRestitution(0.35),
            body,
          ),
        );
      else if (kind === "candy-apple" || kind === "gumdrop-boulder")
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.ball(kind === "candy-apple" ? 0.7 : 0.8)
              .setMass(kind === "candy-apple" ? 8 : 14)
              .setFriction(0.5)
              .setRestitution(0.35),
            body,
          ),
        );
      else if (kind === "christmas-gift-crate" || kind === "christmas-cocoa-cart")
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.cuboid(
              kind === "christmas-gift-crate" ? 0.7 : 1.1,
              0.9,
              0.7,
            )
              .setMass(kind === "christmas-gift-crate" ? 120 : 40)
              .setFriction(0.7),
            body,
          ),
        );
      else if (kind === "chocolate-crate" || kind === "cotton-candy-cart")
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.cuboid(
              kind === "chocolate-crate" ? 0.7 : 1.1,
              0.9,
              0.7,
            )
              .setMass(kind === "chocolate-crate" ? 120 : 40)
              .setFriction(0.7),
            body,
          ),
        );
      else if (kind === "skull")
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.ball(0.5)
              .setMass(6)
              .setFriction(0.5)
              .setRestitution(0.35),
            body,
          ),
        );
      else if (kind === "cookie")
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.cylinder(0.18, 0.45)
              .setMass(4)
              .setFriction(0.6)
              .setRestitution(0.15),
            body,
          ),
        );
      else if (kind === "cracker")
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.cuboid(0.45, 0.12, 0.45)
              .setMass(4)
              .setFriction(0.6)
              .setRestitution(0.15),
            body,
          ),
        );
      else if (kind === "fruit")
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.ball(0.55)
              .setMass(6)
              .setFriction(0.5)
              .setRestitution(0.35),
            body,
          ),
        );
      else if (kind === "supply-crate")
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.cuboid(0.75, 0.9, 0.75)
              .setMass(60)
              .setFriction(0.7),
            body,
          ),
        );
      else if (kind === "oxygen-tank")
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.cylinder(1.0, 0.55)
              .setMass(25)
              .setFriction(0.5)
              .setRestitution(0.3),
            body,
          ),
        );
      else if (
        kind === "idol-totem" ||
        kind === "tnt-crate" ||
        kind === "ball-stack" ||
        kind === "quintain"
      )
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.cuboid(0.6, 0.9, 0.6)
              .setMass(kind === "ball-stack" ? 120 : 50)
              .setFriction(0.7),
            body,
          ),
        );
      else if (kind === "wanted-sign" || kind === "kite" || kind === "holo-sign" || kind === "koi-nobori" || kind === "corn-stalk" || kind === "kelp-bundle" || kind === "pollen-puff" || kind === "mainspring-coil" || kind === "sugar-cube" || kind === "pixel-cube" || kind === "canopic-jar")
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.cuboid(0.8, 1.0, 0.15)
              .setMass(20)
              .setFriction(0.6),
            body,
          ),
        );
      else if (kind === "torch-post" || kind === "wind-chime" || kind === "parking-meter" || kind === "paper-lantern" || kind === "milk-churn" || kind === "pearl-orb" || kind === "dew-drop" || kind === "loose-cog" || kind === "cookie-crumb" || kind === "data-chip" || kind === "scarab-idol")
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.cylinder(1.0, 0.25)
              .setMass(15)
              .setFriction(0.5)
              .setRestitution(0.2),
            body,
          ),
        );
      else if (kind === "powder-keg" || kind === "hay-bale")
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.cylinder(0.7, 0.65)
              .setMass(45)
              .setFriction(0.6)
              .setRestitution(0.25),
            body,
          ),
        );
      else if (kind === "wall-piece")
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.cuboid(1.5, 1.5, 0.3)
              .setMass(40)
              .setFriction(0.6),
            body,
          ),
        );
      else
        colliders.push(
          world.createCollider(
            RAPIER.ColliderDesc.cylinder(height, kind === "trash" ? 0.48 : 0.5)
              .setMass(kind === "trash" ? 18 : 85)
              .setFriction(0.65)
              .setRestitution(0.12),
            body,
          ),
        );
      // PropView applies scale to the root and pitch/roll to the inner
      // group. Keep the body yaw (and any anchors) in world space.
      if (scale !== 1 || definition.angle || definition.roll) {
        const tilt = new Quaternion().setFromEuler(
          new Euler(definition.angle ?? 0, 0, definition.roll ?? 0),
        );
        for (const c of colliders) {
          const center = new Vector3().copy(c.translationWrtParent()!).multiplyScalar(scale).applyQuaternion(tilt);
          c.setTranslationWrtParent(center);
          c.setRotationWrtParent(tilt);
          if (scale === 1) continue;
          if (c.shapeType() === RAPIER.ShapeType.Cuboid) {
            c.setHalfExtents(new Vector3().copy(c.halfExtents()).multiplyScalar(scale));
          } else {
            c.setRadius(c.radius()*scale);
            if (c.shapeType() === RAPIER.ShapeType.Cylinder) c.setHalfHeight(c.halfHeight()*scale);
          }
        }
      }
      if (mode === "intangible") for (const c of colliders) c.setEnabled(false);
      if (mode === "solid") for (const c of colliders) c.setSensor(false);
      this.props.push({
        definition,
        body,
        colliders,
        joint,
        broken: false,
        spilled: false,
        burningUntil: 0,
        pieces: [],
        lastHit: -1,
      });
    }
  }
  /** Live editing: relocate one prop body, stopping it dead. */
  moveProp(id: string, x: number, ground: number, z: number) {
    const prop = this.props.find((p) => p.definition.id === id);
    if (!prop) return;
    prop.definition = { ...prop.definition, x, z, ground };
    const sc = prop.definition.scale ?? 1;
    prop.body.setTranslation(
      { x, y: ground + propHeight(prop.definition.kind) * sc, z },
      true,
    );
    prop.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    prop.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }
  /** Live editing: drop one prop and its bodies. */
  removeProp(id: string) {
    const at = this.props.findIndex((p) => p.definition.id === id);
    if (at < 0) return;
    const [prop] = this.props.splice(at, 1);
    this.incoming.delete(prop);
    for (const c of prop.colliders) this.world.removeCollider(c, true);
    for (const p of prop.pieces) this.world.removeRigidBody(p.body);
    if (prop.joint) this.world.removeImpulseJoint(prop.joint, true);
    this.world.removeRigidBody(prop.body);
  }
  update(
    truck: RAPIER.RigidBody,
    parts: Map<string, PartState>,
    wheels: Vector3[],
    incoming: Vector3,
    time: number,
    wheelRadius = 1.05,
    suspensionRest = 0.6,
  ) {
    const truckColliders = new Set(
      [...parts.values()].flatMap((p) =>
        p.collider ? [p.collider.handle] : [],
      ),
    );
    const q = new Quaternion().copy(truck.rotation()),
      root = new Vector3().copy(truck.translation());
    let fireExposure = 0;
    for (const prop of this.props) {
      if (prop.definition.collisionMode === "solid" || prop.definition.collisionMode === "intangible" ||
          (prop.definition.collisionMode === undefined && prop.definition.enableHitbox === false)) continue;
      const position = new Vector3().copy(prop.body.translation());
      if (isMarket(prop.definition.kind)) {
        if (prop.broken || position.distanceToSquared(root) > (7 * (prop.definition.scale ?? 1) + 5) ** 2) continue;
        // Test the individual packages and booth components, including side
        // swipes where the car isn't moving toward the center of the prop.
        let struck = false;
        for (const c of prop.colliders) {
          this.world.intersectionPairsWith(c, other => {
            if (truckColliders.has(other.handle)) struck = true;
          });
          if (struck) break;
        }
        if (struck) {
          breakMarket(this.world, prop, incoming);
          this.freshlyDestroyed.push(prop.definition.id);
        }
        continue;
      }
      if (
        ((prop.definition.kind === "snowman" ||
          prop.definition.kind === "snowball") &&
          prop.broken) ||
        position.distanceToSquared(root) > 64
      )
        continue;
      let contact = false;
      for (const collider of prop.colliders) {
        if (
          prop.definition.kind === "snowman" ||
          prop.definition.kind === "snowball"
        )
          for (const state of parts.values())
            if (
              state.collider &&
              this.world.intersectionPair(collider, state.collider)
            )
              contact = true;
        this.world.contactPairsWith(collider, (other) => {
          if (!truckColliders.has(other.handle)) return;
          this.world.contactPair(collider, other, (m) => {
            for (let j = 0; j < m.numContacts(); j++)
              if (m.contactDist(j) <= 0.01) contact = true;
          });
        });
        // Rapier's suspension wheels are rays, so their tire volumes must also
        // transfer collisions to small props below the chassis.
        for (let i = 0; i < 4 && !contact; i++) {
          if (parts.get(PARTS[i + 2].id)!.body) continue;
          const center = wheels[i].clone();
          center.y -= suspensionRest;
          center.applyQuaternion(q).add(root);
          const hit = collider.contactShape(
            new RAPIER.Ball(wheelRadius),
            center,
            new Quaternion(),
            0,
          );
          if (hit && hit.distance <= 0.01) contact = true;
        }
      }
      const away = position.clone().sub(root);
      away.y = 0;
      away.normalize();
      const relative = incoming
        .clone()
        .sub(this.incoming.get(prop) ?? prop.body.linvel());
      relative.y = 0;
      const closing = Math.max(0, relative.dot(away));
      if (contact && closing > 0.6 && time - prop.lastHit > 0.3) {
        prop.lastHit = time;
        if (
          (prop.definition.kind === "sign" ||
            prop.definition.kind === "lollipop-stand") &&
          prop.joint
        ) {
          this.world.removeImpulseJoint(prop.joint, true);
          prop.joint = undefined;
          prop.broken = true;
        }
        const direction =
          relative.lengthSq() > 0 ? relative.clone().normalize() : away;
        const impulse = direction.multiplyScalar(
          prop.body.mass() * Math.min(45, closing * 0.85),
        );
        prop.body.applyImpulse(impulse, true);
        truck.applyImpulse(impulse.clone().negate(), true);
        const axis = new Vector3(0, 1, 0)
          .cross(away)
          .multiplyScalar(prop.body.mass() * Math.min(9, closing) * 0.35);
        prop.body.applyTorqueImpulse(axis, true);
        if (
          (prop.definition.kind === "trash" ||
            prop.definition.kind === "cotton-candy-cart" ||
            prop.definition.kind === "christmas-cocoa-cart") &&
          !prop.spilled
        ) {
          prop.spilled = true;
          this.spill(prop, time);
        }
        if (
          (prop.definition.kind === "snowman" ||
            prop.definition.kind === "snowball") &&
          !prop.broken
        ) {
          prop.broken = true;
          this.rubble(prop);
          for (const c of prop.colliders) this.world.removeCollider(c, true);
          prop.colliders = [];
          this.freshlyDestroyed.push(prop.definition.id);
        }
        if (
          (prop.definition.kind === "gravestone" ||
            prop.definition.kind === "chocolate-crate" ||
            prop.definition.kind === "christmas-gift-crate" ||
            prop.definition.kind === "cookie" ||
            prop.definition.kind === "cracker" ||
            prop.definition.kind === "supply-crate" ||
            prop.definition.kind === "oxygen-tank" ||
            prop.definition.kind === "idol-totem" ||
            prop.definition.kind === "torch-post" ||
            prop.definition.kind === "tnt-crate" ||
            prop.definition.kind === "wanted-sign" ||
            prop.definition.kind === "powder-keg" ||
            prop.definition.kind === "ball-stack" ||
            prop.definition.kind === "kite" ||
            prop.definition.kind === "wind-chime" ||
            prop.definition.kind === "quintain" ||
            prop.definition.kind === "hay-bale" ||
            prop.definition.kind === "holo-sign" ||
            prop.definition.kind === "parking-meter" ||
            prop.definition.kind === "paper-lantern" ||
            prop.definition.kind === "koi-nobori" ||
            prop.definition.kind === "corn-stalk" ||
            prop.definition.kind === "milk-churn" ||
            prop.definition.kind === "pearl-orb" ||
            prop.definition.kind === "kelp-bundle" ||
            prop.definition.kind === "dew-drop" ||
            prop.definition.kind === "pollen-puff" ||
            prop.definition.kind === "loose-cog" ||
            prop.definition.kind === "mainspring-coil" ||
            prop.definition.kind === "wall-piece" ||
            prop.definition.kind === "cookie-crumb" ||
            prop.definition.kind === "sugar-cube" ||
            prop.definition.kind === "data-chip" ||
            prop.definition.kind === "pixel-cube" ||
            prop.definition.kind === "canopic-jar" ||
            prop.definition.kind === "scarab-idol") &&
          !prop.broken &&
          closing > 2.5
        ) {
          prop.broken = true;
          this.rubble(prop);
          this.freshlyDestroyed.push(prop.definition.id);
        }
        if (
          (prop.definition.kind === "barrel" ||
            prop.definition.kind === "peppermint-barrel" ||
            prop.definition.kind === "christmas-cracker-barrel") &&
          relative.length() * 3.6 >= 90 - 1e-6
        )
          prop.burningUntil = Math.max(prop.burningUntil, time + 6);
      }
      if (prop.burningUntil > time && position.distanceTo(root) < 3.6)
        fireExposure++;
    }
    return fireExposure;
  }
  private spill(prop: PropState, time: number) {
    const cart = prop.definition.kind === "cotton-candy-cart";
    const cocoa = prop.definition.kind === "christmas-cocoa-cart";
    const position = prop.body.translation(),
      velocity = prop.body.linvel();
    const lid = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(position.x, position.y + 0.8, position.z)
        .setLinvel(velocity.x * 0.6 + 1.5, 4, velocity.z * 0.6)
        .setAngvel({ x: 3, y: 2, z: 4 })
        .setCcdEnabled(true),
    );
    this.world.createCollider(
      RAPIER.ColliderDesc.cylinder(0.04, 0.51).setMass(1.5),
      lid,
    );
    prop.pieces.push({
      body: lid,
      size: [1.02, 0.08, 1.02],
      color: cart ? 0xff9ecb : cocoa ? 0x1f6b3a : 0x293431,
      lid: true,
    });
    for (let i = 0; i < 12; i++) {
      const a = i * 2.39996,
        size = [
          0.08 + (i % 3) * 0.025,
          0.04 + (i % 2) * 0.06,
          0.1 + (i % 4) * 0.025,
        ];
      const body = this.world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(
            position.x + Math.cos(a) * 0.6,
            position.y + 0.8 + (i % 3) * 0.08,
            position.z + Math.sin(a) * 0.6,
          )
          .setLinvel(
            velocity.x * 0.6 + Math.cos(a) * 2,
            2 + (i % 4),
            velocity.z * 0.6 + Math.sin(a) * 2,
          )
          .setAngvel({ x: i + 1, y: 2, z: -i })
          .setCcdEnabled(true),
      );
      this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(
          ...(size.map((v) => v / 2) as [number, number, number]),
        )
          .setMass(0.08)
          .setFriction(0.7),
        body,
      );
      prop.pieces.push({
        body,
        size,
        color: cart
          ? [0xff9ecb, 0xffffff, 0x9ad6ff, 0xb5f0c8][i % 4]
          : cocoa
            ? [0x4a2c14, 0xffffff, 0x7a4a2b, 0xd8a83a][i % 4]
            : [0xc2b9a6, 0x779288, 0xc59b64, 0xe2ded3][i % 4],
      });
    }
  }
  private rubble(prop: PropState) {
    const sc = prop.definition.kind === "snowball" ? 3 : (prop.definition.scale ?? 1);
    const position = prop.body.translation(),
      velocity = prop.body.linvel();
    for (
      let i = 0;
      i <
      (prop.definition.kind === "snowman" || prop.definition.kind === "snowball"
        ? 12
        : 4);
      i++
    ) {
      const a = i * 1.5708 + 0.4,
        size = [
          (0.3 + (i % 2) * 0.15) * sc,
          (0.2 + (i % 3) * 0.1) * sc,
          0.25 * sc,
        ];
      const body = this.world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(
            position.x + Math.cos(a) * 0.8 * sc,
            position.y + 0.6 * sc,
            position.z + Math.sin(a) * 0.8 * sc,
          )
          .setLinvel(
            velocity.x * 0.5 + Math.cos(a) * 3,
            3 + (i % 2),
            velocity.z * 0.5 + Math.sin(a) * 3,
          )
          .setAngvel({ x: i + 2, y: 1, z: -i })
          .setCcdEnabled(true),
      );
      this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(
          ...(size.map((v) => v / 2) as [number, number, number]),
        )
          .setMass(6)
          .setFriction(0.7),
        body,
      );
      prop.pieces.push({
        body,
        size,
        color:
          prop.definition.kind === "snowball"
            ? [0xffffff, 0xdeefff, 0xf3fbff, 0xcfe8ff][i % 4]
            : prop.definition.kind === "snowman"
              ? [0xffffff, 0xdeefff, 0xff8b28, 0x202830][i % 4]
            : prop.definition.kind === "chocolate-crate"
              ? [0x4a2c14, 0x6b4423, 0xd5a869, 0x8a5a2b][i]
              : prop.definition.kind === "christmas-gift-crate"
                ? [0xc81f2e, 0x1f6b3a, 0xd8a83a, 0x6e4a26][i]
              : prop.definition.kind === "cookie"
                ? [0x8a5a2b, 0x6e4a26, 0xd9a066, 0x4a2c14][i]
                : prop.definition.kind === "cracker"
                  ? [0xe2c98a, 0xd9b06a, 0xc9a05a, 0xb08a4a][i]
                  : prop.definition.kind === "supply-crate"
                    ? [0x3a6ea5, 0x2a4a7a, 0xf2c200, 0x8a94a5][i]
                    : prop.definition.kind === "oxygen-tank"
                      ? [0x2a9a8a, 0xd8dce5, 0x3a414c, 0x7ae0ff][i]
                      : prop.definition.kind === "idol-totem"
                        ? [0x9a917f, 0x6e685a, 0xd8a833, 0x4d7a35][i]
                        : prop.definition.kind === "torch-post"
                          ? [0x5a4128, 0xffb03a, 0xff7a1a, 0x3a2412][i]
                          : prop.definition.kind === "tnt-crate"
                            ? [0x8a2a1e, 0x5a1a12, 0xf2ede0, 0x6b4a26][i]
                            : prop.definition.kind === "wanted-sign"
                              ? [0xe8dcc2, 0x6b4a26, 0x4a3018, 0xd8c89a][i]
                              : prop.definition.kind === "powder-keg"
                                ? [0x4a3018, 0x2b2f34, 0x8a8f96, 0x6b4a26][i]
                                : prop.definition.kind === "ball-stack"
                                  ? [0x2b2f34, 0x3a3f45, 0x1d2126, 0x8a8f96][i]
                                  : prop.definition.kind === "kite"
                                    ? [0xff3b5c, 0x2b7de2, 0xf2c200, 0xf4f8ff][i]
                                    : prop.definition.kind === "wind-chime"
                                      ? [0xc7ccd4, 0x9aa0a8, 0xd8a833, 0x8a8fa0][i]
                                      : prop.definition.kind === "quintain"
                                        ? [0x6b4a26, 0x9a1f2e, 0xd8a833, 0x4a3018][i]
                                        : prop.definition.kind === "hay-bale"
                                          ? [0xc9a84a, 0xa8824a, 0x96713c, 0x8a6a3a][i]
                                          : prop.definition.kind === "holo-sign"
                                            ? [0x29e6ff, 0xff2a7a, 0x14161c, 0x9a5fe0][i]
                                            : prop.definition.kind === "parking-meter"
                                              ? [0x8a8fa0, 0x2b7de2, 0x3a3f45, 0xd8dce5][i]
                                              : prop.definition.kind === "paper-lantern"
                                                ? [0xf2ede0, 0xffb03a, 0xc73e1d, 0x4a3428][i]
                                                : prop.definition.kind === "koi-nobori"
                                                  ? [0xe86a1d, 0xf2ede0, 0x2b7de2, 0x4a3428][i]
                                                  : prop.definition.kind === "corn-stalk"
                                                    ? [0x3f7a2a, 0xc9a84a, 0x6fa04f, 0x4a3018][i]
                                                    : prop.definition.kind === "milk-churn"
                                                      ? [0xb9c2c9, 0x8a8fa0, 0xd8dce5, 0x3a3f45][i]
                                                      : prop.definition.kind === "pearl-orb"
                                                        ? [0xf2ede8, 0xb8a8c8, 0x6ac8ff, 0x4a3a5a][i]
                                                        : prop.definition.kind === "kelp-bundle"
                                                          ? [0x2e7a4a, 0x4da86a, 0x1f5a34, 0xc9d46a][i]
                                                          : prop.definition.kind === "dew-drop"
                                                            ? [0x9fd4e8, 0x6ac8ff, 0x3f8a2a, 0x4a3018][i]
                                                            : prop.definition.kind === "pollen-puff"
                                                              ? [0xe8c53a, 0xc9d46a, 0x7ab648, 0x8a6a3a][i]
                                                              : prop.definition.kind === "loose-cog"
                                                                ? [0xc9a24a, 0x8a6a2a, 0x5a5e63, 0x3a2818][i]
                                                                : prop.definition.kind === "mainspring-coil"
                                                                  ? [0x8a8fa0, 0x4a6a8a, 0x2a3a4a, 0xc9a24a][i]
                                                                  : prop.definition.kind === "cookie-crumb"
                                                                    ? [0x8a5a2a, 0x5a3a1a, 0x2a1a10, 0xc98a4a][i]
                                                                    : prop.definition.kind === "sugar-cube"
                                                                      ? [0xf2f2f2, 0xd8dce5, 0xffffff, 0xb8bec8][i]
                                                                      : prop.definition.kind === "data-chip"
                                                                        ? [0x101418, 0x39f26a, 0xd8a428, 0x0a5a2a][i]
                                                                        : prop.definition.kind === "pixel-cube"
                                                                          ? [0x22d8ff, 0xff2ad8, 0x39f26a, 0xe8ecf2][i]
                                                                          : prop.definition.kind === "canopic-jar"
                                                                            ? [0xd8b878, 0xa8824e, 0x1c4ae8, 0xe8dcc0][i]
                                                                            : prop.definition.kind === "scarab-idol"
                                                                              ? [0x1a8a5a, 0xd8a428, 0x0a4a32, 0x8a5a2a][i]
                                                                      : [0x9aa0a3, 0x7d8487, 0x8f979b, 0x6e7477][i],
      });
    }
  }
  snapshot(time: number) {
    return this.props.map((p) => ({
      id: p.definition.id,
      kind: p.definition.kind,
      position: { ...p.body.translation() },
      velocity: { ...p.body.linvel() },
      broken: p.broken,
      spilled: p.spilled,
      trashPieces: p.pieces.length,
      burning: p.burningUntil > time,
      burningUntil: p.burningUntil,
    }));
  }
}
