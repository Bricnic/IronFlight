import { expect, it } from "vitest";
import { PerspectiveCamera, Quaternion, Vector3 } from "three";
import { ChaseCamera } from "../src/camera";
import { CameraCollision } from "../src/camera-collision";
import {
  blankLevel,
  validateCustomLevel,
  type CustomSolid,
} from "../src/custom-level";
import { solidQuaternion } from "../src/euler";

const wall: CustomSolid = {
  id: "wall",
  kind: "barrier",
  x: 0,
  y: 0,
  z: -4,
  w: 40,
  h: 30,
  d: 0.2,
  color: 0,
  cameraCollision: true,
  enableHitbox: false,
};

it("saves camera-only walls and rejects malformed flags", () => {
  const level = blankLevel("Camera walls");
  level.solids.push(wall);
  const saved = validateCustomLevel(JSON.parse(JSON.stringify(level)));
  expect(saved.solids.at(-1)).toMatchObject({
    cameraCollision: true,
    enableHitbox: false,
  });
  expect(() =>
    validateCustomLevel({
      ...level,
      solids: [{ ...wall, cameraCollision: 1 }],
    }),
  ).toThrow(/cameraCollision/);
});

it.each([false, true])(
  "keeps the chassis visible through knockback and restores chase distance (wrecked %s)",
  (wrecked) => {
    const camera = new PerspectiveCamera();
    const rig = new ChaseCamera(camera);
    const collision = new CameraCollision();
    const walls = [wall];
    const target = new Vector3();
    for (const z of [15, 2, -2, -3.8, -3.9, 15]) {
      target.z = z;
      rig.update(target, new Quaternion(), 1 / 60, false, false, 0, wrecked);
      collision.constrain(camera, target, walls);
      expect(camera.position.z).toBeGreaterThan(-3.6);
      expect(camera.position.distanceTo(target)).toBeGreaterThan(4);
      expect(target.clone().project(camera).length()).toBeLessThan(1.1);
    }
    expect(camera.position.distanceTo(target)).toBeCloseTo(rig.distance);
  },
);

it("stops at the nearest wall and slides below a low ceiling", () => {
  const camera = new PerspectiveCamera();
  camera.position.set(12, 12, -16);
  new CameraCollision().constrain(camera, new Vector3(), [
    { ...wall, z: -8 },
    wall,
    { ...wall, z: 0, x: 6, w: 1, d: 40 },
    { ...wall, z: 0, y: 7, h: 1, d: 40 },
  ]);
  expect(camera.position.z).toBeGreaterThan(-3.6);
  expect(camera.position.x).toBeLessThan(5.2);
  expect(camera.position.y).toBeLessThan(6.2);
  expect(
    camera
      .getWorldDirection(new Vector3())
      .dot(camera.position.clone().normalize()),
  ).toBeCloseTo(-1);
});

it("respects rotated, clipped walls and lets the camera see through the cut-away side", () => {
  const s = {
    ...wall,
    x: 18,
    y: -76,
    z: 91,
    yaw: 0.65,
    angle: -0.21,
    roll: 0.35,
    footprint: [
      { x: 0, z: 0 },
      { x: 0, z: -1 },
      { x: -4, z: -1 },
      { x: -4, z: 1 },
    ],
  };
  const q = solidQuaternion(s);
  const place = (x: number, z: number) =>
    new Vector3(x, 0, z).applyQuaternion(q).add(s);
  for (const x of [-2, 2]) {
    const camera = new PerspectiveCamera();
    camera.position.copy(place(x, -9));
    const desired = camera.position.clone();
    new CameraCollision().constrain(camera, place(x, 6), [s]);
    if (x > 0) expect(camera.position.equals(desired)).toBe(true);
    else {
      // The angled edge runs from (0,0) to (-4,1). Sliding changes both X and Z.
      const local = camera.position.sub(s).applyQuaternion(q.clone().invert());
      expect((local.x + 4 * local.z) / Math.sqrt(17)).toBeGreaterThan(0.34);
    }
  }
});

it("slides a vertical explosion shot along the ceiling instead of inside the wreck", () => {
  const camera = new PerspectiveCamera();
  camera.position.set(0, 14, 0);
  const target = new Vector3(0, 3, 0);
  new CameraCollision().constrain(camera, target, [
    { ...wall, y: 4.5, z: 0, h: 1, d: 40 },
  ]);
  expect(camera.position.y).toBeLessThan(3.7);
  expect(camera.position.distanceTo(target)).toBeGreaterThanOrEqual(5);
});

it("leaves unmarked geometry and disabled walls alone", () => {
  const camera = new PerspectiveCamera();
  const desired = new Vector3(0, 5, -15);
  camera.position.copy(desired);
  new CameraCollision().constrain(camera, new Vector3(), [
    { ...wall, cameraCollision: false },
    { ...wall, cameraCollision: undefined },
  ]);
  expect(camera.position.equals(desired)).toBe(true);
});
