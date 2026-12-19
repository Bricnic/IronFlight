import R from "@dimforge/rapier3d-compat";
import { CRUSHER_REACH, GIFT_CRUSHER } from "./gift-crusher";
import {
  BIRTHDAY_CARD,
  birthdayCakeTops,
  birthdayCardDestination,
  isBirthdayCake,
  BIRTHDAY_CAKES,
  birthdayCardSeed,
} from "./dungeon-hazards";
import type { DungeonPhysics } from "./dungeon-physics";
import type { SceneryPhysics } from "./tours/physics";
import type { Simulation } from "./simulation";
import type { Point } from "./tracks";
import type { PrefabSpace } from "./prefab-space";

type Card = DungeonPhysics["mechanisms"][number];

function envelope(m: Card, p: Point, space?: PrefabSpace) {
  const base = { ...p, y: m.h.y ?? 0 };
  const origin = space?.toWorld(base) ?? base;
  const scale = (m.h.scale ?? 1) * (space?.factor ?? 1);
  const yaw = m.h.yaw ?? 0;
  // Include the projecting teeth and the entire arc swept by the opening lid.
  // A small gap above the floor admits road paint and the supporting cake tier.
  const halfW = (BIRTHDAY_CARD.w / 2 + 0.45) * scale;
  const halfD = (BIRTHDAY_CARD.d / 2 + 0.9) * scale;
  const height = (BIRTHDAY_CARD.d + 1) * scale;
  const bottom = origin.y + Math.min(0.12, height * 0.1);
  const rotation = { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) };
  const center = { x: origin.x, y: bottom + height / 2, z: origin.z };
  const box = new R.Cuboid(halfW, height / 2, halfD);
  return { origin, center, rotation, box, halfW, halfD, yaw, height };
}

/** Shared by all prefab scales, so simultaneous jumps reserve the same world space. */
export class BirthdayLandings {
  constructor(
    private sim: Simulation,
    private scenery: () => SceneryPhysics | undefined,
  ) {}

  private cards() {
    const cards: { m: Card; space?: PrefabSpace }[] = [];
    for (const m of this.sim.dungeon.mechanisms) if (m.card) cards.push({ m });
    for (const scaled of this.sim.resizedPrefabs)
      for (const m of scaled.sim.dungeon.mechanisms)
        if (m.card) cards.push({ m, space: scaled.space });
    return cards;
  }

  // Rapier's query pipeline is populated only after the first physics step.
  // At load time test the newly created colliders directly.
  placeStarts() {
    const cards = this.cards();
    if (!cards.length) return;
    const initial: R.Collider[] = [];
    this.sim.world.forEachCollider((c) => {
      if (c.isEnabled() && c.parent()?.handle !== this.sim.body.handle)
        initial.push(c);
    });
    for (const { m } of cards) {
      const c = m.card!;
      if (this.clear(m, c.home, initial)) continue;
      // Prefer a small adjustment before searching the rest of the jump disc.
      let placed = false;
      for (let i = 1; i <= 112; i++) {
        const distance =
          i <= 80
            ? 3 * Math.ceil(i / 8)
            : 24 + ((BIRTHDAY_CARD.jumpRadius - 24) * (i - 80)) / 32;
        const a = i * 2.399963;
        const p = {
          x: c.home.x + Math.sin(a) * distance,
          z: c.home.z + Math.cos(a) * distance,
        };
        if (!this.clear(m, p, initial)) continue;
        c.pos = p;
        m.body!.setTranslation({ ...p, y: m.h.y ?? 0 }, true);
        placed = true;
        break;
      }
      if (!placed) {
        // A fully obstructed custom level has no valid first position.
        // Retry next cycle without spawning a hidden collider or hit zone.
        c.waiting = true;
        m.body!.setEnabled(false);
      }
    }
  }

  choose(m: Card, cycle: number) {
    const track = this.sim.courseTrack;
    const seed = birthdayCardSeed(
      track?.custom?.name ?? track?.id ?? "",
      m.h.id,
    );
    const { home, pos } = m.card!;
    for (let i = 0; i < 48; i++) {
      // Preserve each original seeded jump if clear. Later attempts sample
      // closer to home so cards on small raised platforms can still move.
      const p = birthdayCardDestination(
        home.x,
        home.z,
        seed ^ Math.imul(i, 0x9e3779b1),
        cycle,
      );
      if (i >= 24) {
        p.x = home.x + (p.x - home.x) * 0.24;
        p.z = home.z + (p.z - home.z) * 0.24;
      }
      if (Math.hypot(p.x - pos.x, p.z - pos.z) > 2 && this.clear(m, p))
        return p;
    }
  }

  clear(m: Card, p: Point, initial?: R.Collider[]) {
    const s = this.sim;
    const cards = this.cards();
    const space = cards.find((item) => item.m === m)?.space;
    const { origin, center, rotation, box, halfW, halfD, yaw, height } =
      envelope(m, p, space);
    const own = s.world.getCollider(m.colliders[0].handle);
    if (
      initial
        ? initial.some(
            (c) =>
              c.handle !== own.handle &&
              c.isEnabled() &&
              c.intersectsShape(box, center, rotation),
          )
        : s.world.intersectionWithShape(
            center,
            rotation,
            box,
            undefined,
            undefined,
            own,
            s.body,
          )
    )
      return false;
    if (this.scenery()?.overlapsBox(center, rotation, box)) return false;
    for (const other of cards) {
      if (other.m === m || other.m.card?.waiting) continue;
      const card = other.m.card!;
      for (const at of [card.pos, card.next]) {
        if (!at) continue;
        const o = envelope(other.m, at, other.space);
        if (box.intersectsShape(center, rotation, o.box, o.center, o.rotation))
          return false;
      }
    }

    // Pickups, balloon cords and some props have no physics shape.
    const cos = Math.cos(yaw),
      sin = Math.sin(yaw);
    const inside = (q: Point & { y?: number }, radius: number) => {
      const dx = q.x - origin.x,
        dz = q.z - origin.z;
      return (
        (q.y ?? 0) + radius >= origin.y &&
        (q.y ?? 0) - radius <= origin.y + height &&
        Math.abs(dx * cos - dz * sin) < halfW + radius &&
        Math.abs(dx * sin + dz * cos) < halfD + radius
      );
    };
    for (const item of s.courseTrack?.custom?.prefabs ?? []) {
      if (item.kind === "birthday-card" || item.kind === "water") continue;
      const scale = item.resizeScale ?? 1;
      if (item.kind === "gift-crusher") {
        // The moving boxes have no permanent collider. Reserve their full sweep.
        const angle = (item.yaw ?? 0) / 2;
        const halfHeight = (GIFT_CRUSHER.height + 1.7) * scale / 2;
        if (box.intersectsShape(center, rotation,
          new R.Cuboid(CRUSHER_REACH * scale, halfHeight, GIFT_CRUSHER.box * scale / 2),
          { x: item.x, y: (item.y ?? 0) + halfHeight, z: item.z },
          { x: 0, y: Math.sin(angle), z: 0, w: Math.cos(angle) },
        )) return false;
        continue;
      }
      // The cherry clears a truck roof but can still intersect the open lid.
      if (isBirthdayCake(item.kind)) {
        const top = birthdayCakeTops(item.kind).at(-1)!;
        const y =
          (item.y ?? 0) + (top + BIRTHDAY_CAKES[item.kind].stemH + 1.9) * scale;
        if (inside({ x: item.x, y, z: item.z }, 2.6 * scale)) return false;
      }
      const r = (item.kind === "helium-balloon" ? 2.8 : 1.5) * scale;
      if (inside(item, r)) return false;
    }
    if (
      s.trackRun?.gifts.all.some((g) => !g.taken && inside(g, 2)) ||
      s.courseTrack?.collectibles.some(
        (g) => !s.trackRun?.collected.has(g.id) && inside(g, 2),
      )
    )
      return false;

    // Keep the full base supported. This also stops the top-tier card from
    // jumping into empty space above the lower levels of Birthday Table Loop.
    for (const [u, v] of [
      [0, 0],
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      const x = u * halfW,
        z = v * halfD;
      const ray = new R.Ray(
        {
          x: origin.x + x * cos + z * sin,
          y: origin.y + 0.2,
          z: origin.z - x * sin + z * cos,
        },
        { x: 0, y: -1, z: 0 },
      );
      const supported = initial
        ? initial.some(
            (c) =>
              c.handle !== own.handle &&
              !c.isSensor() &&
              !c.parent()?.isDynamic() &&
              c.castRay(ray, 0.8, true) >= 0,
          )
        : s.world.castRay(
            ray,
            0.8,
            true,
            R.QueryFilterFlags.EXCLUDE_DYNAMIC |
              R.QueryFilterFlags.EXCLUDE_SENSORS,
            undefined,
            own,
          );
      if (!supported) return false;
    }
    return true;
  }
}
