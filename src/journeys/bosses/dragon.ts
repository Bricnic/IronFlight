import {
  type Director,
  type Model,
  metal,
  ceramic,
  lit,
  platform,
  sides,
  smooth,
  sin,
  cos,
  PI,
  tau,
} from "./model";

const jade = ceramic(0x037262),
  red = ceramic(0xd32224),
  coral = 0xff6734,
  charcoal = 0x21162c,
  brass = metal(0xffbd3d),
  cream = ceramic(0xffefa4);
const green = lit(0x91ff15),
  slime = ceramic(0x6cda0c);
function stream(body: Model) {
  const drops: Model[] = [],
    coat: Model[] = [],
    steam: Model[] = [];
  for (let j = 0; j < 30; j++) {
    const drop = body.joint();
    drops.push(drop);
    drop.orb(j % 3 ? green : slime, 0, 0, 0, 0.33, 0.32, 0.62, 0, 0, 0, 12);
  }
  for (let j = 0; j < 34; j++) {
    const patch = body.joint();
    coat.push(patch);
    patch.orb(slime, 0, 0, 0, 0.63, 0.21, 0.64, 0, 0, 0, 12);
    patch.orb(green, 0.08, 0.084, 0.04, 0.44, 0.15, 0.39, 0, 0, 0, 10);
    patch.sweep(
      green,
      [
        [0, 0.04, 0.27],
        [0.12, -0.16, 0.42],
        [0.19, -0.62, 0.44],
        [0.17, -0.81, 0.42],
      ],
      [0.21, 0.14, 0.06, 0.12],
      1,
      7,
      6,
    );
    const puff = body.joint();
    steam.push(puff);
    puff.orb(j % 3 ? green : cream, 0, 0, 0, 0.12, 0.23, 0.12, 0, 0, 0, 8);
  }
  return (t: number, u: number) => {
    const melt = smooth(u, 0.38, 1);
    drops.forEach((p, j) => {
      const q = (j / 30 + t * 4) % 1;
      p.visible = u > 0.22 + q * 0.16 && u < 0.57 + q * 0.16;
      if (!p.visible) return;
      p.position.set(
        q * (0.78 * sin(13 * t) + 0.14 * sin(j * 7)),
        5.41 - (2.34 + 2.15 * melt) * q + 3.4 * q * (1 - q) + 0.12 * sin(3 * j),
        5.72 + q * 6.96,
      );
      p.rotation.x = 0.06 + q * 0.85;
      p.scale.setScalar(0.66 + 0.36 * sin(17 * j + t * 12) + q * 0.32);
    });
    coat.forEach((p, j) => {
      const a = j * 2.4,
        r = Math.sqrt(j / 34),
        v = smooth(u, 0.375 + j * 0.003, 0.51 + j * 0.004);
      p.visible = v > 0;
      const puff = steam[j];
      puff.visible = p.visible;
      if (!p.visible) return;
      const y = 0.32 + (2.96 - 1.12 * r) * (1 - 0.88 * melt);
      p.position.set(
        sin(a) * r * (1.78 + melt),
        y,
        13 + cos(a) * r * (2.46 + melt),
      );
      p.scale.set(v, v * (1 - 0.55 * melt), v);
      const rise = (j * 0.143 + t * 0.97) % 1;
      puff.position.copy(p.position);
      puff.position.y += rise * 2.4;
      puff.position.x += 0.32 * sin(a + t * 3);
      puff.scale.setScalar(v * (1 - rise) * 1.33);
    });
  };
}
export const dragon: Director = (body, trap) => {
  const flight = body.joint(),
    head = flight.joint(),
    jaw = head.joint(0, -0.64, 0.38),
    lips = jaw.joint();
  const segments: Model[] = [];
  for (let j = 0; j < 14; j++) {
    const bone = flight.joint(),
      r = 1.68 - j * 0.075;
    segments.push(bone);
    bone.orb(j % 2 ? jade : red, 0, 0, 0, r, r, 1.36, 0, 0, 0, 20);
    bone.ring(brass, 0, 0, 0, r, 0.078);
    bone.sweep(
      j % 2 ? red : coral,
      [
        [0, r * 0.8, 0.25],
        [0, r + 0.61, -0.21],
        [0, r + 0.88, -1.32],
      ],
      [0.47, 0.24, 0],
      1,
      12,
      9,
    );
    for (const k of sides) {
      bone.sweep(
        brass,
        [
          [k * r * 0.74, 0.32, 0],
          [k * (r + 0.43), 0.14, -0.81],
          [k * (r + 0.45), -0.02, -1.36],
        ],
        [0.24, 0.16, 0],
        0.61,
        12,
        8,
      );
      bone.orb(
        cream,
        k * 0.36 * r,
        -r * 0.89,
        0.19,
        r * 0.44,
        r * 0.21,
        0.72,
        0.15,
        0,
        k * 0.34,
        12,
      );
    }
  }
  const tail = segments.at(-1)!;
  for (let j = -3; j <= 3; j++)
    tail.sweep(
      j % 2 ? coral : brass,
      [
        [0, 0, 0],
        [j * 0.39, 0.35, -2],
        [j * 0.67, j % 2 ? 1 : -1, -3.7],
      ],
      [0.28, 0.41, 0.002],
      0.36,
    );
  head.orb(jade, 0, 0.29, 0, 2.04, 1.84, 2.22, 0, 0, 0, 32);
  head.orb(red, 0, 0.26, 1.88, 1.68, 0.86, 1.71);
  head.orb(jade, 0, 0.44, 3.03, 1.48, 0.71, 0.96);
  head.orb(charcoal, 0, -0.35, 2.05, 1.51, 0.19, 1.66);
  jaw.orb(red, 0, -0.36, 1.59, 1.46, 0.43, 1.86);
  lips.orb(0x801a46, 0, -0.096, 1.59, 1.31, 0.22, 1.76);
  lips.orb(green, 0, 0.08, 1.71, 0.86, 0.14, 1.11);
  for (let k of sides) {
    head.orb(charcoal, k * 0.62, 0.86, 3.57, 0.35, 0.27, 0.32);
    head.ring(brass, k * 0.62, 0.95, 3.63, 0.35, 0.066, -0.61);
    head.orb(charcoal, k * 1.47, 0.76, 1.16, 0.98, 0.94, 0.89);
    head.orb(cream, k * 1.54, 0.83, 1.48, 0.83, 0.78, 0.68);
    head.orb(lit(0xff4c13), k * 1.52, 0.85, 1.88, 0.56, 0.51, 0.38);
    head.orb(charcoal, k * 1.54, 0.87, 2.18, 0.15, 0.43, 0.15);
    head.orb(0xffffff, k * 1.51, 1.1, 2.29, 0.073);
    head.sweep(
      red,
      [
        [k * 0.69, 1.04, 2.01],
        [k * 1.49, 1.48, 1.86],
        [k * 2.45, 1.98, 0.72],
        [k * 2.99, 2.27, -0.46],
      ],
      [0.13, 0.33, 0.25, 0],
    );
    for (let j = 0; j < 6; j++) {
      const a = j * 0.53;
      head.sweep(
        j % 2 ? coral : red,
        [
          [k * 1.33, 0.52, 0],
          [k * (1.88 + sin(a)), 1.84 * cos(a), -0.48],
          [k * (2 + 1.43 * sin(a)), 2.86 * cos(a), -1.8],
        ],
        [0.55, 0.61, 0],
        0.74,
        16,
        10,
      );
    }
    head.sweep(
      brass,
      [
        [k * 1.12, 1.58, 0],
        [k * 1.81, 2.78, -0.95],
        [k * 2.33, 3.36, -2.04],
        [k * 2.03, 4.21, -3.2],
      ],
      [0.39, 0.31, 0.21, 0],
    );
    head.sweep(
      brass,
      [
        [k * 1.86, 2.94, -1.43],
        [k * 1.58, 3.47, -1.36],
        [k * 1.48, 4.06, -1.72],
      ],
      [0.27, 0.19, 0],
    );
    head.sweep(
      brass,
      [
        [k * 0.84, 0.07, 3.78],
        [k * 2.42, -0.54, 3.26],
        [k * 4.71, -0.41, 2.09],
        [k * 5.72, 1.08, 0.42],
        [k * 5.12, 1.11, -1.46],
      ],
      [0.14, 0.113, 0.097, 0.067, 0],
      1,
      34,
    );
    for (let j = 0; j < 5; j++) {
      head.shaft(
        cream,
        [k * 1.21, -0.27, 1.07 + j * 0.51],
        [k * 1.16, -0.84 - (j === 3 ? 0.5 : 0), 1.23 + j * 0.51],
        0.21,
        0.013,
        13,
      );
      jaw.shaft(
        cream,
        [k * 1.14, -0.22, 0.91 + j * 0.5],
        [k * 1.13, 0.28, 1.1 + j * 0.5],
        0.18,
        0.01,
        13,
      );
    }
    jaw.sweep(
      brass,
      [
        [k * 0.63, -0.51, 2.62],
        [k * 1.12, -1.3, 2.52],
        [k * 1.24, -1.85, 2.08],
      ],
      [0.33, 0.19, 0],
    );
  }
  head.orb(brass, 0, 1.87, 0.81, 0.57, 0.68, 0.38);
  head.orb(green, 0, 1.93, 1.08, 0.35, 0.42, 0.21);
  const acid = stream(body);
  platform(trap, brass);
  const drum = trap.joint(0, 4.85, 0),
    silk = trap.joint(0, 4.85, 0);
  trap.shaft(jade, [0, 0.24, 0], [0, 1.06, 0], 4.58, 4.26, 48);
  drum.shaft(brass, [0, -3.72, 0], [0, 3.72, 0], 1.72);
  for (const s of sides) {
    const y = s * 3.32;
    drum.shaft(red, [0, y - 0.26, 0], [0, y + 0.26, 0], 4.41, 4.41, 48);
    drum.ring(brass, 0, y, 0, 4.4, 0.23, PI / 2);
    for (let i = 0; i < 16; i++) {
      const a = (tau * i) / 16;
      drum.box(
        cream,
        sin(a) * 3.13,
        y + 0.27,
        cos(a) * 3.13,
        0.37,
        0.13,
        2.39,
        0.05,
        0,
        a,
      );
    }
    trap.box(charcoal, s * 5.45, 0.84, 0, 2.24, 1.27, 6.34, 0.28);
    trap.shaft(red, [s * 5.45, 0.87, 0], [s * 5.45, 7.31, 0], 0.79, 0.54);
    trap.orb(brass, s * 5.45, 7.52, 0, 0.87);
    for (let y = 1.6; y <= 7; y += 1.32)
      trap.ring(brass, s * 5.45, y, 0, 0.71, 0.14, PI / 2);
    for (let j = 0; j < 2; j++) {
      const axle = trap.joint(s * 5.48, 2.4 + 3.43 * j, 1.02);
      axle.shaft(jade, [0, 0, -0.72], [0, 0, 0.72], 1.09);
      axle.ring(brass, 0, 0, 0.67, 1.04, 0.14);
      axle.shaft(brass, [0, 0, 0.74], [0, 0, 1.03], 0.52, 0.48, 8);
    }
  }
  for (let i = 0; i < 23; i++) {
    drum.ring(
      i % 2 ? jade : charcoal,
      0,
      i * 0.25 - 2.75,
      0,
      1.77,
      0.148,
      PI / 2,
    );
    silk.ring(
      i % 4 === 1 ? brass : i % 3 ? red : jade,
      0,
      i * 0.25 - 2.75,
      0,
      2 + 0.11 * sin(i),
      0.182,
      PI / 2,
    );
  }
  drum.shaft(brass, [0, 3.56, 0], [0, 4.13, 0], 1.28, 0.78, 12);
  return ({ time: t, progress: u, finale: f }) => {
    const spit = smooth(u, 0.08, 0.23) * (1 - smooth(u, 0.57, 0.81));
    head.position.set(
      0.41 * sin(t * 3) * (1 - spit),
      5.78 + sin(t * 3.2) * 0.34 * (1 - spit),
      2.07,
    );
    head.rotation.x = -0.11 + 0.12 * spit;
    head.rotation.y = 0.11 * sin(t * 3) * (1 - spit);
    jaw.rotation.x = 0.09 + 0.81 * spit + 0.08 * cos(t * 5);
    acid(t, u);
    const wind = smooth(f, 0.52, 2.04);
    segments.forEach((p, i) => {
      const a = t * 3.34 - i * 0.64;
      p.position.set(
        (1.72 + 0.042 * i) * sin(a) * Math.min(1, i / 4),
        5.69 + sin(a * 0.87) * 1.12,
        -i * 1.66,
      );
      p.rotation.set(-0.33 * cos(a * 0.87), 0.53 * cos(a), 0.22 * sin(a));
    });
    drum.rotation.y = t * 0.52 + wind * 17;
    flight.rotation.y = wind * 12;
    flight.position.x = sin(wind * 12) * 3 * (1 - wind);
    flight.position.z = cos(wind * 12) * 3 * wind * (1 - wind);
    flight.scale.setScalar(1 - wind);
    silk.rotation.y = drum.rotation.y;
    silk.scale.set(1 + wind * 0.94, wind, 1 + wind * 0.94);
    silk.visible = wind > 0.001 && f < 2.08;
  };
};
