import type { Kit } from "./kit";
import { arrowFlight, spikeHeight, type Tomb } from "./tomb";
import type { CustomSolid } from "../custom-level";

const gold = 0xe8a32b,
  ochre = 0xbf7030,
  blue = 0x104b64,
  obsidian = 0x1d2029,
  ivory = 0xffdea1,
  sides = [-1, 1],
  pi = Math.PI;

export function statue(k: Kit) {
  k.box(ochre, 0, 0.7, 0, 6, 1.4, 5);
  k.box(gold, 0, 1.5, 0, 5.8, 0.22, 4.9);
  for (const s of sides) {
    k.rod(obsidian, s, 4, 0, 1.46, 5);
    k.part("block", obsidian, s, 1.95, 0.45, 1.6, 0.7, 2.65);
    k.rod(gold, s, 2.64, 0, 1.54, 0.64);
    k.rod(obsidian, 2.2 * s, 8, 0.4, 1.24, 5.4, s * 0.08);
    k.rod(gold, 2.3 * s, 6.1, 0.4, 1.42, 0.86);
  }
  k.part("taper", blue, 0, 6, 0, 4.95, 3.28, 3.56);
  k.box(gold, 0, 6, 1.7, 0.84, 3.35, 0.32);
  k.ball(obsidian, 0, 9, 0, 4.8, 6, 3.5);
  for (let j = 0; j < 6; j++)
    k.part(
      "taper",
      j % 2 ? gold : blue,
      0,
      9.85 + j * 0.31,
      0,
      4.69 - j * 0.24,
      0.45,
      3.78 - j * 0.15,
    );
  k.ball(obsidian, 0, 13, 0, 3.8, 4.1, 3.82);
  k.part("block", obsidian, 0, 12.58, 1.94, 2.2, 1.63, 3.15);
  k.ball(0x080908, 0, 12.99, 3.43, 1.4, 0.8, 0.72);
  for (const s of sides) {
    k.part(
      "cone",
      obsidian,
      s * 1.22,
      15.65,
      0,
      1.67,
      4,
      1.39,
      0,
      0,
      -s * 0.14,
    );
    k.part(
      "cone",
      gold,
      s * 1.22,
      15.47,
      0.42,
      0.71,
      3.12,
      0.49,
      0,
      0,
      -s * 0.14,
    );
    k.ball(gold, s * 0.97, 13.56, 1.5, 1.04, 0.49, 0.58, true);
    k.ball(0x090606, s * 0.97, 13.58, 1.78, 0.21, 0.42, 0.13);
  }
  k.rod(gold, -2.4, 7, 1.35, 0.25, 11);
  k.ring(gold, -2.4, 13, 1.35, 1.17, 1.67);
  k.box(gold, -2.4, 12, 1.35, 1.52, 0.23, 0.28);
}

// Relief panels with alternating eyes, reeds, ankhs and water signs.
function panel(k: Kit, seed: number) {
  k.box(blue, 0, 8, 0, 7.1, 13, 0.22);
  for (const side of sides) {
    k.box(gold, side * 3.38, 8, 0.15, 0.33, 13.3, 0.23);
    k.box(gold, 0, 8 + side * 6.45, 0.15, 6.45, 0.3, 0.25);
  }
  for (let row = 0; row < 5; row++)
    for (let j = -1; j <= 1; j++) {
      const x = 2.02 * j,
        y = 3.24 + row * 2.35;
      const col = (row + j) % 2 ? gold : ivory;
      switch ((row * 7 + j + seed + 1) % 4) {
        case 0:
          k.ring(col, x, y + 0.41, 0.26, 0.81, 0.92, false, false);
          k.box(col, x, y - 0.45, 0.26, 0.18, 1.07, 0.12);
          k.box(col, x, y - 0.18, 0.27, 1.4, 0.18, 0.15);
          break;
        case 1:
          k.ball(col, x, y, 0.27, 1.68, 0.79, 0.17);
          k.ball(obsidian, x, y, 0.38, 0.56, 0.62, 0.15);
          k.box(col, x + 0.46, y - 0.62, 0.28, 0.74, 0.14, 0.14, -0.6);
          break;
        case 2:
          for (const side of sides)
            k.box(col, x + side * 0.35, y, 0.3, 0.16, 1.45, 0.16, -side * 0.5);
          k.ball(col, x, y + 0.77, 0.27, 0.45);
          break;
        case 3:
          for (let u = -1; u <= 1; u++)
            k.box(
              col,
              x + 0.48 * u,
              y,
              0.29,
              0.64,
              0.21,
              0.19,
              u % 2 ? 0.55 : -0.55,
            );
      }
    }
}

export function treasure(k: Kit) {
  k.box(0x452020, 0, 0.78, 0, 4, 1.58, 2.51);
  for (const d of sides) {
    k.box(gold, d * 1.55, 0.8, 0, 0.27, 1.76, 2.64);
    k.box(gold, 0, 1.57, 1.24 * d, 4, 0.24, 0.23);
  }
  for (let j = 0; j < 47; j++) {
    const x = Math.sin(3.7 * j) * 1.8,
      z = Math.cos(j * 1.65);
    k.rod(
      j % 3 ? gold : ivory,
      x,
      1.67 + 0.48 * (1 - Math.abs(x / 2)),
      z,
      0.73,
      0.17,
      Math.sin(j),
    );
    if (j % 7 === 0)
      k.part("gem", j % 2 ? 0x22cfcf : 0xde3121, x, 2.4, z, 0.79, 0.92, 0.8);
  }
}

export function sign(k: Kit) {
  k.rod(ochre, 0, 1.6, 0, 0.46, 3.4);
  k.box(0x482915, 0, 3.12, 0, 3, 1.78, 0.42);
  for (const dz of sides) {
    k.box(0xffbc31, 0, 3.38, dz * 0.24, 1.8, 0.53, 0.14);
    for (const x of sides) k.ball(obsidian, x * 0.58, 3.16, dz * 0.29, 0.44);
    for (let r = -2; r <= 2; r++)
      k.box(
        ivory,
        r * 0.47,
        2.75,
        dz * 0.25,
        0.61,
        0.14,
        0.17,
        r % 2 ? 0.37 : -0.37,
      );
  }
}

export function layer(k: Kit, i: number, r: number) {
  k.box(
    i > 31 ? gold : 0xebbb70,
    0,
    0,
    0,
    r * 2,
    4.55,
    r * 2,
    0,
    "temple_stone_01",
  );
}

export function gate(k: Kit) {
  for (const s of sides) {
    k.box(blue, s * 13.5, 10, 1.9, 4, 20, 2.3);
    for (let j = 0; j < 7; j++)
      k.box(gold, s * 13.5, 2.7 * j + 1, 3.12, 4.35, 0.42, 0.32);
    k.group(s * 19, 0, 5, 0, () => statue(k), 1.25);
    for (let j = 0; j < 8; j++)
      k.group(s * (29 + 10 * j), 0, 1.64, 0, () => panel(k, j));
  }
  k.box(blue, 0, 17, 2, 24, 6, 1.6);
  k.ball(gold, 0, 17, 3, 4.6, 4.6, 1.1, true);
  for (const s of sides)
    for (let j = 0; j < 9; j++)
      k.box(
        j % 2 ? gold : ivory,
        s * (2.65 + j),
        17.1 + 0.1 * j,
        3,
        0.78,
        3.5 - 0.15 * j,
        0.47,
        -s * 0.3,
      );
}

export function wallPanel(k: Kit, i: number, width: number) {
  panel(k, i);
  k.box(blue, 0, 18.5, 0, width, 2.25, 0.4);
  k.box(gold, 0, 17.36, 0.1, width, 0.28, 0.41);
  k.box(ochre, 0, 0.84, 0, width, 1.68, 0.6);
}

export function flame(k: Kit, z: number) {
  k.part("taper", obsidian, 0, 0, 0, 1.17, 0.9, 1.17, pi);
  const f = k.group(0, 0.52, 0, 0, () => {
    k.part("cone", 0xff7620, 0, 0.64, 0, 1.02, 2.41, 1.02, 0, 0, 0.1, "lit");
    k.ball(0xffe99c, 0, 0.23, 0, 1.08, 1.56, 1.08, true);
  });
  k.animate((time) => {
    f.scale.y = 0.91 + 0.14 * Math.sin(time * 17 + z);
    f.rotation.z = 0.13 * Math.sin(time * 8);
  });
}

export function pitSpikes(k: Kit, w: number, d: number) {
  for (let x = -w / 2 + 1; x < w / 2; x += 2)
    for (let z = -6; z <= 6; z += 2)
      k.part("cone", 0xa98252, x, -10, z, 1.86, 6.5, 1.86);
  for (const side of sides)
    k.box(gold, side * (w / 2 + 0.27), 0.06, 0, 0.54, 0.11, d);
}

export function trap(k: Kit, t: CustomSolid) {
  if (t.id.startsWith("arrows-")) {
    for (const s of sides) k.box(obsidian, (s * t.w) / 2, 2, 0, 0.85, 2.85, 3);
    const warn = sides.map((side) =>
      k.group(side * (t.w / 2 - 0.51), 2, 0, 0, () => {
        for (let j = -1; j <= 1; j++)
          k.light(0xff491b, 0, 0.74 * j, 0, 0.21, 0.34, 2.5);
      }),
    );
    k.animate((time) => {
      const shot = arrowFlight(time, t);
      warn.forEach((lamp, i) => {
        lamp.visible =
          sides[i] === -shot.direction && shot.age < 0 && shot.age > -0.62;
      });
    });
  } else {
    const teeth = k.group(0, 0, 0, 0, () => {
      for (let x = -4; x <= 4; x += 2)
        for (let z = -2; z <= 2; z += 2)
          k.part("cone", ivory, x, -2.2, z, 1.59, 4.4, 1.59);
    });
    for (const d of sides) k.light(0xff4125, d * 4.9, 0.08, 0, 0.2, 0.09, 6);
    k.animate((time) => {
      teeth.position.y = spikeHeight(time);
    });
  }
}

export function lid(k: Kit, m: Tomb["mummies"][number]) {
  const lid = k.group(0, 0, 1.83, 0, () => {
    k.part("block", gold, 0, 5, 0, 5.81, 10.42, 1);
    k.ball(blue, 0, 7.8, 0.5, 4.47, 5.04, 1.4);
    k.ball(gold, 0, 7.77, 1.21, 2.97, 3.91, 1.76);
    for (const s of sides) k.box(0x0f0e10, 0.66 * s, 8.08, 2, 0.83, 0.25, 0.21);
    for (let j = 0; j < 6; j++)
      k.box(j % 2 ? blue : obsidian, 0, 1 + j * 0.68, 0.53, 4.6, 0.38, 0.31);
  });
  k.animate((time) => {
    lid.rotation.x =
      m.wake === undefined ? 0 : Math.min(1.57, (time - m.wake) * 3.4);
  });
}

export function mummy(k: Kit, m: Tomb["mummies"][number]) {
  const legs: ReturnType<Kit["group"]>[] = [];
  const doll = k.group(0, 0, 0, 0, () => {
    for (let i = 0; i < 13; i++)
      k.rod(
        i % 3 ? ivory : 0xbc9d71,
        0,
        2.4 + i * 0.31,
        0,
        2.2 + Math.sin(i) * 0.17,
        0.39,
        i % 2 ? 0.08 : -0.06,
      );
    k.ball(0x352c27, 0, 7.1, 0, 2.19, 2.5, 2.23);
    for (const y of [6.3, 6.62, 7.62, 7.99]) k.rod(ivory, 0, y, 0, 2.2, 0.36);
    for (const side of sides) {
      k.ball(0x40fbff, side * 0.44, 7.17, 1, 0.43, 0.3, 0.29, true);
      legs.push(k.group(side * 0.65, 2.4, 0, 0, () => {
        for (let j = 0; j < 8; j++)
          k.rod(j % 2 ? ivory : 0xcfaf86, 0, j * 0.35 - 2.4, 0, 0.88, 0.42);
      }));
      for (let j = 0; j < 8; j++) {
        k.part(
          "tube",
          j % 2 ? ivory : 0xcfaf86,
          side * 1.32,
          5.8,
          j * 0.49,
          0.88,
          0.53,
          0.88,
          pi / 2,
        );
      }
    }
  });
  k.animate((time, node) => {
    // Drive the gait from distance, even when the final time is frozen.
    // A stationary mummy rests with its feet planted at the coffin.
    const swing = 0.48 * Math.sin((m.walked * pi) / (3.4 * (m.home.h / 10)));
    legs[0].rotation.x = swing;
    legs[1].rotation.x = -swing;
    node.position.set(m.x, m.home.y - m.home.h / 2, m.z);
    node.rotation.y = m.yaw;
    doll.visible = m.wake !== undefined;
    doll.scale.setScalar(
      m.wake === undefined ? 0 : Math.min(1, (time - m.wake) * 2),
    );
  });
}

export function crown(k: Kit) {
  const crown = k.group(0, 6, 0, 0, () => {
    k.rod(gold, 0, 0, 0, 6.2, 1.8);
    for (let i = 0; i < 12; i++) {
      const a = (pi * i) / 6,
        x = Math.sin(a) * 2.67,
        z = Math.cos(a) * 2.67;
      k.part("cone", gold, x, 1.87, z, 1.61, i % 2 ? 3 : 4.6, 1.61);
      k.ball(
        i % 2 ? 0xde263a : 0x18d7ed,
        x * 1.15,
        0,
        z * 1.15,
        0.79,
        0.93,
        0.79,
        true,
      );
      k.ball(ivory, x, i % 2 ? 3.37 : 4.12, z, 0.54, 0.54, 0.54, true);
    }
  });
  k.animate((time) => {
    crown.rotation.y = time;
    crown.position.y = 5 + 0.6 * Math.sin(2 * time);
  });
}
