import type { Kit } from "./kit";
import { prop } from "./actors";
import { trafficX, type Theme, type PassingCar } from "./tour";
const both = [-1, 1];
export function detail(k: Kit, theme: Theme, index: number, seed: number) {
  const {
    landscape: w,
    palette: [c, b, d],
  } = theme;
  const { box, light, rod, ball } = k;
  const h = seed * 3;
  if (w === "volcano" || w === "crypt") return;
  if (w === "desert" || w === "jungle") {
    k.part(
      "stone",
      0xa69873,
      0,
      0,
      0,
      4 + h,
      3 + h,
      5,
      0,
      seed * 3,
      0,
      "rock_06",
    );
    rod(0x452622, 0, 3, 0, 0.43, 6);
    rod(0xffb366, 0, 5.8, 0, 1.12, 0.42);
    for (let j = 0; j < 4; j++)
      ball(
        j % 2 ? b : 0xffec9c,
        0.47 * Math.sin(j * 2),
        6 + j * 0.27,
        0.47 * Math.cos(j),
        0.86,
        1.4,
        0.88,
        true,
      );
  } else if (w === "west" || w === "fields" || w === "snow") {
    for (const x of [-3, 3]) box(0x8c4c2f, x, 1.3, 0, 0.45, 3.15, 0.41);
    for (const y of [1, 2])
      box(w === "snow" ? 0xf3f8ff : 0xa35830, 0, y, 0, 8.1, 0.36, 0.24);
    if (w === "snow") ball(0xeef9ff, 0, 0.3, 1, 9, 2.2, 4);
    if (w === "west")
      for (const x of [-1.8, 1.8]) {
        rod(0x207453, x, 2, 2, 0.82, 5);
        ball(0x439631, x, 4.6, 2, 1);
      }
  } else if (
    w === "spring" ||
    w === "castle" ||
    w === "park" ||
    w === "party" ||
    w === "toys"
  ) {
    rod(0x574033, 0, 3, 0, 0.25, 6);
    if (w === "spring") {
      ball(c, 0, 6, 0, 2.4, 3, 2.4, true);
      for (const y of [4.6, 7.4]) rod(0x302234, 0, y, 0, 1.3, 0.47);
    } else if (w === "castle") {
      box(b, 1.7, 5, 0, 3.4, 2.7, 0.15);
      box(d, 1.7, 5, 0, 0.38, 2.7, 0.27);
    } else {
      ball(index % 2 ? c : d, 0, 7, 0, 2.9, 3.8, 2.9);
      ball(0xffffbc, 0.55, 7.7, -1, 0.58, 0.87, 0.31, true);
    }
  } else if (w === "garden" || w === "reef") {
    for (let j = 0; j < 7; j++) {
      const x = Math.sin(j * 3.7) * 4;
      k.part(
        "cone",
        w === "reef" ? 0x24c39f : 0x679535,
        x,
        1 + h,
        Math.cos(j * 2) * 3,
        1.57,
        6 + h,
        1,
        0,
        0,
        x * 0.16,
      );
      ball(
        w === "reef" ? 0x71eeff : ivory,
        x,
        5 + h + x,
        1,
        0.38,
        0.38,
        0.38,
        true,
      );
    }
  } else if (w === "plant" || w === "works" || w === "kitchen") {
    for (let j = 0; j < 3; j++) {
      rod(j % 2 ? c : 0x584238, j * 1.76, 1.45, 0, 1.6, 3);
      rod(b, j * 1.76, 2.5, 0, 1.66, 0.28);
    }
  } else if (w === "ocean") {
    for (const x of [-2, 2]) {
      rod(wood, x, 0.2, 0, 1.1, 4);
      rod(0xcbb282, x, 1.75, 0, 1.15, 0.41);
    }
    box(wood, 0, 1.1, 0, 5, 0.33, 1);
  } else if (w === "cloud") {
    for (let j = 0; j < 4; j++) ball(ivory, j, 0, j * 0.5, 4, 3, 4);
  } else {
    box(ink, 0, 2, 0, 1.21, 5, 1.21);
    for (let i = 0; i < 4; i++)
      light(i % 2 ? d : b, 0, 3 + i * 0.37, 0, 1.27, 0.22, 1.27);
  }
}
const ivory = 0xffefdc,
  ink = 0x242431,
  wood = 0x623526;
export function catapultPit(k: Kit) {
  for (let j = -4; j <= 4; j++)
    for (let i = -5; i <= 5; i++)
      k.part(
        "cone",
        (i + j) % 2 ? 0xe9d9bc : 0xd69665,
        j,
        -10.8,
        i,
        0.94,
        5,
        0.94,
      );
  for (const side of both) {
    k.box(0x412c20, 5.12 * side, -6, 0, 0.24, 12, 12);
    k.box(0x412c20, 0, -6, 6.12 * side, 10, 12, 0.24);
    for (let i = -4; i <= 4; i++)
      k.box(i % 2 ? 0xffc236 : 0x211820, i, 0.06, 6.25 * side, 1, 0.11, 0.5);
  }
}

export function bleachers(k: Kit, side: number) {
  for (let row = 0; row < 7; row++) {
    const x = side * row * 3,
      y = row * 1.6;
    k.box(0x293358, x, y - 1, 0, 4.96, 1.2, 30);
    for (let j = 0; j < 12; j++) {
      const color = [0xf46747, 0xf7cb50, 0x65d7da, 0xf5eee0, 0x5c7deb][
        (j + row * 2) % 5
      ];
      k.ball(color, x, y + 0.3, j * 2.5 - 14, 1.28, 1.68, 1.29);
      k.ball(0xffc495, x, y + 1.39, j * 2.5 - 14, 0.9);
    }
  }
}

export function bubbles(k: Kit) {
  for (let i = 0; i < 24; i++) {
    const a = 2.4 * i,
      r = 2.4 + (i % 6) * 0.51;
    const bubble = k.group(r * Math.cos(a), 0, r * Math.sin(a), 0, () => {
      k.ball(0x71f5ff, 0, 0, 0, 0.31, 0.43, 0.31, true);
      k.ball(0xeeffff, 0.07, 0.12, 0.09, 0.13, 0.13, 0.13, true);
    });
    k.animate((t) => {
      const h = (t * 0.63 + i / 24) % 1;
      bubble.position.y = -6.5 + 7 * h;
      bubble.scale.setScalar(Math.sin(Math.PI * h));
    });
  }
}

export function trafficCrossing(k: Kit, cars: PassingCar[]) {
  k.box(0x4d4951, 0, -1.92, 0, 51, 0.24, 8);
  for (const side of both)
    k.box(0xf8c867, 0, -1.78, side * 3.55, 51, 0.04, 0.2);
  for (const car of cars) {
    const color = [0xb33236, 0x2a8482, 0xffb433, 0x659443][car.index];
    const node = k.group(
      0,
      0,
      0,
      0,
      () => prop(k, "cart", color, 0x191916, 0xf8d662),
      0.9,
    );
    k.animate((time) => {
      const hit = car.crash;
      if (!hit) {
        node.position.x = trafficX(car, time);
        return;
      }
      const age = time - hit.time;
      node.position.set(
        hit.x + age * 9,
        17 * age - 10 * age * age,
        hit.direction * age * 16,
      );
      node.rotation.set(8 * age, 3 * age, age * 4);
      node.scale.setScalar(0.9 * Math.min(1, Math.max(0, (1.7 - age) * 5)));
      node.visible = age < 1.7;
    });
  }
}
