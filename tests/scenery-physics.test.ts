import { beforeAll, expect, it } from "vitest";
import RAPIER from "@dimforge/rapier3d-compat";
import { Kit } from "../src/tours/kit";
import { SceneryPhysics } from "../src/tours/physics";
import { placeLandmark } from "../src/tours/scenery";
import { offset, type Theme } from "../src/tours/tour";
import catalog from "../src/tours/catalog.json";

beforeAll(async () => {
  await RAPIER.init();
});
const pose = { x: 107, y: -3, z: -26, yaw: Math.PI / 4 };
function landmark(name: string, big: boolean, seed = 0.8) {
  const kit = new Kit();
  const theme = Object.values(catalog.themes).find(
    (t) => t.landscape === name,
  )!;
  placeLandmark(kit, pose, theme as Theme, seed, big);
  return kit;
}

// A small probe allows us to verify the precise surface independently of
// the current truck body style, suspension and camera.
function fixture(kit: Kit) {
  const world = new RAPIER.World({ x: 0, y: 0, z: 0 });
  const events = new RAPIER.EventQueue(true);
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic());
  const probe = world.createCollider(RAPIER.ColliderDesc.ball(0.05), body);
  const physics = new SceneryPhysics(world, kit.props, new Map());
  const prop = kit.props[0];
  const hooks: RAPIER.PhysicsHooks = {
    filterContactPair: (_a, _b, x, y) =>
      x === body.handle || y === body.handle
        ? RAPIER.SolverFlags.COMPUTE_IMPULSE
        : null,
    filterIntersectionPair: () => true,
  };
  function touch(x: number, y: number, z: number, time = 1) {
    const p = offset(pose, x, y, z);
    body.setTranslation(p, true);
    body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    physics.before(p, time);
    // Let Rapier update the broad phase after teleporting the probe.
    for (let step = 0; step < 2; step++) {
      world.step(events, hooks);
      physics.after(events, body, time);
    }
    let contact = false;
    world.contactPairsWith(probe, (c) =>
      world.contactPair(probe, c, (m) => {
        if (m.numSolverContacts()) contact = true;
      }),
    );
    return contact;
  }
  return {
    touch,
    prop,
    world,
    dispose: () => {
      events.free();
      world.free();
    },
  };
}

it.each([
  ["toys", true, 0.8, "Bookshelf", 17, 2, -10, -3.5],
  ["party", true, 0.8, "Cupboard", 12, 3, -8, -7],
  ["kitchen", true, 0.8, "Kitchen cupboard", 5, 3, -8.1, -7.9],
  ["snow", false, 0.8, "House", 2, 4, 7, 6],
  ["snow", false, 0.2, "Pine tree", 0, 2.5, 4.9, 4.67],
] as const)(
  "matches rotated %s solids including %s / %s / %s",
  (theme, big, seed, label, x, y, miss, hit) => {
    const { touch, prop, dispose } = fixture(landmark(theme, big, seed));
    try {
      expect(prop.label).toBe(label);
      expect(prop.mode).toBe("solid");
      expect(touch(x, y, miss)).toBe(false);
      expect(touch(x, y, hit)).toBe(true);
      expect(prop.brokenAt).toBeUndefined();
    } finally {
      dispose();
    }
  },
);

it("ignores the corner of a cake tier, its shadow and the overhang of a lower tier", () => {
  const { touch, prop, dispose } = fixture(landmark("party", false));
  try {
    touch(8, 0.26, 0);
    touch(5, 1.5, 5);
    touch(5.5, 5, 0);
    expect(prop.brokenAt).toBeUndefined();
    expect(touch(4.6, 5, 0, 2)).toBe(false);
    expect(prop.brokenAt).toBe(2);
    touch(0, 1, 0, 3);
    expect(prop.brokenAt).toBe(2);
  } finally {
    dispose();
  }
});

it("follows the offset of each stacked block and never collides with its shadow", () => {
  const { touch, prop, dispose } = fixture(landmark("toys", false));
  try {
    touch(5, 0.26, 0);
    touch(5, 1, 0);
    expect(prop.brokenAt).toBeUndefined();
    touch(5, 4, 0);
    expect(prop.brokenAt).toBe(1);
  } finally {
    dispose();
  }
});

it("moves a nested collider with its visible model, leaving empty air at the old position", () => {
  const kit = new Kit();
  kit.prop(pose, "Cart", "destructible", () => {
    const cart = kit.group(0, 0, 0, 0, () => kit.box(0, 0, 0, 0, 2, 2, 2), 2);
    kit.animate((t) => {
      cart.position.x = t * 5;
    });
  });
  const { touch, prop, dispose } = fixture(kit);
  try {
    touch(0, 0, 0, 1);
    touch(5, 0, 0, 2);
    expect(prop.brokenAt).toBeUndefined();
    touch(11.99, 0, 0, 2);
    expect(prop.brokenAt).toBe(2);
  } finally {
    dispose();
  }
});

it("respects an intangible override even after streaming the object back in", () => {
  const source = landmark("party", true);
  const kit = new Kit({ [source.props[0].id]: "intangible" });
  placeLandmark(
    kit,
    pose,
    Object.values(catalog.themes).find((t) => t.landscape === "party")!,
    0.8,
    true,
  );
  const { touch, prop, world, dispose } = fixture(kit);
  try {
    touch(0, 1, 0);
    touch(100, 1, 0);
    expect(touch(0, 1, 0)).toBe(false);
    expect(world.colliders.len()).toBe(1);
    expect(prop.brokenAt).toBeUndefined();
  } finally {
    dispose();
  }
});
