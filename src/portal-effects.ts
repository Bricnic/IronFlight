import * as T from "three";
import type { PortalTrip } from "./magic-portals";

const count = 480;
const tint = new T.Color();
const seeds = Float32Array.from(
  { length: count + 81 },
  (_, i) => ((Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1) + 1,
);

// Shared point shader for portal effects and gift twinkles.
export class Sparkles extends T.Points<T.BufferGeometry, T.ShaderMaterial> {
  constructor(count: number) {
    const geometry = new T.BufferGeometry();
    for (const name of ["position", "tint"])
      geometry.setAttribute(
        name,
        new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(
          T.DynamicDrawUsage,
        ),
      );
    geometry.setAttribute(
      "size",
      new T.BufferAttribute(new Float32Array(count), 1).setUsage(
        T.DynamicDrawUsage,
      ),
    );
    super(
      geometry,
      new T.ShaderMaterial({
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        vertexShader: `
        attribute float size;
        attribute vec3 tint;
        varying vec3 light;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*p;
          gl_PointSize=clamp(size*470./max(1.,-p.z),1.,68.);
          light=tint*min(1.,size*4.);
        }`,
        fragmentShader: `
        varying vec3 light;
        void main(){
          vec2 d=abs(gl_PointCoord*2.-1.);
          float r=length(d);
          float star=pow(max(0.,1.-min(d.x,d.y)*12.),3.)*max(0.,1.-r);
          gl_FragColor=vec4(light,star+exp(-r*r*9.)*.74);
        }`,
      }),
    );
    this.frustumCulled = false;
    this.renderOrder = 30;
  }
}

// A single additive pass for the portal vortex, starbursts and returning swarm.
export class PortalEffects extends Sparkles {
  constructor() {
    super(count);
  }
  update(trip: PortalTrip, car: T.Vector3, head?: T.Vector3) {
    const a = this.geometry.attributes;
    const q = trip.rotation,
      center = trip.center,
      out = trip.arrived;
    const v = new T.Vector3(),
      origin = new T.Vector3();
    const body = car.clone().lerp(center, 1 - trip.carScale);
    let creature: T.Vector3 | undefined;
    if (head && trip.pursuer && trip.swarm) {
      // Track the middle of the flying formation on both sides of the cut.
      const { pull } = trip.packMember(3);
      creature = head.clone().lerp(center, pull);
      creature.y += 2 * Math.sin(Math.PI * pull);
    } else if (head && trip.pursuer) creature = trip.creaturePosition(head);
    const time = out ? trip.exitTime : trip.age;
    for (let i = 0; i < count; i++) {
      const beast = creature && i >= count / 2;
      const delay = beast ? (out ? 0.77 : 0.76) : 0;
      const life = (time - delay - seeds[i] * 0.5 * 0.21) / (out ? 0.78 : 0.68);
      if (life <= 0 || life >= 1) {
        a.size.setX(i, 0);
        continue;
      }
      const theta = i * 2.39996 + life * (out ? 1.35 : 5.4);
      const phase = Math.sin(Math.PI * life);
      const radius = out
        ? (1 - (1 - life) ** 3) * (2 + seeds[i + 33] * 4)
        : phase * (1.8 + seeds[i + 30] * 2);
      origin.copy(beast ? creature! : body);
      if (beast && !trip.swarm) {
        origin.y += 4.8 * trip.creatureScale;
        if (out) origin.lerp(center, Math.max(0, 1 - life * 3));
      }
      v.set(
        Math.cos(theta) * radius,
        Math.sin(theta) * radius + life * 1.5,
        (seeds[i + 81] - 1) * radius * 0.86,
      )
        .applyQuaternion(q)
        .add(origin);
      a.position.setXYZ(i, v.x, v.y, v.z);
      tint.setHex(
        i % 5 === 0
          ? 0xffffff
          : beast
            ? i % 2
              ? 0xff5791
              : 0xffbc46
            : out
              ? i % 2
                ? 0xffc33b
                : 0xfff5ac
              : i % 2
                ? 0x47faff
                : 0xb394ff,
      );
      a.tint.setXYZ(i, tint.r, tint.g, tint.b);
      a.size.setX(
        i,
        phase *
          (0.22 + 0.45 * seeds[i + 71]) *
          (1 + 0.28 * Math.cos(28 * time + i)),
      );
    }
    for (const key of ["position", "size", "tint"]) a[key].needsUpdate = true;
  }
}

export function portalCamera(
  cam: T.Camera,
  trip: PortalTrip,
  car: T.Vector3,
  wide = false,
) {
  const out = trip.arrived;
  const follow = trip.pursuer
    ? out
      ? T.MathUtils.smoothstep(trip.exitTime, 0.46, 1.14)
      : Math.sin(Math.PI * T.MathUtils.smoothstep(trip.age, 0.1, 1.8))
    : 0;
  const q = trip.rotation;
  const aim = trip.center.lerp(car, 0.5);
  if (wide && !out) {
    // Look back along the road to see the whole pack (or the engine's
    // headlight) approaching. Keep the lens inside the roadside scenery.
    cam.position
      // The marsh entrance is on the left shoulder. Film from the road
      // to stay clear of the mushroom canopy behind it.
      .set(
        trip.swarm ? 12 + 9 * follow : -12 - 15 * follow,
        6 + 11 * follow,
        10 + 5 * follow,
      )
      .applyQuaternion(q)
      .add(aim);
    cam.lookAt(aim.add(new T.Vector3(0, 1, -10 * follow).applyQuaternion(q)));
    return;
  }
  const side = out ? -1 : 1;
  cam.position
    .set(
      side * (7 + (out ? 4 : 6) * follow),
      4 + (out ? 4 : 8) * follow,
      -side * (12 + 6 * follow),
    )
    .applyQuaternion(q)
    .add(aim);
  cam.lookAt(
    aim.add(new T.Vector3(0, 1, -follow * (out ? 11 : 6)).applyQuaternion(q)),
  );
}
