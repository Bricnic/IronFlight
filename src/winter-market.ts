import R from "@dimforge/rapier3d-compat";
import { Euler, Quaternion, Vector3 } from "three";
import type { PropState } from "./destructibles";

export type MarketKind = "christmas-market-stall" | "christmas-gift-wall";
export const isMarket = (kind: string): kind is MarketKind =>
  kind === "christmas-market-stall" || kind === "christmas-gift-wall";

// Use the same individual objects on display, for contact, and as debris.
type Part = {
  shape: "gift" | "snowball" | "board" | "awning";
  pos: [number, number, number];
  size: [number, number, number];
  color: number;
};
const gifts: Part[] = [], stall: Part[] = [];
const paper = [0xd52439, 0x168060, 0x3977cf, 0x923bab];
for (let i = 0; i < 12; i++)
  gifts.push({
    shape: "gift", color: paper[i % 4],
    pos: [(i % 6) * 2 - 5, 0.75 + Math.floor(i / 6) * 1.5, 0],
    size: [1.94, 1.48, 1.6],
  });
for (let i = 0; i < 3; i++)
  gifts.push({ shape: "gift", color: paper[i], pos: [4 * i - 4, 3.3, 0], size: [1.6, 0.6, 1.2] });

const board = (pos: Part["pos"], size: Part["size"], color = 0x864124) =>
  stall.push({ shape: "board", color, pos, size });
board([0, 2.07, 0], [6, 0.26, 5]);
for (const side of [-1, 1]) {
  board([0, 0.97, side * 2.34], [6, 1.94, 0.3], 0x207753);
  board([side * 2.83, 0.97, 0], [0.32, 1.94, 4.36]);
  for (const end of [-1, 1]) {
    board([side * 2.7, 3.7, end * 2.2], [0.3, 3, 0.3]);
    stall.push({
      shape: "snowball", color: 0xe6f7ff,
      pos: [side * 1.15, 3.25, end * 1.08], size: [2.1, 2.1, 2.1],
    });
  }
}
for (let i = 0; i < 6; i++)
  stall.push({
    shape: "awning", color: i % 2 ? 0xfff5de : 0xcf2136,
    pos: [i * 1.1 - 2.75, 5.34, 0], size: [1.09, 0.28, 6.2],
  });

export function marketParts(kind: MarketKind) {
  return kind === "christmas-gift-wall" ? gifts : stall;
}

export function marketShape({ shape, size: [w, h, d] }: Part, scale = 1) {
  return shape === "snowball"
    ? R.ColliderDesc.ball(w * scale / 2)
    : R.ColliderDesc.cuboid(w * scale / 2, h * scale / 2, d * scale / 2);
}

export function breakMarket(world: R.World, prop: PropState, velocity: Vector3) {
  const { kind, scale = 1, angle = 0, roll = 0 } = prop.definition;
  if (!isMarket(kind)) return;
  prop.broken = true;
  prop.spilled = kind === "christmas-market-stall";
  for (const c of prop.colliders) world.removeCollider(c, true);
  prop.colliders.length = 0;
  const rotation = new Quaternion().copy(prop.body.rotation())
    .multiply(new Quaternion().setFromEuler(new Euler(angle, 0, roll)));
  const origin = prop.body.translation();
  for (const piece of marketParts(kind)) {
    const ball = piece.shape === "snowball";
    const p = new Vector3(...piece.pos).multiplyScalar(scale).applyQuaternion(rotation);
    const v = new Vector3(p.x, 0, p.z).normalize().multiplyScalar(ball ? 4 : 2.5)
      .addScaledVector(velocity, ball ? 0.32 : 0.45);
    const body = world.createRigidBody(R.RigidBodyDesc.dynamic()
      .setTranslation(origin.x + p.x, origin.y + p.y, origin.z + p.z)
      .setRotation(rotation)
      .setLinvel(v.x, ball ? 3.4 : 1.6 + piece.pos[1] * 0.4, v.z)
      .setAngvel({ x: v.z * 0.55, y: 0.3, z: -v.x * 0.55 })
      .setLinearDamping(ball ? 0.18 : 0.45)
      .setAngularDamping(ball ? 0.24 : 0.55)
      .setCcdEnabled(ball));
    world.createCollider(marketShape(piece, scale)
      .setMass(ball ? 18 : 9)
      .setFriction(ball ? 0.68 : 0.55)
      .setRestitution(ball ? 0.52 : 0.14), body);
    prop.pieces.push({ body, size: piece.size.map(x => x * scale), color: piece.color });
  }
}
